'use strict';
/* ---------- views ---------- */
/* All warnings share one box; the optional note goes below the list */
function warnBox(list, note) {
  if (!list.length && !note) return '';
  const items = list.length > 1 ? '<ul>' + list.map(w => '<li>' + esc(w) + '</li>').join('') + '</ul>' : list.length ? '⚠ ' + esc(list[0]) : '';
  return '<div class="warnbox">' + items + (note ? '<div class="small">' + note + '</div>' : '') + '</div>';
}
/* Roster rows (Check-in and Teams) keep their order while editing; it is rebuilt when a tab is opened or sorting is requested.
   New entries are appended at the end. */
let rowOrd = {};
function keptOrder(key, list, sorted) {
  if (!rowOrd[key]) rowOrd[key] = sorted(list).map(e => e.id);
  const pos = e => { const i = rowOrd[key].indexOf(e.id); return i < 0 ? 1e9 : i; };
  return [...list].sort((a, b) => pos(a) - pos(b));
}
function nav() {
  const v = S.ui.view, g = cur();
  const b = (k, t, ti) => '<button data-act="view" data-v="' + k + '"' + (ti ? ' title="' + ti + '" aria-label="' + ti + '"' : '') + ' class="' + (v === k ? 'on' : '') + '">' + t + '</button>';
  return '<nav><img class="brandimg" src="icons/icon-192.png" alt="SportPA" title="SportPA"><span class="ver verv">' + esc(appVer) + '</span>' + b('teams', tr('Teams')) + b('games', tr('Games')) + '<span class="sep"></span>' +
    (g ? b('plan', tr('Schedule')) + (ciIssues(g).length ? '<button data-act="view" data-v="checkin" class="warn ' + (v === 'checkin' ? 'on' : '') + '" title="' + tr('Check-in is incomplete') + '" aria-label="' + tr('Check-in is incomplete') + '">' + tr('Check-in') + ' ⚠</button>' : b('checkin', tr('Check-in'))) + b('intro', tr('Intro')) + b('play', tr('Game')) : '') +
    '<span class="sep"></span>' + b('settings', ico('gear'), tr('Settings')) + b('data', ico('disk'), tr('Data')) +
    (g && v === 'play' ? headScore(g) : '') +
    '<span class="navr">' + (g && v !== 'play' ? '<span class="mute small">' + esc(g.home.name) + ' vs ' + esc(g.away.name) + '</span>' : '') + '<b id="now" class="now"></b></span></nav>';
}
function headScore(g) {
  const sp = spOf(g), name = side => '<span class="hn" style="color:var(--' + side + ')">' + esc(g[side].name) + '</span>';
  return '<span class="hsc">' + name('home') + '<span class="hsm"><b class="sn">' + (sp.scoring ? score(g, 'home') + ' : ' + score(g, 'away') : tr('vs')) + '</b>' +
    (sp.setScore && sp.scoring ? '<span class="mute">' + tr('Sets') + ' ' + setsWon(g, 'home') + ' : ' + setsWon(g, 'away') + '</span>' : '') + '</span>' + name('away') + '</span>';
}
/* scorers of one team, most points first, as "#7 Name (2, Ace)" */
function scorerList(g, side) {
  const sp = spOf(g), m = {};
  g.ev.filter(e => e.t === 'goal' && e.s === side && e.e !== '-').forEach(e => { const o = m[e.e] || (m[e.e] = {n: 0, k: {}}); o.n += ptsOf(e); if (e.k) o.k[e.k] = (o.k[e.k] || 0) + 1; });
  const key = id => { if (id === '?') return 1e10; const e = g.roster[side].find(x => x.id === id); return e ? numOf(e) : 1e9; };
  /* with point values a single point is shown too, "(1)" differs from a basket worth 2 */
  const det = o => { const p = []; if (o.n > 1 || sp.ptVals.length) p.push(o.n); Object.keys(o.k).forEach(k => p.push((o.k[k] > 1 ? o.k[k] + ' ' : '') + k)); return p.length ? ' (' + p.join(', ') + ')' : ''; };
  return Object.keys(m).sort((x, y) => (m[y].n - m[x].n) || (key(x) - key(y))).map(id => shortWho(g, side, id) + det(m[id]));
}
/* Post-game: final score, set results and scorers to read out */
function resultBlock(g, sp) {
  if (!sp.scoring) return '';
  let head = score(g, 'home') + ' : ' + score(g, 'away'), sets = '';
  if (sp.setScore) {
    head = setsWon(g, 'home') + ' : ' + setsWon(g, 'away');
    const list = [];
    for (let p = 1; p <= g.per; p++) if (score(g, 'home', p) || score(g, 'away', p)) list.push(score(g, 'home', p) + ':' + score(g, 'away', p));
    sets = list.length ? '<div class="small">' + tr('Sets') + ': ' + list.join(', ') + '</div>' : '';
  }
  const team = side => '<div class="rteam"><b style="color:var(--' + side + ')">' + esc(g[side].name) + '</b>' + (scorerList(g, side).map(x => '<div>' + esc(x) + '</div>').join('') || '<div class="mute">–</div>') + '</div>';
  return '<div class="result"><div class="rsc">' + tr('Result') + ' ' + head + '</div>' + sets + '<div class="mute small">' + tr('Scorers') + '</div>' + team('home') + team('away') + '</div>';
}

