'use strict';

/*
Program-designer engine. Shipped rules come from docs/evidence briefs 01-05
and 07-10. Brief 09 overhead-press caps and brief 10 lumbar-axial caps are
not shipped. Later designer passes changed some earlier brief wording.

Rule sources:
  brief 01  docs/evidence/01-supersets-vs-straight-sets.md
  brief 02  docs/evidence/02-weekly-set-landmarks.md
  brief 03  docs/evidence/03-rir-vs-failure.md
  brief 04  docs/evidence/04-frequency-at-equal-volume.md
  brief 05  docs/evidence/05-deloads-and-autoregulation.md
  brief 07  docs/evidence/07-minimum-effective-dose.md
  brief 08  docs/evidence/08-lbp-movement-options.md
  brief 09  docs/evidence/09-shoulder-strengthening-options.md
  brief 10  docs/evidence/10-back-strengthening-options.md

Program file format: hevy-routine-program/1
{
  "format": "hevy-routine-program/1",
  "name": "Program name",
  "goal": "hypertrophy" | "strength" | "endurance" | "health" | "maintain",
  "sessionsPerWeek": 1-6,
  "experience": "novice" | "experienced",
  "availability": "normal" | "reduced",
  "olderFloor": true | false,
  "failureOptIn": true | false,
  "priorityMuscle": "" | muscle name,
  "equipment": ["barbell", ...],     // inventory the generator may draw on
  "avoid": ["Barbell row", ...],     // movement names, ids or patterns excluded from generation
  "minutesPerSession": 45,           // per-session limit on the rough estimate; null means no limit
  "sessionLength": "snack" | "shorter" | "longer",
  "lowerBackOptions": true | false,  // include brief 08 movement options; off by default
  "shoulderOptions": true | false,   // include brief 09 movement options; off by default
  "trims": [{ "session": "Session 1", "name": "Crunch", "from": 3, "to": 1 }],  // what the limit cut; to 0 = removed
  "scheme": "double-progression",    // optional; default scheme when present
  "progressionLog": [{ "exercise": "Barbell bench press", "field": "load", "from": 60, "to": 62.5, "reason": "...", "brief": "roadmap" }],
  "sessions": [
    {
      "name": "Session 1",
      "exercises": [
        {
          "name": "Barbell bench press",
          "pattern": "push" | "pull" | "squat" | "hinge" | "core",
          "muscle": "chest" | "back" | "shoulders" | "biceps" | "triceps"
                  | "quads" | "hamstrings" | "glutes" | "calves" | "core",
          "synergists": ["triceps", ...],
          "compound": true | false,
          "sets": 1-10,
          "repMin": 1, "repMax": 30,        // reps, or seconds when unit is "seconds"
          "unit": "reps" | "seconds",
          "rir": 0-5,                        // 0 = failure, opt-in only
          "pair": null | "A" | "B" | "C",    // same letter in one session = superset
          "load": 60,                        // optional; user-typed number, never invented
          "loadStep": 2.5,                   // optional; user-typed step
          "lastReps": [10, 10, 9],           // optional last completed reps or seconds per set
          "lastRir": 1,                      // optional last-session RIR
          "lastLoad": 60,                    // optional last-session load
          "prevReps": [9, 9, 9],             // optional previous session reps, for a two-session drop
          "prevLoad": 60,                    // optional previous session load
          "nextReps": [6, 6, 6]              // optional next-session rep or second targets
        }
      ]
    }
  ]
}
*/

const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads',
  'hamstrings', 'glutes', 'calves', 'core'];
const PATTERNS = ['push', 'pull', 'squat', 'hinge', 'core'];
const OPPOSITE = { push: 'pull', pull: 'push', squat: 'hinge', hinge: 'squat' };

// Brief 02 engine rules (deterministic, code order):
const BAND_GROWTH = { novice: [8, 12], experienced: [10, 20] }; // rule 3
const BAND_MAINTAIN = [2, 6];                                   // rule 2
const FLOOR_GROWTH = 4;        // rule 2 (Pelland minimum effective dose)
const SOFT_CAP = 20;           // rule 4
const HARD_CAP = 30;           // rule 4
const PRIORITY_CAP = 42;       // rule 4 (user-flagged priority muscle)
const SESSION_MUSCLE_CAP = 11; // brief 04 rule 3; Remmert et al. 2026 Sports Medicine, PUOS ~11 fractional sets
const HARD_SET_RIR_MAX = 3;    // brief 02 rule 1: count only sets at RIR <= 3

// Brief 03 fatigue-budget rule: minimum spacing between failure work on the
// same movement pattern (provisional, single-RCT basis).
const FAILURE_SPACING_HOURS = 48;

// Generation settings inputs (briefs 02/04/07; ROADMAP Phase 1 inputs).
const EQUIPMENT_TYPES = ['barbell', 'dumbbell', 'bands', 'bench', 'machine'];

// Brief 03 engine rule (default RIR per goal):
const RIR_DEFAULT = {
  hypertrophy: [1, 3],
  strength: [2, 4],
  endurance: [2, 4],
  health: [2, 4],
  maintain: [2, 4]
};

// Brief 07 reduced-week floor (rule 2/3): 1-2 hard sets per movement pattern
// per week, loads and RIR unchanged; older floor rises to 2-3 sets.
const REDUCED_FLOOR = { sessions: [1, 2], setsPerPattern: [1, 2] };
const REDUCED_FLOOR_OLDER = { sessions: 2, setsPerPattern: [2, 3] };

// Brief 01 fatigue accounting: at most two superset-heavy sessions per week.
const SUPERSET_SESSION_CAP = 2;

// equipment lists alternatives; owning every item of any one alternative is enough.
const EXERCISE_LIBRARY = [
  { id: 'bench', name: 'Barbell bench press', pattern: 'push', muscle: 'chest', synergists: ['triceps', 'shoulders'], compound: true, equipment: [['barbell', 'bench']] },
  { id: 'incline', name: 'Incline press (dumbbell)', pattern: 'push', muscle: 'chest', synergists: ['triceps', 'shoulders'], compound: true, equipment: [['dumbbell', 'bench']] },
  { id: 'dip', name: 'Dip', pattern: 'push', muscle: 'chest', synergists: ['triceps', 'shoulders'], compound: true, equipment: [['machine']] },
  { id: 'pushup', name: 'Push-up', pattern: 'push', muscle: 'chest', synergists: ['triceps', 'shoulders'], compound: true, equipment: [['bodyweight']] },
  { id: 'ohp', name: 'Overhead press', pattern: 'push', muscle: 'shoulders', synergists: ['triceps'], compound: true, equipment: [['barbell'], ['dumbbell']] },
  { id: 'latraise', name: 'Lateral raise', pattern: 'push', muscle: 'shoulders', synergists: [], compound: false, equipment: [['dumbbell'], ['bands'], ['machine']] },
  { id: 'pushdown', name: 'Triceps pushdown', pattern: 'push', muscle: 'triceps', synergists: [], compound: false, equipment: [['machine'], ['bands']] },
  { id: 'row', name: 'Barbell row', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, equipment: [['barbell']] },
  { id: 'dbrow', name: 'Dumbbell row', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, equipment: [['dumbbell']] },
  { id: 'pulldown', name: 'Lat pulldown', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, equipment: [['machine'], ['bands']] },
  { id: 'csrow', name: 'Chest-supported row', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, equipment: [['dumbbell', 'bench']] },
  { id: 'facepull', name: 'Face pull', pattern: 'pull', muscle: 'shoulders', synergists: [], compound: false, equipment: [['machine'], ['bands']] },
  { id: 'curl', name: 'Biceps curl', pattern: 'pull', muscle: 'biceps', synergists: [], compound: false, equipment: [['dumbbell'], ['barbell'], ['bands'], ['machine']] },
  { id: 'hammer', name: 'Hammer curl', pattern: 'pull', muscle: 'biceps', synergists: [], compound: false, equipment: [['dumbbell']] },
  { id: 'squat', name: 'Back squat', pattern: 'squat', muscle: 'quads', synergists: ['glutes'], compound: true, equipment: [['barbell']] },
  { id: 'legpress', name: 'Leg press', pattern: 'squat', muscle: 'quads', synergists: ['glutes'], compound: true, equipment: [['machine']] },
  { id: 'split', name: 'Split squat', pattern: 'squat', muscle: 'quads', synergists: ['glutes'], compound: true, equipment: [['bodyweight']] },
  { id: 'legext', name: 'Leg extension', pattern: 'squat', muscle: 'quads', synergists: [], compound: false, equipment: [['machine']] },
  { id: 'calf', name: 'Calf raise', pattern: 'squat', muscle: 'calves', synergists: [], compound: false, equipment: [['bodyweight']] },
  { id: 'deadlift', name: 'Deadlift', pattern: 'hinge', muscle: 'hamstrings', synergists: ['back', 'glutes'], compound: true, equipment: [['barbell']] },
  { id: 'rdl', name: 'Romanian deadlift', pattern: 'hinge', muscle: 'hamstrings', synergists: ['glutes', 'back'], compound: true, generate: false, equipment: [['barbell'], ['dumbbell'], ['bands']] },
  { id: 'hipthrust', name: 'Hip thrust', pattern: 'hinge', muscle: 'glutes', synergists: ['hamstrings'], compound: true, equipment: [['barbell', 'bench']] },
  { id: 'legcurl', name: 'Leg curl', pattern: 'hinge', muscle: 'hamstrings', synergists: [], compound: false, equipment: [['machine'], ['bands']] },
  { id: 'crunch', name: 'Crunch', pattern: 'core', muscle: 'core', synergists: [], compound: false, equipment: [['bodyweight']] },
  { id: 'deadbug', name: 'Dead bug', pattern: 'core', muscle: 'core', synergists: [], compound: false, equipment: [['bodyweight']] },
  { id: 'bandrow', name: 'Band row', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, generate: true, equipment: [['bands']] },
  { id: 'cablerow', name: 'Seated cable row', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, generate: true, equipment: [['machine']] },
  { id: 'pullup', name: 'Pull-up', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, generate: true, equipment: [['bodyweight']] },
  { id: 'invertedrow', name: 'Inverted row', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, generate: true, equipment: [['bodyweight']] },
  { id: 'backext', name: 'Back extension', pattern: 'hinge', muscle: 'back', synergists: ['glutes'], compound: true, generate: true, equipment: [['bodyweight']] },
  { id: 'plank', name: 'Front plank', pattern: 'core', muscle: 'core', synergists: [], compound: false, generate: false, equipment: [['bodyweight']] },
  { id: 'sideplank', name: 'Side plank', pattern: 'core', muscle: 'core', synergists: [], compound: false, generate: false, equipment: [['bodyweight']] },
  { id: 'birddog', name: 'Bird dog', pattern: 'core', muscle: 'core', synergists: [], compound: false, generate: false, equipment: [['bodyweight']] },
  { id: 'pallof', name: 'Pallof press', pattern: 'core', muscle: 'core', synergists: [], compound: false, generate: false, equipment: [['bands'], ['bodyweight']] },
  { id: 'pullapart', name: 'Band pull-apart', pattern: 'pull', muscle: 'shoulders', synergists: [], compound: false, generate: false, equipment: [['bands']] },
  { id: 'bander', name: 'Band external rotation', pattern: 'pull', muscle: 'shoulders', synergists: [], compound: false, generate: false, equipment: [['bands']] },
  { id: 'siderot', name: 'Side-lying dumbbell external rotation', pattern: 'pull', muscle: 'shoulders', synergists: [], compound: false, generate: false, equipment: [['dumbbell']] },
  { id: 'proneytw', name: 'Prone Y-T-W', pattern: 'pull', muscle: 'shoulders', synergists: [], compound: false, generate: false, equipment: [['bodyweight'], ['dumbbell']] },
  { id: 'wallslide', name: 'Wall slide', pattern: 'push', muscle: 'shoulders', synergists: [], compound: false, generate: false, equipment: [['bodyweight']] },
  { id: 'pushupplus', name: 'Push-up plus', pattern: 'push', muscle: 'chest', synergists: ['triceps', 'shoulders'], compound: false, generate: false, equipment: [['bodyweight']] },
  { id: 'goodmorning', name: 'Good morning', pattern: 'hinge', muscle: 'hamstrings', synergists: ['back', 'glutes'], compound: true, generate: false, equipment: [['barbell'], ['bands']] },
  { id: 'nordic', name: 'Nordic curl', pattern: 'hinge', muscle: 'hamstrings', synergists: [], compound: false, generate: false, equipment: [['bodyweight']] }
];

