'use strict';
const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const clone = o => JSON.parse(JSON.stringify(o));
const ICONS = {
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  disk: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  reset: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
  edit: '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  play: '<polygon points="5 3 19 12 5 21 5 3"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>'
};
const ico = n => '<svg class="ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[n] + '</svg>';

/* ---------- state ---------- */
/* Optional game clock (scoreboard time) recorded with penalties: off, counts down, counts up per period, counts up over the whole game */
const GCLK_ORDER = ['off', 'down', 'up', 'cum'];
const GCLK_TXT = {off: 'Game clock: off', down: 'Clock ↓ counts down', up: 'Clock ↑ per period', cum: 'Clock ↑ whole game'};
function blank() {
  const sp = DEF.sports.find(x => x.id === DEF.defaultSport) || DEF.sports[0];
  return {teams: [], games: [], sports: clone(DEF.sports).map(normSport), templates: {}, cur: null,
    ui: {view: 'games', team: null, lang: 'auto', dt: 'app', ci: 'ref', pl: 'pre', setSport: sp.id, nextLeft: false, impSport: sp.id, tsort: 'num', prio: 'first', side: 'pre', mode: 'goal', card: null, pen: null, gt: '', phase: 'brk', rb: true, evp: false, hold: false, prev: null,
      draft: {sport: sp.id, home: '', away: '', date: today(), from: ''}}};
}
function mkPlan(spId, S) {
  const t = S.templates[spId], out = {};
  PH.forEach(([k]) => { const src = t ? t[k] : DEF.plan[k].map(x => ({t: x, d: ''})); out[k] = src.map(i => ({id: uid(), t: i.t, d: i.d || ''})); });
  return out;
}
/* Older data tracked fouls separately ("fouls" flag per sport). A foul is now a card that counts towards the foul limit.
   Sports with exclusions (water polo) always get the combined counting. */
