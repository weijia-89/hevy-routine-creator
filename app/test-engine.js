'use strict';

/* Offline tests for the program engine and the Phase 1 acceptance criteria.
   node:assert/strict only, zero dependencies, zero network, deterministic.
   Run: node app/test-engine.js */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const here = __dirname;
const engineSrc = fs.readFileSync(path.join(here, 'engine.js'), 'utf8');
const ENGINE = new Function(engineSrc + '\nreturn ENGINE;')();
const { EXERCISE_LIBRARY, generateProgram, audit, whyThisProgram } = ENGINE;

const html = () => fs.readFileSync(path.join(here, 'index.html'), 'utf8');
const brief03 = () => fs.readFileSync(path.join(here, '..', 'docs', 'evidence', '03-rir-vs-failure.md'), 'utf8');
const brief04 = () => fs.readFileSync(path.join(here, '..', 'docs', 'evidence', '04-frequency-at-equal-volume.md'), 'utf8');
const refsDoc = () => fs.readFileSync(path.join(here, '..', 'docs', 'evidence', 'REFERENCES.md'), 'utf8');
const auditDoc = () => fs.readFileSync(path.join(here, '..', 'docs', 'evidence', 'METHODOLOGY_AUDIT.md'), 'utf8');

const base = {
  name: 'Test program', goal: 'hypertrophy', sessionsPerWeek: 3,
  experience: 'experienced', availability: 'normal',
  olderFloor: false, failureOptIn: false, priorityMuscle: ''
};

const exercisesOf = (program) => program.sessions.flatMap(s => s.exercises.map(e => e.name));

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

// AC1: equipment, avoid, and minutes settings inputs; generation filters by both.
test('AC1 settings inputs filter generation by equipment and avoid list', () => {
  const noBarbell = generateProgram({ ...base, equipment: ['dumbbell', 'bands', 'bench'] });
  const names = exercisesOf(noBarbell);
  for (const entry of EXERCISE_LIBRARY) {
    if (entry.equipment.some(eq => eq !== 'bodyweight') &&
        !entry.equipment.every(eq => ['dumbbell', 'bands', 'bench', 'bodyweight'].includes(eq))) {
      assert(!names.includes(entry.name),
        `generated "${entry.name}" though its equipment ${entry.equipment.join('+')} is outside the inventory`);
    }
  }
  const avoided = generateProgram({ ...base, avoid: ['Barbell row', 'Lat pulldown'] });
  const avoidedNames = exercisesOf(avoided);
  assert(!avoidedNames.includes('Barbell row'), 'avoided exercise "Barbell row" was generated');
  assert(!avoidedNames.includes('Lat pulldown'), 'avoided exercise "Lat pulldown" was generated');
  const page = html();
  assert(page.includes('name="equipment"'), 'index.html has no equipment list input');
  assert(page.includes('id="set-avoid"'), 'index.html has no avoid input');
  assert(page.includes('id="set-minutes"'), 'index.html has no minutes-per-session input');
});

// AC2: blocking check replaces the random filler patch.
test('AC2 generation blocks with a named message when a required pattern has no exercise', () => {
  const pushNames = EXERCISE_LIBRARY.filter(e => e.pattern === 'push').map(e => e.name);
  assert.throws(() => generateProgram({ ...base, avoid: pushNames }),
    err => err instanceof Error && /push/.test(err.message),
    'expected generateProgram to block when the push pattern has no available exercise');
});

// AC3: per-session muscle cap raised to 11 fractional sets (Remmert et al. 2026).
test('AC3 per-session muscle cap is 11 and brief 04 rule 3 matches', () => {
  assert.strictEqual(ENGINE.SESSION_MUSCLE_CAP, 11);
  const engine = fs.readFileSync(path.join(here, 'engine.js'), 'utf8');
  assert(engine.includes('const SESSION_MUSCLE_CAP = 11'), 'engine.js cap is not 11');
  const b4 = brief04();
  assert(b4.includes('11 fractional sets'), 'brief 04 rule 3 does not carry the 11-set PUOS');
  assert(b4.includes('10.1007/s40279-026-02590-6'), 'brief 04 rule 3 does not cite the published DOI');
  const refs = refsDoc();
  const r14 = refs.split('\n').find(l => l.startsWith('| REMMERT2025 '));
  assert(r14 && r14.includes('read:body'), 'REMMERT2025 registry row is not read:body');
  assert(r14 && r14.includes('10.1007/s40279-026-02590-6'), 'REMMERT2025 registry row lacks the published DOI');
});