const BRIEF_08_IDS = ['deadbug', 'plank', 'sideplank', 'birddog', 'pallof'];
const LOWER_BACK_OPTION_IDS = ['plank', 'sideplank', 'birddog', 'pallof'];
const SHOULDER_OPTION_IDS = ['pullapart', 'bander', 'siderot', 'proneytw', 'wallslide', 'pushupplus'];
const SESSION_LENGTHS = { snack: null, shorter: 45, longer: 90 };

function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

// A calf raise is filed under squat, but it is not a squat or hinge movement.
function patternOf(e) { return e.muscle === 'calves' ? 'calf' : e.pattern; }

// ROADMAP rule 1: every session covers push, pull, squat or hinge, and core.
function missingPatterns(exercises) {
  const has = p => exercises.some(e => patternOf(e) === p);
  const missing = [];
  if (!has('push')) missing.push('push');
  if (!has('pull')) missing.push('pull');
  if (!has('squat') && !has('hinge')) missing.push('squat or hinge');
  if (!has('core')) missing.push('core');
  return missing;
}

// Lowercase words with simple plurals removed: "Bench Presses" -> bench, press.
function words(text) {
  return String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
    .map(w => w.replace(/ves$/, 'f').replace(/(ss|ch|sh|x)es$/, '$1').replace(/([^s])s$/, '$1'));
}

function joinedName(text) {
  return words(text).join('');
}

// Matches a pattern, an id, or a name. Entries of five or more letters also match
// inside the joined exercise name, so "dead lift" hits Romanian deadlift too.
function matchesAvoid(entry, e) {
  const trimmed = String(entry).trim();
  if (!trimmed) return false;
  const key = trimmed.toLowerCase();
  if (key === patternOf(e) || key === e.id) return true;
  const wanted = joinedName(entry);
  const name = joinedName(e.name);
  if (PATTERNS.includes(wanted) && patternOf(e) === wanted) return true;
  if (wanted.length >= 5 && name.includes(wanted)) return true;
  const wantedWords = words(entry);
  const nameWords = words(e.name);
  return wantedWords.length > 0 && wantedWords.every(w => nameWords.includes(w));
}

function exercisesExcludedBy(entry) {
  return EXERCISE_LIBRARY.filter(e => matchesAvoid(entry, e)).map(e => e.name);
}

function isAvoided(settings, e) { return (settings.avoid || []).some(a => matchesAvoid(a, e)); }

function isOwned(settings, e) {
  const inventory = [...(settings.equipment || EQUIPMENT_TYPES), 'bodyweight'];
  return e.equipment.some(items => items.every(item => inventory.includes(item)));
}

function defaultReps(goal, compound) {
  if (goal === 'strength') return compound ? [3, 6] : [8, 12];
  if (goal === 'endurance') return [12, 20];
  if (goal === 'hypertrophy') return compound ? [6, 10] : [10, 15];
  return [8, 12];
}

function defaultRir(goal) { return RIR_DEFAULT[goal] ? RIR_DEFAULT[goal][0] : 2; }

function makeExercise(entry, goal, overrides) {
  let reps = defaultReps(goal, entry.compound);
  // Bodyweight press when no loaded option exists; coaching heuristic, not brief-backed.
  if (entry.id === 'pushup') reps = [8, 15];
  return Object.assign({
    name: entry.name, pattern: entry.pattern, muscle: entry.muscle,
    synergists: entry.synergists.slice(), compound: entry.compound,
    sets: 3, repMin: reps[0], repMax: reps[1], unit: 'reps',
    rir: defaultRir(goal), pair: null
  }, overrides || {});
}

function fromLibrary(id, goal, overrides) {
  const entry = EXERCISE_LIBRARY.find(e => e.id === id);
  if (!entry) throw new Error('Unknown exercise id');
  return makeExercise(entry, goal, overrides);
}

// ---------------------------------------------------------------------------
// Weekly set accounting (brief 02 rule 1)
// Fractional counting: a set gives its primary muscle 1.0 and each synergist
// 0.5. Only hard sets (target RIR 3 or less) count.
// ---------------------------------------------------------------------------

function isHardSet(ex) { return ex.rir <= HARD_SET_RIR_MAX; }

function fractionalContributions(ex) {
  if (!isHardSet(ex)) return {};
  const out = {};
  out[ex.muscle] = (out[ex.muscle] || 0) + ex.sets * 1.0;
  for (const s of ex.synergists || []) out[s] = (out[s] || 0) + ex.sets * 0.5;
  return out;
}

function weeklyMuscleTotals(program) {
  const totals = {};
  for (const m of MUSCLES) totals[m] = 0;
  for (const session of program.sessions) {
    for (const ex of session.exercises) {
      const c = fractionalContributions(ex);
      for (const m in c) totals[m] = (totals[m] || 0) + c[m];
    }
  }
  return totals;
}

function weeklyPatternTotals(program) {
  const totals = {};
  for (const p of PATTERNS) totals[p] = 0;
  for (const session of program.sessions) {
    for (const ex of session.exercises) {
      if (isHardSet(ex)) totals[patternOf(ex)] = (totals[patternOf(ex)] || 0) + ex.sets;
    }
  }
  return totals;
}

function sessionMuscleTotals(session) {
  const totals = {};
  for (const ex of session.exercises) {
    const c = fractionalContributions(ex);
    for (const m in c) totals[m] = (totals[m] || 0) + c[m];
  }
  return totals;
}

function muscleFrequency(program) {
  // Sessions per muscle per week (scheduling variable, brief 04).
  const freq = {};
  for (const m of MUSCLES) freq[m] = 0;
  for (const session of program.sessions) {
    const seen = new Set();
    for (const ex of session.exercises) {
      seen.add(ex.muscle);
      for (const s of ex.synergists || []) seen.add(s);
    }
    for (const m of seen) freq[m] += 1;
  }
  return freq;
}

function bandFor(program) {
  if (program.goal === 'maintain' || program.availability === 'reduced') {
    return BAND_MAINTAIN;
  }
  return BAND_GROWTH[program.experience] || BAND_GROWTH.experienced;
}

// ---------------------------------------------------------------------------
// Superset validation (brief 01): pairs are agonist-antagonist only
// (push with pull, or squat with hinge). Same-muscle pairs are excluded.
// ---------------------------------------------------------------------------

function pairGroups(session) {
  const groups = {};
  session.exercises.forEach((ex, i) => {
    if (ex.pair) {
      if (!groups[ex.pair]) groups[ex.pair] = [];
      groups[ex.pair].push(i);
    }
  });
  return groups;
}

// ---------------------------------------------------------------------------
// Session time estimate (rough). Brief 01: matched-volume AA supersets take
// about one-third to one-half less time (trial anchor 36%, BURKE2025).
// ---------------------------------------------------------------------------

const SECONDS_PER_SET_WORK = 40;
const SECONDS_REST_STRAIGHT = 105;
const SECONDS_REST_PAIRED = 45;

function estimateSessionMinutes(session) {
  const groups = pairGroups(session);
  const paired = new Set();
  for (const id in groups) {
    if (groups[id].length === 2) { groups[id].forEach(i => paired.add(i)); }
  }
  let seconds = 0;
  session.exercises.forEach((ex, i) => {
    if (paired.has(i)) return;
    seconds += ex.sets * (SECONDS_PER_SET_WORK + SECONDS_REST_STRAIGHT);
  });
  for (const id in groups) {
    if (groups[id].length !== 2) continue;
    const a = session.exercises[groups[id][0]];
    const b = session.exercises[groups[id][1]];
    const sets = a.sets + b.sets;
    seconds += sets * SECONDS_PER_SET_WORK + Math.max(a.sets, b.sets) * SECONDS_REST_PAIRED;
  }
  return Math.round(seconds / 60);
}

// ---------------------------------------------------------------------------
// Audit. Returns a list of notes with level "flag" (edit left the
// evidence-based band) or "info" (neutral observation). Wording is
// value-neutral throughout: no scolding, no shame framing.
// ---------------------------------------------------------------------------

function round1(n) { return Math.round(n * 10) / 10; }

function fmtSets(n) {
  const r = round1(n);
  return (r % 1 === 0 ? r.toFixed(0) : r.toFixed(1));
}

