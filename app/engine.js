'use strict';

/*
Program-designer engine. Every rule below is a decision rule taken verbatim
from a Phase 0 evidence brief in docs/evidence/ (re-verified at commit
fd85845). No re-derivation, no policy changes.

Rule sources:
  brief 01  docs/evidence/01-supersets-vs-straight-sets.md
  brief 02  docs/evidence/02-weekly-set-landmarks.md
  brief 03  docs/evidence/03-rir-vs-failure.md
  brief 04  docs/evidence/04-frequency-at-equal-volume.md
  brief 05  docs/evidence/05-deloads-and-autoregulation.md
  brief 07  docs/evidence/07-minimum-effective-dose.md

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
  "avoid": ["Barbell row", ...],     // movement names or patterns excluded from generation
  "minutesPerSession": 60,           // per-session time budget; null leaves it unset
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
          "pair": null | "A" | "B" | "C"     // same letter in one session = superset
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
const EQUIPMENT_TYPES = ['barbell', 'dumbbell', 'bands', 'bench'];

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

const EXERCISE_LIBRARY = [
  { id: 'bench', name: 'Barbell bench press', pattern: 'push', muscle: 'chest', synergists: ['triceps', 'shoulders'], compound: true, equipment: ['barbell', 'bench'] },
  { id: 'incline', name: 'Incline press (dumbbell)', pattern: 'push', muscle: 'chest', synergists: ['triceps', 'shoulders'], compound: true, equipment: ['dumbbell', 'bench'] },
  { id: 'dip', name: 'Dip', pattern: 'push', muscle: 'chest', synergists: ['triceps', 'shoulders'], compound: true, equipment: ['bodyweight'] },
  { id: 'ohp', name: 'Overhead press', pattern: 'push', muscle: 'shoulders', synergists: ['triceps'], compound: true, equipment: ['barbell'] },
  { id: 'latraise', name: 'Lateral raise', pattern: 'push', muscle: 'shoulders', synergists: [], compound: false, equipment: ['dumbbell'] },
  { id: 'pushdown', name: 'Triceps pushdown', pattern: 'push', muscle: 'triceps', synergists: [], compound: false, equipment: ['bands'] },
  { id: 'row', name: 'Barbell row', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, equipment: ['barbell'] },
  { id: 'pulldown', name: 'Lat pulldown', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, equipment: ['bands'] },
  { id: 'csrow', name: 'Chest-supported row', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true, equipment: ['dumbbell', 'bench'] },
  { id: 'facepull', name: 'Face pull', pattern: 'pull', muscle: 'shoulders', synergists: [], compound: false, equipment: ['bands'] },
  { id: 'curl', name: 'Biceps curl', pattern: 'pull', muscle: 'biceps', synergists: [], compound: false, equipment: ['dumbbell'] },
  { id: 'hammer', name: 'Hammer curl', pattern: 'pull', muscle: 'biceps', synergists: [], compound: false, equipment: ['dumbbell'] },
  { id: 'squat', name: 'Back squat', pattern: 'squat', muscle: 'quads', synergists: ['glutes'], compound: true, equipment: ['barbell'] },
  { id: 'legpress', name: 'Leg press', pattern: 'squat', muscle: 'quads', synergists: ['glutes'], compound: true, equipment: ['bands'] },
  { id: 'split', name: 'Split squat', pattern: 'squat', muscle: 'quads', synergists: ['glutes'], compound: true, equipment: ['bodyweight'] },
  { id: 'legext', name: 'Leg extension', pattern: 'squat', muscle: 'quads', synergists: [], compound: false, equipment: ['bands'] },
  { id: 'calf', name: 'Calf raise', pattern: 'squat', muscle: 'calves', synergists: [], compound: false, equipment: ['bodyweight'] },
  { id: 'deadlift', name: 'Deadlift', pattern: 'hinge', muscle: 'hamstrings', synergists: ['back', 'glutes'], compound: true, equipment: ['barbell'] },
  { id: 'rdl', name: 'Romanian deadlift', pattern: 'hinge', muscle: 'hamstrings', synergists: ['glutes', 'back'], compound: true, equipment: ['barbell'] },
  { id: 'hipthrust', name: 'Hip thrust', pattern: 'hinge', muscle: 'glutes', synergists: ['hamstrings'], compound: true, equipment: ['barbell', 'bench'] },
  { id: 'legcurl', name: 'Leg curl', pattern: 'hinge', muscle: 'hamstrings', synergists: [], compound: false, equipment: ['bands'] },
  { id: 'crunch', name: 'Crunch', pattern: 'core', muscle: 'core', synergists: [], compound: false, equipment: ['bodyweight'] },
  { id: 'deadbug', name: 'Dead bug', pattern: 'core', muscle: 'core', synergists: [], compound: false, equipment: ['bodyweight'] }
];

function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

function defaultReps(goal, compound) {
  if (goal === 'strength') return compound ? [3, 6] : [8, 12];
  if (goal === 'endurance') return [12, 20];
  if (goal === 'hypertrophy') return compound ? [6, 10] : [10, 15];
  return [8, 12];
}

function defaultRir(goal) { return RIR_DEFAULT[goal] ? RIR_DEFAULT[goal][0] : 2; }

function makeExercise(entry, goal, overrides) {
  const reps = defaultReps(goal, entry.compound);
  return Object.assign({
    name: entry.name, pattern: entry.pattern, muscle: entry.muscle,
    synergists: entry.synergists.slice(), compound: entry.compound,
    sets: 3, repMin: reps[0], repMax: reps[1], unit: 'reps',
    rir: defaultRir(goal), pair: null
  }, overrides || {});
}

function fromLibrary(id, goal, overrides) {
  const entry = EXERCISE_LIBRARY.find(e => e.id === id);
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
      if (isHardSet(ex)) totals[ex.pattern] = (totals[ex.pattern] || 0) + ex.sets;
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

function audit(program) {
  const notes = [];
  const reduced = program.availability === 'reduced';
  const maintain = program.goal === 'maintain';
  const totals = weeklyMuscleTotals(program);
  const band = bandFor(program);
  const cap = program.priorityMuscle ? PRIORITY_CAP : HARD_CAP;
  const softCap = program.priorityMuscle ? PRIORITY_CAP : SOFT_CAP;

  // -- Weekly volume per muscle (brief 02) --------------------------------
  if (!reduced) {
    for (const m of MUSCLES) {
      const v = totals[m];
      const label = m.charAt(0).toUpperCase() + m.slice(1);
      const bandText = `${band[0]}-${band[1]}`;
      if (v === 0) continue;
      if (maintain) {
        if (v < band[0]) {
          notes.push({ level: 'flag', text: `${label}: ${fmtSets(v)} sets per week is below the maintenance range of ${bandText} fractional sets.` });
        } else if (v > band[1]) {
          notes.push({ level: 'info', text: `${label}: ${fmtSets(v)} sets per week is above the maintenance range of ${bandText}; this volume supports growth rather than maintenance.` });
        }
        continue;
      }
      if (v < FLOOR_GROWTH) {
        notes.push({ level: 'flag', text: `${label}: ${fmtSets(v)} sets per week is below the evidence-based floor of ${FLOOR_GROWTH} fractional sets for growth. The productive band is ${bandText}.` });
      } else if (v < band[0]) {
        notes.push({ level: 'flag', text: `${label}: ${fmtSets(v)} sets per week is below the productive band of ${bandText}.` });
      } else if (v > cap) {
        notes.push({ level: 'flag', text: `${label}: ${fmtSets(v)} sets per week. Above ${fmtSets(cap)} sets the reviewed data have no supporting zone.` });
      } else if (v > softCap) {
        notes.push({ level: 'flag', text: `${label}: ${fmtSets(v)} sets per week is above the soft cap of ${softCap}; added sets bring smaller returns from here.` });
      }
    }
  }

  // -- Reduced week floor (brief 07 rule 2/3) ------------------------------
  if (reduced) {
    const floor = program.olderFloor ? REDUCED_FLOOR_OLDER : REDUCED_FLOOR;
    const pTotals = weeklyPatternTotals(program);
    for (const p of ['push', 'pull', 'squat', 'hinge', 'core']) {
      const v = pTotals[p];
      const label = p === 'squat' ? 'Squat' : p.charAt(0).toUpperCase() + p.slice(1);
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
    const patterns = new Set(session.exercises.map(e => e.pattern));
    const missing = [];
    if (!patterns.has('push')) missing.push('push');
    if (!patterns.has('pull')) missing.push('pull');
    if (!patterns.has('squat') && !patterns.has('hinge')) missing.push('squat or hinge');
    if (!patterns.has('core')) missing.push('core');
    if (missing.length) {
      notes.push({ level: 'info', text: `${session.name} has no ${missing.join(', ')} movement. Sessions cover push, pull, squat or hinge, and core.` });
    }
  });

  // -- Per-session time budget (settings input) -----------------------------
  if (program.minutesPerSession) {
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
  if (supersetSessions > SUPERSET_SESSION_CAP) {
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
        program.sessions.forEach(s => s.exercises.forEach(e => { if (e.pattern === p && e.sets > 0) sessionsWith.add(s); }));
        if (sessionsWith.length === 1 && pTotals[p] > 0) {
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
    out.push(`Reduced week (brief 07): ${floor.setsPerPattern[0]}-${floor.setsPerPattern[1]} hard sets per movement pattern, loads and effort unchanged, pattern coverage kept. The engine cuts sets before sessions and sessions before load.`);
  } else if (program.goal === 'maintain') {
    out.push(`Maintenance goal (brief 07): ${band[0]}-${band[1]} fractional sets per muscle per week keeps size and strength in younger adults for at least 32 weeks when load and effort stay high; one to two sessions per week suffice.`);
  } else {
    out.push(`Volume (brief 02): the productive band is ${band[0]}-${band[1]} fractional weekly sets per muscle (direct sets count 1, helper muscles 0.5). The floor for growth is ${FLOOR_GROWTH}; above ${SOFT_CAP} the added sets bring smaller returns.`);
  }
  out.push(`Effort (brief 03): working sets default to ${dLo}-${dHi} RIR. Failure (0 RIR) is an explicit opt-in, kept occasional, and never on the same movement pattern within about ${FAILURE_SPACING_HOURS} hours.`);
  out.push(`Frequency (brief 04): treated as scheduling only. The weekly set budget is spread across sessions (default two per muscle, at most ${SESSION_MUSCLE_CAP} hard sets per muscle per session); the spread itself carries no growth claim.`);
  out.push('Supersets (brief 01): straight sets are the default. Superset pairs are agonist-antagonist only (push with pull, squat with hinge); matched-volume trials show equal hypertrophy with about one-third to one-half less session time (36% in the matched trial).');
  out.push('Rest (brief 05): no scheduled deloads. Trials show no adaptive benefit from planned deload weeks at tested volumes; rest stays user-initiated through the recovery-week action, which halves sets and keeps loads.');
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

function availableLibrary(settings) {
  const inventory = new Set([...(settings.equipment || EQUIPMENT_TYPES), 'bodyweight']);
  const avoid = (settings.avoid || []).map(s => String(s).trim().toLowerCase()).filter(Boolean);
  return EXERCISE_LIBRARY.filter(e =>
    (e.equipment || []).every(eq => inventory.has(eq)) &&
    !avoid.some(a => a === e.name.toLowerCase() || a === e.pattern));
}

// ROADMAP rule 1: gaps in the movement-pattern matrix block generation.
function requirePatternCoverage(lib) {
  const has = p => lib.some(e => e.pattern === p);
  const missing = [];
  if (!has('push')) missing.push('push');
  if (!has('pull')) missing.push('pull');
  if (!has('squat') && !has('hinge')) missing.push('squat or hinge');
  if (!has('core')) missing.push('core');
  if (missing.length) {
    throw new Error(`Cannot generate a program: no available exercise for the ${missing.join(', ')} pattern` +
      ' after the equipment and avoid filters. Add equipment or clear the avoid entries covering it.');
  }
}

// Build an exercise plan (list of {entryId, sets}) that brings each muscle's
// fractional weekly total to its target, then distribute across sessions.
function generateProgram(settings) {
  const goal = settings.goal;
  const n = clamp(settings.sessionsPerWeek, 1, 6);
  const lib = availableLibrary(settings);
  requirePatternCoverage(lib);

  if (goal === 'maintain' || settings.availability === 'reduced') {
    return generateFloorProgram(settings, n, lib);
  }

  const targets = volumeTargets(goal, settings.experience);
  const totals = {};
  for (const m of MUSCLES) totals[m] = 0;
  const plan = [];
  const poolCursor = {};

  const applyEntry = (entry, sets) => {
    plan.push({ id: entry.id, sets });
    totals[entry.muscle] += sets;
    for (const s of entry.synergists) totals[s] += sets * 0.5;
  };

  for (const m of MUSCLES) {
    const pool = lib.filter(e => e.muscle === m);
    if (!pool.length) continue;
    while (totals[m] < targets[m] - 0.4) {
      const entry = pool[(poolCursor[m] || 0) % pool.length];
      poolCursor[m] = (poolCursor[m] || 0) + 1;
      const remaining = targets[m] - totals[m];
      const sets = clamp(Math.round(Math.min(remaining, 3)), 1, 4);
      applyEntry(entry, sets);
    }
  }

  // Distribute plan entries across sessions (brief 04 rule 2: default two
  // sessions per muscle; rule 3: at most SESSION_MUSCLE_CAP fractional sets
  // per muscle per session). Each entry spreads over as many sessions as
  // sensible, always
  // into the session with the fewest sets so far that does not break the
  // per-session muscle cap.
  const sessions = [];
  for (let i = 0; i < n; i++) sessions.push({ name: `Session ${i + 1}`, exercises: [] });
  const load = new Array(n).fill(0);
  const sessionIds = sessions.map(() => new Set());
  const muscleLoad = sessions.map(() => {
    const t = {};
    for (const m of MUSCLES) t[m] = 0;
    return t;
  });

  const addContributions = (si, entry, sets) => {
    muscleLoad[si][entry.muscle] += sets;
    for (const s of entry.synergists) muscleLoad[si][s] += sets * 0.5;
  };

  const capRoom = (si, entry, sets) => {
    const t = muscleLoad[si];
    if ((t[entry.muscle] || 0) + sets > SESSION_MUSCLE_CAP + 1e-9) return false;
    for (const s of entry.synergists) {
      if ((t[s] || 0) + sets * 0.5 > SESSION_MUSCLE_CAP + 1e-9) return false;
    }
    return true;
  };

  for (const item of plan) {
    const entry = EXERCISE_LIBRARY.find(e => e.id === item.id);
    let remaining = item.sets;
    while (remaining > 0) {
      const fresh = [];
      for (let si = 0; si < n; si++) {
        if (!sessionIds[si].has(item.id) && capRoom(si, entry, 1)) fresh.push(si);
      }
      fresh.sort((a, b) => load[a] - load[b]);
      let si = fresh[0];
      if (si === undefined) {
        // No fresh session fits; merge into the least-loaded session that
        // already carries this exercise, then any session.
        const withEx = [];
        for (let k = 0; k < n; k++) {
          if (sessionIds[k].has(item.id) && capRoom(k, entry, 1)) withEx.push(k);
        }
        withEx.sort((a, b) => load[a] - load[b]);
        si = withEx[0] !== undefined ? withEx[0] : load.indexOf(Math.min(...load));
      }
      let chunk = Math.min(3, remaining);
      while (chunk > 1 && !capRoom(si, entry, chunk)) chunk -= 1;
      sessions[si].exercises.push(fromLibrary(item.id, goal, { sets: chunk }));
      sessionIds[si].add(item.id);
      load[si] += chunk;
      addContributions(si, entry, chunk);
      remaining -= chunk;
    }
  }

  return assembleProgram(settings, sessions);
}

// Brief 07 floor program (maintenance and reduced weeks): 1-2 sessions,
// 1-2 hard sets per movement pattern per week (2-3 on the older floor),
// loads and RIR unchanged from the goal defaults, pattern coverage kept.
// Sets are cut before sessions and sessions before load (rule 1).
function generateFloorProgram(settings, n, lib) {
  lib = lib || availableLibrary(settings);
  const older = settings.goal !== 'maintain' && settings.olderFloor;
  const count = clamp(n, 1, 2);
  const sp = settings.goal === 'maintain' ? 2 : (older ? 3 : 2);
  const goal = settings.goal;
  const mk = (id, sets) => {
    const wanted = EXERCISE_LIBRARY.find(e => e.id === id);
    const entry = lib.find(e => e.id === id) ||
      lib.find(e => e.pattern === wanted.pattern);
    return makeExercise(entry, goal, { sets });
  };
  const sessions = [];

  if (count === 1) {
    sessions.push({
      name: 'Session 1',
      exercises: [mk('bench', sp), mk('row', 1), mk('pulldown', 1), mk('squat', sp),
        mk('rdl', sp), mk('crunch', sp), mk('curl', 1), mk('pushdown', 1), mk('latraise', 1)]
    });
  } else {
    const a = Math.ceil(sp / 2);
    const b = Math.floor(sp / 2);
    sessions.push({
      name: 'Session 1',
      exercises: [mk('bench', a), mk('row', a), mk('squat', a), mk('rdl', b),
        mk('crunch', a), mk('latraise', 1)]
    });
    sessions.push({
      name: 'Session 2',
      exercises: [mk('incline', b), mk('pulldown', b), mk('squat', b), mk('rdl', a),
        mk('deadbug', b), mk('curl', 1), mk('pushdown', 1)]
    });
  }
  return assembleProgram(settings, sessions);
}

// Brief 05 rule 3: user-initiated recovery week. Halve set counts, keep
// loads (reps) and RIR, never delete training entirely.
function applyRecoveryWeek(program) {
  const copy = JSON.parse(JSON.stringify(program));
  for (const session of copy.sessions) {
    for (const ex of session.exercises) {
      ex.sets = Math.max(1, Math.ceil(ex.sets / 2));
    }
  }
  copy.availability = 'reduced';
  return copy;
}

function assembleProgram(settings, sessions) {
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
    minutesPerSession: settings.minutesPerSession || null,
    sessions
  };
}

// API surface used by ui.js.
const ENGINE = {
  MUSCLES, PATTERNS, EXERCISE_LIBRARY,
  FLOOR_GROWTH, SOFT_CAP, HARD_CAP, PRIORITY_CAP,
  SESSION_MUSCLE_CAP, FAILURE_SPACING_HOURS,
  generateProgram, applyRecoveryWeek, fromLibrary,
  defaultReps, defaultRir,
  audit, whyThisProgram, bandFor,
  weeklyMuscleTotals, weeklyPatternTotals, sessionMuscleTotals,
  muscleFrequency, pairGroups, estimateSessionMinutes
};
