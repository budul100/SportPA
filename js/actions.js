'use strict';
/* ---------- actions ---------- */
/* Applies a change of player flags to all teams and games of one sport */
function mapFlags(spId, fn) {
  S.teams.filter(t => t.sport === spId).forEach(t => t.players.forEach(p => { p.f = fn(p.f); }));
  S.games.filter(g => g.sport === spId).forEach(g => ['home', 'away'].forEach(sd => g.roster[sd].forEach(e => { e.f = fn(e.f); })));
}
const findE = (g, side, id) => g.roster[side].find(e => e.id === id);
const planItem = (g, ph, id) => g.plan[ph].find(i => i.id === id);
/* every entry shows the event log for the announcement and hides the schedule */
function showLog() {
  S.ui.evp = true; S.ui.rb = false;
  save(); render();
  const log = $('#evp'); if (log) log.scrollIntoView({block: 'nearest', behavior: 'smooth'});
}
/* a tap in substitution mode: first the starting lineup, afterwards bench players wait and court players are marked to leave */
const lineupSize = (g, sp, side) => Math.min(sp.onCourt, g.roster[side].filter(e => e.on).length);
function tapSub(g, sp, side, id) {
  if (id === '?') return;
  const u = subOf(g, side), flip = list => list.includes(id) ? list.filter(x => x !== id) : list.concat(id);
  if (!u.set) { u.court = flip(u.court); u.set = u.court.length >= lineupSize(g, sp, side); return; }
  if (u.court.includes(id)) u.out = flip(u.out); else u.in = flip(u.in);
}
/* optional clock stop, separately for goals and penalties */
function stopOn(g, mode) { const o = liveSp(g); if ((mode === 'goal' && o.stopGoal) || (mode === 'pen' && o.stopPen)) g.clk = false; }
/* Cards not counting as foul (yellow, red, ...) are one-shot selections. Everything else is remembered to return to. */
/* cards that send someone off at once never stay selected, even if they count as foul */
const oneShot = sp => { const c = cardOf(sp, S.ui.card) || sp.cards[0] || {}; return S.ui.mode === 'pen' && (!c.foul || c.outAt === 1); };
function remember(sp) { if (!oneShot(sp)) S.ui.prev = {mode: S.ui.mode, card: S.ui.card}; }
function restore(sp) {
  const p = S.ui.prev;
  S.ui.mode = p && modesOf(sp).includes(p.mode) ? p.mode : baseMode(sp);
  S.ui.card = p && cardOf(sp, p.card) ? p.card : null;
}
/* player, coach, bench or unknown behind a tap */
function entryOf(g, side, id) {
  if (id === '?') return {n: '?', name: tr('Unknown')};
  const p = findE(g, side, id);
  return p ? {n: p.n, name: p.name} : {n: '', name: staffName(g, side, id), st: true};
}
const acts = {
  view(el) {
    dataMsg = ''; if (el.dataset.v === 'play' && S.ui.view !== 'play') { if (S.ui.phase === 'pre') S.ui.phase = 'brk'; S.ui.mode = baseMode(spOf(cur())); S.ui.gt = ''; S.ui.gcHide = false; S.ui.card = null; S.ui.prev = null; editId = null; }
    const wasCi = S.ui.view === 'checkin', is = wasCi && cur() ? ciIssues(cur()) : [];
    rowOrd = {}; assignId = null;
    S.ui.view = el.dataset.v; save(); render();
    /* leaving an incomplete check-in only warns, it never blocks */
    if (is.length && ['intro', 'play'].includes(el.dataset.v)) toast(tr('Check-in incomplete: {list}', {list: is.map(i => i.t).join(' · ')}));
  },
  /* teams */
  tsort(el) { S.ui.tsort = el.dataset.v === 'name' ? 'name' : 'num'; rowOrd = {}; save(); render(); },
  tsel(el) { S.ui.team = el.dataset.id; impMsg = ''; impName = ''; rowOrd = {}; save(); render(); },
  tdel(el) {
    /* a team that is part of a game stays until that game is deleted */
    if (S.games.some(g => g.home.tid === S.ui.team || g.away.tid === S.ui.team)) { toast(tr('Team is used in a game and cannot be deleted')); return; }
    if (!arm(el)) return; S.teams = S.teams.filter(t => t.id !== S.ui.team); S.ui.team = null; save(); render(); },
  tpadd() { team().players.push({id: uid(), name: '', n: '', f: [], ph: ''}); save(); render(); },
  tpdel(el) { if (!arm(el)) return; const t = team(); t.players = t.players.filter(p => p.id !== el.dataset.id); save(); render(); },
  tpflag(el) { const t = team(), p = t.players.find(x => x.id === el.dataset.id); p.f = toggleF(p.f, el.dataset.f, teamTags(t)); save(); render(); },
  timp(el) {
    const m = el.dataset.m;
    let t = team();
    const sportId = m === 'new' || !t ? S.ui.impSport : t.sport;
    const r = parseRoster($('#imp').value, sportById(sportId).tags);
    const empty = m === 'new' && !$('#imp').value.trim();
    const typed = m === 'new' && $('#impname') ? $('#impname').value.trim() : '';
    /* a new team needs a name: the typed one, otherwise the one found in the pasted table */
    if (m === 'new' && !typed && !r.team) { impName = ''; toast(tr('Please enter a team name')); if ($('#impname')) $('#impname').focus(); return; }
    if (!r.players.length && !empty) { impMsg = '<div class="warnbox">' + tr('No players recognised.') + '</div>'; render(); return; }
    const mk = p => ({id: uid(), name: p.name, n: p.n, f: p.f.slice(), ph: ''});
    let added = 0, upd = 0;
    if (m === 'new' || !t) { t = {id: uid(), sport: sportId, name: typed || r.team, staff: r.staff.join(', '), players: r.players.map(mk)}; S.teams.push(t); S.ui.team = t.id; impName = ''; }
    else if (m === 'replace') { t.players = r.players.map(mk); if (r.staff.length) t.staff = r.staff.join(', '); }
    else {
      /* same name and number: already there. Same name, existing player without number: the number is added to that player.
         Same name with another number: a second player. Same name without number while the name exists: nothing to add. */
      const tags = teamTags(t), same = (x, p) => x.name.toLowerCase() === p.name.toLowerCase();
      /* tags of an already existing player are merged in (counts as updated only if something changed) */
      const addF = (x, p) => { const f = normF(x.f.concat(p.f), tags), ch = f.length !== x.f.length; x.f = f; return ch; };
      r.players.forEach(p => {
        const ex = t.players.find(x => same(x, p) && x.n === p.n);
        if (ex) { if (addF(ex, p)) upd++; return; }
        const bare = p.n ? t.players.find(x => same(x, p) && !x.n) : null;
        if (bare) { bare.n = p.n; addF(bare, p); upd++; return; }
        const any = !p.n ? t.players.find(x => same(x, p)) : null;
        if (any) { if (addF(any, p)) upd++; return; }
        t.players.push(mk(p)); added++;
      });
    }
    impMsg = empty ? '' : '<div class="okbox">' + tr('{n} players imported', {n: m === 'append' ? added : r.players.length}) + (upd ? ', ' + tr('numbers or tags added to {n} existing players', {n: upd}) : '') + (r.staff.length ? ', ' + tr('coaches: {names}', {names: esc(r.staff.join(', '))}) : '') + '.</div>' + warnBox(r.warn);
    rowOrd = {};
    save(); render();
  },
  /* settings */
  'tag-add'(el) { const s = sportById(el.dataset.id); s.tags.push({code: '', label: '', c: s.tags.length % COLORS.length, top: false}); save(); render(); },
  'tag-del'(el) {
    if (!arm(el)) return;
    const s = sportById(el.dataset.id), c = s.tags.splice(+el.dataset.i, 1)[0].code;
    mapFlags(s.id, f => f.filter(x => x !== c)); save(); render();
  },
  'tag-col'(el) { const t = sportById(el.dataset.id).tags[+el.dataset.i]; t.c = (t.c + 1) % COLORS.length; save(); render(); },
  'tag-top'(el) { const t = sportById(el.dataset.id).tags[+el.dataset.i]; t.top = !t.top; save(); render(); },
  'sp-flag'(el) { const s = sportById(el.dataset.id), k = el.dataset.v; s[k] = !s[k]; save(); render(); },
  'sp-tagview'(el) { const v = sportById(el.dataset.id).tagViews, k = el.dataset.v; v[k] = !v[k]; save(); render(); },
  'sp-coach'(el) { const x = sportById(el.dataset.id); x.coachFirst = !x.coachFirst; save(); render(); },
  'sp-add'() { const n = normSport({id: 'sp-' + uid(), name: 'New sport', periods: 2, label: 'Half', score: 'Goal'}); S.sports.push(n); S.ui.setSport = n.id; save(); render(); },
  setsel(el) { S.ui.setSport = el.dataset.id; save(); render(); },
  'sp-to'(el) { const x = sportById(el.dataset.id); x.timeouts = !x.timeouts; save(); render(); },
  'sp-toper'(el) { const x = sportById(el.dataset.id); x.toPer = !x.toPer; save(); render(); },
  'sp-del'(el) { if (!arm(el)) return; if (S.sports.length < 2) { toast(tr('Keep at least one sport')); return; } const gone = sportById(el.dataset.id);
    S.games.filter(g => g.sport === gone.id).forEach(g => { g.sp.tags = clone(gone.tags); });
    S.sports = S.sports.filter(s => s !== gone);
    S.teams.filter(t => t.sport === gone.id).forEach(t => { t.sport = S.sports[0].id; });
    if (S.ui.impSport === gone.id) S.ui.impSport = S.sports[0].id;
    S.ui.setSport = S.sports[0].id;
    if (S.ui.draft.sport === gone.id) S.ui.draft.sport = S.sports[0].id;
    save(); render(); },
  'sp-brk'(el) { const x = S.sports.find(q => q.id === el.dataset.id); x.brkReset = x.brkReset === false; save(); render(); },
  'sp-gclk'(el) { const x = S.sports.find(q => q.id === el.dataset.id); x.gclk = GCLK_ORDER[(GCLK_ORDER.indexOf(x.gclk) + 1) % GCLK_ORDER.length]; save(); render(); },
  'sp-keep'(el) { const x = S.sports.find(q => q.id === el.dataset.id); x.keep = !x.keep; save(); render(); },
  'sp-set'(el) { const s = sportById(el.dataset.id); s.setScore = !s.setScore; save(); render(); },
  'sp-foulper'(el) { const s = sportById(el.dataset.id); s.foulPer = !s.foulPer; save(); render(); },
  'sp-subs'(el) { const s = sportById(el.dataset.id); s.subs = !s.subs; save(); render(); },
  'sp-scoring'(el) { const s = S.sports.find(x => x.id === el.dataset.id); s.scoring = !s.scoring; save(); render(); },
  'sp-prim'(el) { const s = S.sports.find(x => x.id === el.dataset.id); s.primary = el.dataset.v; save(); render(); },
  'card-add'(el) { const s = S.sports.find(x => x.id === el.dataset.id); s.cards.push({id: uid(), name: '', c: s.cards.length % CARD_COLORS.length, durs: [], outAt: 0, foul: false}); save(); render(); },
  'card-foul'(el) { const c = S.sports.find(x => x.id === el.dataset.id).cards.find(x => x.id === el.dataset.cid); c.foul = !c.foul; save(); render(); },
  'card-col'(el) { const c = S.sports.find(x => x.id === el.dataset.id).cards.find(x => x.id === el.dataset.cid); c.c = (c.c + 1) % CARD_COLORS.length; save(); render(); },
  'card-del'(el) { if (!arm(el)) return; const s = S.sports.find(x => x.id === el.dataset.id); s.cards = s.cards.filter(x => x.id !== el.dataset.cid); save(); render(); },
  'defs-reset'(el) {
    if (!arm(el)) return;
    const ids = new Set(DEF.sports.map(x => x.id)), mine = S.sports.filter(x => !ids.has(x.id));
    S.sports = clone(DEF.sports).map(normSport).concat(mine);
    if (!S.sports.find(x => x.id === S.ui.draft.sport)) S.ui.draft.sport = S.sports[0].id;
    if (!S.sports.find(x => x.id === S.ui.impSport)) S.ui.impSport = S.sports[0].id;
    save(); render(); toast(tr('Default sports restored'));
  },
  /* games */
  newgame() {
    const d = S.ui.draft, th = S.teams.find(t => t.id === d.home), ta = S.teams.find(t => t.id === d.away), sp = S.sports.find(s => s.id === d.sport) || S.sports[0];
    if (!th || !ta || th === ta) { toast(tr('Please choose two different teams')); return; }
    const mk = t => t.players.map(p => ({id: uid(), tp: p.id, name: p.name, n: p.n, f: p.f.slice(), ph: p.ph || '', on: false}));
    const src = S.games.find(x => x.id === d.from);
    const g = {id: uid(), sport: sp.id, sp: clone(sp), date: d.date, home: {tid: th.id, name: th.name, coaches: mkCoaches(th.staff)}, away: {tid: ta.id, name: ta.name, coaches: mkCoaches(ta.staff)},
      roster: {home: mk(th), away: mk(ta)}, ref: '', plan: mkPlan(sp.id, S), ann: {}, chk: {}, ev: [], tm: [], per: 1, clk: false};
    if (src) {
      PH.forEach(([k]) => { g.plan[k] = src.plan[k].map(i => ({id: uid(), t: i.t, d: i.d})); });
      g.ref = src.ref;
      /* same sport: keep what was adjusted on the source game (game clock, intro order, ...) */
      if (src.sport === sp.id) g.sp = clone(src.sp);
      d.from = '';
    }
    S.games.unshift(g); S.cur = g.id; S.ui.side = 'pre'; S.ui.view = 'plan'; save(); render();
  },
  gcopy(el) {
    const g = S.games.find(x => x.id === el.dataset.id), d = S.ui.draft;
    Object.assign(d, {from: g.id, sport: sportById(g.sport).id, home: '', away: '', date: today()});
    save(); render(); window.scrollTo({top: 0, behavior: 'smooth'});
  },
  gsel(el) { if (S.cur !== el.dataset.id) S.ui.side = 'pre'; S.cur = el.dataset.id; S.ui.view = 'plan'; save(); render(); },
  gdel(el) { if (!arm(el)) return; S.games = S.games.filter(g => g.id !== el.dataset.id); if (S.cur === el.dataset.id) S.cur = null; save(); render(); },
  /* plan */
  'p-add'(el) { cur().plan[el.dataset.ph].push({id: uid(), t: '', d: ''}); save(); render(); },
  'p-del'(el) { if (!arm(el)) return; const g = cur(); g.plan[el.dataset.ph] = g.plan[el.dataset.ph].filter(i => i.id !== el.dataset.id); save(); render(); },
  'p-up'(el) { const a = cur().plan[el.dataset.ph], i = a.findIndex(x => x.id === el.dataset.id); if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; save(); render(); } },
  'p-down'(el) { const a = cur().plan[el.dataset.ph], i = a.findIndex(x => x.id === el.dataset.id); if (i < a.length - 1) { [a[i + 1], a[i]] = [a[i], a[i + 1]]; save(); render(); } },
  'p-tpl'(el) { if (!arm(el, tr('Replace the template? Tap again'))) return; const g = cur(); S.templates[g.sport] = clone(g.plan); save(); toast(tr('Saved as template for {sport}', {sport: spOf(g).name})); },
  'p-qadd'() { const g = cur(), v = $('#qa').value.trim(); if (!v) return; g.plan[S.ui.phase].push({id: uid(), t: v, d: ''}); save(); render(); },
  phase(el) { S.ui.phase = el.dataset.p; save(); render(); },
  rchk(el) { const g = cur(), k = rKey(g, S.ui.phase, el.dataset.id); g.chk[k] = !g.chk[k]; save(); render(); },
  rreset() { const g = cur(), ph = S.ui.phase; g.plan[ph].forEach(i => { delete g.chk[rKey(g, ph, i.id)]; }); save(); render(); },
  rbtoggle() { S.ui.rb = !S.ui.rb; save(); render(); },
  dtab(el) { S.ui.dt = el.dataset.t; dataMsg = ''; save(); render(); },
  /* check-in */
  plside(el) { S.ui.pl = el.dataset.p; save(); render(); },
  ciside(el) { S.ui.ci = el.dataset.side; save(); render(); },
  'co-on'(el) { const c = cur()[el.dataset.side].coaches.find(x => x.id === el.dataset.id); c.on = !c.on; save(); render(); },
  'co-add'(el) { cur()[el.dataset.side].coaches.push({id: uid(), name: '', on: true}); save(); render(); },
  'co-del'(el) { if (!arm(el)) return; const g = cur(), sd = el.dataset.side; g[sd].coaches = g[sd].coaches.filter(c => c.id !== el.dataset.id); save(); render(); },
  'ci-all'(el) { const g = cur(), v = el.dataset.v === '1'; g.roster[el.dataset.side].forEach(e => { e.on = v; }); g[el.dataset.side].coaches.forEach(c => { c.on = v; }); save(); render(); },
  'ci-on'(el) { const e = findE(cur(), el.dataset.side, el.dataset.id); e.on = !e.on; save(); render(); },
  'ci-flag'(el) { const g = cur(), e = findE(g, el.dataset.side, el.dataset.id); e.f = toggleF(e.f, el.dataset.f, gameTags(g)); save(); render(); },
  'ci-del'(el) { if (!arm(el)) return; const g = cur(); g.roster[el.dataset.side] = g.roster[el.dataset.side].filter(e => e.id !== el.dataset.id); save(); render(); },
  'ci-add'(el) { cur().roster[el.dataset.side].push({id: uid(), tp: null, name: '', n: '', f: [], ph: '', on: true}); save(); render(); },
  'ci-sort'() { rowOrd = {}; render(); },
  'ci-save'(el) {
    const g = cur(), side = el.dataset.side, t = S.teams.find(x => x.id === g[side].tid); if (!t) return;
    g.roster[side].forEach(e => { const p = t.players.find(x => x.id === e.tp); if (p) { p.n = e.n; p.ph = e.ph; p.f = e.f.slice(); } });
    save(); toast(tr('Numbers saved to team'));
  },
  /* lineups */
  iside(el) { S.ui.side = el.dataset.side; save(); render(); },
  /* order of the intro blocks (and the Check-in tabs): position of the officials, home before or after away */
  refpos() { const sp = spOf(cur()), o = sp.introOrder, tm = o.filter(k => k !== 'ref'); const i = (o.indexOf('ref') + 1) % 3; tm.splice(i, 0, 'ref'); sp.introOrder = tm; save(); render(); },
  homefirst() { const sp = spOf(cur()), o = sp.introOrder, h = o.indexOf('home') < o.indexOf('away'), t = h ? ['away', 'home'] : ['home', 'away']; sp.introOrder = o.map(k => k === 'ref' ? k : t.shift()); save(); render(); },
  prio() { S.ui.prio = {first: 'last', last: 'off', off: 'first'}[S.ui.prio] || 'first'; rowOrd = {}; save(); render(); },
  ann(el) { const g = cur(); g.ann[el.dataset.id] = !g.ann[el.dataset.id]; save(); render(); },
  annreset() { cur().ann = {}; S.ui.side = 'pre'; save(); render(); },
  'ann-next'() {
    const g = cur(), order = ['pre', ...spOf(g).introOrder], names = {pre: tr('Pre-game'), ref: tr('Officials'), away: tr('Away team'), home: tr('Home team')};
    const open = sd => introIds(g, sd).find(x => !g.ann[x]);
    /* the section that is due according to the intro order */
    const players = sd => (sd === 'home' || sd === 'away') && g.roster[sd].some(e => g.ann[e.id]);
    /* from the first announced player on, earlier sections are never shown again */
    const floor = () => order.reduce((f, sd, i) => players(sd) ? i : f, 0);
    const due = () => order.slice(floor()).find(sd => open(sd));
    const started = sd => introIds(g, sd).some(x => g.ann[x]);
    const goGame = () => { S.ui.card = null; S.ui.prev = null; S.ui.view = 'play'; if (S.ui.phase === 'pre') S.ui.phase = 'brk'; S.ui.mode = baseMode(spOf(g)); S.ui.gt = ''; save(); render(); window.scrollTo(0, 0); toast(tr('Intro done: game on')); };
    const jump = sd => { S.ui.side = sd; save(); render(); window.scrollTo({top: 0, behavior: 'smooth'}); toast(tr('Next: {name}', {name: names[sd]})); };
    const advance = () => { const sd = due(); if (sd) jump(sd); else goGame(); };
    const side = S.ui.side, id = open(side);
    /* Stay on the shown tab only if it is due or already in progress, otherwise switch to the due one first */
    if (!id || order.indexOf(side) < floor() || (side !== due() && !started(side))) { advance(); return; }
    g.ann[id] = true; save(); render();
    if (!open(side)) { advance(); return; }
    const nx = document.querySelector('.intro:not(.done)');
    if (nx) window.scrollTo({top: Math.max(0, nx.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth'});
  },
  nextside() { S.ui.nextLeft = !S.ui.nextLeft; save(); render(); },
  coachfirst() { const sp = spOf(cur()); sp.coachFirst = !sp.coachFirst; save(); render(); },
  evtoggle() { S.ui.evp = !S.ui.evp; editId = null; save(); render(); },
  evedit(el) { editId = editId === el.dataset.id ? null : el.dataset.id; render(); },
  evrep(el) {
    const g = cur(), sp = spOf(g), e = g.ev.find(x => x.id === el.dataset.id); if (!e) return;
    const d = el.dataset, old = e.tm ? g.tm.find(t => t.id === e.tm) : null;
    if (old) g.tm = g.tm.filter(t => t !== old);
    /* a changed goal can reopen a set that was already decided */
    if ((e.t === 'goal' || d.t === 'goal') && e.p === g.per) g.over = false;
    ['k', 'v', 'c', 'cn', 'd', 'tm', 'ge', 'gp'].forEach(k => delete e[k]);
    e.t = d.t;
    if (d.t === 'goal') {
      if (d.k) e.k = d.k;
      if (+d.v) e.v = +d.v;
    } else {
      const c = cardOf(sp, d.c), dur = +d.d;
      Object.assign(e, {c: c.id, cn: c.name, d: dur});
      let t = null;
      if (dur && liveSp(g).timers) {
        /* an existing countdown keeps its progress; the event time stays, so a later start must not move it */
        const gone = old ? old.dur - old.rem : 0, rem = Math.max(0, dur * 1000 - gone), ent = entryOf(g, e.s, e.e);
        t = {id: uid(), side: e.s, label: (ent.n && e.e !== '?' ? '#' + ent.n + ' ' : '') + (e.e === '?' ? '?' : ent.st ? ent.name : lastName(ent.name)), cn: c.name, dur: dur * 1000, rem: rem, st: rem ? (old ? old.st : 'wait') : 'done', began: true};
        if (old && old.paused) t.paused = true;
        g.tm.push(t); e.tm = t.id;
      }
      /* without a clock direction the recorded time stays, but no end of the suspension is calculated */
      if (e.gt != null && sp.gclk !== 'off' && usesPenClock(liveSp(g), sp.cards)) penGT(sp, e, t, e.gt);
    }
    if (!g.tm.some(t => t.st === 'run')) g.clk = false;
    editId = null; save(); render();
    const why = d.t === 'pen' && outWhy(g, sp, e.e, e.st);
    toast(tr('Action replaced') + ': ' + who(g, e) + (why ? ' ' + tr('OUT') : ''));
  },
  /* game */
  /* tapping Goal or Penalty (also the selected one) is the moment of the whistle, so it can stop the clock at once */
  mode(el) { remember(spOf(cur())); if (el.dataset.m !== S.ui.mode) S.ui.gc = ''; S.ui.mode = el.dataset.m; S.ui.gcHide = false; stopOn(cur(), S.ui.mode); save(); render(); },
  /* closes the keypad only: penalty mode and game clock stay active, a half typed time is discarded */
  gchide() { S.ui.gc = ''; S.ui.gcHide = true; save(); render(); },
  pdur(el) { S.ui.pen = parseInt(el.dataset.d, 10); save(); render(); },
  pcard(el) { remember(spOf(cur())); S.ui.card = el.dataset.id; save(); render(); },
  gtype(el) { S.ui.gt = el.dataset.t; save(); render(); },
  per(el) { const g = cur(); g.over = false; g.per = Math.max(1, Math.min(99, g.per + parseInt(el.dataset.d, 10))); save(); render(); },
  clk() { const g = cur(); g.clk = !(g.clk && g.tm.some(t => t.st === 'run')); if (g.clk) startWaiting(g); lastTick = performance.now(); save(); render(); },
  'tm-start'() { const g = cur(); g.clk = true; startWaiting(g); lastTick = performance.now(); save(); render(); },
  to(el) {
    const g = cur(), sp = spOf(g), side = el.dataset.side;
    g.ev.push({id: uid(), ts: Date.now(), p: g.per, s: side, e: '', t: 'to'});
    const n = toCount(g, sp, side);
    toast(tr('Timeout') + ' ' + (side === 'home' ? tr('Home') : tr('Away')) + ': ' + g[side].name + ' (' + n + (sp.toLimit ? '/' + sp.toLimit : '') + ')' + (sp.toLimit && n > sp.toLimit ? ' ' + tr('over the limit') : ''), true);
    save(); render();
  },
  gclk() { const sp = spOf(cur()); sp.gclk = GCLK_ORDER[(GCLK_ORDER.indexOf(sp.gclk) + 1) % GCLK_ORDER.length]; S.ui.gc = ''; save(); render(); },
  kp(el) {
    const k = el.dataset.k, d = String(S.ui.gc || '');
    S.ui.gc = k === 'c' ? '' : k === 'x' ? d.slice(0, -1) : (d.length < 4 ? d + k : d); save(); render();
  },
  /* sets (or replaces) the game time of an existing penalty with the digits typed on the keypad */
  'tm-gt'(el) {
    const g = cur(), sp = spOf(g), t = g.tm.find(x => x.id === el.dataset.id), e = t && g.ev.find(x => x.tm === t.id); if (!e) return;
    const secs = gcParse(S.ui.gc);
    if (secs === '' || secs === null) {
      if (modesOf(sp).includes('pen')) S.ui.mode = 'pen';
      S.ui.gcHide = false;
      save(); render(); toast(secs === null ? tr('Invalid game time, type it again') : tr('Type the game time on the keypad, then tap again')); return;
    }
    penGT(sp, e, t, secs); S.ui.gc = ''; save(); render(); toast(tr('Game time') + ' ' + gtSum(sp, e));
  },
  pval(el) { S.ui.pv = +el.dataset.v; save(); render(); },
  tpoint(el) {
    const g = cur(), sp = spOf(g), side = el.dataset.side;
    if (g.over) return;
    g.ev.push({id: uid(), ts: Date.now(), p: g.per, s: side, e: '-', t: 'goal'});
    stopOn(g, 'goal');
    toast(sp.score + ' ' + g[side].name + ' (' + score(g, 'home') + ':' + score(g, 'away') + ')', true);
    showLog();
  },
  endset() {
    const g = cur(), sp = spOf(g), w = setWinner(g, sp); if (!w) return;
    /* the deciding set stays on screen, otherwise the next one starts */
    if (setsWon(g, w) + 1 > sp.periods / 2) g.over = true; else g.per++;
    save(); render();
    toast(tr('Sets') + ' ' + setsWon(g, 'home') + ' : ' + setsWon(g, 'away'));
  },
  subdo(el) {
    const g = cur(), side = el.dataset.side, u = subOf(g, side);
    if (!u.in.length && !u.out.length) return;
    const e = {id: uid(), ts: Date.now(), p: g.per, s: side, e: '-', t: 'sub', in: u.in, out: u.out};
    u.court = u.court.filter(id => !u.out.includes(id)).concat(u.in);
    u.in = []; u.out = [];
    g.ev.push(e);
    const other = subOf(g, side === 'home' ? 'away' : 'home');
    if (!other.in.length && !other.out.length) S.ui.mode = baseMode(spOf(g));
    toast(g[side].name + ': ' + subTxt(g, e), true);
    showLog();
  },
  sublineup(el) { if (!arm(el)) return; Object.assign(subOf(cur(), el.dataset.side), {court: [], set: false, in: [], out: [], since: Date.now()}); save(); render(); },
  assign(el) { assignId = assignId === el.dataset.id ? null : el.dataset.id; render(); },
  tap(el) {
    const g = cur(), sp = spOf(g), side = el.dataset.side, id = el.dataset.id, mode = S.ui.mode;
    const open = g.ev.find(x => x.id === assignId && x.e === '?');
    if (open) {
      /* only a player of the same side can take over the entry; other taps do nothing */
      if (side !== open.s || id === '?') return;
      const p = entryOf(g, side, id), num = p.n ? '#' + p.n + ' ' : '', t = g.tm.find(x => x.id === open.tm);
      if (p.st && open.t === 'goal') return;
      open.e = id; assignId = null;
      if (p.st) open.st = true;
      if (t) t.label = num + (p.st ? p.name : lastName(p.name));
      toast(tr('Assigned: {name}', {name: num + p.name}) + (outWhy(g, sp, id, p.st) ? ' ' + tr('OUT') : ''));
      save(); render(); return;
    }
    if (!mode) return;
    if (mode === 'sub') { tapSub(g, sp, side, id); save(); render(); return; }
    const ent = entryOf(g, side, id);
    const nm = (ent.n && id !== '?' ? '#' + ent.n + ' ' : '') + ent.name, sd = side === 'home' ? tr('Home') : tr('Away');
    if (mode === 'goal') {
      const k = sp.goalTypes.includes(S.ui.gt) ? S.ui.gt : '', e = {id: uid(), ts: Date.now(), p: g.per, s: side, e: id, t: 'goal'};
      if (k) e.k = k;
      if (sp.ptVals.length) e.v = S.ui.pv || defPts(sp);
      S.ui.pv = defPts(sp);
      let gx = '';
      if (liveSp(g).goalTime && S.ui.gc) {
        const gs = gcParse(S.ui.gc);
        if (gs === null) gx = ' · ' + tr('invalid game time, not recorded');
        else if (gs !== '') { e.gt = gs; gx = ' · @ ' + fmtG(gs); }
        S.ui.gc = '';
      }
      g.ev.push(e); S.ui.gt = '';
      toast(sp.score + (k ? ' · ' + k : '') + ' ' + sd + ': ' + nm + ' (' + score(g, 'home') + ':' + score(g, 'away') + ')' + gx, true);
    } else if (mode === 'pen') {
      const c = cardOf(sp, S.ui.card) || sp.cards[0], dur = c.durs.includes(S.ui.pen) ? S.ui.pen : (c.durs[0] || 0), tid = dur && liveSp(g).timers ? uid() : null;
      if (tid) g.tm.push({id: tid, side, label: id === '?' ? '?' : ent.st ? ent.name : (ent.n ? '#' + ent.n + ' ' : '') + lastName(ent.name), cn: c.name, dur: dur * 1000, rem: dur * 1000, st: 'wait'});
      const e = {id: uid(), ts: Date.now(), p: g.per, s: side, e: id, t: 'pen', c: c.id, cn: c.name, d: dur};
      if (tid) e.tm = tid;
      if (ent.st) e.st = true;
      g.ev.push(e);
      let gx = '';
      if (sp.gclk !== 'off' && usesPenClock(liveSp(g), sp.cards) && S.ui.gc) {
        const gs = gcParse(S.ui.gc);
        if (gs === null) gx = ' · ' + tr('invalid game time, not recorded');
        else if (gs !== '') { penGT(sp, e, tid && g.tm.find(x => x.id === tid), gs); gx = ' · ' + gtSum(sp, e); }
        S.ui.gc = '';
      }
      const fouls = c.foul && id !== '?' && !ent.st ? ' (' + foulCnt(g, sp, id) + '/' + sp.foulLimit + ')' : '';
      toast(c.name + (dur ? ' ' + fmtDur(dur) : '') + ' ' + sd + ': ' + nm + fouls + (outWhy(g, sp, id, ent.st) ? ' ' + tr('OUT') : '') + gx + (tid ? ' (' + tr('starts when play resumes') + ')' : ''), true);
    }
    if (mode === 'pen' && oneShot(sp)) restore(sp);
    else if (mode !== baseMode(sp) && !liveSp(g).keep) S.ui.mode = baseMode(sp);
    stopOn(g, mode);
    showLog();
  },
  undo() { const g = cur(); const e = g.ev.pop(); if (e && e.t === 'sub') revertSub(g, e); if (e && e.t === 'goal') g.over = false; if (e && e.tm) g.tm = g.tm.filter(t => t.id !== e.tm); if (!g.tm.length) g.clk = false; $('#toast').className = ''; save(); render(); },
  evdel(el) { if (!arm(el, tr('Sure?'))) return; const g = cur(); const e = g.ev.find(x => x.id === el.dataset.id); if (e && e.t === 'sub') revertSub(g, e); if (e && e.t === 'goal') g.over = false; if (e && e.tm) g.tm = g.tm.filter(t => t.id !== e.tm); g.ev = g.ev.filter(x => x.id !== el.dataset.id); if (!g.tm.length) g.clk = false; save(); render(); },
  tmx(el) { const g = cur(), t0 = g.tm.find(t => t.id === el.dataset.id); if (t0 && t0.st !== 'done' && !arm(el)) return; g.tm = g.tm.filter(t => t.id !== el.dataset.id); if (!g.tm.some(t => t.st === 'run')) g.clk = false; save(); render(); },
  /* data */
  exp() { const b = new Blob([JSON.stringify(S, null, 1)], {type: 'application/json'}); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'sportpa-backup-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); },
  async expcopy() { try { await navigator.clipboard.writeText(JSON.stringify(S)); toast(tr('Copied')); } catch (e) { toast(tr('Copy not possible')); } },
  impdata(el) { if (!arm(el)) return; importJson($('#impdata').value); },
  sample() {
    if (!DEF.sampleTeams.length) { toast(tr('No sample teams in defaults.json')); return; }
    /* Existing sample teams (same name) are reset in place, so repeated clicks never create duplicates and games keep their team link */
    let added = 0;
    DEF.sampleTeams.forEach(t => {
      const fresh = {name: t.name, sport: sportById(t.sport || DEF.defaultSport).id, staff: t.staff || '', players: t.players.map(p => ({id: uid(), name: p.name, n: p.n || '', f: toArr(p.f), ph: p.ph || ''}))};
      const ex = S.teams.find(x => x.name === t.name);
      if (ex) Object.assign(ex, fresh); else { S.teams.push(Object.assign({id: uid()}, fresh)); added++; }
    });
    save(); render(); toast(added ? tr('Sample teams added') : tr('Sample teams reset'));
  },
  async 'app-refresh'() {
    try {
      if ('serviceWorker' in navigator) await Promise.all((await navigator.serviceWorker.getRegistrations()).map(r => r.unregister()));
      if (window.caches) await Promise.all((await caches.keys()).map(k => caches.delete(k)));
    } catch (e) { /* reload anyway */ }
    location.reload();
  },
  wipe(el) { if (!arm(el)) return; S = blank(); save(); render(); }
};
function importJson(txt) {
  try {
    const o = JSON.parse(txt); if (!o || !Array.isArray(o.teams) || !Array.isArray(o.games)) throw new Error('format');
    const b = blank(); S = migrate(Object.assign(b, o, {ui: Object.assign(b.ui, o.ui || {})}));
    save(); dataMsg = '<div class="okbox">' + tr('Import successful.') + '</div>'; render(); setTimeout(() => { dataMsg = ''; if (S.ui.view === 'data') render(); }, 4000);
  } catch (e) { dataMsg = '<div class="warnbox">' + tr('Import failed: not a valid backup.') + '</div>'; render(); }
}

/* ---------- inputs ---------- */
const inps = {
  draft(el) { S.ui.draft[el.dataset.k] = el.value; },
  gsp(el) { spOf(cur()).perMin = Math.max(0, parseInt(el.value, 10) || 0); },
  tf(el) { team()[el.dataset.k] = el.value; },
  tp(el) { team().players.find(p => p.id === el.dataset.id)[el.dataset.k] = el.value; },
  'ci-f'(el) { findE(cur(), el.dataset.side, el.dataset.id)[el.dataset.k] = el.value; },
  g(el) { cur()[el.dataset.k] = el.value; },
  gc(el) { cur()[el.dataset.side].coaches.find(c => c.id === el.dataset.id).name = el.value; },
  pi(el) { planItem(cur(), el.dataset.ph, el.dataset.id)[el.dataset.k] = el.value; },
  tag(el) { sportById(el.dataset.id).tags[+el.dataset.i][el.dataset.k] = el.value.trim(); },
  tsport(el) { team().sport = el.value; },
  impsport(el) { S.ui.impSport = el.value; },
  sporder(el) { sportById(el.dataset.id).introOrder = el.value.split(','); },
  lang(el) { S.ui.lang = ['en', 'de'].includes(el.value) ? el.value : 'auto'; },
  gorder(el) { spOf(cur()).introOrder = el.value.split(','); },
  sp(el) {
    const s = S.sports.find(x => x.id === el.dataset.id), k = el.dataset.k, v = el.value;
    if (['periods', 'foulLimit', 'setPts', 'lastPts', 'onCourt'].includes(k)) s[k] = Math.max(1, parseInt(v, 10) || 1);
    else if (k === 'toLimit') s.toLimit = Math.max(0, parseInt(v, 10) || 0);
    else if (k === 'perMin') s.perMin = Math.max(0, parseInt(v, 10) || 0);
    else if (k === 'ptVals') s.ptVals = [...new Set(v.split(/[,\s]+/).map(x => parseInt(x, 10)).filter(x => x > 0))];
    else if (k === 'goalTypes') s.goalTypes = [...new Set(v.split(',').map(x => x.trim()).filter(Boolean))];
    else s[k] = v;
  },
  card(el) {
    const c = S.sports.find(x => x.id === el.dataset.id).cards.find(x => x.id === el.dataset.cid), k = el.dataset.k, v = el.value;
    if (k === 'durs') c.durs = [...new Set(v.split(/[,\s]+/).map(x => parseInt(x, 10)).filter(x => x > 0))];
    else if (k === 'outAt') c.outAt = Math.max(0, parseInt(v, 10) || 0);
    else c[k] = v;
  }
};
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el && acts[el.dataset.act]) acts[el.dataset.act](el, e); });
document.addEventListener('input', e => { const el = e.target, h = el.dataset && el.dataset.inp; if (el.dataset && el.dataset.auto) autosize(el); if (h && inps[h]) { inps[h](el); save(); } });
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'impfile' && el.files[0]) { el.files[0].text().then(importJson); return; }
  if (el.dataset && el.dataset.inp === 'draft') {
    inps.draft(el);
    let k = el.dataset.k;
    const src = k === 'from' ? S.games.find(x => x.id === el.value) : null;
    if (src) { S.ui.draft.sport = sportById(src.sport).id; k = 'sport'; }
    save(); if (k === 'from') render(); if (k === 'sport') { ['home', 'away'].forEach(k => { const t = S.teams.find(x => x.id === S.ui.draft[k]); if (!t || sportById(t.sport).id !== S.ui.draft.sport) S.ui.draft[k] = ''; }); save(); render(); } return; }
  if (el.dataset && el.dataset.inp === 'lang') { inps.lang(el); save(); render(); return; }
  if (el.dataset && ['tsport', 'impsport', 'gorder'].includes(el.dataset.inp)) {
    /* keep pasted but not yet imported text across the re-render */
    const txt = $('#imp') ? $('#imp').value : '', nm = $('#impname') ? $('#impname').value : '';
    inps[el.dataset.inp](el); save(); impName = nm; render();
    if (txt) $('#imp').value = txt;
    return;
  }
  if (el.dataset && el.dataset.inp === 'tag' && el.dataset.k === 'code') {
    const o = el.dataset.orig, n = el.value.trim();
    if (o && n && o !== n) {
      const sp = sportById(el.dataset.id);
      mapFlags(sp.id, f => normF(f.map(x => x === o ? n : x), sp.tags));
    }
    save(); render(); return;
  }
  if (el.dataset && el.dataset.ci) { ciRefresh(); return; }
  if (el.dataset && el.dataset.rr) render();
});

/* Updates warnings and duplicate marks after a number change without rebuilding the rows, so focus and order are kept */
function ciRefresh() {
  const g = cur(), tmp = document.createElement('div');
  tmp.innerHTML = nav() + viewCheckin();
  ['nav', '#ci-list', '#ci-msgs'].forEach(q => {
    const old = document.querySelector(q), neu = tmp.querySelector(q);
    if (old && neu && old.innerHTML !== neu.innerHTML) old.innerHTML = neu.innerHTML;
  });
  document.querySelectorAll('input[data-ci]').forEach(el => {
    const e = findE(g, el.dataset.side, el.dataset.id);
    el.classList.toggle('dup', !!e && e.on && dupSet(g.roster[el.dataset.side]).has(e.n));
  });
  updateNow();
}