// Why a muscle has no counted sets, for the audit.
function whyUntrained(program, m) {
  const trains = e => e.muscle === m || (e.synergists || []).includes(m);
  if (program.sessions.some(s => s.exercises.some(trains))) {
    return `its sets sit above ${HARD_SET_RIR_MAX} RIR, so they do not count as hard sets`;
  }
  const options = EXERCISE_LIBRARY.filter(trains);
  if ((program.trims || []).some(t => t.to === 0 && options.some(e => e.name === t.name))) {
    return `the ${program.minutesPerSession}-minute budget left no room for it`;
  }
  const avoided = options.filter(e => isAvoided(program, e));
  const unowned = options.filter(e => !avoided.includes(e) && !isOwned(program, e));
  // generate:false accessories stay addable by hand; they still explain an avoid or equipment gap.
  const remainingAuto = options.filter(e => !avoided.includes(e) && isOwned(program, e) && e.generate !== false);
  if (remainingAuto.length) return 'no exercise in this program trains it';
  const list = (label, es) => (es.length ? [`your ${label} list rules out ${es.map(e => e.name).join(', ')}`] : []);
  return [...list('avoid', avoided), ...list('equipment', unowned)].join('; ');
}

function audit(program) {
  const notes = [];
  const reduced = program.availability === 'reduced';
  const maintain = program.goal === 'maintain';
  const totals = weeklyMuscleTotals(program);
  const band = bandFor(program);
  const capFor = m => (program.priorityMuscle === m ? PRIORITY_CAP : HARD_CAP);
  const softCapFor = m => (program.priorityMuscle === m ? PRIORITY_CAP : SOFT_CAP);

  // -- Avoid list scope ----------------------------------------------------
  for (const entry of program.avoid || []) {
    const text = String(entry).trim();
    if (!text) continue;
    const excluded = exercisesExcludedBy(entry);
    if (!excluded.length) {
      notes.push({ level: 'flag', text: `"${entry}" on your avoid list matches no exercise or movement pattern here, so it removed nothing. Check the spelling, or remove the movement by hand.` });
    } else {
      notes.push({ level: 'info', text: `"${entry}" excludes ${excluded.join(', ')}.` });
    }
  }

  // -- Weekly volume per muscle (brief 02) --------------------------------
  const snack = program.sessionLength === 'snack';
  const onFloor = maintain || reduced;
  // Snack-volume copy is for true snack layouts; floor-path snacks still audit maintain and reduced.
  if (snack && !onFloor) {
    notes.push({ level: 'info', text: 'Snack volume is intentionally low.' });
    // Snack copy stays, but a 0-set hamstring week is still a coverage gap.
    if ((totals.hamstrings || 0) === 0) {
      notes.push({ level: 'flag', text: `Hamstrings: 0 sets per week. Reason: ${whyUntrained(program, 'hamstrings')}.` });
    }
  } else if (!reduced) {
    for (const m of MUSCLES) {
      const v = totals[m];
      const label = m.charAt(0).toUpperCase() + m.slice(1);
      const bandText = `${band[0]}-${band[1]}`;
      if (v === 0) {
        notes.push({ level: 'flag', text: `${label}: 0 sets per week. Reason: ${whyUntrained(program, m)}.` });
        continue;
      }
      if (maintain) {
        if (v < band[0]) {
          notes.push({ level: 'flag', text: `${label}: ${fmtSets(v)} sets per week is below the maintenance range of ${bandText} fractional sets.` });
        } else if (v > band[1]) {
          notes.push({ level: 'info', text: `${label}: ${fmtSets(v)} sets per week is above the maintenance range of ${bandText}; this volume supports growth rather than maintenance.` });
        }
        continue;
      }
      const trimReason = program.minutesPerSession != null && (program.trims || []).some(t =>
        EXERCISE_LIBRARY.some(e => e.muscle === m && e.name === t.name));
      const budgetClause = trimReason ? ` The ${program.minutesPerSession}-minute per-session budget left no room for more ${label.toLowerCase()} work.` : '';
      if (v < FLOOR_GROWTH) {
        notes.push({ level: 'flag', text: `${label}: ${fmtSets(v)} sets per week is below the evidence-based floor of ${FLOOR_GROWTH} fractional sets for growth. The productive band is ${bandText}.${budgetClause}` });
      } else if (v < band[0]) {
        notes.push({ level: 'flag', text: `${label}: ${fmtSets(v)} sets per week is below the productive band of ${bandText}.${budgetClause}` });
      } else if (v > capFor(m)) {
        notes.push({ level: 'flag', text: `${label}: ${fmtSets(v)} sets per week. Above ${fmtSets(capFor(m))} sets the reviewed data have no supporting zone.` });
      } else if (v > softCapFor(m)) {
        notes.push({ level: 'flag', text: `${label}: ${fmtSets(v)} sets per week is above the soft cap of ${softCapFor(m)}; added sets bring smaller returns from here.` });
      } else if (v > band[1]) {
        notes.push({ level: 'info', text: `${label}: ${fmtSets(v)} sets per week is above the starting band of ${bandText}. The reviewed data show no cut-off here; each added set brings a slightly smaller gain (brief 02).` });
      }
    }
  }

  if (onFloor) {
    notes.push({ level: 'info', text: 'This week uses the brief 07 session floor of 1-2 sessions.' });
  }

  // -- Reduced week floor (brief 07 rule 2/3) ------------------------------
  if (reduced) {
    const floor = program.olderFloor ? REDUCED_FLOOR_OLDER : REDUCED_FLOOR;
    const pTotals = weeklyPatternTotals(program);
    for (const p of ['push', 'pull', 'squat', 'hinge', 'core']) {
      const v = pTotals[p];
      const label = p === 'squat' ? 'Squat' : p.charAt(0).toUpperCase() + p.slice(1);
      // Squat and hinge cover for each other (brief 07 rule 2).
      if (v === 0 && (p === 'squat' || p === 'hinge') && pTotals[OPPOSITE[p]] > 0) continue;
      if (v < floor.setsPerPattern[0]) {
        notes.push({ level: 'flag', text: `${label} pattern: ${fmtSets(v)} sets this week is below the reduced-week floor of ${floor.setsPerPattern[0]}-${floor.setsPerPattern[1]} hard sets per pattern.` });
      } else if (v > floor.setsPerPattern[1] + 1) {
        notes.push({ level: 'info', text: `${label} pattern: ${fmtSets(v)} sets this week is above the reduced-week floor of ${floor.setsPerPattern[0]}-${floor.setsPerPattern[1]}. Fine if the time is there.` });
      }
    }
  }

  // -- Per-session caps and coverage (brief 04 rule 3; pattern matrix) -----
  program.sessions.forEach((session, si) => {
    const st = sessionMuscleTotals(session);
    // The per-session cap is a scheduling rule (brief 04); with a single
    // session there is nowhere to spread sets, so the check is moot.
    if (program.sessions.length > 1) {
      for (const m in st) {
        if (st[m] > SESSION_MUSCLE_CAP) {
          const label = m.charAt(0).toUpperCase() + m.slice(1);
          notes.push({ level: 'flag', text: `${session.name}: ${label} takes ${fmtSets(st[m])} sets in one session. The scheduling cap is ${SESSION_MUSCLE_CAP} per muscle per session; spreading sets across sessions fits the week better.` });
        }
      }
    }
    const missing = missingPatterns(session.exercises);
    if (missing.length) {
      notes.push({ level: 'info', text: `${session.name} has no ${missing.join(', ')} movement. Sessions cover push, pull, squat or hinge, and core.` });
    }
  });

  // -- Per-session time budget (settings input) -----------------------------
  const trims = program.trims || [];
  for (const name of new Set(trims.map(t => t.session))) {
    const cuts = trims.filter(t => t.session === name)
      .map(t => (t.to ? `${t.name} cut from ${t.from} sets to ${t.to}` : `${t.name} removed`));
    notes.push({ level: 'info', text: `When generated, ${name} was trimmed to fit your ${program.minutesPerSession}-minute budget: ${cuts.join(', ')}.` });
  }
  if (trims.length) {
    const more = maintain || reduced
      ? 'Trims take isolation work before compound lifts, and extra sets before whole exercises.'
      : 'Trims take isolation work before compound lifts, and extra sets before whole exercises. More minutes or more sessions bring the volume back.';
    notes.push({ level: 'info', text: more });
  }
  if (program.minutesPerSession != null) {
    program.sessions.forEach(session => {
      const minutes = estimateSessionMinutes(session);
      if (minutes > program.minutesPerSession) {
        notes.push({ level: 'info', text: `${session.name}: the rough estimate is ${minutes} minutes, above the ${program.minutesPerSession}-minute per-session budget. Cutting the last exercise or a set is the usual trim.` });
      }
    });
  }

  // -- Effort (brief 03) ----------------------------------------------------
  const [dLo, dHi] = RIR_DEFAULT[program.goal] || RIR_DEFAULT.hypertrophy;
  program.sessions.forEach(session => {
    session.exercises.forEach(ex => {
      if (ex.rir === 0) {
        if (!program.failureOptIn) {
          notes.push({ level: 'flag', text: `${ex.name} in ${session.name} is set to 0 RIR (failure). Failure is an explicit opt-in in this app.` });
        } else if (ex.compound) {
          notes.push({ level: 'info', text: `${ex.name} in ${session.name} is a compound lift at 0 RIR. Failure stays an occasional tool here; the reviewed evidence prefers it on the last set of an isolation movement.` });
        }
      } else if (ex.rir > dHi) {
        notes.push({ level: 'info', text: `${ex.name} in ${session.name} is at ${ex.rir} RIR, further from failure than the ${dLo}-${dHi} default for ${program.goal}. Sets above 3 RIR do not count toward weekly hard-set volume.` });
      }
    });
  });
  // Failure spacing: never on the same movement pattern within ~48 h.
  for (let i = 1; i < program.sessions.length; i++) {
    const prev = new Set(program.sessions[i - 1].exercises.filter(e => e.rir === 0).map(e => e.pattern));
    const cur = new Set(program.sessions[i].exercises.filter(e => e.rir === 0).map(e => e.pattern));
    for (const p of cur) {
      if (prev.has(p)) {
        notes.push({ level: 'flag', text: `Failure sets on the ${p} pattern appear in consecutive sessions. Leave about ${FAILURE_SPACING_HOURS} hours between failure work on the same movement pattern.` });
      }
    }
  }

  // -- Supersets (brief 01) -------------------------------------------------
  let supersetSessions = 0;
  program.sessions.forEach(session => {
    const groups = pairGroups(session);
    let hasValidPair = false;
    for (const id in groups) {
      const idx = groups[id];
      if (idx.length === 1) {
        notes.push({ level: 'flag', text: `${session.name}: superset group ${id} has one exercise. Add a second exercise to the group or clear it.` });
        continue;
      }
      if (idx.length > 2) {
        notes.push({ level: 'flag', text: `${session.name}: superset group ${id} has more than two exercises. A superset pair is two exercises.` });
        continue;
      }
      const a = session.exercises[idx[0]];
      const b = session.exercises[idx[1]];
      if (a.pattern === b.pattern) {
        notes.push({ level: 'flag', text: `${session.name}: the ${id} pair is two ${a.pattern} exercises. Pairs are agonist-antagonist only: push with pull, or squat with hinge. Same-muscle pairs cost volume load.` });
      } else if (program.goal === 'strength' && (a.compound && b.compound)) {
        notes.push({ level: 'flag', text: `${session.name}: the ${id} pair pairs two heavy compound lifts. Under a strength goal, straight sets are the default for heavy multi-joint lifts; supersets fit accessory work.` });
        hasValidPair = true;
      } else {
        hasValidPair = true;
      }
    }
    if (hasValidPair) supersetSessions += 1;
  });
  // Snack is defined as supersets, so the 2-session cap note does not apply.
  if (supersetSessions > SUPERSET_SESSION_CAP && program.sessionLength !== 'snack') {
    notes.push({ level: 'info', text: `${supersetSessions} sessions use supersets. Supersets raise perceived exertion, so this engine keeps at most ${SUPERSET_SESSION_CAP} superset-heavy sessions per week.` });
  }

  // -- Frequency as scheduling (brief 04) -----------------------------------
  if (!reduced && !maintain) {
    const freq = muscleFrequency(program);
    for (const m of MUSCLES) {
      if (freq[m] === 1 && totals[m] >= band[0]) {
        const label = m.charAt(0).toUpperCase() + m.slice(1);
        notes.push({ level: 'info', text: `${label} takes all ${fmtSets(totals[m])} sets in one session. Two sessions per muscle per week is the default scheduling when the week allows it; one session is an acceptable fallback.` });
      }
    }
    if (program.goal === 'strength') {
      const pTotals = weeklyPatternTotals(program);
      for (const p of ['push', 'pull', 'squat', 'hinge']) {
        const sessionsWith = new Set();
        program.sessions.forEach(s => s.exercises.forEach(e => { if (patternOf(e) === p && e.sets > 0) sessionsWith.add(s); }));
        if (sessionsWith.size === 1 && pTotals[p] > 0) {
          notes.push({ level: 'info', text: `Strength goal: the ${p} pattern appears in one session. Two or more exposures of each pattern per week fit the practice evidence; this is a preference, not a requirement.` });
        }
      }
    }
  }

  return notes;
}