// AC4: 48-hour failure spacing is a named constant consumed by audit + why text.
test('AC4 failure spacing flows from one named constant into audit and why-this-program', () => {
  const program = {
    format: 'hevy-routine-program/1', name: 't', goal: 'hypertrophy',
    sessionsPerWeek: 2, experience: 'experienced', availability: 'normal',
    olderFloor: false, failureOptIn: true, priorityMuscle: '',
    equipment: null, avoid: [], minutesPerSession: null,
    sessions: [
      { name: 'S1', exercises: [{ name: 'Bench press', pattern: 'push', muscle: 'chest', synergists: [], compound: true, sets: 1, repMin: 6, repMax: 10, unit: 'reps', rir: 0, pair: null }] },
      { name: 'S2', exercises: [{ name: 'Pushdown', pattern: 'push', muscle: 'triceps', synergists: [], compound: false, sets: 1, repMin: 10, repMax: 15, unit: 'reps', rir: 0, pair: null }] }
    ]
  };
  const notes = audit(program).map(n => n.text).join(' ');
  assert(notes.includes('48 hours'), 'audit flag does not carry the 48-hour spacing');
  const why = whyThisProgram(program).join(' ');
  assert(why.includes('48 hours'), 'why-this-program does not carry the 48-hour spacing');
});

// Spacing constant itself.
test('spacing constant FAILURE_SPACING_HOURS is 48 and exported', () => {
  assert.strictEqual(ENGINE.FAILURE_SPACING_HOURS, 48);
});

// AC5: RIR direction corrected in brief 03, engine rule line, and index.html.
test('AC5 RIR self-report direction corrected in all three spots', () => {
  const page = html();
  assert(!page.includes('often lands nearer 2'), 'index.html still claims reported RIR runs high');
  assert(page.includes('nearer 4'), 'index.html lacks the corrected actual-RIR direction');
  const b3 = brief03();
  assert(!b3.includes('lands closer to failure than intended'),
    'brief 03 finding 4 still claims sets land closer to failure than intended');
  assert(b3.includes('reported + 1'), 'brief 03 lacks the corrected actual-RIR direction');
  assert(b3.includes('1.45'), 'brief 03 lacks the between-participant SD justification for the 1 RIR floor');
  assert(b3.includes('undershoot'), 'brief 03 does not name the real risk (undershooting effort)');
  const refs = refsDoc();
  const halperin = refs.split('\n').find(l => l.startsWith('| HALPERIN2021 '));
  assert(halperin && halperin.includes('read:body'), 'HALPERIN2021 is not retagged read:body');
  assert(!refs.includes('| PELLAND2024 |'), 'registry still lists a PELLAND2024 row');
  const sousa = refs.split('\n').find(l => l.startsWith('| SOUSA2024 '));
  assert(sousa && sousa.includes('10.5114/jhk/186659'), 'SOUSA2024 row missing or lacks its DOI');
});

// AC6: COI notes for the Zourdos-lab cluster rows in METHODOLOGY_AUDIT.md.
test('AC6 COI notes recorded for ROBINSON2024 and PELLAND2025', () => {
  const doc = auditDoc();
  const robinson = doc.slice(doc.indexOf('### ROBINSON2024'), doc.indexOf('### REFALO2022'));
  assert(robinson.includes('Elemental Formulations'), 'ROBINSON2024 row lacks the COI note');
  const pelland = doc.slice(doc.indexOf('### PELLAND2025'), doc.indexOf('### ROBINSON2024'));
  assert(pelland.includes('RepOne'), 'PELLAND2025 row lacks the COI note');
  assert(doc.includes('never sole-support a magnitude on this cluster'),
    'audit lacks the cluster-only-support guard');
});

// AC7: older-adult reduced-week floor defaults on, with one sentence of why.
test('AC7 older-adult reduced-week floor defaults on with a why sentence', () => {
  const page = html();
  const box = page.match(/<input type="checkbox" id="set-older"[^>]*>/);
  assert(box && /\bchecked\b/.test(box[0]), 'set-older checkbox is not checked by default');
  assert(page.includes('brief 07 rule 3'), 'index.html lacks the why sentence for the default');
});

let pass = 0;
let fail = 0;
for (const [name, fn] of tests) {
  try {
    fn();
    console.log('PASS  ' + name);
    pass++;
  } catch (err) {
    console.log('FAIL  ' + name);
    console.log('      ' + err.message);
    fail++;
  }
}
console.log(`\n${pass} passed, ${fail} failed, ${pass + fail} total`);
process.exit(fail ? 1 : 0);
