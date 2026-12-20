'use strict';
/* ---------- roster parser ---------- */
/* "Vollmer, Sebastian" becomes "Sebastian Vollmer". A trailing abbreviation such as "K" stays at the end. */
function flipName(name) {
  const m = name.match(/^([^,]+),\s*([^,]+)$/);
  if (!m || /^(jr|sr|ii|iii|iv)\.?$/i.test(m[2].trim())) return name;
  let first = m[2].trim(), abbr = '';
  const a = first.match(/^(.+?)(\s+[A-ZÄÖÜ]{1,3})$/);
  if (a) { first = a[1]; abbr = a[2]; }
  return first + ' ' + m[1].trim() + abbr;
}
/* Staff lines may also be lists ("Hans Meier, Eva Roth"): only flip if the part before the comma looks like a surname */
const flipStaff = t => /^((van|von|de|der|den|da|di|le|la)\s+)*[^\s,]+,[^,]+$/i.test(t) ? flipName(t) : t;
function parseRoster(text, tags) {
  const codes = tags.map(t => t.code);
  /* A tag cell holds the code ("G") or the label ("Goalkeeper", "Linke Seite"). Labels and codes longer than one character ignore case. */
  const byLow = new Map();
  tags.forEach(t => [t.code, t.label].forEach(x => { const k = String(x || '').trim().toLowerCase(); if (k && !byLow.has(k)) byLow.set(k, t.code); }));
  const tagCode = x => codes.includes(x) ? x : (x.length > 1 && byLow.get(x.toLowerCase())) || null;
  /* Codes of one cell: the whole cell ("Linke Seite"), else a list ("G, C" / "G/C"), else words ("G C") */
  const flagsOf = t => {
    const one = tagCode(t); if (one) return [one];
    for (const sep of [/\s*[,\/;]\s*/, /\s+/]) {
      const p = t.split(sep).filter(Boolean), f = p.map(tagCode);
      if (p.length > 1 && f.every(Boolean)) return f;
    }
    return null;
  };
  const raw = [];
  for (const line of text.split(/\r?\n/)) for (const c of line.split('\t')) {
    const t = c.replace(/ /g, ' ').replace(/\s+/g, ' ').trim(); if (t) raw.push(t);
  }
  const tk = [];
  for (const t of raw) {
    let r = t, m = r.match(/^(\d{1,3})\s+(.+)$/);
    if (m) { tk.push(m[1]); r = m[2]; }
    while ((m = r.match(/^(\S+)\s+(.+)$/)) && codes.includes(m[1])) { tk.push(m[1]); r = m[2]; }
    tk.push(r);
  }
  const isNum = t => /^\d{1,3}$/.test(t);
  const isFl = t => !!flagsOf(t);
  /* Columns without a field in the app are skipped: year of birth, nation (three capitals, unless it is a tag code), header cells and separators such as "--" */
  const isSkip = t => /^[^\p{L}\p{N}]+$/u.test(t) || /^(19|20)\d{2}$/.test(t) || /^(nr\.?|no\.?|#|spieler|player|name|nation|jahrgang|jg\.?|position|pos\.?)$/i.test(t) || (/^[A-Z]{3}$/.test(t) && !isFl(t));
  const isStaff = t => /^(trainer|coach|coaches|staff|betreuer)s?:?$/i.test(t);
  /* Layout: the number stands either before the name ("7" / "Name") or below it ("Name" / "7").
     Decided by the last entry of the player block: a number there means the numbers follow the names. */
  const si = tk.findIndex(isStaff), core = (si < 0 ? tk : tk.slice(0, si)).filter(t => !isFl(t) && !isSkip(t));
  const after = core.length > 1 && isNum(core[core.length - 1]) && !isNum(core[0]);
  /* Tag codes written behind a name ("Anna Spieker TW") become tags */
  const splitSuffix = name => {
    let r = name, f = [], m;
    while ((m = r.match(/^(.+\S)\s+(\S+)$/)) && codes.includes(m[2])) { f.unshift(m[2]); r = m[1]; }
    return {name: flipName(r.replace(/[\s,;]+$/, '')), f};
  };
  /* Comparison key: lower case, without a trailing unknown abbreviation such as "K" */
  const base = n => n.replace(/\s+[A-ZÄÖÜ]{1,3}$/, '').toLowerCase();
  /* tagSide: tags stand before ("before") or behind ("after") the name of their row, decided by the first tag found.
     lastName: the last relevant token was a name, so a tag behind it still belongs to that row. */
  let teamName = '', mode = 'p', pn = null, pf = [], pend = 0, orphan = 0, tagSide = null, lastName = false;
  const players = [], staff = [], warn = [];
  for (let i = 0; i < tk.length; i++) {
    const t = tk[i], nxt = tk[i + 1];
    if (isStaff(t)) { mode = 's'; pn = null; pf = []; pend = 0; lastName = false; continue; }
    if (isSkip(t)) continue;
    if (isNum(t)) {
      lastName = false;
      if (!after) { mode = 'p'; pn = t; continue; }
      if (mode === 's') continue;
      if (!pend) { orphan++; continue; }
      /* the number belongs to the last name and to directly preceding repeats of it (same name written twice) */
      let j = players.length - 1;
      players[j].n = t;
      while (j > players.length - pend && base(players[j - 1].name) === base(players[players.length - 1].name)) { j--; players[j].n = t; }
      pend = 0; continue;
    }
    const fl = flagsOf(t);
    if (fl) {
      const last = players[players.length - 1];
      if (!after && tagSide === null && mode === 'p') tagSide = last && lastName ? 'after' : 'before';
      if (after && pend || !after && tagSide === 'after' && lastName) last.f = last.f.concat(fl); else pf = pf.concat(fl);
      continue;
    }
    if (mode === 's') {
      if (!after && nxt && isNum(nxt)) {
        if (t.toLowerCase() === teamName.toLowerCase()) { mode = 'p'; continue; }
        warn.push(tr('Another team block "{name}" was ignored', {name: t})); break;
      }
      staff.push(flipStaff(t)); continue;
    }
    if (!after && !players.length && pn === null && !teamName && nxt && isNum(nxt)) { teamName = t; continue; }
    if (!after && teamName && pn === null && t.toLowerCase() === teamName.toLowerCase() && nxt && isNum(nxt)) continue;
    const s = splitSuffix(t);
    players.push({name: s.name, n: pn || '', f: pf.concat(s.f)}); pn = null; pf = []; lastName = true; if (after) pend++;
  }
  /* repeated entries: same number and name anywhere, or the same name twice in a row (one copy may carry an abbreviation, one may lack the number) */
  const seen = new Map(), out = [], unk = new Set(); let removed = 0;
  for (const p of players) {
    p.f = normF(p.f, tags);
    const prev = out[out.length - 1], k = p.n + '|' + p.name.toLowerCase();
    let q = seen.get(k);
    if (!q && prev && base(prev.name) === base(p.name) && (!prev.n || !p.n || prev.n === p.n)) q = prev;
    if (q) {
      removed++; q.f = normF(q.f.concat(p.f), tags);
      if (!q.n) q.n = p.n;
      if (p.name.length < q.name.length) { const m = q.name.match(/\s+([A-ZÄÖÜ]{1,3})$/); if (m) unk.add(m[1]); q.name = p.name; }
      else { const m = p.name.match(/\s+([A-ZÄÖÜ]{1,3})$/); if (m && p.name !== q.name) unk.add(m[1]); }
      seen.set(q.n + '|' + q.name.toLowerCase(), q);
      continue;
    }
    seen.set(k, p); out.push(p);
  }
  const cn = {}, cm = {};
  out.forEach(p => { if (p.n) cn[p.n] = (cn[p.n] || 0) + 1; cm[p.name.toLowerCase()] = (cm[p.name.toLowerCase()] || 0) + 1; });
  const dn = Object.keys(cn).filter(k => cn[k] > 1), dm = out.filter(p => cm[p.name.toLowerCase()] > 1).map(p => p.name);
  if (dn.length) warn.push(tr('Duplicate numbers: {list}', {list: dn.join(', ')}));
  if (dm.length) warn.push(tr('Duplicate names: {list}', {list: [...new Set(dm)].join(', ')}));
  const nn = out.filter(p => !p.n).length; if (nn) warn.push(tr('{n} without number', {n: nn}));
  if (removed) warn.push(tr('{n} repeated entries removed', {n: removed}));
  if (orphan) warn.push(tr('{n} number(s) without a name ignored', {n: orphan}));
  if (unk.size) warn.push(tr('Unknown tag code(s) dropped from repeated names: {list} (add them to the sport under Settings to import them as tags)', {list: [...unk].join(', ')}));
  return {team: teamName, players: out, staff: [...new Set(staff)], warn};
}