// ---------------------------------------------------------------------------
// "Why this program" block (ROADMAP Phase 1 output requirement)
// ---------------------------------------------------------------------------

function whyThisProgram(program) {
  const band = bandFor(program);
  const [dLo, dHi] = RIR_DEFAULT[program.goal] || RIR_DEFAULT.hypertrophy;
  const out = [];
  if (program.availability === 'reduced') {
    const floor = program.olderFloor ? REDUCED_FLOOR_OLDER : REDUCED_FLOOR;
    out.push(`Reduced week: ${floor.setsPerPattern[0]}-${floor.setsPerPattern[1]} hard sets per movement pattern. Loads and effort stay unchanged.`);
  } else if (program.goal === 'maintain') {
    out.push(`Maintenance: ${band[0]}-${band[1]} fractional sets per muscle per week. Load and effort stay high.`);
  } else if (program.sessionLength === 'snack') {
    out.push('Snack: a short pattern-coverage session.');
  } else {
    out.push(`Volume: target ${band[0]}-${band[1]} fractional weekly sets per muscle.`);
  }
  out.push(`Effort: working sets default to ${dLo}-${dHi} RIR. Failure is opt-in and stays off the same pattern within about ${FAILURE_SPACING_HOURS} hours.`);
  out.push('Frequency: scheduling only. Spread weekly sets across sessions.');
  out.push('Supersets: straight sets are the default. Pairs are push with pull, or squat with hinge.');
  out.push('Progression: double progression. Add reps to the top of the range, then add load.');
  out.push('Rest: no scheduled deloads. Rest stays user-initiated.');
  const used = new Set((program.sessions || []).flatMap(s => (s.exercises || []).map(e => e.name)));
  const usesIds = ids => EXERCISE_LIBRARY.some(e => ids.includes(e.id) && used.has(e.name));
  if (usesIds(BRIEF_08_IDS) || used.has('Crunch')) {
    out.push('Core movements in this program cover the core pattern.');
  }
  if (usesIds(SHOULDER_OPTION_IDS)) {
    out.push('Shoulder movement options in this program are optional accessories.');
  }
  return out;
}

// ---------------------------------------------------------------------------
// Program generation from the decision rules
// ---------------------------------------------------------------------------

function volumeTargets(goal, experience) {
  // Targets sit at the low end of the productive band (brief 02 rule 3: the
  // engine targets the low end of the band). Novice scale keeps inside 8-12.
  const base = { chest: 12, back: 12, shoulders: 10, biceps: 10, triceps: 10,
    quads: 11, hamstrings: 11, glutes: 10, calves: 10, core: 10 };
  const scale = (k) => {
    const out = {};
    for (const m in base) out[m] = Math.round(base[m] * k);
    return out;
  };
  if (goal === 'strength') return { chest: 10, back: 10, shoulders: 10, biceps: 10, triceps: 10, quads: 10, hamstrings: 10, glutes: 10, calves: 10, core: 10 };
  if (goal === 'endurance') return { chest: 11, back: 11, shoulders: 10, biceps: 10, triceps: 10, quads: 10, hamstrings: 10, glutes: 10, calves: 10, core: 10 };
  if (goal === 'health') return { chest: 10, back: 11, shoulders: 10, biceps: 10, triceps: 10, quads: 10, hamstrings: 10, glutes: 10, calves: 10, core: 10 };
  return experience === 'novice' ? scale(0.75) : base;
}

function requirePatternCoverage(lib) {
  const missing = missingPatterns(lib);
  if (missing.length) {
    throw new Error(`Cannot generate a program: no available exercise for the ${missing.join(', ')} pattern` +
      ' after the equipment and avoid filters. Add equipment or clear the avoid entries covering it.');
  }
}

function pushupOnlyIfNeeded(lib) {
  // A shoulder press is a loaded push, but it does not train chest.
  const loadedChestPress = lib.some(e => e.muscle === 'chest' && e.compound && e.id !== 'pushup');
  return loadedChestPress ? lib.filter(e => e.id !== 'pushup') : lib;
}

function generateLib(settings) {
  const owned = EXERCISE_LIBRARY.filter(e => e.id !== 'rdl' && isOwned(settings, e) && !isAvoided(settings, e));
  const extras = [];
  if (settings.lowerBackOptions) extras.push(...LOWER_BACK_OPTION_IDS);
  if (settings.shoulderOptions) extras.push(...SHOULDER_OPTION_IDS);
  const lib = owned.filter(e => e.generate !== false || extras.includes(e.id));
  // Nordic stays manual unless bodyweight-only generation has no other hamstring primary.
  const bodyweightOnly = Array.isArray(settings.equipment) && settings.equipment.length === 0;
  if (bodyweightOnly && !lib.some(e => e.muscle === 'hamstrings')) {
    const nordic = owned.find(e => e.id === 'nordic');
    if (nordic) lib.push(nordic);
  }
  return pushupOnlyIfNeeded(lib);
}

function snackSessions(settings, n, lib) {
  const sessions = [];
  for (let i = 0; i < n; i++) {
    const exercises = [];
    const used = new Set();
    const pick = pattern => {
      const available = e => patternOf(e) === pattern && !used.has(e.id);
      // Prefer a hamstring hinge when the library has one (bodyweight Nordic).
      if (pattern === 'hinge') {
        const ham = lib.find(e => available(e) && e.muscle === 'hamstrings');
        if (ham) return ham;
      }
      return lib.find(e => available(e) && e.compound) || lib.find(available);
    };
    let letter = 0;
    for (const [a, b] of [['push', 'pull'], ['squat', 'hinge']]) {
      const left = pick(a);
      const right = pick(b);
      if (left && right) {
        used.add(left.id);
        used.add(right.id);
        // Strength keeps heavy compounds on straight sets (brief 01).
        const pair = settings.goal === 'strength' ? null : ['A', 'B'][letter++];
        exercises.push(makeExercise(left, settings.goal, { sets: 2, pair }));
        exercises.push(makeExercise(right, settings.goal, { sets: 2, pair }));
      } else if (left || right) {
        // Keep the remaining lower-body pattern when the squat/hinge pair cannot form.
        const only = left || right;
        used.add(only.id);
        exercises.push(makeExercise(only, settings.goal, { sets: 2 }));
      }
      if (letter >= 2) break;
    }
    const core = pick('core');
    if (core) exercises.push(makeExercise(core, settings.goal, { sets: 2 }));
    const addOption = ids => {
      const entry = lib.find(e => ids.includes(e.id) && !used.has(e.id));
      if (!entry) return;
      used.add(entry.id);
      exercises.push(makeExercise(entry, settings.goal, { sets: 2 }));
    };
    // Enabled toggles add one library option from that set.
    if (settings.lowerBackOptions) addOption(LOWER_BACK_OPTION_IDS);
    if (settings.shoulderOptions) addOption(SHOULDER_OPTION_IDS);
    sessions.push({ name: `Session ${i + 1}`, exercises });
  }
  return sessions;
}

function resolvedMinutes(settings) {
  if (settings.sessionLength && Object.prototype.hasOwnProperty.call(SESSION_LENGTHS, settings.sessionLength)) {
    return SESSION_LENGTHS[settings.sessionLength];
  }
  return settings.minutesPerSession ?? null;
}

function coerceMinutes(value) {
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return value;
}