function viewGames() {
  const d = S.ui.draft;
  /* teams of the selected sport first, all others stay selectable */
  const opts = (list, sel) => list.map(t => '<option value="' + t.id + '"' + (t.id === sel ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('');
  /* only the teams of the chosen sport */
  const own = S.teams.filter(t => sportById(t.sport).id === d.sport).sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true, sensitivity: 'base'}));
  const opt = sel => '<option value="">' + tr('Choose team') + '</option>' + opts(own, sel);
  const src = S.games.find(g => g.id === d.from);
  const from = S.games.length ? '<label style="margin-top:0">' + tr('Copy contents from') + '</label><select data-inp="draft" data-k="from"><option value="">' + tr('Nothing (new schedule)') + '</option>' +
    S.games.map(g => '<option value="' + g.id + '"' + (g.id === d.from ? ' selected' : '') + '>' + esc(g.date + ' · ' + g.home.name + ' vs ' + g.away.name) + '</option>').join('') + '</select>' +
    (src ? '<div class="mute small" style="margin-top:4px">' + tr('Schedule, officials and game settings are copied. Choose the new teams.') + '</div>' : '') : '';
  const list = S.games.map(g => '<div class="card row"><div class="grow"><b>' + esc(g.home.name) + ' vs ' + esc(g.away.name) + '</b><span class="sppill">' + esc(spOf(g).name) + '</span><div class="mute small">' + esc(g.date) + (spOf(g).scoring ? ' · ' + (spOf(g).setScore ? setsWon(g, 'home') + ':' + setsWon(g, 'away') : score(g, 'home') + ':' + score(g, 'away')) : '') + '</div></div>' +
    '<button data-act="gcopy" data-id="' + g.id + '" title="' + tr('Copy game') + '" aria-label="' + tr('Copy game') + '">' + ico('copy') + '</button>' +
    '<button class="pri" data-act="gsel" data-id="' + g.id + '" title="' + tr('Open game') + '" aria-label="' + tr('Open game') + '">' + ico('play') + '</button><button class="danger" data-act="gdel" data-id="' + g.id + '" title="' + tr('Delete game') + '" aria-label="' + tr('Delete game') + '">' + ico('x') + '</button></div>').join('') || '<div class="mute">' + tr('No games yet.') + '</div>';
  return '<h2>' + tr('Games') + '</h2><div class="grid2"><div><div class="card"><h3>' + tr('New game') + '</h3>' + from +
    '<label>' + tr('Sport') + '</label><select data-inp="draft" data-k="sport">' + S.sports.map(s => '<option value="' + esc(s.id) + '"' + (d.sport === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select>' +
    '<label>' + tr('Home') + '</label><select data-inp="draft" data-k="home">' + opt(d.home) + '</select>' +
    '<label>' + tr('Away') + '</label><select data-inp="draft" data-k="away">' + opt(d.away) + '</select>' +
    '<label>' + tr('Date') + '</label><input type="date" value="' + esc(d.date) + '" data-inp="draft" data-k="date">' +
    '<div style="margin-top:10px"><button class="pri" data-act="newgame">' + tr('Create game') + '</button></div>' +
    (S.teams.length < 2 ? '<div class="warnbox">' + tr('Create two teams first (Teams tab), or load sample teams under Data.') + '</div>' : '') +
    '</div></div><div>' + list + '</div></div>';
}

let impMsg = '', impName = '';
const sportOpts = sel => S.sports.map(s => '<option value="' + esc(s.id) + '"' + (sel === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('');
/* Roster order in the Teams tab (display only): by number (default, numberless last) or by last name */
function sortedPl(list) {
  const nm = (a, b) => lastName(a.name).localeCompare(lastName(b.name)) || a.name.localeCompare(b.name);
  return [...list].sort(S.ui.tsort === 'name' ? nm : (a, b) => (numOf(a) - numOf(b)) || nm(a, b));
}
function viewTeams() {
  const t = team();
  /* grouped by sport (in the order of the sports in Settings), alphabetical within a sport */
  const tbtn = x => '<button class="team ' + (t && t.id === x.id ? 'on' : '') + '" data-act="tsel" data-id="' + x.id + '">' + esc(x.name) + ' <span class="mute small">(' + x.players.length + ')</span></button>';
  const byName = (a, b) => a.name.localeCompare(b.name, undefined, {numeric: true, sensitivity: 'base'});
  const list = S.sports.map(sp => ({sp, L: S.teams.filter(x => sportById(x.sport).id === sp.id).sort(byName)})).filter(o => o.L.length)
    .map(o => '<div class="grp">' + esc(o.sp.name) + '</div>' + o.L.map(tbtn).join('')).join('');
  let ed = '';
  if (t) {
    const byName = S.ui.tsort === 'name', tags = teamTags(t);
    const rows = keptOrder(t.id, t.players, sortedPl).map(p => '<div class="pl"><input inputmode="numeric" placeholder="' + tr('No.') + '" value="' + esc(p.n) + '" data-inp="tp" data-k="n" data-id="' + p.id + '">' +
      '<span class="fl">' + tags.map(g => tagBtn(tags, g.code, p.f.includes(g.code), 'data-act="tpflag" data-f="' + esc(g.code) + '" data-id="' + p.id + '"')).join('') + '</span>' +
      '<input placeholder="' + tr('Name') + '" value="' + esc(p.name) + '" data-inp="tp" data-k="name" data-id="' + p.id + '">' +
      '<input placeholder="' + tr('Say as') + '" value="' + esc(p.ph || '') + '" data-inp="tp" data-k="ph" data-id="' + p.id + '">' +
      '<button data-act="tpdel" data-id="' + p.id + '">×</button></div>').join('');
    ed = '<div class="card"><label>' + tr('Team name') + '</label><div class="row" style="flex-wrap:nowrap"><input value="' + esc(t.name) + '" data-inp="tf" data-k="name">' +
      '<button class="danger" data-act="tdel" title="' + tr('Delete team') + '" aria-label="' + tr('Delete team') + '">' + ico('trash') + '</button></div>' +
      '<label>' + tr('Sport (defines the player tags)') + '</label><select data-inp="tsport">' + sportOpts(sportById(t.sport).id) + '</select>' +
      '<label>' + tr('Coaches / staff') + '</label><input value="' + esc(t.staff || '') + '" data-inp="tf" data-k="staff">' +
      '<div class="row" style="margin-top:12px;margin-bottom:6px;justify-content:space-between"><h3 style="margin:0">' + tr('Roster ({n})', {n: t.players.length}) + '</h3><span class="row"><span class="mute small">' + tr('Sort') + '</span>' +
      '<button class="' + (byName ? '' : 'on') + '" data-act="tsort" data-v="num">' + tr('Number') + '</button><button class="' + (byName ? 'on' : '') + '" data-act="tsort" data-v="name">' + tr('Last name') + '</button></span></div>' + rows +
      '<div class="row" style="margin-top:8px"><button data-act="tpadd">' + tr('+ Player') + '</button></div></div>';
  }
  /* "New team" and the import into an existing team are separate cards, so the sport choice only shows up for new teams */
  const imp = '<div class="card"><h3>' + (t ? tr('Import roster') : tr('New team')) + '</h3>' +
    (t ? '' : '<label style="margin-top:0">' + tr('Team name') + '</label><input id="impname" placeholder="' + tr('e.g. HC Example 1') + '" value="' + esc(impName) + '"><label>' + tr('Sport (defines the player tags)') + '</label><select data-inp="impsport">' + sportOpts(S.ui.impSport) + '</select>') +
    '<div class="mute small" style="margin-top:8px">' + tr('Copy a table from Word or a web page and paste it here. Number, tags, name and coaches are recognised.') + (t ? '' : ' ' + tr('Leave empty to start with an empty team.')) + '</div>' +
    '<textarea id="imp" placeholder="' + tr('Number, tags, name ...') + '" style="min-height:120px;margin-top:8px"></textarea>' +
    '<div class="row" style="margin-top:8px">' + (t ? '<button data-act="timp" data-m="append">' + tr('Append to roster') + '</button><button data-act="timp" data-m="replace">' + tr('Replace roster') + '</button>' : '<button class="pri" data-act="timp" data-m="new">' + tr('Create team') + '</button>') + '</div>' + impMsg + '</div>';
  const add = '<button class="team ' + (t ? '' : 'on') + '" data-act="tsel" data-id="">' + tr('New team …') + '</button>';
  return '<h2>' + tr('Teams') + '</h2><div class="grid2" style="grid-template-columns:260px 1fr"><div>' + add + list + '</div><div>' + ed + imp + '</div></div>';
}

const orderTxt = o => o.map(k => tr(INTRO_NAMES[k])).join(' → ');
const orderOpts = sel => INTRO_ORDERS.map(o => '<option value="' + o.join() + '"' + (o.join() === sel.join() ? ' selected' : '') + '>' + orderTxt(o) + '</option>').join('');
function sportCard(s) {
  const id = esc(s.id), inp = k => 'data-inp="sp" data-id="' + id + '" data-k="' + k + '"';
  const tog = (act, on, txt, v) => '<button class="' + (on ? 'on' : '') + '" data-act="' + act + '" data-id="' + id + '"' + (v ? ' data-v="' + v + '"' : '') + '>' + txt + '</button>';
  const base = baseMode(s), lc = inText(s.label);
  const sec = (h, body) => '<div class="card"><h3>' + h + '</h3>' + body + '</div>';
  /* building blocks: labelled field (optional hint below), field grid, on/off line with its dependent fields */
  const hint = t => t ? '<div class="mute small hint">' + t + '</div>' : '';
  const fld = (label, control, h) => '<div><label>' + label + '</label>' + control + hint(h) + '</div>';
  const grid = (...f) => '<div class="fields">' + f.join('') + '</div>';
  const txt = (k, v) => '<input value="' + esc(v) + '" ' + inp(k) + '>';
  const num = (k, v, min) => '<input type="number" min="' + min + '" value="' + v + '" ' + inp(k) + '>';
  const opt = (label, act, on, h, body, v) => '<div class="opt"><div class="row opth"><div class="grow"><b>' + label + '</b>' + hint(h) + '</div>' +
    tog(act, on, on ? tr('On') : tr('Off'), v) + '</div>' + (on && body ? body : '') + '</div>';
  const cards = s.cards.map(c => '<div class="cgrid"><input placeholder="' + tr('Name') + '" value="' + esc(c.name) + '" data-inp="card" data-id="' + id + '" data-cid="' + esc(c.id) + '" data-k="name">' +
    '<button data-act="card-col" data-id="' + id + '" data-cid="' + esc(c.id) + '" style="background:' + cardCol(c) + '" title="' + tr('Colour') + '" aria-label="' + tr('Colour') + '"></button>' +
    '<input placeholder="' + tr('e.g. 300, 600') + '" value="' + esc(c.durs.join(', ')) + '" data-inp="card" data-id="' + id + '" data-cid="' + esc(c.id) + '" data-k="durs">' +
    '<input type="number" min="0" title="' + tr('Out at') + '" value="' + c.outAt + '" data-inp="card" data-id="' + id + '" data-cid="' + esc(c.id) + '" data-k="outAt">' +
    '<button class="' + (c.foul ? 'on' : '') + '" data-act="card-foul" data-id="' + id + '" data-cid="' + esc(c.id) + '" title="' + tr('Counts as foul') + '" aria-label="' + tr('Counts as foul') + '">' + tr('Foul') + '</button>' +
    '<button class="danger" data-act="card-del" data-id="' + id + '" data-cid="' + esc(c.id) + '" title="' + tr('Delete card') + '" aria-label="' + tr('Delete card') + '">' + ico('x') + '</button></div>').join('');
  const tags = s.tags.map((t, i) => '<div class="row" style="margin-bottom:6px;flex-wrap:nowrap"><input style="width:72px" value="' + esc(t.code) + '" data-orig="' + esc(t.code) + '" data-inp="tag" data-id="' + id + '" data-i="' + i + '" data-k="code" placeholder="' + tr('Code') + '">' +
    '<input class="grow" style="width:auto" value="' + esc(t.label) + '" data-inp="tag" data-id="' + id + '" data-i="' + i + '" data-k="label" placeholder="' + tr('Label') + '">' +
    '<button data-act="tag-col" data-id="' + id + '" data-i="' + i + '" style="background:' + COLORS[t.c % COLORS.length] + ';min-width:44px" title="' + tr('Colour') + '" aria-label="' + tr('Colour') + '"></button>' +
    '<button class="' + (t.top ? 'on' : '') + '" data-act="tag-top" data-id="' + id + '" data-i="' + i + '">' + tr('Priority') + '</button>' +
    '<button class="danger" data-act="tag-del" data-id="' + id + '" data-i="' + i + '" title="' + tr('Delete tag') + '" aria-label="' + tr('Delete tag') + '">' + ico('x') + '</button></div>').join('');
  const flow = grid(
      fld(tr('Period name'), txt('label', s.label), tr('Half, Quarter, Set, Inning ...')),
      fld(tr('Number of periods'), num('periods', s.periods, 1)),
      fld(tr('Minutes per period'), num('perMin', s.perMin, 0), tr('0 = unknown')),
      fld(tr('Overtime label'), txt('otLabel', s.otLabel), tr('OT gives OT1, OT2 ...'))) +
    (usesPenClock(s, s.cards) ? '<div class="opt"><div class="row opth"><div class="grow"><b>' + tr('Scoreboard time') + '</b>' + hint(tr('Recorded with a penalty to show when it ends. Direction can be changed per game.')) + '</div>' +
    tog('sp-gclk', s.gclk !== 'off', tr(GCLK_TXT[s.gclk])) + '</div></div>' : '') +
    (usesPenClock(s, s.cards) ?
      opt(tr('Stop clock on goal'), 'sp-flag', s.stopGoal, tr('Stops all penalty countdowns when a goal is entered'), '', 'stopGoal') +
      opt(tr('Stop clock on penalty'), 'sp-flag', s.stopPen, tr('Stops all penalty countdowns when a penalty is entered'), '', 'stopPen') : '');
  const scoring = opt(tr('Record scoring'), 'sp-scoring', s.scoring, '',
    grid(fld(tr('Name'), txt('score', s.score), tr('Goal, Point, Run ...')),
      fld(tr('Special types'), txt('goalTypes', s.goalTypes.join(', ')), tr('Comma separated, empty = regular only')),
      fld(tr('Point values'), txt('ptVals', s.ptVals.join(', ')), tr('e.g. 1, 2, 3; empty = 1')))) +
    (s.scoring ? opt(tr('Record game time of goals'), 'sp-flag', s.goalTime, tr('Keypad for the scoreboard time in goal mode'), '', 'goalTime') : '') +
    (s.scoring ? opt(tr('Score in sets'), 'sp-set', s.setScore, tr('Every period is a set with its own score'),
      grid(fld(tr('Points to win a set'), num('setPts', s.setPts, 1)), fld(tr('Points to win the last set'), num('lastPts', s.lastPts, 1)))) : '');
  const penalties = (s.cards.length ? '<div class="cgrid mute small"><span>' + tr('Name') + '</span><span></span><span>' + tr('Suspension (s)') + '</span><span>' + tr('Out at') + '</span><span></span><span></span></div>' : '') + cards +
    '<button data-act="card-add" data-id="' + id + '">' + tr('+ Card') + '</button>' +
    (s.cards.length ? hint(tr('Several suspensions comma separated, empty = none. Out at: 0 = never, 1 = red card, 2 = second card ...')) : '') +
    (s.cards.some(c => c.foul) ? grid(fld(tr('Foul limit'), num('foulLimit', s.foulLimit, 1), tr('Cards marked as Foul count together'))) : '') +
    (s.cards.some(c => c.foul) ? opt(tr('Team fouls per {p}', {p: esc(lc)}), 'sp-foulper', s.foulPer, tr('Shows the fouls of the current {p}, the game total in brackets. Overtime counts with the last one.', {p: esc(lc)})) : '') +
    (s.cards.some(c => c.durs.length) ? opt(tr('Penalty timers'), 'sp-flag', s.timers, tr('Countdown for every suspension in the Game tab'), '', 'timers') : '') +
    (s.cards.length ? opt(tr('Cards for coaches'), 'sp-flag', s.coachCards, tr('Coaches and staff can be tapped by name in penalty mode'), '', 'coachCards') +
      opt(tr('Cards for the bench'), 'sp-flag', s.benchCards, tr('One tile for the bench in penalty mode'), '', 'benchCards') +
      ((s.coachCards || s.benchCards) && s.cards.some(c => c.foul) ? opt(tr('Count coach and bench fouls as team fouls'), 'sp-flag', s.benchTeam, tr('FIBA basketball does not count them'), '', 'benchTeam') : '') : '');

  const team = opt(tr('Timeouts'), 'sp-to', s.timeouts, '',
      grid(fld(tr('Allowed per team'), num('toLimit', s.toLimit, 0), tr('0 = no limit')),
        fld(tr('Counting'), tog('sp-toper', s.toPer, s.toPer ? tr('Counted per {p}', {p: esc(lc)}) : tr('Counted per game'))))) +
    opt(tr('Substitutions'), 'sp-subs', s.subs, tr('Track who is on court and who is waiting'),
      grid(fld(tr('Players on court'), num('onCourt', s.onCourt, 1))));
  const handling = (s.scoring && s.cards.length ? fld(tr('Primary record type'), '<div class="row">' +
      tog('sp-prim', base === 'goal', esc(s.score), 'score') + tog('sp-prim', base === 'pen', penLabel(s), 'pen') + '</div>', tr('The Game tab starts in it')) : '') +
    opt(tr('Keep the selected mode'), 'sp-keep', s.keep, tr('Otherwise it returns to the primary record type after each entry. Cards not marked as Foul always return to the previous selection.')) +
    opt(tr('Reset the Breaks checklist'), 'sp-brk', s.brkReset !== false, tr('For every {p}, otherwise the checks stay until you reset them', {p: esc(lc)}));
  return '<div class="card"><div class="row"><input class="grow" style="width:auto;font-size:18px;font-weight:700" value="' + esc(s.name) + '" ' + inp('name') + '><button class="danger" data-act="sp-del" data-id="' + id + '" title="' + tr('Delete sport') + '" aria-label="' + tr('Delete sport') + '">' + ico('x') + '</button></div></div>' +
    sec(tr('Match structure'), flow) + sec(tr('Scoring'), scoring) + sec(tr('Penalties'), penalties) + sec(tr('Team'), team) + sec(tr('Operation'), handling) +
    sec(tr('Intro'),
      '<div class="mute small" style="margin-bottom:8px">' + tr('Order after Pre-game and position of the coaches within a team. Both can be changed per game in the Intro tab.') + '</div><div class="row">' +
      '<select style="width:auto" data-inp="sporder" data-id="' + id + '">' + orderOpts(s.introOrder) + '</select>' + tog('sp-coach', s.coachFirst, s.coachFirst ? tr('Coaches: before players') : tr('Coaches: after players')) + '</div>') +
    sec(tr('Player tags'),
      '<div class="mute small" style="margin-bottom:8px">' + tr('Short codes shown next to a player, also recognised by the roster import. Priority tags are listed first in lineups.') + '</div>' +
      '<div class="row" style="margin-bottom:10px"><span class="mute small">' + tr('Show tags in') + '</span>' +
      [['checkin', 'Check-in'], ['intro', 'Intro'], ['play', 'Game']].map(([k, n]) => tog('sp-tagview', s.tagViews[k], tr(n), k)).join('') + '</div>' + tags +
      '<button data-act="tag-add" data-id="' + id + '">' + tr('+ Tag') + '</button>');
}
function viewSettings() {
  const cur = sportById(S.ui.setSport);
  const list = S.sports.map(x => '<button class="team ' + (x.id === cur.id ? 'on' : '') + '" data-act="setsel" data-id="' + esc(x.id) + '">' + esc(x.name) + '</button>').join('');
  return '<h2>' + tr('Settings') + '</h2><div class="grid2 setgrid"><div>' + list + '<button class="team" data-act="sp-add">' + tr('+ Sport') + '</button></div><div>' +
    '<div class="mute small" style="margin-bottom:10px">' + tr('Changes apply to new games. Existing games keep the settings they were created with, except for player tags and the operating options (tag visibility, clock stop, goal times, penalty timers, coach cards, keeping the mode), which always follow the sport.') + '</div>' + sportCard(cur) + '</div></div>';
}

/* Completeness check for the check-in. Only a warning, it never blocks anything (things may be missing on purpose). */
function ciIssues(g) {
  const out = [];
  if (!refs(g).length) out.push({k: 'ref', t: tr('No officials entered')});
  ['away', 'home'].forEach(sd => {
    const L = g.roster[sd], on = L.filter(e => e.on), nm = g[sd].name;
    if (!g[sd].coaches.some(c => c.on && c.name.trim())) out.push({k: sd, t: tr('No coaches checked in')});
    if (!on.length) { out.push({k: sd, t: tr('Nobody checked in for {name}', {name: nm})}); return; }
    const nn = on.filter(e => !String(e.n).trim()).length, dups = dupSet(L);
    if (nn) out.push({k: sd, t: tr('{n} checked in without number', {n: nn})});
    if (dups.size) out.push({k: sd, t: tr('Duplicate number {list}', {list: [...dups].join(', ')})});
  });
  return out;
}
function ciSide(g, side) {
  const L = g.roster[side], tags = gameTags(g), dups = dupSet(L), on = L.filter(e => e.on).length, C = g[side].coaches, sp = spOf(g);
  /* same order as in the Intro tab when the tab is opened (priority tags, number), coaches before or after the players as set for the game */
  const rows = keptOrder(g.id + side, L, x => ordered(x, tags)).map(e => '<div class="ci ' + (e.on ? '' : 'off') + '"><button class="chk ' + (e.on ? 'on' : '') + '" data-act="ci-on" data-side="' + side + '" data-id="' + e.id + '">' + (e.on ? '✓' : '') + '</button>' +
    '<input class="' + (e.on && dups.has(e.n) ? 'dup' : '') + '" inputmode="numeric" placeholder="' + tr('No.') + '" value="' + esc(e.n) + '" data-inp="ci-f" data-ci="1" data-k="n" data-side="' + side + '" data-id="' + e.id + '">' +
    '<span class="fl">' + (liveSp(g).tagViews.checkin ? tags : []).map(t => tagBtn(tags, t.code, e.f.includes(t.code), 'data-act="ci-flag" data-f="' + esc(t.code) + '" data-side="' + side + '" data-id="' + e.id + '"')).join('') + '</span>' +
    '<input placeholder="' + tr('Name') + '" value="' + esc(e.name) + '" data-inp="ci-f" data-k="name" data-side="' + side + '" data-id="' + e.id + '">' +
    '<input placeholder="' + tr('Say as') + '" value="' + esc(e.ph || '') + '" data-inp="ci-f" data-k="ph" data-side="' + side + '" data-id="' + e.id + '">' +
    '<button data-act="ci-del" data-side="' + side + '" data-id="' + e.id + '">×</button></div>').join('');
  const cn = C.filter(c => c.on).length;
  const crow = c => '<div class="cc ' + (c.on ? '' : 'off') + '"><button class="chk ' + (c.on ? 'on' : '') + '" data-act="co-on" data-side="' + side + '" data-id="' + c.id + '">' + (c.on ? '✓' : '') + '</button>' +
    '<input placeholder="' + tr('Name') + '" value="' + esc(c.name) + '" data-inp="gc" data-side="' + side + '" data-id="' + c.id + '"><button data-act="co-del" data-side="' + side + '" data-id="' + c.id + '">×</button></div>';
  const coachBlock = '<h3 style="margin:14px 0 6px">' + tr('Coaches / staff') + ' <span class="mute small">' + tr('{on} of {n} present', {on: cn, n: C.length}) + '</span></h3>' + C.map(crow).join('') +
    '<div class="row" style="margin-top:8px"><button data-act="co-add" data-side="' + side + '">' + tr('+ Coach') + '</button></div>';
  const players = '<div style="margin-top:8px">' + rows + '</div><div class="row" style="margin-top:8px"><button data-act="ci-add" data-side="' + side + '">' + tr('+ Player') + '</button><button data-act="ci-save" data-side="' + side + '">' + tr('Save numbers to team') + '</button><button data-act="ci-sort">' + tr('Sort by number') + '</button></div>';
  return '<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h3 style="color:var(--' + side + ');margin:0">' + (side === 'home' ? tr('Home') : tr('Away')) + ': ' + esc(g[side].name) + ' <span class="mute small">' + tr('{on} of {n} present', {on: on, n: L.length}) + '</span></h3>' +
    (L.length || C.length ? '<button data-act="ci-all" data-side="' + side + '" data-v="' + (on + cn < L.length + C.length ? '1' : '0') + '">' + (on + cn < L.length + C.length ? tr('Activate all') : tr('Deactivate all')) + '</button>' : '') + '</div>' +
    (sp.coachFirst ? coachBlock + players : players + coachBlock) + '</div>';
}
function viewCheckin() {
  const g = cur(), issues = ciIssues(g);
  /* a game opened for the first time starts with whatever comes first in its order, afterwards the selection is kept */
  if (S.ui.ciGame !== g.id) { S.ui.ciGame = g.id; S.ui.ci = spOf(g).introOrder[0]; }
  const side = ['ref', 'away', 'home'].includes(S.ui.ci) ? S.ui.ci : spOf(g).introOrder[0];
  const bad = k => issues.some(i => i.k === k);
  const item = (k, label, sub) => '<button class="team ' + (side === k ? 'on' : '') + (bad(k) ? ' warn' : '') + '" data-act="ciside" data-side="' + k + '">' + (bad(k) ? '<span class="wi">⚠</span>' : '') + label + ' <span class="mute small">' + sub + '</span></button>';
  const cnt = sd => g.roster[sd].filter(e => e.on).length + '/' + g.roster[sd].length;
  const sp = spOf(g), items = {ref: item('ref', tr('Officials'), '(' + refs(g).length + ')'), away: item('away', tr('Away') + ': ' + esc(g.away.name), '(' + cnt('away') + ')'), home: item('home', tr('Home') + ': ' + esc(g.home.name), '(' + cnt('home') + ')')};
  /* one place for the order that applies to Check-in and Intro */
  const list = sp.introOrder.map(k => items[k]).join('') + '<div class="card" style="margin-top:12px"><h3>' + tr('Order') + '</h3><div class="mute small" style="margin-bottom:8px">' + tr('Applies to Check-in and Intro.') + '</div>' +
    '<div class="row"><button data-act="refpos">' + tr(['Officials first', 'Officials in the middle', 'Officials last'][sp.introOrder.indexOf('ref')]) + '</button>' +
    '<button data-act="homefirst">' + tr(sp.introOrder.indexOf('home') < sp.introOrder.indexOf('away') ? 'Home first' : 'Away first') + '</button></div>' +
    '<div class="row" style="margin-top:8px"><button class="' + (S.ui.prio !== 'off' ? 'on' : '') + '" data-act="prio">' + tr(S.ui.prio === 'last' ? 'Priority tags last' : S.ui.prio === 'off' ? 'Priority tags off' : 'Priority tags first') + '</button><button class="' + (sp.coachFirst ? 'on' : '') + '" data-act="coachfirst">' + tr('Coaches first') + '</button></div></div>';
  const body = side === 'ref'
    ? '<div class="card"><label style="margin-top:0">' + tr('Officials / referees (comma separated)') + '</label><input value="' + esc(g.ref) + '" data-inp="g" data-k="ref" data-rr="1"></div>'
    : ciSide(g, side);
  const other = issues.filter(i => i.k !== side).length;
  const notes = (other ? [tr(other > 1 ? '{n} more hints on the other tabs.' : '{n} more hint on the other tabs.', {n: other})] : []).concat(issues.length ? [tr('This is only a hint, you can continue anyway.')] : []);
  const msgs = warnBox(issues.filter(i => i.k === side).map(i => i.t), notes.join(' '));
  return '<h2>' + tr('Check-in') + '</h2><div class="grid2" style="grid-template-columns:260px 1fr"><div id="ci-list">' + list + '</div><div><div id="ci-msgs">' + msgs + '</div>' + body + '</div></div>';
}

function viewPlan() {
  const g = cur(), ph = PH.some(x => x[0] === S.ui.pl) ? S.ui.pl : 'pre';
  const sec = ([k, n]) => '<div class="card"><h3>' + tr(n) + '</h3>' + g.plan[k].map((it, i) => '<div class="pi"><div class="row"><input class="grow" style="width:auto" placeholder="' + tr('Title') + '" value="' + esc(it.t) + '" data-inp="pi" data-ph="' + k + '" data-id="' + it.id + '" data-k="t">' +
    '<button data-act="p-up" data-ph="' + k + '" data-id="' + it.id + '"' + (i === 0 ? ' disabled' : '') + '>↑</button><button data-act="p-down" data-ph="' + k + '" data-id="' + it.id + '"' + (i === g.plan[k].length - 1 ? ' disabled' : '') + '>↓</button>' +
    '<button class="danger" data-act="p-del" data-ph="' + k + '" data-id="' + it.id + '">×</button></div>' +
    '<textarea placeholder="' + tr('Details: sponsor text, standings, notes ...') + '" data-auto="1" data-inp="pi" data-ph="' + k + '" data-id="' + it.id + '" data-k="d">' + esc(it.d) + '</textarea></div>').join('') +
    '<button data-act="p-add" data-ph="' + k + '" style="margin-top:8px">' + tr('+ Add item') + '</button></div>';
  return '<h2>' + tr('Schedule') + '</h2><div class="mute small" style="margin-bottom:10px">' + tr('Your script for this game. Items and their details show up as a checklist: Pre-game in the Intro tab, Breaks and Post-game in the Game tab.') + ' ' + (spOf(g).brkReset !== false ? tr('Breaks are checked off separately for every {p}.', {p: esc(inText(spOf(g).label))}) : tr('Breaks checks carry over between periods; reset them in the Game tab.')) + '</div>' +
    '<div class="grid2" style="grid-template-columns:260px 1fr"><div>' + PH.map(([k, n]) => '<button class="team ' + (ph === k ? 'on' : '') + '" data-act="plside" data-p="' + k + '">' + tr(n) + ' <span class="mute small">(' + g.plan[k].length + ')</span></button>').join('') +
    '</div><div>' + sec(PH.find(x => x[0] === ph)) +
    '<div class="card"><button data-act="p-tpl">' + tr('Save as template for {sport}', {sport: esc(spOf(g).name)}) + '</button><div class="mute small" style="margin-top:6px">' + tr('New {sport} games start with this schedule (all three parts).', {sport: esc(spOf(g).name)}) + '</div></div></div></div>';
}

const staffList = (g, side) => g[side].coaches.filter(c => c.on && c.name.trim());
function preItems(g) { return [{id: 'match', t: g.home.name + ' vs ' + g.away.name, d: ''}].concat(g.plan.pre); }
function introIds(g, side) {
  if (side === 'pre') return preItems(g).map(i => 'pre:' + i.id);
  if (side === 'ref') return refs(g).map((_, i) => 'ref:' + i);
  const co = staffList(g, side).map(c => 'coach:' + side + ':' + c.id), pl = ordered(g.roster[side].filter(e => e.on), gameTags(g)).map(e => e.id);
  return spOf(g).coachFirst ? co.concat(pl) : pl.concat(co);
}
function viewIntro() {
  const g = cur(), side = S.ui.side;
  const sp = spOf(g), tab = (k, t) => '<button class="' + (side === k ? 'on' : '') + '" data-act="iside" data-side="' + k + '">' + t + '</button>';
  const tabName = {ref: tr('Officials'), away: tr('Away') + ': ' + esc(g.away.name), home: tr('Home') + ': ' + esc(g.home.name)};
  const tabs = '<div class="row" style="margin-bottom:10px">' + tab('pre', tr('Pre-game')) + sp.introOrder.map(k => tab(k, tabName[k])).join('') + '<span class="grow"></span>' +
    '<button data-act="nextside" title="' + tr('Position of the Announce next button') + '" aria-label="' + tr('Position of the Announce next button') + '">' + tr('Button: ') + (S.ui.nextLeft ? tr('left') : tr('right')) + '</button>' +
    '<button data-act="annreset" title="' + tr('Reset checks') + '" aria-label="' + tr('Reset checks') + '">' + ico('reset') + '</button></div>';
  if (side === 'pre') {
    return tabs + preItems(g).map(i => '<button class="intro ' + (g.ann['pre:' + i.id] ? 'done' : '') + '" data-act="ann" data-id="pre:' + i.id + '"><span><span class="nm">' + esc(i.t || tr('(untitled)')) + '</span>' + (i.d ? '<div class="dt">' + esc(i.d) + '</div>' : '') + '</span></button>').join('') +
      '<div class="row"><button data-act="view" data-v="plan" title="' + tr('Edit schedule') + '" aria-label="' + tr('Edit schedule') + '">' + ico('edit') + '</button></div>';
  }
  if (side === 'ref') {
    const R = refs(g);
    return tabs + (R.map((n, i) => '<button class="intro ' + (g.ann['ref:' + i] ? 'done' : '') + '" data-act="ann" data-id="ref:' + i + '"><span class="nm">' + esc(n) + '</span></button>').join('') ||
      '<div class="mute">' + tr('No officials entered yet (Check-in tab).') + '</div>');
  }
  const tags = gameTags(g), L = ordered(g.roster[side].filter(e => e.on), tags);
  /* tags come first, right before the number ("captain with the 11"); the tag column has a fixed width so the numbers line up */
  const introF = e => liveSp(g).tagViews.intro ? shownF(tags, e.f) : [];
  const tw = Math.max(0, ...L.map(e => introF(e).length)), tgs = html => tw ? '<span class="tgs" style="min-width:' + (tw * 50 + (tw - 1) * 6) + 'px">' + html + '</span>' : '';
  const coaches = staffList(g, side).map(c => '<button class="intro ' + (g.ann['coach:' + side + ':' + c.id] ? 'done' : '') + '" data-act="ann" data-id="coach:' + side + ':' + c.id + '">' + tgs('') + '<span class="n staff">' + tr('Coaches and staff') + '</span><span class="nm">' + esc(c.name) + '</span></button>').join('');
  const rows = L.map(e => '<button class="intro ' + (g.ann[e.id] ? 'done' : '') + '" data-act="ann" data-id="' + e.id + '">' + tgs(introF(e).map(c => badge(tags, c)).join('')) + '<span class="n">' + esc(e.n || '–') + '</span><span><span class="nm">' + esc(e.name) + '</span>' +
    (e.ph ? '<div class="ph">' + esc(e.ph) + '</div>' : '') + '</span></button>').join('') || '<div class="mute">' + tr('No players marked as present.') + '</div>';
  return tabs + (sp.coachFirst ? coaches + rows : rows + coaches);
}

/* points of one team; sports with set scoring count the current set only (or the given one) */
const ptsOf = e => e.v || 1;
function score(g, side, per) {
  const sets = spOf(g).setScore, p = per || g.per;
  return g.ev.reduce((n, e) => e.t === 'goal' && e.s === side && (!sets || e.p === p) ? n + ptsOf(e) : n, 0);
}
/* finished sets won by a team; g.over marks that the current set has decided the match */
function setsWon(g, side) {
  const other = side === 'home' ? 'away' : 'home';
  let n = 0;
  for (let p = 1; p <= (g.over ? g.per : g.per - 1); p++) if (score(g, side, p) > score(g, other, p)) n++;
  return n;
}
/* the side that has reached the target of the current set with two points ahead, '' if none */
function setWinner(g, sp) {
  if (!sp.setScore || !sp.scoring || g.over) return '';
  const h = score(g, 'home'), a = score(g, 'away');
  return Math.max(h, a) >= (g.per >= sp.periods ? sp.lastPts : sp.setPts) && Math.abs(h - a) >= 2 ? (h > a ? 'home' : 'away') : '';
}
const cnt = (g, id, t) => g.ev.filter(e => e.t === t && e.e === id).length;
/* entries without a player ('?') are counted per side */
const unkCnt = (g, side, t) => g.ev.filter(e => e.t === t && e.s === side && e.e === '?').length;
let assignId = null; /* event that waits for its player */
function who(g, ev) {
  if (ev.t === 'to' || ev.e === '-') return g[ev.s].name;
  if (ev.e === '?') return tr('Unknown');
  if (ev.st) return staffName(g, ev.s, ev.e);
  const e = g.roster[ev.s].find(x => x.id === ev.e);
  return e ? ((e.n ? '#' + e.n + ' ' : '') + e.name) : '?';
}
/* coaches and the bench can receive cards too (optional per sport) */
function staffName(g, side, id) {
  if (id === 'bench') return tr('Bench');
  const c = g[side].coaches.find(x => x.id === id);
  return c ? c.name : '?';
}
function shortWho(g, side, id) {
  if (id === '?') return '?';
  const e = g.roster[side].find(x => x.id === id);
  return e ? ((e.n ? '#' + e.n + ' ' : '') + lastName(e.name)) : '?';
}
function tmClass(t) { if (t.st === 'done') return 'done'; if (t.st === 'wait') return 'wait'; const g = cur(); return (g && g.clk && t.rem <= Math.min(10000, t.dur * 0.25)) ? 'warn' : ''; }
function gtLine(t) {
  const g = cur(), sp = g && spOf(g); if (!sp) return '';
  if (t.gs != null) return '<div class="gt"' + (sp.gclk !== 'off' ? ' data-act="tm-gt" data-id="' + t.id + '"' : '') + '>' + fmtG(t.gs) + ' → <b>' + esc(t.gp != null ? gEndTxt(sp, t.gq, t.ge, t.gp) : '') + '</b></div>';
  return sp.gclk !== 'off' && t.st !== 'done' ? '<div class="gt"><button data-act="tm-gt" data-id="' + t.id + '" style="min-height:32px;padding:0 8px">⏱ ' + tr('Game time') + '</button></div>' : '';
}
function tmLabel(t) {
  return '<b>' + (t.side === 'home' ? 'H' : 'A') + ' ' + esc(t.label) + '</b>' + (t.cn ? ' <span class="small mute">' + esc(t.cn) + '</span>' : '') + gtLine(t) +
    (t.st === 'done' ? '<div class="small" style="color:#ffd0d2;font-weight:700">' + tr('Announce return!') + '</div>' : t.st === 'wait' ? '<div class="small" style="color:var(--acc);font-weight:700">' + (t.paused ? tr('Paused at end of period, restart manually') : tr('Waiting for restart')) + '</div>' : '');
}
function tmBtns(t) {
  return '<button data-act="tmx" data-id="' + t.id + '">' + (t.st === 'done' ? tr('OK') : '×') + '</button>';
}
/* one common button starts or stops all countdowns; a second Start appears if penalties wait while others run */
function clkHtml(g) {
  if (g.tm.every(t => t.st === 'done')) return '';
  if (!(g.clk && g.tm.some(t => t.st === 'run'))) return '<button class="clk stop" data-act="clk">▶ ' + tr('Start (play stopped)') + '</button>';
  return (g.tm.some(t => t.st === 'wait') ? '<button class="pri gostart" data-act="tm-start">▶ ' + tr('Start waiting penalties') + '</button>' : '') +
    '<button class="clk run" data-act="clk">❚❚ ' + tr('Pause (play running)') + '</button>';
}
function timersHtml(g) {
  return g.tm.map(t => '<div class="tm ' + tmClass(t) + '" data-tid="' + t.id + '"><div>' + tmLabel(t) + '</div><div class="tt">' + fmtT(t.rem) + '</div><div class="row tmb" style="flex-wrap:nowrap">' + tmBtns(t) + '</div></div>').join('') || '<div class="mute small">' + tr('No active penalties') + '</div>';
}
/* card pills of a coach or the bench */
function staffPills(g, sp, side, id) {
  return sp.cards.map(c => {
    const n = g.ev.filter(x => x.t === 'pen' && x.s === side && x.e === id && x.c === c.id).length;
    return n ? '<span class="pill" style="background:' + cardCol(c) + '33;color:' + cardCol(c) + '">' + esc(c.name) + ' ' + n + '</span>' : '';
  }).join('');
}
function staffCard(g, sp, side, id, role, name) {
  const why = outWhy(g, sp, id, true);
  return '<button class="pc staff ' + side + (why ? ' out' : '') + '" data-act="tap" data-side="' + side + '" data-id="' + id + '"><span class="nm"><span class="role">' + role + '</span>' + esc(name) +
    '<span class="bd">' + staffPills(g, sp, side, id) + (why ? '<span class="pill p-p">' + tr('OUT') + '</span>' : '') + '</span></span></button>';
}
function staffCards(g, sp, side) {
  if (S.ui.mode !== 'pen') return '';
  const live = liveSp(g);
  return (live.coachCards ? staffList(g, side).map(c => staffCard(g, sp, side, c.id, tr('Coaches and staff'), c.name)).join('') : '') +
    (live.benchCards ? staffCard(g, sp, side, 'bench', '', tr('Bench')) : '');
}
function pcard(g, side, e, sp) {
  const tags = gameTags(g);
  const goals = g.ev.reduce((n, x) => x.t === 'goal' && x.e === e.id ? n + ptsOf(x) : n, 0), fouls = foulCnt(g, sp, e.id), why = outWhy(g, sp, e.id);
  const foulOut = hasFouls(sp) && fouls >= sp.foulLimit, fw = fouls > 0 && fouls === sp.foulLimit - 1;
  /* cards counting as foul are already part of the foul total, so they get no pill of their own */
  const cp = sp.cards.filter(c => !c.foul).map(c => { const n = cardCnt(g, e.id, c.id); return n ? '<span class="pill" style="background:' + cardCol(c) + '33;color:' + cardCol(c) + '">' + esc(c.name) + ' ' + n + '</span>' : ''; }).join('');
  const legacy = g.ev.filter(x => x.t === 'pen' && x.e === e.id && !cardOf(sp, x.c)).length;
  const u = sp.subs ? subOf(g, side) : null, on = u && u.court.includes(e.id), waits = u && u.in.includes(e.id), leaves = u && u.out.includes(e.id);
  /* who just came in or left gets a dashed frame until anything else is recorded */
  const chg = u && justSubbed(g, side, u.since), moved = !chg ? '' : chg.in.includes(e.id) ? ' came' : chg.out.includes(e.id) ? ' went' : '';
  const court = !u ? '' : (on ? ' court' : u.set && !waits ? ' bench' : '') + moved + (waits ? ' waits' : '');
  const subPill = waits ? '<span class="pill p-in">▲ ' + tr('waiting') + '</span>' : leaves ? '<span class="pill p-out">▼ ' + tr('leaving') + '</span>' : '';
  return '<button class="pc ' + side + (why ? ' out' : fw ? ' fw' : '') + court + '" data-act="tap" data-side="' + side + '" data-id="' + e.id + '"><span class="n">' + esc(e.n || '–') + '</span><span class="nm">' + esc(e.name) +
    '<span class="bd">' + (liveSp(g).tagViews.play ? shownF(tags, e.f) : []).map(c => badge(tags, c) + ' ').join('') +
    subPill + (goals ? '<span class="pill p-g">' + (sp.ptVals.length ? tr('Pts') : esc(sp.score)) + ' ' + goals + '</span>' : '') + (fouls ? '<span class="pill p-f">' + tr('Foul') + ' ' + fouls + (foulOut ? ' ' + tr('OUT') : '') + '</span>' : '') + cp +
    (legacy ? '<span class="pill p-p">' + tr('Pen') + ' ' + legacy + '</span>' : '') + (why && !foulOut ? '<span class="pill p-p">' + tr('OUT') + '</span>' : '') + '</span></span></button>';
}
/* Per event: running score after a goal, running foul count of the player, running card count of the player */
function toCount(g, sp, side, upTo) {
  const L = upTo ? g.ev.slice(0, g.ev.indexOf(upTo) + 1) : g.ev;
  return L.filter(e => e.t === 'to' && e.s === side && (!sp.toPer || e.p === (upTo ? upTo.p : g.per))).length;
}
function evInfo(g, sp) {
  const run = {}; const fc = {}, pc = {}, gc = {}, tc = {}, m = {}, L = (sp.score || 'G').charAt(0).toUpperCase();
  g.ev.forEach(e => {
    if (e.t === 'goal') {
      const r = run[sp.setScore ? e.p : 0] || (run[sp.setScore ? e.p : 0] = {home: 0, away: 0}), k = e.s + '|' + e.e;
      r[e.s] += ptsOf(e); gc[k] = (gc[k] || 0) + ptsOf(e);
      m[e.id] = r.home + ':' + r.away + (e.e === '-' ? '' : ' | ' + gc[k] + (sp.ptVals.length ? 'P' : L));
    }
    else if (e.t === 'to') { const k = e.s + (sp.toPer ? '|' + e.p : ''); tc[k] = (tc[k] || 0) + 1; m[e.id] = tc[k]; }
    else if (e.t === 'pen') { const k = e.s + '|' + e.e + '|' + (e.c || ''); pc[k] = (pc[k] || 0) + 1; m[e.id] = pc[k];
      if (isFoul(sp, e)) { const f = e.s + '|' + e.e; fc[f] = (fc[f] || 0) + 1; m['f:' + e.id] = fc[f]; } }
  });
  return m;
}
/* "In: #7, #11 / Out: #4" for the announcement */
function subTxt(g, e) {
  const list = ids => ids.map(id => shortWho(g, e.s, id)).join(', ');
  return [e.in.length ? tr('In') + ': ' + list(e.in) : '', e.out.length ? tr('Out') + ': ' + list(e.out) : ''].filter(Boolean).join(' / ');
}
/* this team's latest substitution, while nothing but substitutions was recorded since
   (both teams changing in the same stoppage count as one action) */
function justSubbed(g, side, since) {
  for (let i = g.ev.length - 1; i >= 0 && g.ev[i].t === 'sub'; i--) {
    const x = g.ev[i];
    if (x.s === side) return x.ts > (since || 0) ? x : null;
  }
  return null;
}
/* Event text: what happened plus the detail in brackets (score, foul number, card) */
function evText(sp, e, n, fouls) {
  if (e.t === 'goal') return esc(sp.score) + (sp.ptVals.length ? ' +' + ptsOf(e) : '') + (e.k ? ' · ' + esc(e.k) : '') + (e.gt != null ? ' @ ' + fmtG(e.gt) : '') + ' (' + n + ')';
  if (e.t === 'sub') return tr('Substitution') + ' (' + esc(subTxt(cur(), e)) + ')';
  if (e.t === 'to') return tr('Timeout') + ' (' + n + (sp.toLimit ? '/' + sp.toLimit : '') + ')';
  const c = cardOf(sp, e.c), bits = [];
  if ((c || e.cn) && !foulOnly(sp)) bits.push(esc(c ? c.name : e.cn));
  if (e.d) bits.push(fmtDur(e.d));
  if (fouls) bits.push((foulOnly(sp) ? '' : tr('Foul') + ' ') + fouls + (e.e === '?' || e.st ? '' : '/' + sp.foulLimit));
  if (e.gt != null) bits.push(esc(gtSum(sp, e)));
  if (e.e !== '?' && e.e !== 'bench' && ((c && c.outAt > 0 && n >= c.outAt) || (!e.st && fouls >= sp.foulLimit))) bits.push(tr('OUT'));
  return penLabel(sp) + (bits.length ? ' (' + bits.join(', ') + ')' : '');
}
const rKey = (g, ph, id) => ph + (ph === 'brk' && spOf(g).brkReset !== false ? g.per : '') + '|' + id;
function rbPanel(g) {
  const ph = S.ui.phase === 'post' ? 'post' : 'brk', items = g.plan[ph], sp = spOf(g);
  const done = items.filter(i => g.chk[rKey(g, ph, i.id)]).length;
  return '<div class="card"><div class="tabs">' + PH.filter(p => p[0] !== 'pre').map(p => '<button class="' + (ph === p[0] ? 'on' : '') + '" data-act="phase" data-p="' + p[0] + '">' + tr(p[1]) + '</button>').join('') +
    '<button data-act="rreset" style="flex:none;width:44px" title="' + tr('Reset checks') + '" aria-label="' + tr('Reset checks') + '">' + ico('reset') + '</button></div>' +
    '<div class="mute small" style="margin-bottom:8px">' + tr('{done} of {n} announced', {done: done, n: items.length}) + (ph === 'brk' ? ' · ' + tr('after {p}', {p: esc(g.per <= sp.periods ? inText(sp.label) + ' ' + g.per : sp.otLabel + (g.per - sp.periods))}) : '') + '</div>' +
    (ph === 'post' ? resultBlock(g, sp) : '') +
    items.map(i => { const d = g.chk[rKey(g, ph, i.id)]; return '<div class="ritem ' + (d ? 'done' : '') + '" data-act="rchk" data-id="' + i.id + '"><span class="badge">' + (d ? '✓' : '') + '</span><div><div class="rt">' + esc(i.t || tr('(untitled)')) + '</div>' + (i.d ? '<div class="rd">' + esc(i.d) + '</div>' : '') + '</div></div>'; }).join('') +
    '<div class="row" style="margin-top:8px"><input id="qa" class="grow" style="width:auto" placeholder="' + tr('Add item ...') + '"><button data-act="p-qadd" title="' + tr('Add item') + '" aria-label="' + tr('Add item') + '">' + ico('plus') + '</button></div></div>';
}
/* Game time entry as a card in the left column: display plus a 3x4 numeric keypad */
function clockRow(sp) {
  const g = cur(), pen = S.ui.mode === 'pen' && sp.gclk !== 'off' && usesPenClock(liveSp(g), sp.cards), goal = S.ui.mode === 'goal' && liveSp(g).goalTime;
  if (!(pen || goal) || S.ui.gcHide) return '';
  const d = String(S.ui.gc || '').replace(/\D/g, '').slice(-4), bad = d && gcParse(d) === null;
  const shown = d ? parseInt(d.slice(0, -2) || '0', 10) + ':' + d.slice(-2).padStart(2, '0') : '–:––';
  const key = (k, t, ti) => '<button class="kp" data-act="kp" data-k="' + k + '"' + (ti ? ' title="' + ti + '" aria-label="' + ti + '"' : '') + '>' + t + '</button>';
  const kp = '123456789'.split('').map(k => key(k, k)).join('') + key('x', '⌫', tr('Delete digit')) + key('0', '0') + key('c', 'C', tr('Clear'));
  return '<div class="card"><div class="row" style="flex-wrap:nowrap"><span class="mute small grow">' + tr('Game time (scoreboard)') + '</span><b class="gcv' + (d ? '' : ' mute') + '" style="font-size:30px' + (bad ? ';color:var(--bad)' : '') + '">' + shown + '</b><button data-act="gchide" title="' + tr('Hide keypad') + '" aria-label="' + tr('Hide keypad') + '">' + ico('x') + '</button></div>' +
    (bad ? '<div class="small" style="color:var(--bad)">' + tr('Seconds must be below 60') + '</div>' : '') +
    '<div class="kpad">' + kp + '</div>' +
    /* the period length is only needed to carry a suspension over into the next period */
    (pen ? '<div class="row" style="margin-top:8px"><span class="mute small">' + tr('Period') + '</span><input type="number" inputmode="numeric" min="0" style="width:72px" value="' + (sp.perMin || '') + '" placeholder="0" data-inp="gsp"><span class="mute small">' + tr('min') + '</span></div>' : '') + '</div>';
}
/* id of the event whose type is being replaced */
let editId = null;
/* all action types an event can be changed to; player and time stay as they are */
function replacePanel(g, sp, e) {
  const btn = (attrs, label, on, col) => '<button class="' + (on ? 'on' : '') + '"' + (col && !on ? ' style="border-color:' + col + ';color:' + col + '"' : '') + ' data-act="evrep" data-id="' + e.id + '" ' + attrs + '>' + label + '</button>';
  /* goals only for players: coaches and the bench cannot score */
  const goals = !sp.scoring || e.st ? '' : [''].concat(sp.goalTypes).map(k => (sp.ptVals.length ? sp.ptVals : [0]).map(v =>
    btn('data-t="goal" data-k="' + esc(k) + '" data-v="' + v + '"', esc(sp.score) + (v ? ' +' + v : '') + (k ? ' · ' + esc(k) : ''), e.t === 'goal' && (e.k || '') === k && (!v || ptsOf(e) === v))).join('')).join('');
  const cards = sp.cards.map(c => (c.durs.length ? c.durs : [0]).map(d =>
    btn('data-t="pen" data-c="' + esc(c.id) + '" data-d="' + d + '"', esc(c.name) + (c.durs.length > 1 ? ' ' + fmtDur(d) : ''), e.t === 'pen' && e.c === c.id && (e.d || 0) === d, cardCol(c))).join('')).join('');
  return '<div class="evrep">' + goals + cards + '</div>';
}
function viewPlay() {
  const g = cur(), sp = spOf(g);
  if (!modesOf(sp).includes(S.ui.mode)) S.ui.mode = baseMode(sp);
  if (S.ui.mode === 'pen') {
    if (!cardOf(sp, S.ui.card)) S.ui.card = sp.cards[0].id;
    const c = cardOf(sp, S.ui.card); if (!c.durs.includes(S.ui.pen)) S.ui.pen = c.durs[0] || null;
  }
  if (S.ui.gt && !sp.goalTypes.includes(S.ui.gt)) S.ui.gt = '';
  if (!sp.ptVals.includes(S.ui.pv)) S.ui.pv = defPts(sp);
  const mb = (k, t) => '<button class="' + (S.ui.mode === k ? 'on' : '') + '" data-act="mode" data-m="' + k + '">' + t + '</button>';
  const unkPills = side => {
    const goals = g.ev.reduce((n, e) => e.t === 'goal' && e.s === side && e.e === '?' ? n + ptsOf(e) : n, 0), pens = g.ev.filter(e => e.s === side && e.e === '?' && e.t === 'pen'), fouls = pens.filter(e => isFoul(sp, e)).length;
    return [[goals, sp.ptVals.length ? tr('Pts') : esc(sp.score), 'p-g'], [fouls, tr('Foul'), 'p-f'], [pens.length - fouls, tr('Pen'), 'p-p']]
      .map(([n, label, cls]) => n ? '<span class="pill ' + cls + '">' + label + ' ' + n + '</span>' : '').join('');
  };
  const teamBar = side => {
    const f = g.ev.filter(e => e.s === side && isTeamFoul(g, sp, e)).length, n = toCount(g, sp, side), lim = sp.toLimit;
    /* team fouls of the current period (bonus), game total in brackets; overtime continues the last period */
    const now = sp.foulPer ? g.ev.filter(e => e.s === side && isTeamFoul(g, sp, e) && (g.per < sp.periods ? e.p === g.per : e.p >= sp.periods)).length : null;
    return (hasFouls(sp) ? '<span class="cf"' + (sp.foulPer ? ' title="' + tr('Team fouls: this period (game)') + '"' : '') + '>' + tr('Fouls') + ' ' + (sp.foulPer ? now + ' (' + f + ')' : f) + '</span>' : '') +
      (sp.setScore && sp.scoring ? '<button data-act="tpoint" data-side="' + side + '" title="' + tr('Point for the team') + '" aria-label="' + tr('Point for the team') + '">+1</button>' : '') +
      (sp.timeouts ? '<button data-act="to" data-side="' + side + '"' + (lim && n >= lim ? ' style="border-color:var(--warn);color:var(--warn)"' : '') + '>' + tr('Timeout') + ' ' + n + (lim ? '/' + lim : '') + '</button>' : '');
  };
  const open = g.ev.filter(e => e.e === '?'), sel = open.find(e => e.id === assignId);
  const col = side => '<div class="col ' + side + (sel && sel.s === side ? ' target' : '') + '"><h3><span class="cn">' + esc(g[side].name) + '</span>' + teamBar(side) + '</h3><div class="pcards">' +
    ordered(g.roster[side].filter(e => e.on), gameTags(g)).map(e => pcard(g, side, e, sp)).join('') +
    staffCards(g, sp, side) +
    '<button class="pc ' + side + ' unk" data-act="tap" data-side="' + side + '" data-id="?"><span class="n">?</span><span class="nm">' + tr('Unknown') + '<span class="bd">' + unkPills(side) + '</span></span></button></div></div>';
  const nfo = evInfo(g, sp);
  const ev = g.ev.slice(-8).reverse().map((e, i) => '<div class="ev' + (i === 0 ? ' evlast' : '') + '"><span>' + hms(e.ts) + ' · ' + esc(perShort(sp, e.p)) + ' · ' + (e.s === 'home' ? 'H' : 'A') + ' ' + esc(who(g, e)) + ' · ' + evText(sp, e, nfo[e.id], nfo['f:' + e.id]) + '</span><span class="evbtn">' +
    ((e.t === 'goal' || e.t === 'pen') && e.e !== '-' ? '<button class="' + (editId === e.id ? 'on' : '') + '" data-act="evedit" data-id="' + e.id + '" title="' + tr('Replace action') + '" aria-label="' + tr('Replace action') + '">' + ico('edit') + '</button>' : '') +
    '<button data-act="evdel" data-id="' + e.id + '">×</button></span></div>' + (editId === e.id ? replacePanel(g, sp, e) : '')).join('') || '<div class="mute small">' + tr('No events yet') + '</div>';
  const subStyle = ' style="min-height:53px;flex-basis:100%;border-top:1px solid var(--line);padding-top:8px"';
  let sub = '';
  if (S.ui.mode === 'goal' && (sp.goalTypes.length || sp.ptVals.length)) {
    const pts = sp.ptVals.length ? '<span class="mute small">' + tr('Points') + '</span>' +
      sp.ptVals.map(v => '<button class="kp ' + (S.ui.pv === v ? 'on' : '') + '" data-act="pval" data-v="' + v + '">' + v + '</button>').join('') : '';
    const types = sp.goalTypes.length ? '<span class="mute small">' + tr('Type') + '</span><button class="' + (!S.ui.gt ? 'on' : '') + '" data-act="gtype" data-t="">' + tr('Regular') + '</button>' +
      sp.goalTypes.map(t => '<button class="' + (S.ui.gt === t ? 'on' : '') + '" data-act="gtype" data-t="' + esc(t) + '">' + esc(t) + '</button>').join('') : '';
    sub = '<div class="row"' + subStyle + '>' + pts + types + '</div>';
  } else if (S.ui.mode === 'sub') {
    const info = side => {
      const u = subOf(g, side), name = '<b style="color:var(--' + side + ')">' + esc(g[side].name) + '</b> ';
      if (!u.set) return name + '<span>' + tr('tap the starting lineup ({n} of {max})', {n: u.court.length, max: lineupSize(g, sp, side)}) + '</span>';
      const fits = u.court.length - u.out.length + u.in.length <= sp.onCourt;
      return name + '<span>' + tr('{in} waiting, {out} leaving', {in: u.in.length, out: u.out.length}) + '</span>' +
        ((u.in.length || u.out.length) ? '<button class="pri" data-act="subdo" data-side="' + side + '"' + (fits ? '' : ' disabled') + '>' + tr('Substitute') + '</button>' : '') +
        '<button data-act="sublineup" data-side="' + side + '">' + tr('New lineup') + '</button>';
    };
    sub = '<div class="row"' + subStyle + '>' + info('home') + '<span class="grow"></span>' + info('away') + '</div>';
  } else if (S.ui.mode === 'pen') {
    const c = cardOf(sp, S.ui.card);
    sub = '<div class="row"' + subStyle + '><span class="mute small">' + tr('Card') + '</span>' +
      sp.cards.map(k => '<button style="border-color:' + cardCol(k) + ';' + (k.id === c.id ? 'background:' + cardCol(k) + ';color:#04121f;font-weight:700' : 'color:' + cardCol(k)) + '" data-act="pcard" data-id="' + esc(k.id) + '">' + esc(k.name) + '</button>').join('') +
      /* without penalty timers a single fixed duration needs no button */
      (!c.durs.length ? '<span class="mute small">' + tr('No suspension') + '</span>' : c.durs.length === 1 && !liveSp(g).timers ? '' : '<span class="mute small">' + tr('Suspension') + '</span>' + c.durs.map(d => '<button class="' + (S.ui.pen === d ? 'on' : '') + '" data-act="pdur" data-d="' + d + '">' + fmtDur(d) + '</button>').join('')) +
      (c.outAt ? '<span class="mute small">' + (c.outAt === 1 ? tr('Player is out') : tr('Player is out at card {n}', {n: c.outAt})) + '</span>' : '') +
      (usesPenClock(liveSp(g), sp.cards) ? '<button class="' + (sp.gclk !== 'off' ? 'on' : '') + '" style="margin-left:auto" data-act="gclk">' + tr(GCLK_TXT[sp.gclk]) + '</button>' : '') + '</div>';
  }
  const modes = modesOf(sp);
  const kind = e => e.t === 'goal' ? esc(sp.score) + (sp.ptVals.length ? ' +' + ptsOf(e) : '') : esc(e.cn || tr('Penalty'));
  const openRow = open.length ? '<div class="row"' + subStyle + '><span class="mute small">' + tr('Assign unknown') + '</span>' +
    open.map(e => '<button class="' + (e === sel ? 'on' : '') + '" data-act="assign" data-id="' + e.id + '">' + (e.s === 'home' ? 'H' : 'A') + ' · ' + kind(e) + ' · ' + esc(perShort(sp, e.p)) + ' · ' + hms(e.ts) + '</button>').join('') +
    (sel ? '<b style="color:var(--acc)">' + tr('Now tap the player of {name}', {name: esc(g[sel.s].name)}) + '</b>' : '') + '</div>' : '';
  /* side columns exist only while they have content, otherwise the rosters get the width */
  const keypad = clockRow(sp), side = (S.ui.rb ? rbPanel(g) : '') + (S.ui.evp ? '<div class="card" id="evp"><h3>' + tr('Events') + '</h3>' + ev + '</div>' : '');
  const timers = g.tm.length && liveSp(g).timers ? '<div class="card"><div id="clkbar">' + clkHtml(g) + '</div><div id="timers" style="margin-top:8px">' + timersHtml(g) + '</div></div>'
    : '';
  const pad = keypad || timers ? '<aside class="kpside">' + keypad + timers + '</aside>' : '';
  return '<div class="card top"><div class="row"><button data-act="per" data-d="-1">−</button><b style="font-size:20px">' + esc(perTxt(sp, g.per)) + '</b><button data-act="per" data-d="1">+</button>' +
    '<span style="width:1px;height:32px;background:var(--line);margin:0 4px"></span>' +
    (modes.includes('goal') ? mb('goal', esc(sp.score)) : '') + (modes.includes('pen') ? mb('pen', penLabel(sp)) : '') + (modes.includes('sub') ? mb('sub', tr('Substitution')) : '') + '</div>' +
    '<div class="row" style="margin-left:auto">' + (setWinner(g, sp) ? '<button class="pri" data-act="endset">' + tr('End set') + '</button>' : '') +
    '<button class="' + (S.ui.rb ? 'on' : '') + '" data-act="rbtoggle">' + tr('Schedule') + '</button><button class="' + (S.ui.evp ? 'on' : '') + '" data-act="evtoggle">' + tr('Events') + '</button></div>' +
    /* the options of the mode are always the second row, kept even if empty so the rosters do not move on switching */
    (sub || (modes.length > 1 ? '<div class="row"' + subStyle + '></div>' : '')) + openRow + '</div>' +
    '<div class="play ' + (S.ui.rb ? '' : 'norb') + (pad ? ' haskp' : '') + (side ? '' : ' noside') + '">' + pad + col('home') + col('away') +
    (side ? '<aside class="side">' + side + '</aside>' : '') + '</div>';
}

function viewData() {
  const tab = ['app', 'data', 'reset'].includes(S.ui.dt) ? S.ui.dt : 'app';
  const tabs = [['app', tr('Language / App')], ['data', tr('Data')], ['reset', tr('Reset')]];
  const card = (h, body) => '<div class="card"><h3>' + h + '</h3>' + body + '</div>';
  let body = '';
  if (tab === 'app') {
    body = card(tr('Language'), '<select data-inp="lang">' + LANGS.map(l => '<option value="' + l[0] + '"' + (S.ui.lang === l[0] ? ' selected' : '') + '>' + esc(l[0] === 'auto' ? tr('Auto (browser)') : l[1]) + '</option>').join('') + '</select>') +
      card(tr('App version') + ' <span class="verv">' + esc(appVer || '…') + '</span>', '<div class="mute small">' + tr('If an installed copy keeps showing old behaviour: this clears the app cache and reloads it. Your teams, games and settings are kept.') + '</div><div style="margin-top:8px"><button data-act="app-refresh">' + tr('Clear app cache and reload') + '</button></div>');
  } else if (tab === 'data') {
    body = card(tr('Backup'),
      (storageOK ? '' : '<div class="warnbox">' + tr('Local storage is not available. Data is lost when the page closes. Please export.') + '</div>') +
      '<div class="row"><button class="pri" data-act="exp">' + tr('Save as file') + '</button><button data-act="expcopy">' + tr('Copy to clipboard') + '</button></div>' +
      '<label>' + tr('Load backup file (replaces everything)') + '</label><input type="file" accept=".json,application/json" id="impfile">' +
      '<label>' + tr('Or paste JSON') + '</label><textarea id="impdata" placeholder="{...}"></textarea>' +
      '<div style="margin-top:8px"><button class="danger" data-act="impdata">' + tr('Import (replaces everything)') + '</button></div>' + dataMsg) +
      card(tr('Sample data'), '<div class="mute small">' + tr('Fictional teams from defaults.json to try things out (with a duplicate number and a player without number).') + '</div><div style="margin-top:8px"><button data-act="sample">' + tr('Add sample teams') + '</button></div>');
  } else {
    body = card(tr('Default sports'), '<div class="mute small">' + tr('Presets come from defaults.json. This restores all sports that ship with the app to their preset values (own sports are kept). Existing games keep their settings.') + '</div><div style="margin-top:8px"><button class="danger" data-act="defs-reset">' + tr('Reset default sports') + '</button></div>') +
      card(tr('Delete everything'), '<button class="danger" data-act="wipe">' + tr('Delete all data') + '</button>');
  }
  return '<h2>' + tr('Data') + '</h2><div class="grid2" style="grid-template-columns:260px 1fr"><div>' +
    tabs.map(t => '<button class="team ' + (tab === t[0] ? 'on' : '') + '" data-act="dtab" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div><div>' + body + '</div></div>';
}
let dataMsg = '';

const VIEWS = {games: viewGames, teams: viewTeams, settings: viewSettings, plan: viewPlan, checkin: viewCheckin, intro: () => viewIntro() + '<div style="height:200px"></div><button class="nextbtn' + (S.ui.nextLeft ? ' left' : '') + '" data-act="ann-next">' + tr('Announce next') + ' ▶</button>', play: viewPlay, data: viewData};

/* ---------- render ---------- */
/* Grows a textarea with its content (no inner scrollbar); the page scroll position is kept */
function autosize(el) {
  const y = window.scrollY;
  el.style.height = 'auto';
  el.style.height = (el.scrollHeight + el.offsetHeight - el.clientHeight) + 'px';
  window.scrollTo(0, y);
}
let wl = null;
async function wake() { try { if ('wakeLock' in navigator && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } } catch (e) { /* not available */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && S.ui.view === 'play') wake(); });
function render() {
  LANG = langOf(); document.documentElement.lang = LANG;
  if (!cur() && ['plan', 'checkin', 'intro', 'play'].includes(S.ui.view)) S.ui.view = 'games';
  const y = window.scrollY, sideEl = document.querySelector('.side'), sy = sideEl ? sideEl.scrollTop : 0, kpEl = document.querySelector('.kpside'), ky = kpEl ? kpEl.scrollTop : 0;
  $('#app').innerHTML = nav() + '<main>' + VIEWS[S.ui.view]() + '</main>';
  document.querySelectorAll('textarea[data-auto]').forEach(autosize);
  const bar = document.querySelector('nav'); if (bar) document.documentElement.style.setProperty('--navh', bar.offsetHeight + 'px');
  window.scrollTo(0, y);
  const s2 = document.querySelector('.side'); if (s2) s2.scrollTop = sy;
  const k2 = document.querySelector('.kpside'); if (k2) k2.scrollTop = ky;
  if (S.ui.view === 'play') wake();
  /* keep toasts clear of the big Announce next button */
  $('#toast').style.bottom = S.ui.view === 'intro' ? '180px' : '';
  updateNow(); updateAlarm();
}