function convertFouls(s) {
  const on = !!s.fouls;
  delete s.fouls;
  if (s.primary === 'foul') s.primary = 'pen';
  const excl = s.cards.find(c => c.id === 'excl');
  if (!on && !excl) return;
  const preset = DEF.sports.find(x => x.id === (OLD_SPORT_IDS[s.id] || s.id));
  const marked = preset ? preset.cards.filter(c => c.foul) : [];
  marked.forEach(p => {
    const c = s.cards.find(x => x.id === p.id);
    if (!c) { const i = s.cards.findIndex(x => x.id === 'excl'); s.cards.splice(i < 0 ? s.cards.length : i + 1, 0, clone(p)); return; }
    c.foul = true;
    if (c.id === 'excl') {
      /* preset values only: own changes are kept */
      if (String(c.durs) === '20') c.durs = p.durs.slice();
      if (c.outAt === s.foulLimit) c.outAt = 0;
    }
  });
  if (on && !s.cards.some(c => c.foul)) s.cards.unshift({id: 'foul', name: 'Foul', c: 1, durs: [], outAt: 0, foul: true});
}
/* Brings a sport definition (old or new format) to the current model */
function normSport(s) {
  if (!Array.isArray(s.cards)) {
    const pen = Array.isArray(s.pen) ? s.pen : [];
    s.cards = pen.length ? [{id: 'pen', name: 'Penalty', c: 2, durs: pen.slice(), outAt: 0}] : [];
  }
  delete s.pen;
  s.cards.forEach(c => { if (!c.id) c.id = uid(); if (!Array.isArray(c.durs)) c.durs = []; c.outAt = Math.max(0, parseInt(c.outAt, 10) || 0); c.c = (c.c || 0) % CARD_COLORS.length; });
  s.foulLimit = Math.max(1, parseInt(s.foulLimit, 10) || 3);
  if ('fouls' in s) convertFouls(s);
  s.cards.forEach(c => { c.foul = !!c.foul; });
  if (s.otLabel == null) s.otLabel = 'OT';
  if (!GCLK_ORDER.includes(s.gclk)) s.gclk = 'off';
  s.perMin = Math.max(0, parseInt(s.perMin, 10) || 0);
  s.timeouts = !!s.timeouts; s.toLimit = Math.max(0, parseInt(s.toLimit, 10) || 0); s.toPer = !!s.toPer;
  if (s.scoring == null) s.scoring = true;
  if (s.primary !== 'pen') s.primary = 'score';
  if (!Array.isArray(s.goalTypes)) s.goalTypes = [];
  if (!Array.isArray(s.tags)) s.tags = [];
  if (!INTRO_ORDERS.some(o => o.join() === String(s.introOrder))) s.introOrder = INTRO_ORDERS[0].slice();
  s.coachFirst = !!s.coachFirst;
  s.stopGoal = !!s.stopGoal; s.stopPen = !!s.stopPen;
  if (s.timers === undefined) { const p = DEF.sports.find(x => x.id === (OLD_SPORT_IDS[s.id] || s.id)); s.timers = !p || p.timers !== false; }
  if (s.goalTime === undefined) { const p = DEF.sports.find(x => x.id === (OLD_SPORT_IDS[s.id] || s.id)); s.goalTime = !!p && !!p.goalTime; }
  s.goalTime = !!s.goalTime;
  s.timers = !!s.timers; /* coach cards and bench cards were one option before */
  if (s.bench !== undefined) { s.coachCards = s.benchCards = !!s.bench; delete s.bench; }
  s.coachCards = !!s.coachCards; s.benchCards = !!s.benchCards; s.benchTeam = !!s.benchTeam;
  s.tagViews = Object.assign({checkin: true, intro: true, play: true}, s.tagViews);
  /* set scoring, point values and substitutions: data from older versions takes them from the preset of the same sport */
  const preset = DEF.sports.find(x => x.id === (OLD_SPORT_IDS[s.id] || s.id));
  ['setScore', 'setPts', 'lastPts', 'ptVals', 'subs', 'onCourt', 'foulPer'].forEach(k => { if (s[k] === undefined && preset && preset[k] !== undefined) s[k] = clone(preset[k]); });
  s.setScore = !!s.setScore; s.subs = !!s.subs; s.foulPer = !!s.foulPer;
  s.setPts = Math.max(1, parseInt(s.setPts, 10) || 25); s.lastPts = Math.max(1, parseInt(s.lastPts, 10) || 15);
  s.onCourt = Math.max(1, parseInt(s.onCourt, 10) || 5);
  if (!Array.isArray(s.ptVals)) s.ptVals = [];
  return s;
}
const toArr = f => Array.isArray(f) ? f : String(f || '').split('').filter(Boolean);
function migrate(S) {
  /* the former single option applied to penalties only */
  if (S.ui && 'stopClk' in S.ui) { S.ui.stopPen = !!S.ui.stopClk; delete S.ui.stopClk; }
  const sid = id => OLD_SPORT_IDS[id] || id;
  /* Older data has one global tag list and one global "coaches first" switch; both now belong to the sport */
  const oldTags = Array.isArray(S.tags) ? S.tags : null, oldCoachFirst = S.ui.coachFirst;
  const upgrade = (sp, id) => {
    if (!Array.isArray(sp.tags)) {
      const preset = DEF.sports.find(x => x.id === id);
      sp.tags = clone(oldTags || (preset && preset.tags) || []);
    }
    if (sp.coachFirst == null) sp.coachFirst = !!oldCoachFirst;
    /* the clock stop options were global before, now they belong to the sport */
    if (sp.stopGoal === undefined) sp.stopGoal = !!S.ui.stopGoal;
    if (sp.stopPen === undefined) sp.stopPen = !!S.ui.stopPen;
    /* first start with these options: water polo keeps the selected mode from now on */
    if (sp.timers === undefined && (OLD_SPORT_IDS[id] || id) === 'water-polo') sp.keep = true;
    normSport(sp);
  };
  if (!S.sports) S.sports = clone(DEF.sports);
  S.sports.forEach(sp => upgrade(sp, sp.id));
  if (!S.templates) S.templates = {};
  S.teams.forEach(t => t.players.forEach(p => { p.f = toArr(p.f); }));
  S.games.forEach(g => {
    g.clk = false;
    ['home', 'away'].forEach(s => g.roster[s].forEach(e => { e.f = toArr(e.f); }));
    g.sport = sid(g.sport);
    const live = S.sports.find(x => x.id === g.sport);
    if (!g.sp) g.sp = clone(live || S.sports[0]);
    if (!Array.isArray(g.sp.tags) && live) g.sp.tags = clone(live.tags);
    upgrade(g.sp, g.sport);
    /* formerly separate foul events become entries of a foul card */
    const fouls = g.ev.filter(e => e.t === 'foul');
    if (fouls.length) {
      let card = g.sp.cards.find(c => c.foul && !c.durs.length);
      if (!card) { card = {id: 'foul', name: 'Foul', c: 1, durs: [], outAt: 0, foul: true}; g.sp.cards.unshift(card); }
      fouls.forEach(e => Object.assign(e, {t: 'pen', c: card.id, cn: card.name, d: 0}));
    }
    if (!g.plan) g.plan = mkPlan(g.sport, S);
    if (g.ref == null) g.ref = '';
    ['home', 'away'].forEach(sd => { if (!Array.isArray(g[sd].coaches)) g[sd].coaches = mkCoaches(g[sd].staff, true); });
  });
  /* teams without a sport get the one of their latest game (games are stored newest first) */
  S.teams.forEach(t => {
    if (t.sport) return;
    const g = S.games.find(x => x.home.tid === t.id || x.away.tid === t.id);
    t.sport = g ? g.sport : sid(S.ui.draft.sport);
    if (!S.sports.find(x => x.id === t.sport)) t.sport = S.sports[0].id;
  });
  delete S.tags; delete S.ui.coachFirst; delete S.ui.stopGoal; delete S.ui.stopPen;
  const d = S.ui.draft; d.sport = sid(d.sport);
  if (!S.sports.find(x => x.id === d.sport)) d.sport = S.sports[0].id;
  if (!S.sports.find(x => x.id === S.ui.impSport)) S.ui.impSport = d.sport;
  if (!S.sports.find(x => x.id === S.ui.setSport)) S.ui.setSport = S.sports[0].id;
  S.ui.nextLeft = !!S.ui.nextLeft;
  if (!['pre', 'ref', 'away', 'home'].includes(S.ui.side)) S.ui.side = 'pre';
  if (!['brk', 'post'].includes(S.ui.phase)) S.ui.phase = 'brk';
  if (S.ui.rb == null) S.ui.rb = true;
  if (S.ui.evp == null) S.ui.evp = false;
  if (S.ui.hold == null) S.ui.hold = false;
  if (S.ui.tsort !== 'name') S.ui.tsort = 'num';
  if (!['auto', 'en', 'de'].includes(S.ui.lang)) S.ui.lang = 'auto';
  if (S.ui.card === undefined) S.ui.card = null;
  if (S.ui.gt == null) S.ui.gt = '';
  delete S.ui.gk; /* former flag, replaced by ui.prio */
  /* priority tags: 'first', 'last' or 'off' (older data: true / false) */
  if (!['first', 'last', 'off'].includes(S.ui.prio)) S.ui.prio = S.ui.prio === false ? 'off' : 'first';
  return S;
}
let storageOK = true, appVer = '';
/* The version is the cache name of the service worker (VERSION in sw.js), so it shows what is really installed */
function readVer() {
  if (!window.caches) return;
  caches.keys().then(k => {
    const v = (k.find(x => /^sportpa-v/.test(x)) || '').replace('sportpa-', '');
    if (!v || v === appVer) return;
    appVer = v;
    document.querySelectorAll('.verv').forEach(el => { el.textContent = v; });
  }).catch(() => {});
}
/* The cache is created asynchronously by the service worker (install), so on a first start or right after
   "Clear app cache and reload" it does not exist yet when the page boots. Re-read whenever the worker changes state. */