function generateProgram(settings) {
  if (!settings || typeof settings !== 'object') {
    throw new Error('generateProgram requires a settings object.');
  }
  if (!RIR_DEFAULT[settings.goal]) {
    throw new Error('generateProgram goal must be one of hypertrophy, strength, endurance, health, maintain.');
  }
  if (!BAND_GROWTH[settings.experience]) {
    throw new Error('generateProgram experience must be novice or experienced.');
  }
  if (settings.availability !== 'normal' && settings.availability !== 'reduced') {
    throw new Error('generateProgram availability must be normal or reduced.');
  }
  if (!Number.isInteger(settings.sessionsPerWeek) || settings.sessionsPerWeek < 1 || settings.sessionsPerWeek > 6) {
    throw new Error('generateProgram sessionsPerWeek must be an integer from 1 to 6.');
  }
  if (settings.equipment != null && !(Array.isArray(settings.equipment) && settings.equipment.every(v => typeof v === 'string' && v !== ''))) {
    throw new Error('generateProgram equipment must be a list of names.');
  }
  if (Array.isArray(settings.equipment) && settings.equipment.some(v => !EQUIPMENT_TYPES.includes(v))) {
    throw new Error('generateProgram equipment must be barbell, dumbbell, bands, bench, or machine.');
  }
  for (const key of ['olderFloor', 'failureOptIn', 'lowerBackOptions', 'shoulderOptions']) {
    if (settings[key] != null && typeof settings[key] !== 'boolean') {
      throw new Error(`generateProgram ${key} must be true or false.`);
    }
  }
  if (settings.avoid != null && !(Array.isArray(settings.avoid) && settings.avoid.every(v => typeof v === 'string'))) {
    throw new Error('generateProgram avoid must be a list of names.');
  }
  // Designer and ROADMAP default the higher reduced-week floor on.
  settings = { ...settings, olderFloor: settings.olderFloor == null ? true : settings.olderFloor };
  const requested = settings.sessionsPerWeek;
  let lib = generateLib(settings);
  const onFloor = settings.goal === 'maintain' || settings.availability === 'reduced';
  const n = onFloor ? clamp(requested, 1, 2) : requested;
  // Owned hamstring hinge when the auto library has none; Nordic, not RDL.
  if (!lib.some(e => e.muscle === 'hamstrings')) {
    const nordic = EXERCISE_LIBRARY.find(e => e.id === 'nordic');
    if (nordic && isOwned(settings, nordic) && !isAvoided(settings, nordic)) lib = lib.concat([nordic]);
  }
  requirePatternCoverage(lib);
  const minutes = coerceMinutes(resolvedMinutes({ ...settings, minutesPerSession: coerceMinutes(settings.minutesPerSession) }));
  // Maintain and reduced weeks keep the floor path even when the session is a snack.
  const sessions = onFloor
    ? floorSessions(settings, n, lib)
    : (settings.sessionLength === 'snack' ? snackSessions(settings, n, lib) : growthSessions(settings, n, lib));
  const trims = minutes == null ? []
    : sessions.flatMap(s => fitToBudget(s, minutes));
  const program = assembleProgram({ ...settings, minutesPerSession: minutes }, sessions, trims);
  const error = programError(program);
  if (error) throw new Error(error);
  return program;
}

// One exercise per required pattern in every session, then more sets until each
// muscle reaches its weekly target. No session goes over SESSION_MUSCLE_CAP.
function growthSessions(settings, n, lib) {
  const targets = volumeTargets(settings.goal, settings.experience);
  const totals = {};
  const uses = {};
  const sessions = [];
  for (let i = 0; i < n; i++) sessions.push({ name: `Session ${i + 1}`, exercises: [] });

  const left = m => targets[m] - (totals[m] || 0);
  const leastUsed = (a, b) => (uses[a.id] || 0) - (uses[b.id] || 0);
  const setCount = session => session.exercises.reduce((sum, e) => sum + e.sets, 0);
  const find = (session, entry) => session.exercises.find(e => e.name === entry.name);

  const capRoom = (session, entry) => {
    const t = sessionMuscleTotals(session);
    const helpers = entry.synergists.map(m => (SESSION_MUSCLE_CAP - (t[m] || 0)) / 0.5);
    return Math.floor(Math.min(SESSION_MUSCLE_CAP - (t[entry.muscle] || 0), ...helpers));
  };

  const add = (session, entry, sets) => {
    const existing = find(session, entry);
    if (existing) existing.sets += sets;
    else session.exercises.push(makeExercise(entry, settings.goal, { sets }));
    totals[entry.muscle] = (totals[entry.muscle] || 0) + sets;
    for (const m of entry.synergists) totals[m] = (totals[m] || 0) + sets * 0.5;
    uses[entry.id] = (uses[entry.id] || 0) + 1;
  };

  sessions.forEach((session, si) => {
    for (const slot of [['push'], ['pull'], ['squat', 'hinge'], ['core']]) {
      const pool = lib.filter(e => slot.includes(patternOf(e)));
      let compounds = pool.filter(e => e.compound);
      if (slot.includes('push')) {
        const loaded = compounds.filter(e => e.id !== 'pushup');
        if (loaded.length) compounds = loaded;
      }
      const entry = (compounds.length ? compounds : pool)
        .sort((a, b) => left(b.muscle) - left(a.muscle) || leastUsed(a, b))[0];
      add(session, entry, clamp(Math.ceil(left(entry.muscle) / (n - si)), 1, 3));
    }
  });

  // A new exercise in the emptiest session first, more sets of one already there second.
  const place = (m) => {
    const pool = lib.filter(e => e.muscle === m).sort(leastUsed);
    const byLoad = [...sessions].sort((a, b) => setCount(a) - setCount(b));
    for (const repeat of [false, true]) {
      for (const entry of pool) {
        for (const session of byLoad) {
          const existing = find(session, entry);
          if (!!existing !== repeat) continue;
          const sets = Math.min(clamp(Math.round(left(m)), 1, 3), capRoom(session, entry), 10 - (existing ? existing.sets : 0));
          if (sets >= 1) { add(session, entry, sets); return true; }
        }
      }
    }
    return false;
  };

  // Muscles with compound lifts go first, because those lifts also feed the others.
  const hasCompound = m => EXERCISE_LIBRARY.some(e => e.muscle === m && e.compound);
  for (const group of [MUSCLES.filter(hasCompound), MUSCLES.filter(m => !hasCompound(m))]) {
    let open = group;
    while ((open = open.filter(m => left(m) > 0.4)).length) {
      const m = [...open].sort((a, b) => left(b) - left(a))[0];
      if (!place(m)) open = open.filter(x => x !== m);
    }
  }

  for (const session of sessions) session.exercises.sort((a, b) => b.compound - a.compound);
  return sessions;
}

// Cuts sets until the rough estimate fits, and returns what it cut.
function fitToBudget(session, minutes) {
  const before = session.exercises.map(e => ({ exercise: e, sets: e.sets }));
  while (estimateSessionMinutes(session) > minutes) {
    const list = session.exercises;
    const extra = tier => tier.filter(e => e.sets > 1).sort((a, b) => b.sets - a.sets)[0];
    const spare = tier => tier.find(e => !missingPatterns(list.filter(x => x !== e)).length);
    const [isolation, compound] = [false, true].map(c => list.filter(e => e.compound === c).reverse());
    const cut = extra(isolation) || spare(isolation) || extra(compound) || spare(compound);
    if (!cut) {
      const least = estimateSessionMinutes(session);
      throw new Error(`Cannot generate a program: ${session.name} needs at least ${least} minutes for one set of each required` +
        ` movement pattern, ${least - minutes} minutes over the ${minutes}-minute budget. Raise the minutes per session.`);
    }
    if (cut.sets > 1) cut.sets -= 1;
    else list.splice(list.indexOf(cut), 1);
  }
  return before
    .map(b => ({ session: session.name, name: b.exercise.name, from: b.sets, to: session.exercises.includes(b.exercise) ? b.exercise.sets : 0 }))
    .filter(t => t.to < t.from);
}

// Brief 07 floor program (maintenance and reduced weeks): 1-2 sessions,
// 1-2 hard sets per movement pattern per week (2-3 on the older floor),
// loads and RIR unchanged from the goal defaults, pattern coverage kept.
// Sets are cut before sessions and sessions before load (rule 1).
function floorSessions(settings, n, lib) {
  const older = settings.goal !== 'maintain' && settings.olderFloor;
  const sp = older ? 3 : 2;
  const a = Math.ceil(sp / 2);
  const b = Math.floor(sp / 2);
  const layout = n === 1
    ? [[['bench', sp], ['row', 1], ['pulldown', 1], ['squat', sp], ['deadlift', sp], ['hipthrust', sp], ['crunch', sp], ['curl', 1], ['pushdown', 1], ['latraise', 1]]]
    : [[['bench', a], ['row', a], ['squat', a], ['deadlift', b], ['crunch', a], ['latraise', 1]],
      [['incline', b], ['pulldown', b], ['squat', b], ['legcurl', a], ['hipthrust', a], ['deadbug', b], ['curl', 1], ['pushdown', 1]]];

  const sessions = layout.map((slots, i) => {
    const exercises = [];
    for (const [id, sets] of slots) {
      const wanted = EXERCISE_LIBRARY.find(e => e.id === id);
      const samePattern = lib.filter(e => patternOf(e) === wanted.pattern);
      const sameMuscle = samePattern.filter(e => e.muscle === wanted.muscle);
      const required = wanted.compound || wanted.pattern === 'core';
      const pool = sameMuscle.length || !required ? sameMuscle : samePattern;
      // Empty pool: an arm or shoulder extra, or a squat/hinge whose partner covers the session.
      if (!pool.length) continue;
      const inSession = e => exercises.find(x => x.name === e.name);
      const entry = pool.find(e => e.id === id && !inSession(e)) || pool.find(e => !inSession(e));
      if (entry) exercises.push(makeExercise(entry, settings.goal, { sets }));
      else inSession(pool[0]).sets += sets;
    }
    const used = new Set(exercises.map(e => e.name));
    const addOption = ids => {
      const entry = lib.find(e => ids.includes(e.id) && !used.has(e.name));
      if (!entry) return;
      used.add(entry.name);
      // Reduced weeks keep toggle extras at 1 set so pattern totals stay near the floor.
      const sets = settings.availability === 'reduced' ? 1 : 2;
      exercises.push(makeExercise(entry, settings.goal, { sets }));
    };
    // Enabled toggles add one library option from that set.
    if (settings.lowerBackOptions) addOption(LOWER_BACK_OPTION_IDS);
    if (settings.shoulderOptions) addOption(SHOULDER_OPTION_IDS);
    return { name: `Session ${i + 1}`, exercises };
  });
  const gluteSets = sessions => sessions.flatMap(s => s.exercises).reduce((sum, ex) => {
    if (ex.muscle === 'glutes') return sum + ex.sets;
    if ((ex.synergists || []).includes('glutes')) return sum + ex.sets * 0.5;
    return sum;
  }, 0);
  // Hip thrust needs barbell and bench; bump an owned glute helper when the floor is short.
  if (gluteSets(sessions) < 2) {
    const helper = sessions.flatMap(s => s.exercises).find(ex => ex.muscle === 'glutes' || (ex.synergists || []).includes('glutes'));
    if (helper && helper.sets < 10) helper.sets += 1;
  }
  return sessions;
}

function cloneProgram(program) { return JSON.parse(JSON.stringify(program)); }

function ensureLog(program) {
  if (!Array.isArray(program.progressionLog)) program.progressionLog = [];
}

