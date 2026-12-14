'use strict';
/* ---------- defaults ---------- */
const KEY = 'sportpa-v1', OLD_KEY = 'pa-lineup-v1';
const COLORS = ['#3ecf8e', '#4da3ff', '#ffb020', '#ff5a5f', '#b388ff', '#26c6da'];
const CARD_COLORS = ['#3ecf8e', '#ffd23f', '#ff5a5f', '#4da3ff', '#ffb020', '#e8eef5'];
/* Presets (tags, sports, default schedule, sample teams) live in defaults.json.
   This minimal fallback is only used if that file cannot be loaded (e.g. app opened via file://). */
const FALLBACK = {defaultSport: 'generic', plan: {pre: [], brk: [], post: []}, sampleTeams: [],
  sports: [{id: 'generic', name: 'Generic sport', periods: 2, label: 'Half', otLabel: 'OT', score: 'Goal', scoring: true, fouls: false, foulLimit: 3, primary: 'score', keep: false, brkReset: true, goalTypes: [], cards: [], tags: []}]};
let DEF = FALLBACK, defaultsOK = true;
const PH = [['pre', 'Pre-game'], ['brk', 'Breaks'], ['post', 'Post-game']];
/* Selectable orders of the intro blocks (Pre-game always comes first) */
const INTRO_ORDERS = [['ref', 'away', 'home'], ['away', 'ref', 'home'], ['away', 'home', 'ref'], ['ref', 'home', 'away'], ['home', 'ref', 'away'], ['home', 'away', 'ref']];
const INTRO_NAMES = {ref: 'Officials', away: 'Away', home: 'Home'};
const OLD_SPORT_IDS = {hockey_halle: 'indoor-hockey', hockey_feld: 'field-hockey', wasserball: 'water-polo', volleyball: 'volleyball', basketball: 'basketball'};
