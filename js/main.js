'use strict';
/* ---------- timer loop ---------- */
let lastTick = performance.now();
function updateNow() { const el = $('#now'); if (el) { const t = hms(Date.now()); if (el.textContent !== t) el.textContent = t; } }
function updateAlarm() {
  const g = cur(); let st = '';
  if (g) { if (g.tm.some(t => t.st === 'done')) st = 'done'; else if (g.clk && g.tm.some(t => t.st === 'run' && tmClass(t) === 'warn')) st = 'warn'; }
  const c = st ? 'alarm-' + st : ''; if (document.body.className !== c) document.body.className = c;
}
setInterval(() => {
  const now = performance.now(), dt = Math.min(now - lastTick, 2000); lastTick = now;
  updateNow();
  const g = cur();
  if (g && g.clk) {
    let changed = false; const had = g.tm.some(t => t.st === 'run');
    g.tm.forEach(t => {
      if (t.st !== 'run') return;
      t.rem -= dt; const fin = t.rem <= 0; if (fin) { t.rem = 0; t.st = 'done'; changed = true; }
      /* period over: pause at the scoreboard's 0:00, restart manually */
      const pz = !fin && t.pz != null && t.rem <= t.pz;
      if (pz) { t.rem = t.pz; delete t.pz; t.st = 'wait'; t.paused = true; changed = true; toast(tr('Period over: {name} paused at {time}, restart manually', {name: t.label, time: fmtT(t.rem)})); }
      const el = document.querySelector('[data-tid="' + t.id + '"]');
      if (el) { el.className = 'tm ' + tmClass(t); el.querySelector('.tt').textContent = fmtT(t.rem); if (fin || pz) { el.firstElementChild.innerHTML = tmLabel(t); el.querySelector('.tmb').innerHTML = tmBtns(t); } }
    });
    if (had && !g.tm.some(t => t.st === 'run')) {
      g.clk = false; changed = true;
      const b = document.querySelector('.clk'); if (b) { b.className = 'clk stop'; b.textContent = tr('Play stopped (tap when play resumes)'); }
    }
    if (changed) save();
  }
  updateAlarm();
}, 250);

if (/^https?:$/.test(location.protocol)) { try { watchVer(); } catch (e) { /* ignore */ } }
async function boot() {
  try {
    const r = await fetch('defaults.json', {cache: 'no-cache'});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    if (!d || !Array.isArray(d.sports) || !d.sports.length || !d.plan) throw new Error('format');
    /* a custom defaults.json may still have one global tag list: used for sports without own tags */
    d.sports.forEach(sp => { if (!Array.isArray(sp.tags)) sp.tags = clone(d.tags || []); });
    d.sampleTeams = Array.isArray(d.sampleTeams) ? d.sampleTeams : [];
    DEF = d;
  } catch (e) { defaultsOK = false; }
  S = load(); render(); readVer();
  if (!defaultsOK) toast(tr('defaults.json could not be loaded, using minimal built-in defaults'));
}
boot();