function logRow(program, exercise, field, from, to, reason, brief) {
  ensureLog(program);
  program.progressionLog.push({ exercise, field, from, to, reason, brief });
}

function roundLoad(n) { return Math.round(n * 1000) / 1000; }

function hasNumber(v) { return typeof v === 'number' && Number.isFinite(v); }

function hasLoadStep(ex) { return hasNumber(ex.load) && hasNumber(ex.loadStep) && ex.loadStep > 0; }

function clampRir(program, ex) {
  if (ex.rir === 0 && program.failureOptIn) return false;
  if (!Number.isInteger(ex.rir) || ex.rir < 1) {
    ex.rir = 1;
    return true;
  }
  return false;
}

function logRirClamp(program, ex, from) {
  logRow(program, ex.name, 'rir', from, ex.rir,
    'Failure stays opt-in. The engine clamped the RIR target to 1 because failure was not opted in (brief 03).',
    '03');
}

function completeRepList(list, sets) {
  if (!Array.isArray(list) || list.length !== sets) return null;
  if (!list.every(n => Number.isInteger(n) && n >= 0 && n <= 600)) return null;
  return list.slice();
}

function lastRepList(ex) { return completeRepList(ex.lastReps, ex.sets); }

function lastSessionKey(ex) {
  return JSON.stringify({
    lastReps: Array.isArray(ex.lastReps) ? ex.lastReps : null,
    lastRir: hasNumber(ex.lastRir) ? ex.lastRir : null,
    lastLoad: hasNumber(ex.lastLoad) ? ex.lastLoad : null
  });
}

function sameReps(a, b) {
  return a.length === b.length && a.every((n, i) => n === b[i]);
}

function sessionDropped(ex) {
  const last = completeRepList(ex.lastReps, ex.sets);
  const prev = completeRepList(ex.prevReps, ex.sets);
  if (!last || !prev) return false;
  const lastTotal = last.reduce((sum, n) => sum + n, 0);
  const prevTotal = prev.reduce((sum, n) => sum + n, 0);
  if (lastTotal < prevTotal) return true;
  return sameReps(last, prev) && hasNumber(ex.lastLoad) && hasNumber(ex.prevLoad) && ex.lastLoad < ex.prevLoad;
}

function easeReps(reps) { return reps.map(n => Math.max(0, Math.min(n, n - 1))); }

function canEase(ex) { return hasLoadStep(ex) || !!lastRepList(ex); }

// Brief 05 rule 3: user-initiated recovery week. Halve set counts, keep
// loads (reps) and RIR, never delete training entirely.
function applyRecoveryWeek(program) {
  const copy = cloneProgram(program);
  for (const session of copy.sessions) {
    for (const ex of session.exercises) {
      const rirFrom = ex.rir;
      if (clampRir(copy, ex)) logRirClamp(copy, ex, rirFrom);
      const from = ex.sets;
      ex.sets = Math.max(1, Math.ceil(ex.sets / 2));
      logRow(copy, ex.name, 'sets', from, ex.sets,
        'Recovery week halves sets and keeps loads and effort (brief 05). Rest stays user-initiated.', '05');
    }
  }
  copy.availability = 'reduced';
  copy.trims = [];
  return copy;
}

function applyProgression(program) {
  const copy = cloneProgram(program);
  for (const session of copy.sessions) {
    for (const ex of session.exercises) {
      const last = lastRepList(ex);
      if (!last) continue;
      if (ex.appliedFrom === lastSessionKey(ex)) continue;
      const rirFrom = ex.rir;
      if (clampRir(copy, ex)) logRirClamp(copy, ex, rirFrom);
      const pastTarget = hasNumber(ex.lastRir) && ex.lastRir < ex.rir;
      if (pastTarget) {
        logRow(copy, ex.name, 'rir', ex.rir, ex.rir,
          'Last RIR was closer to failure than the target. The RIR target stays, load is not added, and the log records that the lifter trained past the target RIR (brief 03).',
          '03');
      }
      const allTop = last.every(n => n >= ex.repMax);
      if (allTop) {
        if (pastTarget) {
          ex.appliedFrom = lastSessionKey(ex);
          continue;
        }
        if (!hasNumber(ex.lastRir)) {
          logRow(copy, ex.name, 'load', ex.load ?? null, ex.load ?? null,
            'Every working set reached the top of the range, but last RIR was missing. The load add waits until last RIR is entered.',
            '03');
          ex.appliedFrom = lastSessionKey(ex);
          continue;
        }
        if (hasLoadStep(ex)) {
          const from = ex.load;
          ex.load = roundLoad(ex.load + ex.loadStep);
          const fromReps = ex.nextReps || last;
          ex.nextReps = Array(ex.sets).fill(ex.repMin);
          logRow(copy, ex.name, 'load', from, ex.load,
            'Every working set reached the top of the range at or easier than the target RIR. Double progression adds one load step and returns the next target to the bottom of the range.',
            'roadmap');
          logRow(copy, ex.name, 'nextReps', fromReps, ex.nextReps,
            'After the load step, the next rep target returns to the bottom of the stored range.',
            'roadmap');
        } else {
          logRow(copy, ex.name, 'load', ex.load ?? null, ex.load ?? null,
            hasNumber(ex.load)
              ? 'Every working set reached the top of the range, but the load step is missing. The engine does not invent a load step.'
              : 'Every working set reached the top of the range, but no load is stored. The engine does not invent a load number.',
            'roadmap');
        }
        ex.appliedFrom = lastSessionKey(ex);
        continue;
      }
      const next = last.map(n => (n >= ex.repMax ? ex.repMax : Math.min(ex.repMax, n + 1)));
      const fromReps = ex.nextReps || last;
      ex.nextReps = next;
      logRow(copy, ex.name, 'nextReps', fromReps, next,
        'At least one working set finished below the top of the range. Double progression adds one rep on unfinished sets and keeps load. Adds stop at the top of the range.',
        'roadmap');
      ex.appliedFrom = lastSessionKey(ex);
    }
  }
  return copy;
}

function easeExercise(copy, ex, reason, brief) {
  if (!canEase(ex)) return;
  const rirFrom = ex.rir;
  if (clampRir(copy, ex)) logRirClamp(copy, ex, rirFrom);
  if (hasLoadStep(ex)) {
    const from = ex.load;
    ex.load = Math.max(0, roundLoad(ex.load - ex.loadStep));
    logRow(copy, ex.name, 'load', from, ex.load, reason, brief);
    return;
  }
  const last = lastRepList(ex);
  const from = Array.isArray(ex.nextReps) && ex.nextReps.length === ex.sets ? ex.nextReps : last;
  ex.nextReps = easeReps(from);
  logRow(copy, ex.name, 'nextReps', from, ex.nextReps,
    reason + ' No load is stored, so the next rep target eases by one and no load number is invented.',
    brief);
}

function applyFatigueEase(program) {
  const copy = cloneProgram(program);
  for (const session of copy.sessions) {
    for (const ex of session.exercises) {
      easeExercise(copy, ex,
        'User-declared fatigue: ease the next session by one load step (brief 05). Persistent exhaustion or illness routes to a qualified professional.',
        '05');
    }
  }
  return copy;
}

function applyTwoSessionDrop(program) {
  const copy = cloneProgram(program);
  for (const session of copy.sessions) {
    for (const ex of session.exercises) {
      if (!sessionDropped(ex)) continue;
      easeExercise(copy, ex,
        'User-entered two-session drop: ease the next session by one load step (brief 05). This is a one-session cut, not a scheduled rest week.',
        '05');
    }
  }
  return copy;
}

function applyMissedWeek(program, weeksOff) {
  const copy = cloneProgram(program);
  const weeks = Number(weeksOff);
  if (![1, 2, 3].includes(weeks)) return copy;
  for (const session of copy.sessions) {
    for (const ex of session.exercises) {
      easeExercise(copy, ex,
        `Missed-week return after ${weeks} user-declared week${weeks === 1 ? '' : 's'} off (1 to 3 weeks): resume the same routine with load backed off one step for the first session back (brief 05).`,
        '05');
    }
  }
  return copy;
}

function assembleProgram(settings, sessions, trims) {
  return {
    format: 'hevy-routine-program/1',
    name: settings.name || 'My program',
    goal: settings.goal,
    sessionsPerWeek: sessions.length,
    experience: settings.experience,
    availability: settings.availability,
    olderFloor: !!settings.olderFloor,
    failureOptIn: !!settings.failureOptIn,
    priorityMuscle: settings.priorityMuscle || '',
    equipment: settings.equipment || null,
    avoid: settings.avoid || [],
    minutesPerSession: settings.minutesPerSession ?? null,
    sessionLength: settings.sessionLength || null,
    lowerBackOptions: !!settings.lowerBackOptions,
    shoulderOptions: !!settings.shoulderOptions,
    trims,
    scheme: 'double-progression',
    progressionLog: [],
    sessions
  };
}

// ---------------------------------------------------------------------------
// Program file check. Returns null for a usable file, or a sentence naming the
// first field that is not. Fields added after the first release are optional.
// ---------------------------------------------------------------------------

const isText = v => typeof v === 'string' && v !== '';
const isName = v => isText(v) && v.length <= 80;
const isFlag = v => typeof v === 'boolean';
const isWhole = (lo, hi) => v => Number.isInteger(v) && v >= lo && v <= hi;
const isOneOf = list => v => list.includes(v);
const isListOf = check => v => Array.isArray(v) && v.every(check);
const optional = check => v => v == null || check(v);