function watchVer() {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  sw.ready.then(readVer).catch(() => {});
  sw.addEventListener('controllerchange', readVer);
  sw.register('sw.js').then(reg => {
    const w = reg.installing || reg.waiting;
    if (w) w.addEventListener('statechange', readVer);
    reg.addEventListener('updatefound', () => { if (reg.installing) reg.installing.addEventListener('statechange', readVer); });
  }).catch(() => {});
  [1000, 3000, 8000].forEach(ms => setTimeout(readVer, ms));
}
function load() {
  const b = blank();
  try {
    const r = localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY);
    if (r) { const o = JSON.parse(r); return migrate(Object.assign(b, o, {ui: Object.assign(b.ui, o.ui || {})})); }
  } catch (e) { storageOK = false; }
  return b;
}
let S = null; /* set in boot() once defaults.json is loaded */
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { storageOK = false; } }
const cur = () => (S && S.games.find(g => g.id === S.cur)) || null;
const team = () => S.teams.find(t => t.id === S.ui.team) || null;
const spOf = g => g.sp || S.sports[0];
/* period text: regular periods as "Quarter 2/4", beyond the last one as overtime "OT1", "OT2" ... */
const perTxt = (sp, p) => p <= sp.periods ? sp.label + ' ' + p + '/' + sp.periods : sp.otLabel + (p - sp.periods);
const perShort = (sp, p) => p <= sp.periods ? p + '/' + sp.periods : sp.otLabel + (p - sp.periods);
/* entry modes a sport offers; baseMode is the one the app returns to (the sport's primary record type) */
const modesOf = sp => [sp.scoring && 'goal', sp.cards.length && 'pen', sp.subs && 'sub'].filter(Boolean);
const baseMode = sp => { const m = modesOf(sp), p = sp.primary === 'pen' ? 'pen' : 'goal'; return m.includes(p) ? p : (m[0] || null); };
/* point value preselected in the Game tab (2 in basketball), 1 if the sport has no point values */
const defPts = sp => !sp.ptVals.length ? 1 : sp.ptVals.includes(2) ? 2 : sp.ptVals[0];
/* substitution state of one team: players on court, waiting to come in, marked to leave; 'set' once the starting lineup is complete */
function subOf(g, side) {
  if (!g.sub) g.sub = {};
  return g.sub[side] || (g.sub[side] = {court: [], set: false, in: [], out: []});
}
/* reverts a substitution when its event is removed */
function revertSub(g, e) {
  const u = subOf(g, e.s);
  u.court = u.court.filter(id => !e.in.includes(id)).concat(e.out.filter(id => !u.court.includes(id)));
}
const cardOf = (sp, id) => sp.cards.find(c => c.id === id) || null;
const cardCol = c => CARD_COLORS[(c.c || 0) % CARD_COLORS.length];
const hasFouls = sp => sp.cards.some(c => c.foul);
/* a sport with just one foul card without suspension (e.g. basketball) calls the mode "Foul" */
const foulOnly = sp => sp.cards.length === 1 && sp.cards[0].foul && !sp.cards[0].durs.length;
const penLabel = sp => tr(foulOnly(sp) ? 'Foul' : 'Penalty');
const isFoul = (sp, e) => e.t === 'pen' && !!(cardOf(sp, e.c) || {}).foul;
const foulCnt = (g, sp, id) => g.ev.filter(e => e.e === id && isFoul(sp, e)).length;
const cardCnt = (g, id, cardId) => g.ev.filter(e => e.t === 'pen' && e.e === id && (e.c || '') === cardId).length;
/* Why a player is excluded (foul limit or a card with an exclusion threshold), '' if not.
   Coaches (staff) only get out by a card, the bench as a whole never. */