const PROGRAM_FIELDS = [
  ['name', isName, 'text of 80 characters or fewer'],
  ['goal', isOneOf(Object.keys(RIR_DEFAULT)), `one of ${Object.keys(RIR_DEFAULT).join(', ')}`],
  ['experience', isOneOf(Object.keys(BAND_GROWTH)), 'novice or experienced'],
  ['availability', isOneOf(['normal', 'reduced']), 'normal or reduced'],
  ['olderFloor', optional(isFlag), 'true or false'],
  ['failureOptIn', optional(isFlag), 'true or false'],
  ['priorityMuscle', optional(isOneOf(['', ...MUSCLES])), 'empty or a muscle name'],
  ['equipment', optional(v => isListOf(isOneOf(EQUIPMENT_TYPES))(v) && new Set(v).size === v.length), 'a list of unique barbell, dumbbell, bands, bench, or machine names'],
  ['avoid', optional(isListOf(isText)), 'a list of names'],
  ['minutesPerSession', optional(v => v === null || (Number.isFinite(v) && v >= 10)), 'null or a number of 10 or more'],
  ['sessionLength', optional(isOneOf(['snack', 'shorter', 'longer'])), 'snack, shorter or longer'],
  ['lowerBackOptions', optional(isFlag), 'true or false'],
  ['shoulderOptions', optional(isFlag), 'true or false'],
  ['trims', optional(isListOf(t => t && isText(t.session) && isText(t.name) && isWhole(1, 600)(t.from) && isWhole(0, 600)(t.to))), 'a list of set cuts'],
  ['scheme', optional(isOneOf(['double-progression'])), 'double-progression'],
  ['progressionLog', optional(isListOf(r => r && isText(r.exercise) && isText(r.field) && 'from' in r && 'to' in r && isText(r.reason) && isText(r.brief))), 'a list of progression log rows'],
  ['sessionsPerWeek', optional(isWhole(1, 6)), 'a whole number from 1 to 6'],
  ['sessions', v => Array.isArray(v) && v.length > 0 && v.length <= 6, 'a list of 1 to 6 sessions']
];
const SESSION_FIELDS = [
  ['name', isName, 'text of 80 characters or fewer'],
  ['exercises', v => Array.isArray(v) && v.length > 0, 'a list with at least one exercise']
];
const EXERCISE_FIELDS = [
  ['name', isName, 'text of 80 characters or fewer'],
  ['pattern', isOneOf(PATTERNS), `one of ${PATTERNS.join(', ')}`],
  ['muscle', isOneOf(MUSCLES), `one of ${MUSCLES.join(', ')}`],
  ['synergists', optional(isListOf(isOneOf(MUSCLES))), 'a list of muscle names'],
  ['compound', optional(isFlag), 'true or false'],
  ['sets', isWhole(1, 10), 'a whole number from 1 to 10'],
  ['repMin', isWhole(1, 600), 'a whole number from 1 to 600'],
  ['repMax', isWhole(1, 600), 'a whole number from 1 to 600'],
  ['unit', optional(isOneOf(['reps', 'seconds'])), 'reps or seconds'],
  ['rir', isWhole(0, 5), 'a whole number from 0 to 5'],
  ['pair', optional(isOneOf(['A', 'B', 'C'])), 'A, B, C or null'],
  ['load', optional(v => Number.isFinite(v) && v >= 0), 'a number of 0 or more'],
  ['loadStep', optional(v => Number.isFinite(v) && v > 0), 'a number above 0'],
  ['lastReps', optional(isListOf(isWhole(0, 600))), 'a list of whole numbers from 0 to 600'],
  ['lastRir', optional(isWhole(0, 5)), 'a whole number from 0 to 5'],
  ['lastLoad', optional(v => Number.isFinite(v) && v >= 0), 'a number of 0 or more'],
  ['prevReps', optional(isListOf(isWhole(0, 600))), 'a list of whole numbers from 0 to 600'],
  ['prevLoad', optional(v => Number.isFinite(v) && v >= 0), 'a number of 0 or more'],
  ['nextReps', optional(isListOf(isWhole(0, 600))), 'a list of whole numbers from 0 to 600'],
  ['appliedFrom', optional(isText), 'text']
];

function fieldError(where, item, fields) {
  const bad = fields.find(([key, check]) => !check((item || {})[key]));
  return bad ? `${where}: "${bad[0]}" must be ${bad[2]}.` : null;
}

function programError(data) {
  if (!data || data.format !== 'hevy-routine-program/1') return 'It is not a hevy-routine-program/1 file.';
  let error = fieldError('Program settings', data, PROGRAM_FIELDS);
  if (!error && data.sessionsPerWeek != null && data.sessionsPerWeek !== data.sessions.length) {
    error = 'Program settings: "sessionsPerWeek" must match the number of sessions.';
  }
  for (let si = 0; !error && si < data.sessions.length; si++) {
    const session = data.sessions[si];
    const where = `Session ${si + 1}`;
    error = fieldError(where, session, SESSION_FIELDS);
    const names = new Set();
    for (let ei = 0; !error && ei < session.exercises.length; ei++) {
      const ex = session.exercises[ei];
      error = fieldError(`${where}, exercise ${ei + 1}`, ex, EXERCISE_FIELDS);
      if (!error && ex.repMin > ex.repMax) error = `${where}, exercise ${ei + 1}: "repMax" must be at least "repMin".`;
      const lib = !error && EXERCISE_LIBRARY.find(entry => entry.name === ex.name);
      if (lib && lib.id === 'rdl') error = `${where}, exercise ${ei + 1}: Romanian deadlift is left out of this designer.`;
      if (lib && (ex.pattern !== lib.pattern || ex.muscle !== lib.muscle)) {
        error = `${where}, exercise ${ei + 1}: library exercise pattern and muscle must match the library.`;
      }
      if (!error && ex.rir === 0 && data.failureOptIn !== true) {
        error = `${where}, exercise ${ei + 1}: "rir" of 0 needs failure opt-in.`;
      }
      if (!error && names.has(ex.name)) error = `${where}: duplicate exercise name "${ex.name}".`;
      if (!error) names.add(ex.name);
    }
    if (!error) {
      const counts = {};
      for (const ex of session.exercises) {
        if (ex.pair) counts[ex.pair] = (counts[ex.pair] || 0) + 1;
      }
      const bad = Object.keys(counts).find(id => counts[id] !== 2);
      if (bad) error = `${where}: superset group ${bad} must have exactly two exercises.`;
    }
  }
  return error;
}

function csvCell(value) {
  let text = value == null ? '' : String(value);
  // Sheets treats a leading = + - @ as a formula. Prefix a quote on text cells only.
  if (typeof value === 'string' && /^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvText(value) {
  const text = value == null ? '' : String(value);
  return /^'[=+\-@]/.test(text) ? text.slice(1) : text;
}

function csvRow(cells) {
  return cells.map(csvCell).join(',');
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i += 1; }
        else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') { quoted = true; continue; }
    if (ch === ',') { row.push(cell); cell = ''; continue; }
    if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      continue;
    }
    cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function listCell(value) {
  return Array.isArray(value)
    ? value.map(part => String(part).replace(/\\/g, '\\\\').replace(/;/g, '\\;')).join('; ')
    : '';
}

function parseListCell(text) {
  const raw = String(text || '');
  const parts = [];
  let current = '';
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '\\' && (raw[i + 1] === ';' || raw[i + 1] === '\\')) {
      current += raw[i + 1];
      i += 1;
      continue;
    }
    if (raw[i] === ';') {
      const part = current.trim();
      if (part) parts.push(part);
      current = '';
      continue;
    }
    current += raw[i];
  }
  const last = current.trim();
  if (last) parts.push(last);
  return parts.length ? parts : undefined;
}

function parseLogCell(text) {
  const raw = text == null ? '' : String(text).trim();
  if (!raw) return undefined;
  if (raw.includes(',')) {
    const parts = raw.split(',').map(part => part.trim());
    if (parts.length && parts.every(part => /^-?\d+$/.test(part))) return parts.map(Number);
  }
  return parseNumberCell(raw);
}

function parseNumberCell(text) {
  if (text == null || String(text).trim() === '') return undefined;
  const n = Number(text);
  return Number.isFinite(n) ? n : text;
}

function parseIntCell(text) {
  if (text == null || String(text).trim() === '') return undefined;
  const n = Number(text);
  return Number.isInteger(n) ? n : text;
}

function parseBoolCell(text) {
  const raw = String(text == null ? '' : text).trim().toLowerCase();
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return text === '' || text == null ? undefined : text;
}

function parseRepCell(text) {
  const parts = parseListCell(text);
  if (!parts) return undefined;
  return parts.map(part => {
    const n = Number(part);
    return Number.isInteger(n) ? n : part;
  });
}

const CSV_SETTING_ROWS = [
  ['Format', 'format'],
  ['Name', 'name'],
  ['Goal', 'goal'],
  ['Experience', 'experience'],
  ['Availability', 'availability'],
  ['Older floor', 'olderFloor'],
  ['Failure opt-in', 'failureOptIn'],
  ['Priority muscle', 'priorityMuscle'],
  ['Equipment', 'equipment'],
  ['Avoid', 'avoid'],
  ['Minutes per session', 'minutesPerSession'],
  ['Session length', 'sessionLength'],
  ['Lower back options', 'lowerBackOptions'],
  ['Shoulder options', 'shoulderOptions'],
  ['Sessions per week', 'sessionsPerWeek'],
  ['Scheme', 'scheme']
];

const CSV_EXERCISE_HEADER = [
  'Session', 'Exercise', 'Pattern', 'Muscle', 'Synergists', 'Compound', 'Sets',
  'Rep min', 'Rep max', 'Unit', 'RIR', 'Superset', 'Load', 'Load step',
  'Last reps', 'Last RIR', 'Last load', 'Prev reps', 'Prev load', 'Next reps', 'Applied from'
];

function programToCsv(program) {
  const lines = [];
  for (const [label, key] of CSV_SETTING_ROWS) {
    let value = program[key];
    if (key === 'format') value = 'hevy-routine-program/1';
    if (Array.isArray(value)) value = listCell(value);
    if (typeof value === 'boolean') value = value ? 'true' : 'false';
    lines.push(csvRow([label, value == null ? '' : value]));
  }
  lines.push('');
  lines.push(csvRow(CSV_EXERCISE_HEADER));
  let wroteSession = false;
  for (const session of program.sessions || []) {
    if (wroteSession) lines.push('');
    wroteSession = true;
    for (const ex of session.exercises || []) {
      lines.push(csvRow([
        session.name, ex.name, ex.pattern, ex.muscle, listCell(ex.synergists),
        ex.compound == null ? '' : (ex.compound ? 'true' : 'false'),
        ex.sets, ex.repMin, ex.repMax, ex.unit || 'reps', ex.rir, ex.pair || '',
        ex.load, ex.loadStep, listCell(ex.lastReps), ex.lastRir, ex.lastLoad,
        listCell(ex.prevReps), ex.prevLoad, listCell(ex.nextReps), ex.appliedFrom || ''
      ]));
    }
  }
  lines.push('');
  lines.push(csvRow(['Muscle', 'Weekly sets']));
  const totals = weeklyMuscleTotals(program);
  for (const muscle of MUSCLES) lines.push(csvRow([muscle, totals[muscle] || 0]));
  if (Array.isArray(program.trims) && program.trims.length) {
    lines.push('');
    lines.push(csvRow(['Trim session', 'Trim exercise', 'From sets', 'To sets']));
    for (const trim of program.trims) lines.push(csvRow([trim.session, trim.name, trim.from, trim.to]));
  }
  if (Array.isArray(program.progressionLog) && program.progressionLog.length) {
    lines.push('');
    lines.push(csvRow(['Log exercise', 'Log field', 'From', 'To', 'Reason', 'Brief']));
    for (const row of program.progressionLog) {
      lines.push(csvRow([row.exercise, row.field, row.from, row.to, row.reason, row.brief]));
    }
  }
  return lines.join('\n') + '\n';
}