function outWhy(g, sp, id, staff) {
  if (id === '?' || id === 'bench') return '';
  if (!staff && hasFouls(sp) && foulCnt(g, sp, id) >= sp.foulLimit) return 'Foul ' + sp.foulLimit;
  const c = sp.cards.find(x => x.outAt > 0 && cardCnt(g, id, x.id) >= x.outAt);
  return c ? c.name : '';
}

/* ---------- helpers ---------- */
const sportById = id => S.sports.find(x => x.id === id) || S.sports[0];
/* Tags and operating options follow the current sport settings. A game falls back to its own copy if the sport was deleted. */
const liveSp = g => S.sports.find(x => x.id === g.sport) || g.sp;
const gameTags = g => liveSp(g).tags;
/* the clock direction only matters for the end of a suspension: it needs penalty timers and a card with a duration */
const usesPenClock = (sp, cards) => sp.timers && cards.some(c => c.durs.length);
/* team fouls include coach and bench fouls only if the sport says so */
const isTeamFoul = (g, sp, e) => isFoul(sp, e) && (!e.st || liveSp(g).benchTeam);
const teamTags = t => sportById(t.sport).tags;
const tagOf = (tags, c) => tags.find(t => t.code === c);
const tagCol = (tags, c) => { const t = tagOf(tags, c); return COLORS[(t ? t.c : 5) % COLORS.length]; };
const tagName = (tags, c) => { const t = tagOf(tags, c); return t ? t.label : c; };
/* Player flags known in this sport; others stay stored but hidden */
const shownF = (tags, f) => f.filter(c => tagOf(tags, c));
function normF(arr, tags) {
  const u = [...new Set(arr)], codes = tags.map(t => t.code);
  return u.sort((a, b) => { const ia = codes.indexOf(a), ib = codes.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
}
const toggleF = (arr, c, tags) => normF(arr.includes(c) ? arr.filter(x => x !== c) : arr.concat(c), tags);
function badge(tags, c) { const col = tagCol(tags, c); return '<span class="badge" title="' + esc(tagName(tags, c)) + '" style="background:' + col + '33;border-color:' + col + ';color:' + col + '">' + esc(c) + '</span>'; }
function tagBtn(tags, c, on, attrs) {
  const col = tagCol(tags, c);
  return '<button class="fb" title="' + esc(tagName(tags, c)) + '" style="' + (on ? 'background:' + col + ';border-color:' + col + ';color:#04121f' : 'border-color:' + col + ';color:' + col) + '" ' + attrs + '>' + esc(c) + '</button>';
}
const numOf = e => (e.n === '' || e.n == null || isNaN(parseInt(e.n, 10))) ? 1e9 : parseInt(e.n, 10);
function ordered(list, tags) {
  const top = e => (S.ui.prio !== 'off' && e.f.some(c => tagOf(tags, c) && tagOf(tags, c).top)) ? (S.ui.prio === 'last' ? 2 : 0) : 1;
  return [...list].sort((a, b) => (top(a) - top(b)) || (numOf(a) - numOf(b)) || ((a.name === '') - (b.name === '')) || a.name.localeCompare(b.name));
}
function dupSet(list) {
  const c = {}; list.filter(e => e.on !== false && e.n).forEach(e => { c[e.n] = (c[e.n] || 0) + 1; });
  return new Set(Object.keys(c).filter(k => c[k] > 1));
}
const lastName = n => { const p = String(n).trim().split(/\s+/); return p[p.length - 1] || ''; };
const fmtDur = s => s >= 60 ? (s / 60) + ' min' : s + ' s';
const fmtT = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fmtG = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
/* Keypad digits to seconds: "523" = 5:23, "45" = 0:45. '' = nothing typed, null = invalid (seconds above 59) */
function gcParse(d) {
  d = String(d || '').replace(/\D/g, '').slice(-4); if (!d) return '';
  const sec = parseInt(d.slice(-2), 10), min = parseInt(d.slice(0, -2) || '0', 10);
  return sec > 59 ? null : min * 60 + sec;
}
/* Game-clock time at which a penalty ends. Carries into the next period when the period length is known. */
function penEnd(sp, per, gt, dur) {
  const L = (sp.perMin || 0) * 60, up = sp.gclk !== 'down';
  let end = up ? gt + dur : gt - dur, p = per;
  if (sp.gclk === 'cum') { if (L > 0) while (end > p * L) p++; return {sec: end, per: p}; }
  if (L <= 0) return end < 0 ? {sec: null, per: p + 1} : {sec: end, per: p};
  if (up) while (end > L) { end -= L; p++; } else while (end < 0) { end += L; p++; }
  return {sec: end, per: p};
}
const gEndTxt = (sp, q, ge, gp) => ge == null ? perTxt(sp, gp) : fmtG(ge) + (gp !== q ? ' (' + perShort(sp, gp) + ')' : '');
const gtSum = (sp, e) => '@ ' + fmtG(e.gt) + (e.gp != null ? ' → ' + gEndTxt(sp, e.p, e.ge, e.gp) : '');
/* Seconds left in the period at game time gt (null if unknown: counting up needs the period length) */
function perRemain(sp, per, gt) {
  const L = (sp.perMin || 0) * 60;
  if (sp.gclk === 'down') return gt;
  if (L <= 0) return null;
  return Math.max(0, (sp.gclk === 'cum' ? per * L : L) - gt);
}
/* Attaches the game time to a penalty event and its timer (if any) */
function penGT(sp, e, t, secs) {
  e.gt = secs; delete e.ge; delete e.gp;
  if (e.d) { const r = penEnd(sp, e.p, secs, e.d); e.ge = r.sec; e.gp = r.per; }
  if (t) {
    t.gs = secs; t.gq = e.p; t.ge = e.ge; t.gp = e.gp;
    /* A penalty longer than the time left in the period: the countdown pauses at the end of the period (until restarted manually) */
    delete t.pz;
    const left = t.st === 'wait' && !t.paused ? perRemain(sp, e.p, secs) : null;
    if (left != null && left > 0 && e.d > left) t.pz = (e.d - left) * 1000;
  }
}
/* Starts waiting penalty timers (all, or only one) and moves the linked penalty event to the actual start time */
function startWaiting(g, onlyId) {
  const now = Date.now();
  g.tm.forEach(t => {
    if (t.st !== 'wait' || (onlyId && t.id !== onlyId)) return;
    t.st = 'run'; t.paused = false;
    /* the event time moves to the first start only, not to a restart after a period break */
    if (!t.began) { t.began = true; const e = g.ev.find(x => x.tm === t.id); if (e) e.ts = now; }
  });
}
const hms = ts => { const d = new Date(ts); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(x => String(x).padStart(2, '0')).join(':'); };
const splitNames = s => String(s || '').split(/[,\/\n]+/).map(x => x.trim()).filter(Boolean);
/* new games start with nobody checked in (like the players); games from older versions keep all coaches active */
const mkCoaches = (s, on) => splitNames(s).map(n => ({id: uid(), name: n, on: !!on}));
const refs = g => String(g.ref || '').split(/[,\/\n]+/).map(s => s.trim()).filter(Boolean);
function arm(el, txt) {
  if (el.dataset.armed === '1') return true;
  el.dataset.armed = '1'; el._o = el.innerHTML; el.textContent = txt || tr('Sure?');
  setTimeout(() => { if (el.isConnected) { el.dataset.armed = ''; el.innerHTML = el._o; } }, 3000);
  return false;
}
let toastT;
function toast(msg, undo) {
  const t = $('#toast');
  t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button data-act="undo">' + tr('Undo') + '</button>' : '');
  t.className = 'show'; clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, 4500);
}