function parseProgramCsv(text) {
  const rows = parseCsv(text);
  const data = { format: null, sessions: [] };
  let currentSession = null;
  let sessionBreak = false;
  let section = 'settings';
  for (const row of rows) {
    if (!row.length || row.every(cell => String(cell).trim() === '')) {
      if (section === 'exercises') sessionBreak = true;
      continue;
    }
    if (row[0] === 'Session' && row[1] === 'Exercise') { section = 'exercises'; continue; }
    if (row[0] === 'Muscle' && row[1] === 'Weekly sets') { section = 'totals'; continue; }
    if (row[0] === 'Trim session') { section = 'trims'; data.trims = []; continue; }
    if (row[0] === 'Log exercise') { section = 'log'; data.progressionLog = []; continue; }
    if (section === 'settings') {
      const found = CSV_SETTING_ROWS.find(([label]) => label === row[0]);
      if (!found) continue;
      const key = found[1];
      const raw = csvText(row[1] == null ? '' : row[1]);
      if (key === 'olderFloor' || key === 'failureOptIn' || key === 'lowerBackOptions' || key === 'shoulderOptions') {
        const flag = parseBoolCell(raw);
        if (flag !== undefined) data[key] = flag;
      } else if (key === 'equipment' || key === 'avoid') {
        data[key] = parseListCell(raw) || [];
      } else if (key === 'minutesPerSession') {
        data[key] = raw === '' ? null : parseNumberCell(raw);
      } else if (key === 'sessionsPerWeek') {
        data[key] = parseIntCell(raw);
      } else if (raw !== '' || key === 'priorityMuscle' || key === 'format' || key === 'name') {
        data[key] = raw;
      }
      continue;
    }
    if (section === 'exercises') {
      const sessionName = csvText(row[0]);
      if (!currentSession || sessionBreak || currentSession.name !== sessionName) {
        currentSession = { name: sessionName, exercises: [] };
        data.sessions.push(currentSession);
      }
      sessionBreak = false;
      const ex = {
        name: csvText(row[1]),
        pattern: row[2],
        muscle: row[3],
        sets: parseIntCell(row[6]),
        repMin: parseIntCell(row[7]),
        repMax: parseIntCell(row[8]),
        rir: parseIntCell(row[10]),
        pair: row[11] ? row[11] : null
      };
      const synergists = parseListCell(row[4]);
      if (synergists) ex.synergists = synergists;
      const compound = parseBoolCell(row[5]);
      if (compound !== undefined) ex.compound = compound;
      if (row[9]) ex.unit = row[9];
      const load = parseNumberCell(row[12]);
      if (load !== undefined) ex.load = load;
      const loadStep = parseNumberCell(row[13]);
      if (loadStep !== undefined) ex.loadStep = loadStep;
      const lastReps = parseRepCell(row[14]);
      if (lastReps) ex.lastReps = lastReps;
      const lastRir = parseIntCell(row[15]);
      if (lastRir !== undefined) ex.lastRir = lastRir;
      const lastLoad = parseNumberCell(row[16]);
      if (lastLoad !== undefined) ex.lastLoad = lastLoad;
      const prevReps = parseRepCell(row[17]);
      if (prevReps) ex.prevReps = prevReps;
      const prevLoad = parseNumberCell(row[18]);
      if (prevLoad !== undefined) ex.prevLoad = prevLoad;
      const nextReps = parseRepCell(row[19]);
      if (nextReps) ex.nextReps = nextReps;
      if (row[20]) ex.appliedFrom = row[20];
      currentSession.exercises.push(ex);
      continue;
    }
    if (section === 'trims') {
      data.trims.push({ session: row[0], name: row[1], from: parseIntCell(row[2]), to: parseIntCell(row[3]) });
      continue;
    }
    if (section === 'log') {
      data.progressionLog.push({
        exercise: csvText(row[0]), field: row[1], from: parseLogCell(row[2]), to: parseLogCell(row[3]),
        reason: row[4], brief: row[5]
      });
    }
  }
  return data;
}

function parseProgramText(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return null;
  if (trimmed[0] === '{') {
    try { return JSON.parse(trimmed); } catch (e) { return null; }
  }
  return parseProgramCsv(trimmed);
}

function clearIncompletePairs(program) {
  if (!program || !Array.isArray(program.sessions)) return program;
  for (const session of program.sessions) {
    if (!session || !Array.isArray(session.exercises)) continue;
    const counts = {};
    for (const ex of session.exercises) {
      if (ex && ex.pair) counts[ex.pair] = (counts[ex.pair] || 0) + 1;
    }
    for (const ex of session.exercises) {
      if (ex && ex.pair && counts[ex.pair] !== 2) ex.pair = null;
    }
  }
  return program;
}

// ---------------------------------------------------------------------------
// Local adherence (Phase 3). Marks live outside the program file.
// Streak unit: planned sessions in program order. One miss keeps the streak.
// Two consecutive planned misses reset the streak to 0.
// ---------------------------------------------------------------------------

const ADHERENCE_FORMAT = 'hevy-routine-adherence/1';
const RETURN_LINE = 'The next session is the one that counts.';
const COMPLETION_WEEKS = 4;
const WINDOW_LABEL = 'last 4 weeks of planned sessions';
const MAX_ADHERENCE_SLOT = 4000;

function emptyAdherence() {
  return { format: ADHERENCE_FORMAT, marks: [], intention: '', origin: 0 };
}

function parseAdherence(raw) {
  if (raw == null || raw === '') return emptyAdherence();
  let data = raw;
  if (typeof raw === 'string') {
    try { data = JSON.parse(raw); } catch (e) { return emptyAdherence(); }
  }
  if (!data || typeof data !== 'object') return emptyAdherence();
  const marks = Array.isArray(data.marks)
    ? data.marks.filter(m => m && Number.isInteger(m.slot) && m.slot >= 0 && m.slot <= MAX_ADHERENCE_SLOT && (m.status === 'complete' || m.status === 'missed'))
      .map(m => ({ slot: m.slot, status: m.status }))
    : [];
  marks.sort((a, b) => a.slot - b.slot);
  const origin = Number.isInteger(data.origin) && data.origin >= 0 && data.origin <= MAX_ADHERENCE_SLOT ? data.origin : 0;
  return {
    format: ADHERENCE_FORMAT,
    marks,
    intention: typeof data.intention === 'string' ? data.intention : '',
    origin
  };
}

function markSession(adherence, slot, status) {
  const rec = parseAdherence(adherence);
  const n = Number(slot);
  if (!Number.isInteger(n) || n < 0 || n > MAX_ADHERENCE_SLOT) return rec;
  if (status !== 'complete' && status !== 'missed') return rec;
  rec.marks = rec.marks.filter(m => m.slot !== n);
  rec.marks.push({ slot: n, status });
  rec.marks.sort((a, b) => a.slot - b.slot);
  return rec;
}

function setIntention(adherence, text) {
  const rec = parseAdherence(adherence);
  rec.intention = String(text == null ? '' : text).slice(0, 200);
  return rec;
}

function outcomesInOrder(adherence) {
  const rec = parseAdherence(adherence);
  if (!rec.marks.length) return [];
  const bySlot = {};
  let max = -1;
  for (const m of rec.marks) {
    bySlot[m.slot] = m.status;
    if (m.slot > max) max = m.slot;
  }
  const out = [];
  for (let i = 0; i <= max; i++) out.push(bySlot[i] || 'missed');
  return out;
}

function streakFromOutcomes(outcomes) {
  let streak = 0;
  let consecutiveMisses = 0;
  for (const status of outcomes) {
    if (status === 'complete') {
      streak += 1;
      consecutiveMisses = 0;
    } else {
      consecutiveMisses += 1;
      if (consecutiveMisses >= 2) streak = 0;
    }
  }
  return { streak, consecutiveMisses };
}

function sessionsPerWeekOf(program) {
  if (program && Array.isArray(program.sessions) && program.sessions.length) return program.sessions.length;
  if (program && Number.isInteger(program.sessionsPerWeek) && program.sessionsPerWeek > 0) return program.sessionsPerWeek;
  return 3;
}

function adherenceSummary(adherence, program) {
  const rec = parseAdherence(adherence);
  const outcomes = outcomesInOrder(rec);
  const { streak, consecutiveMisses } = streakFromOutcomes(outcomes);
  const windowSize = COMPLETION_WEEKS * sessionsPerWeekOf(program);
  const window = outcomes.slice(-windowSize);
  const windowPlanned = window.length;
  const windowCompleted = window.filter(s => s === 'complete').length;
  return {
    streak,
    completedCount: outcomes.filter(s => s === 'complete').length,
    windowPlanned,
    windowCompleted,
    completionRate: windowPlanned ? windowCompleted / windowPlanned : 0,
    windowLabel: WINDOW_LABEL,
    showReturnLine: consecutiveMisses === 1,
    returnLine: RETURN_LINE,
    hasMarks: outcomes.length > 0,
    nextSlot: outcomes.length,
    intention: rec.intention
  };
}

function plannedVolume(program) {
  return weeklyMuscleTotals(program);
}

function applySchedulePreset(id, settings) {
  const next = Object.assign({}, settings, {
    equipment: Array.isArray(settings.equipment) ? settings.equipment.slice() : settings.equipment
  });
  if (id === 'travel') next.equipment = [];
  return next;
}

// API surface used by ui.js.
const ENGINE = {
  MUSCLES, PATTERNS, EXERCISE_LIBRARY,
  FLOOR_GROWTH, SOFT_CAP, HARD_CAP, PRIORITY_CAP,
  REDUCED_FLOOR, REDUCED_FLOOR_OLDER,
  SESSION_MUSCLE_CAP, FAILURE_SPACING_HOURS,
  generateProgram, applyRecoveryWeek, applyProgression, applyFatigueEase,
  applyTwoSessionDrop, applyMissedWeek, fromLibrary,
  defaultReps, defaultRir,
  audit, whyThisProgram, bandFor, programError, clearIncompletePairs,
  programToCsv, parseProgramText,
  weeklyMuscleTotals, weeklyPatternTotals, sessionMuscleTotals,
  muscleFrequency, pairGroups, estimateSessionMinutes,
  emptyAdherence, parseAdherence, markSession, setIntention,
  adherenceSummary, plannedVolume, applySchedulePreset, RETURN_LINE,
  MAX_ADHERENCE_SLOT, SESSION_LENGTHS
};
