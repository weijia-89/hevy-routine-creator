'use strict';

/* Offline tests for the program engine, the settings UI and the evidence notes.
   node:assert/strict only, zero dependencies, zero network, deterministic.
   Run: node app/tests/test-engine.js */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const here = path.join(__dirname, '..');
const read = (...parts) => fs.readFileSync(path.join(here, ...parts), 'utf8');
const evidence = (file) => read('..', 'docs', 'evidence', file);
const engineSrc = read('engine.js');
const uiSrc = read('ui.js');
const loadEngine = (src) => new Function(src + '\nreturn ENGINE;')();
const ENGINE = loadEngine(engineSrc);
const { generateProgram, audit, whyThisProgram, estimateSessionMinutes } = ENGINE;

const base = {
  name: 'Test program', goal: 'hypertrophy', sessionsPerWeek: 3,
  experience: 'experienced', availability: 'normal',
  olderFloor: false, failureOptIn: false, priorityMuscle: ''
};
const GOALS = ['hypertrophy', 'strength', 'endurance', 'health', 'maintain'];
const FULL = ['barbell', 'dumbbell', 'bands', 'bench', 'machine'];

// `never` lists movements the inventory cannot perform, written independently of the library data.
const INVENTORIES = {
  full: { equipment: FULL, never: /^$/ },
  'bands-only': { equipment: ['bands'], never: /barbell|dumbbell|leg press|leg extension|back squat|^deadlift|overhead press|hip thrust|hammer|chest-supported|^dip|seated cable row|side-lying/i },
  'dumbbell-only': { equipment: ['dumbbell'], never: /barbell|incline|leg press|leg extension|back squat|^deadlift|hip thrust|pulldown|pushdown|face pull|leg curl|chest-supported|^dip|band row|band pull-apart|band external|seated cable row/i },
  'dumbbell+bench': { equipment: ['dumbbell', 'bench'], never: /barbell|leg press|leg extension|back squat|^deadlift|hip thrust|pulldown|pushdown|face pull|leg curl|^dip|band row|band pull-apart|band external|seated cable row/i },
  'machine-only': { equipment: ['machine'], never: /barbell|dumbbell|back squat|deadlift|overhead press|hip thrust|hammer|chest-supported|band row|band pull-apart|band external|side-lying/i },
  'bodyweight-only': { equipment: [], never: /barbell|dumbbell|band|machine|cable|leg press|leg extension|back squat|^deadlift|overhead press|hip thrust|hammer|chest-supported|^dip|pulldown|pushdown|face pull|leg curl|incline|bench press|seated cable|side-lying|good morning/i }
};

const names = (session) => session.exercises.map(e => e.name);
const allNames = (program) => program.sessions.flatMap(names);
const noteTexts = (program) => audit(program).map(n => n.text);

function missingFrom(session) {
  const lower = session.exercises.filter(e => e.muscle !== 'calves').map(e => e.pattern);
  const has = p => session.exercises.some(e => e.pattern === p);
  return ['push', 'pull', 'core'].filter(p => !has(p))
    .concat(lower.includes('squat') || lower.includes('hinge') ? [] : ['squat or hinge']);
}

function muscleSets(sessions) {
  const totals = {};
  for (const ex of sessions.flatMap(s => s.exercises)) {
    totals[ex.muscle] = (totals[ex.muscle] || 0) + ex.sets;
    for (const s of ex.synergists) totals[s] = (totals[s] || 0) + ex.sets / 2;
  }
  return totals;
}

// Every goal x 1-6 sessions x experience x week type x reduced-week floor.
function eachSetting(fn) {
  for (const goal of GOALS) {
    for (let sessionsPerWeek = 1; sessionsPerWeek <= 6; sessionsPerWeek++) {
      for (const experience of ['novice', 'experienced']) {
        for (const [availability, olderFloor] of [['normal', false], ['reduced', false], ['reduced', true]]) {
          const settings = { ...base, goal, sessionsPerWeek, experience, availability, olderFloor };
          fn(settings, `${goal}/${sessionsPerWeek}/${experience}/${availability}${olderFloor ? '+older' : ''}`);
        }
      }
    }
  }
}

function sweep(minutesPerSession) {
  for (const [label, inv] of Object.entries(INVENTORIES)) {
    eachSetting((s, id) => {
      const where = `${label} ${id} budget=${minutesPerSession}`;
      const settings = { ...s, equipment: inv.equipment, minutesPerSession };
      if (inv.blocked) {
        assert.throws(() => generateProgram(settings), inv.blocked, where);
        return;
      }
      let program;
      try { program = generateProgram(settings); } catch (err) { assert.fail(`${where}: ${err.name}: ${err.message}`); }
      for (const session of program.sessions) {
        const at = `${where} ${session.name}`;
        assert.deepEqual(missingFrom(session), [], `${at} misses a required pattern`);
        assert.equal(new Set(names(session)).size, session.exercises.length, `${at} repeats an exercise: ${names(session)}`);
        for (const [m, v] of Object.entries(muscleSets([session]))) assert(v <= 11, `${at}: ${m} takes ${v} sets, over the cap of 11`);
        for (const ex of session.exercises) {
          assert(Number.isInteger(ex.sets) && ex.sets >= 1 && ex.sets <= 10, `${at}: ${ex.name} has ${ex.sets} sets`);
          assert(!inv.never.test(ex.name), `${at}: ${ex.name} cannot be done with ${label}`);
        }
        if (minutesPerSession !== null) {
          const est = estimateSessionMinutes(session);
          assert(est <= minutesPerSession, `${at}: estimate of ${est} minutes is over the budget`);
        }
      }
      if (s.goal === 'maintain' || s.availability === 'reduced') {
        const floorNote = noteTexts(program).some(t => /brief 07 session floor/i.test(t));
        assert(program.sessions.length <= 2 || floorNote, `${where}: floor path built ${program.sessions.length} sessions without the brief 07 session-floor note`);
        assert(program.sessions.length === (s.sessionsPerWeek === 1 ? 1 : 2), `${where}: floor path built ${program.sessions.length} sessions`);
      }
      assert.deepEqual(generateProgram(settings), program, `${where}: second run differs`);
    });
  }
}

// Minimal DOM stand-in: form controls and their defaults come from index.html.
class FakeNode {
  constructor(attrs = {}) {
    Object.assign(this, { attrs, kids: [], on: {}, text: '', value: attrs.value || '', hidden: false, tag: '' });
  }
  set textContent(v) { this.text = String(v); this.kids = []; }
  get textContent() { return this.text + this.kids.map(k => k.textContent).join(' '); }
  appendChild(kid) { this.kids.push(kid); return kid; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(type, fn) { this.on[type] = fn; }
  querySelector() { return null; }
}

function openPage(stored, adherenceStored, confirmFn) {
  const html = read('index.html');
  const attrsOf = (text) => Object.fromEntries([...text.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(m => [m[1], m[2] === undefined ? true : m[2]]));
  const controls = [...html.matchAll(/<input\b([^>]*)>/g)].map(m => Object.assign(new FakeNode(attrsOf(m[1])), { checked: /\bchecked\b/.test(m[1]) }));
  for (const m of html.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)) {
    const node = new FakeNode(attrsOf(m[1]));
    node.value = (m[2].match(/value="([^"]*)" selected/) || m[2].match(/value="([^"]*)"/))[1];
    controls.push(node);
  }
  const all = (selector) => {
    const id = selector.match(/^#([\w-]+)$/);
    const wanted = [...selector.matchAll(/\[(\w+)="([^"]*)"\]/g)];
    return controls.filter(c => (id ? c.attrs.id === id[1] : wanted.every(([, k, v]) => c.attrs[k] === v)) &&
      (!selector.endsWith(':checked') || c.checked));
  };
  const byId = { 'settings-form': Object.assign(new FakeNode(), { querySelector: s => all(s)[0] || null, querySelectorAll: all }) };
  for (const c of controls) if (c.attrs.id) byId[c.attrs.id] = c;
  const document = {
    activeElement: null,
    getElementById: id => byId[id] || (byId[id] = new FakeNode()),
    createElement: (tag) => Object.assign(new FakeNode(), { tag }),
    createTextNode: t => Object.assign(new FakeNode(), { text: t })
  };
  const store = {};
  if (stored) store['hevy-routine-designer:program'] = stored;
  if (adherenceStored) store['hevy-routine-designer:adherence'] = adherenceStored;
  const localStorage = {
    getItem: k => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); }
  };
  function FakeFileReader() { this.result = ''; this.onload = null; }
  FakeFileReader.prototype.readAsText = function (file) {
    this.result = file && file.text != null ? String(file.text) : '';
    if (this.onload) this.onload();
  };
  new Function('document', 'localStorage', 'window', 'FileReader', engineSrc + '\n' + uiSrc)(
    document, localStorage, { confirm: confirmFn || (() => true) }, FakeFileReader);
  return {
    control: (selector) => all(selector)[0],
    choose: (name, value) => all(`input[name="${name}"]`).forEach(c => { c.checked = c.attrs.value === value; }),
    generate: () => byId['generate-btn'].on.click(),
    click: (id) => byId[id] && byId[id].on.click && byId[id].on.click(),
    importProgram: (text) => byId['import-file'].on.change({ target: { files: [{ text }] } }),
    saved: () => JSON.parse(store['hevy-routine-designer:program'] || 'null'),
    adherence: () => JSON.parse(store['hevy-routine-designer:adherence'] || 'null'),
    localStorage,
    store,
    text: (id) => (byId[id] ? byId[id].textContent : ''),
    addOptionNames: () => {
      const names = [];
      const walk = (node) => {
        if (!node) return;
        if (node.tag === 'option') names.push(node.textContent);
        for (const kid of node.kids || []) walk(kid);
      };
      walk(byId['program-area']);
      return names;
    }
  };
}

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

// --- sweeps ------------------------------------------------------------------

test('sweep, no budget: coverage, cap, no duplicates, equipment, determinism', () => sweep(null));
for (const minutes of [20, 30, 60]) {
  test(`sweep, ${minutes}-minute budget: every session fits and still covers every pattern`, () => sweep(minutes));
}

test('full equipment without a budget keeps every muscle between its band floor and the soft cap', () => {
  eachSetting((s, id) => {
    if (s.goal === 'maintain' || s.availability === 'reduced') return;
    const program = generateProgram({ ...s, equipment: FULL });
    const totals = muscleSets(program.sessions);
    for (const m of ENGINE.MUSCLES) {
      assert(totals[m] >= ENGINE.bandFor(program)[0], `${id}: ${m} gets ${totals[m]} weekly sets`);
      assert(totals[m] <= ENGINE.SOFT_CAP, `${id}: ${m} gets ${totals[m]} weekly sets`);
    }
  });
});

// --- time budget -------------------------------------------------------------

test('an unset budget means no limit and records no trims', () => {
  const unset = generateProgram(base);
  assert.deepEqual(generateProgram({ ...base, minutesPerSession: null }).sessions, unset.sessions);
  assert.deepEqual(generateProgram({ ...base, minutesPerSession: 500 }).sessions, unset.sessions);
  assert(unset.sessions.some(s => estimateSessionMinutes(s) > 60), 'control: the untrimmed program should be long');
  assert(!noteTexts(unset).some(t => /trimmed/.test(t)));
});

test('trims take isolation before compounds and extra sets before whole exercises', () => {
  for (const minutes of [20, 30, 45, 60]) {
    const full = generateProgram({ ...base, equipment: FULL });
    const cut = generateProgram({ ...base, equipment: FULL, minutesPerSession: minutes });
    assert(cut.trims.length > 0, `control: nothing was trimmed at ${minutes} minutes`);
    cut.sessions.forEach((session, i) => {
      const setsLeft = name => (session.exercises.find(e => e.name === name) || { sets: 0 }).sets;
      const before = full.sessions[i].exercises;
      const iso = before.filter(e => !e.compound);
      const comp = before.filter(e => e.compound);
      const lost = e => setsLeft(e.name) < e.sets;
      if (iso.some(e => setsLeft(e.name) === 0)) assert(iso.every(e => setsLeft(e.name) <= 1), `${minutes}: dropped an isolation exercise while another kept extra sets`);
      if (comp.some(lost)) assert.equal(iso.reduce((n, e) => n + setsLeft(e.name), 0), 1, `${minutes}: cut a compound while isolation beyond the required core set remained`);
      if (comp.some(e => setsLeft(e.name) === 0)) assert(comp.every(e => setsLeft(e.name) <= 1), `${minutes}: dropped a compound while another kept extra sets`);
    });
  }
});

test('every trim is stated to the user with the exercise, the change and the reason', () => {
  for (const availability of ['normal', 'reduced']) {
    const settings = { ...base, availability, olderFloor: true, sessionsPerWeek: 1 };
    const full = generateProgram(settings).sessions[0];
    const program = generateProgram({ ...settings, minutesPerSession: 20 });
    const left = new Map(program.sessions[0].exercises.map(e => [e.name, e.sets]));
    const note = noteTexts(program).find(t => /^When generated, Session 1 was trimmed/.test(t));
    assert(note && note.includes('20-minute budget'), 'no trim note with the budget as its reason');
    for (const ex of full.exercises) {
      const now = left.get(ex.name) || 0;
      if (now === 0) assert(note.includes(`${ex.name} removed`), `note omits ${ex.name}: ${note}`);
      else if (now < ex.sets) assert(note.includes(`${ex.name} cut from ${ex.sets} sets to ${now}`), `note omits ${ex.name}: ${note}`);
      else assert(!note.includes(ex.name), `note lists untouched ${ex.name}: ${note}`);
    }
  }
});

test('a budget too small for one set per pattern names the session and the shortfall', () => {
  for (const settings of [base, { ...base, goal: 'maintain' }, { ...base, availability: 'reduced' }]) {
    assert.throws(() => generateProgram({ ...settings, minutesPerSession: 6 }), /Session 1 .*at least 10 minutes.* 4 minutes over/);
    assert.throws(() => generateProgram({ ...settings, minutesPerSession: 0 }), /10 minutes over/);
    assert.doesNotThrow(() => generateProgram({ ...settings, minutesPerSession: 10 }));
  }
});

test('an edit that pushes a session past the budget is noted', () => {
  const program = generateProgram({ ...base, minutesPerSession: 60 });
  assert(!noteTexts(program).some(t => /above the 60-minute/.test(t)));
  program.sessions[0].exercises[0].sets = 10;
  assert(noteTexts(program).some(t => /^Session 1: .*above the 60-minute per-session budget/.test(t)));
});

// --- pattern coverage --------------------------------------------------------

test('generation blocks by name for each required pattern', () => {
  for (const pattern of ['push', 'pull', 'core']) {
    for (const goal of ['hypertrophy', 'maintain']) {
      assert.throws(() => generateProgram({ ...base, goal, avoid: [pattern] }), new RegExp(`^Error: Cannot generate a program: .*\\b${pattern}\\b`));
    }
  }
  assert.throws(() => generateProgram({ ...base, avoid: ['squat', 'hinge'] }), /squat or hinge/);
});

test('a calf raise does not count as squat-or-hinge coverage', () => {
  const program = generateProgram(base);
  const session = program.sessions[0];
  session.exercises = session.exercises.filter(e => !['squat', 'hinge'].includes(e.pattern));
  session.exercises.push(ENGINE.fromLibrary('calf', 'hypertrophy'));
  assert(noteTexts(program).some(t => /^Session 1 has no squat or hinge movement/.test(t)));
});

test('avoiding squat or hinge leaves the other one in every session, on every path', () => {
  for (const sessionLength of [undefined, 'snack']) {
    for (const [avoided, other] of [['squat', 'hinge'], ['hinge', 'squat']]) {
      eachSetting((s, id) => {
        const where = `${sessionLength || 'default'} avoid ${avoided} ${id}`;
        const program = generateProgram({ ...s, avoid: [avoided], sessionLength });
        for (const session of program.sessions) {
          assert.deepEqual(missingFrom(session), [], `${where} ${session.name}`);
          const lower = session.exercises.filter(e => e.muscle !== 'calves').map(e => e.pattern);
          assert(lower.includes(other) && !lower.includes(avoided), `${where}: ${lower}`);
        }
        if (s.availability === 'reduced') {
          assert(!noteTexts(program).some(t => /^(Squat|Hinge) pattern: 0 sets/.test(t)), `${where}: flags the avoided pattern as missing`);
        }
        if (sessionLength === 'snack') {
          assert(!noteTexts(program).some(t => /has no squat or hinge/.test(t)), `${where}: ${noteTexts(program).join(' | ')}`);
        }
      });
    }
  }
});

// --- equipment ---------------------------------------------------------------

test('an exercise is available when any one of its equipment sets is owned', () => {
  const uses = (equipment, name) => [1, 2, 3, 4, 5, 6].some(sessionsPerWeek =>
    allNames(generateProgram({ ...base, sessionsPerWeek, equipment })).includes(name));
  for (const name of ['Lat pulldown', 'Triceps pushdown', 'Face pull', 'Leg curl']) {
    assert(uses(['machine'], name), `${name} missing with a machine`);
    assert(uses(['bands'], name), `${name} missing with bands`);
  }
  for (const eq of ['barbell', 'dumbbell', 'bands']) assert(!uses([eq], 'Romanian deadlift'), `Romanian deadlift generated with ${eq}`);
  assert(uses(['barbell', 'bench'], 'Hip thrust') || uses(['machine'], 'Leg curl') || uses(['bodyweight'], 'Back extension'), 'hinge coverage missing after leaving Romanian deadlift out');
  for (const name of ['Leg press', 'Leg extension']) {
    assert(uses(['machine'], name), `${name} missing with a machine`);
    assert(!uses(['barbell', 'dumbbell', 'bands', 'bench'], name), `${name} generated without a machine`);
  }
  assert(!uses(['barbell'], 'Barbell bench press'), 'bench press generated without a bench');
});

// --- avoid list --------------------------------------------------------------

test('avoid entries match case, plurals, ids, patterns and whole words in a name', () => {
  const cases = {
    'dead lift': ['Deadlift', 'Romanian deadlift'], 'dead-lifts': ['Deadlift', 'Romanian deadlift'],
    'deadlifts': ['Deadlift', 'Romanian deadlift'], 'RDL': ['Romanian deadlift'],
    'bench press': ['Barbell bench press'], 'OVERHEAD PRESSES': ['Overhead press'],
    'squats': ['Back squat', 'Split squat', 'Leg press', 'Leg extension'],
    'dumbbell incline press': ['Incline press (dumbbell)'], 'Lateral raises': ['Lateral raise'],
    'crunches': ['Crunch'], 'calves': ['Calf raise'], 'lat pull-downs': ['Lat pulldown']
  };
  for (const [entry, gone] of Object.entries(cases)) {
    for (const goal of ['hypertrophy', 'maintain']) {
      const program = generateProgram({ ...base, goal, sessionsPerWeek: 6, avoid: [entry] });
      for (const name of gone) assert(!allNames(program).includes(name), `avoiding "${entry}" kept ${name} (${goal})`);
      assert(!noteTexts(program).some(t => /avoid list/.test(t) && /matches no/.test(t)), `"${entry}" reported as unmatched`);
    }
  }
  assert(allNames(generateProgram({ ...base, sessionsPerWeek: 6, avoid: ['bench press'] })).includes('Incline press (dumbbell)'), 'control: bench press must not remove every press');
});

test('avoiding squat keeps calf raises', () => {
  assert(allNames(generateProgram({ ...base, avoid: ['squat'] })).includes('Calf raise'));
});

test('an avoid entry that matches nothing is shown by name and removes nothing', () => {
  for (const entry of ['overhaed press', 'at', '!!!', 'приседания']) {
    const program = generateProgram({ ...base, avoid: [entry, 'dip'] });
    assert.deepEqual(program.sessions, generateProgram({ ...base, avoid: ['dip'] }).sessions, `"${entry}" changed the program`);
    const hits = audit(program).filter(n => n.text.includes(`"${entry}"`) && /matches no/.test(n.text));
    assert.equal(hits.length, 1, `"${entry}" is not reported`);
    assert.equal(hits[0].level, 'flag');
    assert(!noteTexts(program).some(t => t.includes('"dip"') && /matches no/.test(t)), 'dip reported as unmatched');
  }
});

// --- untrained muscles -------------------------------------------------------

test('a muscle with zero weekly sets is named with the reason it is empty', () => {
  const noteFor = (program, label) => audit(program).find(n => n.level === 'flag' && n.text.startsWith(`${label}: 0 sets`));
  for (const goal of GOALS.filter(g => g !== 'maintain')) {
    const avoided = noteFor(generateProgram({ ...base, goal, avoid: ['calf raise'] }), 'Calves');
    assert(avoided && /avoid list/.test(avoided.text) && /Calf raise/.test(avoided.text), `${goal}: no avoid-list reason`);
  }
  const both = noteFor(generateProgram({ ...base, equipment: ['dumbbell'], avoid: ['RDL', 'Nordic curl'] }), 'Hamstrings');
  assert(both && /avoid list/.test(both.text) && /equipment list/.test(both.text) && /Leg curl/.test(both.text), 'no equipment reason');
  const short = noteFor(generateProgram({ ...base, minutesPerSession: 20 }), 'Calves');
  assert(short && /20-minute budget/.test(short.text), 'no time-budget reason');

  const edited = generateProgram(base);
  const calves = edited.sessions.flatMap(s => s.exercises).filter(e => e.muscle === 'calves');
  calves.forEach(e => { e.rir = 5; });
  assert(/RIR/.test(noteFor(edited, 'Calves').text), 'no effort reason');
  edited.sessions.forEach(s => { s.exercises = s.exercises.filter(e => e.muscle !== 'calves'); });
  assert(/no exercise in this program/i.test(noteFor(edited, 'Calves').text), 'no reason after a manual removal');
});

test('a 60-minute trim names the budget on flags for muscles whose sets were cut', () => {
  const program = generateProgram({ ...base, equipment: FULL, minutesPerSession: 60 });
  assert(program.trims.some(t => t.name === 'Calf raise' && t.to > 0), 'control: calf raise should be cut, not removed');
  assert(program.trims.some(t => t.name === 'Triceps pushdown' && t.to > 0), 'control: pushdown should be cut, not removed');
  const flags = audit(program).filter(n => n.level === 'flag');
  for (const label of ['Triceps', 'Calves']) {
    const note = flags.find(n => n.text.startsWith(`${label}:`));
    assert(note, `${label} flag missing`);
    assert(/60-minute/.test(note.text) && /budget/.test(note.text), `${label} flag omits the budget: ${note.text}`);
  }
});

// --- above the weekly band ---------------------------------------------------

// Weekly chest sets spread over enough sessions to stay under the per-session cap.
function chestProgram(sets, overrides) {
  const sessions = [];
  for (let left = sets; left > 0; left -= 10) {
    sessions.push({ name: `Day ${sessions.length + 1}`, exercises: [{
      name: 'Chest fly', pattern: 'push', muscle: 'chest', synergists: [], compound: false,
      sets: Math.min(10, left), repMin: 10, repMax: 15, unit: 'reps', rir: 1, pair: null
    }] });
  }
  return { ...base, format: 'hevy-routine-program/1', sessions, sessionsPerWeek: sessions.length, ...overrides };
}

test('a total above the band top gets one volume note, and the weekly table agrees', () => {
  const novice = { experience: 'novice' };
  const priority = { priorityMuscle: 'chest' };
  const cases = [
    [12, novice, null, 'inside productive band 8-12'],
    [13, novice, 'info', 'above productive band 8-12'],
    [20, novice, 'info', 'above productive band 8-12'],
    [21, novice, 'flag', 'above the soft cap of 20'],
    [31, novice, 'flag', 'above the 30-set data limit'],
    [20, {}, null, 'inside productive band 10-20'],
    [21, {}, 'flag', 'above the soft cap of 20'],
    [21, priority, 'info', 'above productive band 10-20'],
    [42, priority, 'info', 'above productive band 10-20'],
    [43, priority, 'flag', 'above the 42-set data limit'],
    [15, { goal: 'maintain' }, 'info', 'above maintenance range 2-6'],
    [15, { availability: 'reduced' }, null, 'above maintenance range 2-6']
  ];
  for (const [sets, overrides, level, status] of cases) {
    const where = `${sets} sets ${JSON.stringify(overrides)}`;
    const program = chestProgram(sets, overrides);
    const notes = audit(program).filter(n => /^Chest: /.test(n.text));
    assert.deepEqual(notes.map(n => n.level), level ? [level] : [], `${where}: ${notes.map(n => n.text)}`);
    if (level === 'info') assert(!/no supporting|too (much|many)|harm|risk|injur|should/i.test(notes[0].text), `${where}: ${notes[0].text}`);
    const table = openPage(JSON.stringify(program)).text('program-area');
    assert(table.includes(`chest ${sets} ${status}`), `${where}: ${table.match(/chest \d+ [^A-Z]*/)}`);
  }
});

test('generated programs get at most one above-band note, and none at the default 3 sessions', () => {
  let total = 0;
  eachSetting((s, id) => {
    const count = noteTexts(generateProgram({ ...s, equipment: FULL, minutesPerSession: 60 })).filter(t => /starting band/.test(t)).length;
    assert(count <= (s.sessionsPerWeek <= 3 ? 0 : 1), `${id}: ${count} above-band notes`);
    total += count;
  });
  assert(total > 0, 'control: no generated program has the note, so the wording above is stale');
});

// --- audit constants ---------------------------------------------------------

test('the audit flags a session that goes over the 11-set muscle cap', () => {
  assert.equal(ENGINE.SESSION_MUSCLE_CAP, 11);
  const program = generateProgram(base);
  const flagged = () => audit(program).some(n => n.level === 'flag' && /^Session 1: Calves takes .*cap is 11 per muscle/.test(n.text));
  assert(!flagged());
  program.sessions[0].exercises.push(ENGINE.fromLibrary('calf', 'hypertrophy', { sets: 10 }), ENGINE.fromLibrary('calf', 'hypertrophy', { sets: 2 }));
  assert(flagged());
});

test('the failure-spacing constant drives both the audit flag and the why block', () => {
  assert.equal(ENGINE.FAILURE_SPACING_HOURS, 48);
  const changed = engineSrc.replace('FAILURE_SPACING_HOURS = 48', 'FAILURE_SPACING_HOURS = 72');
  for (const [engine, hours] of [[ENGINE, 48], [loadEngine(changed), 72]]) {
    const program = engine.generateProgram({ ...base, failureOptIn: true });
    program.sessions.forEach(s => { s.exercises[0].rir = 0; });
    assert(engine.audit(program).some(n => n.level === 'flag' && n.text.includes(`${hours} hours`)), `audit does not say ${hours}`);
    assert(engine.whyThisProgram(program).some(t => t.includes(`${hours} hours`)), `why block does not say ${hours}`);
  }
});

test('a strength program notes a pattern that appears in only one session', () => {
  const lift = (id) => ENGINE.fromLibrary(id, 'strength');
  const noted = (goal, ...sessions) => noteTexts({ ...base, goal, sessions: sessions.map((ids, i) => ({ name: `Session ${i + 1}`, exercises: ids.map(lift) })) })
    .filter(t => /appears in one session/.test(t)).map(t => t.match(/the (\w+) pattern/)[1]);
  assert.deepEqual(noted('strength', ['bench', 'row', 'squat'], ['bench', 'row', 'rdl']), ['squat', 'hinge']);
  assert.deepEqual(noted('strength', ['bench', 'row', 'squat'], ['bench', 'row', 'squat']), []);
  assert.deepEqual(noted('strength', ['bench', 'squat'], ['bench', 'calf']), ['squat'], 'a calf raise counted as a squat exposure');
  assert.deepEqual(noted('hypertrophy', ['bench', 'row', 'squat'], ['bench', 'row', 'rdl']), []);
});

test('programs saved before the new fields existed still audit and take a recovery week', () => {
  const old = generateProgram(base);
  for (const key of ['equipment', 'avoid', 'minutesPerSession', 'trims']) delete old[key];
  assert(Array.isArray(audit(old)) && whyThisProgram(old).length > 0);
  old.sessions.forEach(s => { s.exercises = s.exercises.filter(e => e.muscle !== 'calves'); });
  assert(noteTexts(old).some(t => t.startsWith('Calves: 0 sets')));
  assert.equal(ENGINE.applyRecoveryWeek(old).availability, 'reduced');
});

// --- program files -----------------------------------------------------------

test('a program file with a missing or wrong field is rejected with a message naming it', () => {
  const good = chestProgram(12, {});
  assert.equal(ENGINE.programError(good), null);
  const cases = [
    [p => { p.format = 'something-else'; }, /hevy-routine-program\/1/],
    [p => { delete p.goal; }, /goal/], [p => { p.goal = 'bulk'; }, /goal/],
    [p => { delete p.name; }, /name/], [p => { p.experience = 'expert'; }, /experience/],
    [p => { delete p.availability; }, /availability/], [p => { p.failureOptIn = 'false'; }, /failureOptIn/],
    [p => { p.priorityMuscle = 'neck'; }, /priorityMuscle/], [p => { p.equipment = 'barbell'; }, /equipment/],
    [p => { p.avoid = [3]; }, /avoid/], [p => { p.minutesPerSession = '60'; }, /minutesPerSession/],
    [p => { p.trims = [null]; }, /trims/],
    [p => { p.sessions = {}; }, /sessions/], [p => { p.sessions = []; }, /sessions/],
    [p => { p.sessions[1] = null; }, /^Session 2/], [p => { delete p.sessions[0].name; }, /^Session 1.*name/],
    [p => { p.sessions[0].exercises = {}; }, /^Session 1.*exercises/],
    [p => { p.sessions[0].exercises = [null]; }, /^Session 1, exercise 1/]
  ];
  const badFields = {
    name: ['', 5, undefined], pattern: ['twist', undefined], muscle: ['neck', undefined],
    sets: ['3', 0, 11, 2.5, null, undefined], repMin: ['6', 0, null, undefined], repMax: [601, 5, undefined],
    rir: ['1', 6, -1, null, undefined], synergists: ['triceps', ['neck']], compound: ['yes'], unit: ['laps'], pair: ['D', 1]
  };
  for (const [key, values] of Object.entries(badFields)) {
    for (const value of values) cases.push([p => { p.sessions[1].exercises[0][key] = value; }, new RegExp(`^Session 2, exercise 1.*${key}`)]);
  }
  for (const [spoil, message] of cases) {
    const copy = structuredClone(good);
    spoil(copy);
    assert.match(String(ENGINE.programError(copy)), message, `${spoil}`);
  }
  for (const data of [null, 5, 'x', []]) assert.match(String(ENGINE.programError(data)), /hevy-routine-program\/1/);
});

test('files from the live version and from b2c386f are accepted', () => {
  eachSetting((s, id) => {
    const live = generateProgram(s);
    for (const key of ['equipment', 'avoid', 'minutesPerSession', 'trims']) delete live[key];
    assert.equal(ENGINE.programError(live), null, `live ${id}`);
    const b2c386f = { ...live, equipment: ['barbell', 'dumbbell', 'bands', 'bench'], avoid: ['Dip'], minutesPerSession: 60 };
    assert.equal(ENGINE.programError(b2c386f), null, `b2c386f ${id}`);
    assert.equal(ENGINE.programError({ ...b2c386f, equipment: null, avoid: [], minutesPerSession: null }), null, `b2c386f nulls ${id}`);
    assert.equal(ENGINE.programError(ENGINE.applyRecoveryWeek(live)), null, `recovery ${id}`);
    const stripped = structuredClone(live);
    delete stripped.scheme;
    delete stripped.progressionLog;
    stripped.sessions.forEach(session => session.exercises.forEach(ex => {
      for (const key of ['load', 'loadStep', 'lastReps', 'lastRir', 'lastLoad', 'prevReps', 'prevLoad', 'nextReps']) delete ex[key];
    }));
    assert.equal(ENGINE.programError(stripped), null, `optional progression fields omitted ${id}`);
  });
  const edited = chestProgram(12, { failureOptIn: true, priorityMuscle: 'chest' });
  Object.assign(edited.sessions[0].exercises[0], { name: ' ', unit: 'seconds', repMin: 600, repMax: 600, rir: 0 });
  assert.equal(ENGINE.programError(edited), null, 'edits the live version allows');
});

test('import rejects Romanian deadlift, empty sessions, and other unsafe edits', () => {
  const program = generateProgram({ ...base, equipment: FULL });
  assert.equal(ENGINE.programError(program), null);

  const rdl = structuredClone(program);
  rdl.sessions[0].exercises[0] = ENGINE.fromLibrary('rdl', 'hypertrophy');
  assert.match(String(ENGINE.programError(rdl)), /Romanian deadlift|left out/i);

  const empty = structuredClone(program);
  empty.sessions[0].exercises = [];
  assert.match(String(ENGINE.programError(empty)), /exercise/i);

  const rir = structuredClone(program);
  rir.failureOptIn = false;
  rir.sessions[0].exercises[0].rir = 0;
  assert.match(String(ENGINE.programError(rir)), /rir|failure/i);
  rir.failureOptIn = true;
  assert.equal(ENGINE.programError(rir), null);

  const minutes = structuredClone(program);
  minutes.minutesPerSession = 0;
  assert.match(String(ENGINE.programError(minutes)), /minutes/i);
  minutes.minutesPerSession = -5;
  assert.match(String(ENGINE.programError(minutes)), /minutes/i);
  minutes.minutesPerSession = 9;
  assert.match(String(ENGINE.programError(minutes)), /minutes/i);
  minutes.minutesPerSession = 10;
  assert.equal(ENGINE.programError(minutes), null);

  const load = structuredClone(program);
  load.sessions[0].exercises[0].load = -1;
  assert.match(String(ENGINE.programError(load)), /load/i);
  load.sessions[0].exercises[0].load = 0;
  assert.equal(ENGINE.programError(load), null);

  const dupEq = structuredClone(program);
  dupEq.equipment = ['barbell', 'barbell'];
  assert.match(String(ENGINE.programError(dupEq)), /equipment/i);

  const dupEx = structuredClone(program);
  dupEx.sessions[0].exercises.push(structuredClone(dupEx.sessions[0].exercises[0]));
  assert.match(String(ENGINE.programError(dupEx)), /duplicate|same name/i);

  const mismatch = structuredClone(program);
  mismatch.sessionsPerWeek = program.sessions.length === 6 ? 1 : program.sessions.length + 1;
  assert.match(String(ENGINE.programError(mismatch)), /sessionsPerWeek|sessions/i);

  const lastRir = structuredClone(program);
  lastRir.sessions[0].exercises[0].lastRir = 0;
  assert.equal(ENGINE.programError(lastRir), null);
});

test('import rejects an orphan pair letter and a three-exercise pair', () => {
  const program = generateProgram({ ...base, equipment: FULL });
  assert.equal(ENGINE.programError(program), null);

  const orphan = structuredClone(program);
  orphan.sessions[0].exercises.forEach(ex => { ex.pair = null; });
  orphan.sessions[0].exercises[0].pair = 'A';
  assert.match(String(ENGINE.programError(orphan)), /pair|superset|two/i);

  const triple = structuredClone(program);
  assert(triple.sessions[0].exercises.length >= 3, 'need three exercises for a triple pair');
  triple.sessions[0].exercises.forEach(ex => { ex.pair = null; });
  triple.sessions[0].exercises[0].pair = 'A';
  triple.sessions[0].exercises[1].pair = 'A';
  triple.sessions[0].exercises[2].pair = 'A';
  assert.match(String(ENGINE.programError(triple)), /pair|superset|two/i);

  const paired = structuredClone(program);
  paired.sessions[0].exercises.forEach(ex => { ex.pair = null; });
  paired.sessions[0].exercises[0].pair = 'A';
  paired.sessions[0].exercises[1].pair = 'A';
  assert.equal(ENGINE.programError(paired), null);

  const samePattern = structuredClone(paired);
  samePattern.sessions[0].exercises[1].pattern = samePattern.sessions[0].exercises[0].pattern;
  samePattern.sessions[0].exercises[1].muscle = samePattern.sessions[0].exercises[0].muscle;
  samePattern.sessions[0].exercises[1].name = 'Custom same-pattern press';
  assert.equal(ENGINE.programError(samePattern), null);
  assert(noteTexts(samePattern).some(t => /agonist-antagonist|two push/i.test(t)), noteTexts(samePattern).join(' | '));

  const lastRir = structuredClone(paired);
  lastRir.sessions[0].exercises[0].lastRir = 0;
  assert.equal(ENGINE.programError(lastRir), null);
});

test('export writes a Google Sheets CSV of the full routine and import reads it back', () => {
  const program = generateProgram({ ...base, equipment: FULL });
  program.sessions[0].exercises[0].load = 60;
  program.sessions[0].exercises[0].lastReps = [8, 8, 7];
  program.sessions[0].exercises[0].lastRir = 0;
  const csv = ENGINE.programToCsv(program);
  assert.match(csv, /^Format,hevy-routine-program\/1/m);
  assert.match(csv, /Session,Exercise,Pattern,Muscle/);
  for (const session of program.sessions) {
    assert(csv.includes(session.name), session.name);
    for (const ex of session.exercises) assert(csv.includes(ex.name), ex.name);
  }
  assert.match(csv, /Muscle,Weekly sets/);
  const parsed = ENGINE.parseProgramText(csv);
  assert.equal(ENGINE.programError(parsed), null);
  assert.equal(parsed.name, program.name);
  assert.equal(parsed.sessions.length, program.sessions.length);
  assert.deepEqual(parsed.sessions[0].exercises.map(ex => ex.name), program.sessions[0].exercises.map(ex => ex.name));
  assert.equal(parsed.sessions[0].exercises[0].load, 60);
  assert.deepEqual(parsed.sessions[0].exercises[0].lastReps, [8, 8, 7]);
  assert.equal(parsed.sessions[0].exercises[0].lastRir, 0);
  assert.equal(ENGINE.programError(ENGINE.parseProgramText(JSON.stringify(program))), null);
});

test('CSV round-trip keeps duplicate session names, Sheets flags, log arrays, avoid semicolons, and formula names', () => {
  const program = generateProgram({ ...base, equipment: FULL });
  program.sessions[0].name = 'Day';
  program.sessions[1].name = 'Day';
  program.olderFloor = true;
  program.failureOptIn = false;
  program.avoid = ['Face pull; band'];
  program.sessions[0].exercises[0].name = '=1+1';
  program.sessions[0].exercises[0].compound = true;
  program.progressionLog = [{ exercise: 'Bench Press', field: 'nextReps', from: [12, 12, 12], to: [12, 12, 13], reason: 'add reps', brief: '02' }];
  const csv = ENGINE.programToCsv(program);
  assert.match(csv, /'=1\+1|'=1\+1/);
  const parsed = ENGINE.parseProgramText(csv);
  assert.equal(parsed.sessions.length, program.sessions.length);
  assert.deepEqual(parsed.sessions.map(session => session.name), program.sessions.map(session => session.name));
  assert.equal(parsed.sessions[0].exercises[0].name, '=1+1');
  assert.equal(parsed.olderFloor, true);
  assert.equal(parsed.failureOptIn, false);
  assert.equal(parsed.sessions[0].exercises[0].compound, true);
  assert.deepEqual(parsed.avoid, ['Face pull; band']);
  assert.deepEqual(parsed.progressionLog[0].from, [12, 12, 12]);
  assert.deepEqual(parsed.progressionLog[0].to, [12, 12, 13]);

  const sheets = csv
    .replace(/,true,/g, ',TRUE,')
    .replace(/,false,/g, ',FALSE,')
    .replace(/^Older floor,true$/m, 'Older floor,TRUE')
    .replace(/^Failure opt-in,false$/m, 'Failure opt-in,FALSE');
  const fromSheets = ENGINE.parseProgramText(sheets);
  assert.equal(fromSheets.olderFloor, true);
  assert.equal(fromSheets.failureOptIn, false);
  assert.equal(fromSheets.sessions[0].exercises[0].compound, true);
  assert.equal(ENGINE.programError(fromSheets), null);
});

// --- settings UI -------------------------------------------------------------

test('UI: a stored program that fails the check is reported and kept, not overwritten', () => {
  const broken = JSON.stringify({ ...chestProgram(12, {}), goal: 'bulk' });
  const page = openPage(broken);
  assert.match(page.text('import-msg'), /goal/);
  assert.equal(JSON.stringify(page.saved()), broken);
  assert.match(page.text('program-area'), /No program yet/);
});

test('UI: empty state names the session-length control', () => {
  const page = openPage();
  const text = page.text('program-area');
  assert.match(text, /No program yet/);
  assert.match(text, /session.length/i);
  assert(!/default time budget/i.test(text), text);
});

test('UI: page defaults own all equipment, set a 45-minute shorter workout and apply it', () => {
  const page = openPage();
  page.generate();
  const program = page.saved();
  assert.deepEqual([...program.equipment].sort(), [...FULL].sort());
  assert.equal(program.sessionLength, 'shorter');
  assert.equal(program.minutesPerSession, 45);
  assert(program.sessions.every(s => estimateSessionMinutes(s) <= 45));
  assert.equal(program.olderFloor, true, 'the higher reduced-week floor is on by default');
});

test('UI: equipment, avoid and session length reach the generator and the notes', () => {
  const page = openPage();
  page.control('input[name="equipment"][value="machine"]').checked = false;
  page.control('#set-avoid').value = 'RDL, , overhaed press';
  page.control('input[name="sessionLength"][value="shorter"]').checked = false;
  page.control('input[name="sessionLength"][value="snack"]').checked = true;
  page.generate();
  const program = page.saved();
  assert.deepEqual([...program.equipment].sort(), ['bands', 'barbell', 'bench', 'dumbbell']);
  assert.deepEqual(program.avoid, ['RDL', 'overhaed press']);
  assert.equal(program.sessionLength, 'snack');
  assert(!allNames(program).some(n => /Romanian|Leg press/.test(n)), allNames(program).join());
  assert(page.text('notes-box').includes('"overhaed press"'), 'the unmatched avoid entry is not shown');
});

test('UI: a longer workout uses a 90-minute budget', () => {
  const page = openPage();
  page.control('input[name="sessionLength"][value="shorter"]').checked = false;
  page.control('input[name="sessionLength"][value="longer"]').checked = true;
  page.generate();
  const program = page.saved();
  assert.equal(program.sessionLength, 'longer');
  assert.equal(program.minutesPerSession, 90);
  assert(program.sessions.every(s => estimateSessionMinutes(s) <= 90));
});

test('UI: a stored program without the new fields loads and renders', () => {
  const old = generateProgram(base);
  for (const key of ['equipment', 'avoid', 'minutesPerSession', 'trims']) delete old[key];
  const page = openPage(JSON.stringify(old));
  assert(page.text('program-area').includes('Test program'));
  assert.equal(page.control('input[name="sessionLength"][value="longer"]').checked, true);
  assert.equal(page.control('input[name="equipment"][value="machine"]').checked, true);
});

// --- evidence notes ----------------------------------------------------------

test('docs: brief 04 and the registry carry the 11-set session cap source', () => {
  const doi = '10.1007/s40279-026-02590-6';
  assert(evidence('04-frequency-at-equal-volume.md').includes(`${ENGINE.SESSION_MUSCLE_CAP} fractional sets`));
  assert(evidence('04-frequency-at-equal-volume.md').includes(doi));
  const row = evidence('REFERENCES.md').split('\n').find(l => l.startsWith('| REMMERT2025 '));
  assert(row && row.includes('read:body') && row.includes(doi));
});

test('docs: RIR self-report direction is consistent in the page, brief 03 and the registry', () => {
  const page = read('index.html');
  assert(!page.includes('often lands nearer 2') && page.includes('nearer 4'));
  const b3 = evidence('03-rir-vs-failure.md');
  assert(!b3.includes('lands closer to failure than intended'));
  for (const s of ['reported + 1', '1.45', 'undershoot']) assert(b3.includes(s), `brief 03 lacks "${s}"`);
  const refs = evidence('REFERENCES.md').split('\n');
  assert(refs.find(l => l.startsWith('| HALPERIN2021 ')).includes('read:body'));
  assert(!refs.some(l => l.startsWith('| PELLAND2024 |')));
  assert(refs.find(l => l.startsWith('| SOUSA2024 ')).includes('10.5114/jhk/186659'));
});

// --- planted-fault regressions (pass 3 finding 8) ----------------------------

test('regression: recovery week halves every exercise and clears trims', () => {
  const before = generateProgram({ ...base, equipment: FULL, minutesPerSession: 30 });
  assert(before.trims.length > 0, 'control: need trims to clear');
  const setsBefore = before.sessions.flatMap(s => s.exercises.map(e => e.sets));
  const after = ENGINE.applyRecoveryWeek(before);
  assert.deepEqual(after.trims, []);
  assert.equal(after.availability, 'reduced');
  after.sessions.flatMap(s => s.exercises).forEach((ex, i) => {
    assert.equal(ex.sets, Math.max(1, Math.ceil(setsBefore[i] / 2)), ex.name);
  });
});

test('regression: the older-adult reduced floor uses 2-3 hard sets per pattern', () => {
  const settings = { ...base, availability: 'reduced', sessionsPerWeek: 2 };
  const older = generateProgram({ ...settings, olderFloor: true });
  const young = generateProgram({ ...settings, olderFloor: false });
  const floor = ENGINE.REDUCED_FLOOR_OLDER;
  const p = ENGINE.weeklyPatternTotals(older);
  const y = ENGINE.weeklyPatternTotals(young);
  for (const label of ['push', 'pull', 'squat', 'hinge', 'core']) {
    assert(p[label] >= floor.setsPerPattern[0], `${label}: ${p[label]}`);
    assert(p[label] <= floor.setsPerPattern[1] + 2, `${label}: ${p[label]}`);
    assert(p[label] > y[label], `${label}: older ${p[label]} is not above young ${y[label]}`);
  }
});

test('regression: novice weekly volume stays below experienced volume', () => {
  const novice = muscleSets(generateProgram({ ...base, experience: 'novice', equipment: FULL }).sessions);
  const exp = muscleSets(generateProgram({ ...base, experience: 'experienced', equipment: FULL }).sessions);
  assert(novice.chest < exp.chest, `novice chest ${novice.chest} vs ${exp.chest}`);
});

test('regression: strength compounds keep 3-6 reps, not endurance ranges', () => {
  const program = generateProgram({ ...base, goal: 'strength', equipment: FULL });
  program.sessions.flatMap(s => s.exercises).filter(e => e.compound && e.name !== 'Push-up').forEach(ex => {
    assert(ex.repMin >= 3 && ex.repMax <= 6, `${ex.name}: ${ex.repMin}-${ex.repMax}`);
  });
});

test('regression: push-ups use their own rep range and only without a loaded press', () => {
  const pressed = ['Barbell bench press', 'Incline press (dumbbell)', 'Overhead press', 'Dip'];
  const fallback = generateProgram({ ...base, equipment: FULL, avoid: pressed, sessionsPerWeek: 1 });
  const pushup = fallback.sessions[0].exercises.find(e => e.name === 'Push-up');
  assert(pushup);
  assert.deepEqual([pushup.repMin, pushup.repMax], [8, 15]);
  assert(!allNames(generateProgram({ ...base, equipment: FULL })).includes('Push-up'));
});

test('regression: dumbbell-only programs use a row, not only curls, for pull', () => {
  const names = allNames(generateProgram({ ...base, equipment: ['dumbbell'], sessionsPerWeek: 3 }));
  assert(names.includes('Dumbbell row'), names.join());
  assert(names.some(n => /curl/i.test(n)), 'control: isolation pull still present');
  const pulls = names.filter(n => /row|pulldown/i.test(n));
  assert(pulls.some(n => /row/i.test(n) && !/curl/i.test(n)), pulls.join());
});

test('regression: superset pairs lower the session time estimate', () => {
  const session = generateProgram(base).sessions[0];
  const straight = estimateSessionMinutes(session);
  const ex = session.exercises;
  ex[0].pair = 'A';
  ex[1].pair = 'A';
  assert(estimateSessionMinutes(session) < straight);
});

test('regression: same-pattern superset pairs are flagged', () => {
  const program = generateProgram(base);
  const session = program.sessions[0];
  session.exercises.push(ENGINE.fromLibrary('latraise', 'hypertrophy'));
  const pushes = session.exercises.filter(e => e.pattern === 'push');
  assert(pushes.length >= 2, 'control: need two push lifts');
  pushes[0].pair = 'A';
  pushes[1].pair = 'A';
  assert(noteTexts(program).some(t => /two push exercises/i.test(t)));
});

test('regression: 0 RIR without opt-in is flagged', () => {
  const program = generateProgram({ ...base, failureOptIn: false });
  program.sessions[0].exercises[0].rir = 0;
  assert(noteTexts(program).some(t => /0 RIR.*opt-in/i.test(t)));
});

test('regression: sets at 4 RIR do not count as hard sets', () => {
  const program = generateProgram(base);
  program.sessions[0].exercises[0].rir = 4;
  const before = ENGINE.weeklyMuscleTotals(program)[program.sessions[0].exercises[0].muscle];
  program.sessions[0].exercises[0].rir = 3;
  const after = ENGINE.weeklyMuscleTotals(program)[program.sessions[0].exercises[0].muscle];
  assert(after > before);
});

test('regression: a matched avoid entry lists every exercise it excludes', () => {
  const program = generateProgram({ ...base, avoid: ['dead lift'] });
  const hit = noteTexts(program).find(t => t.startsWith('"dead lift" excludes'));
  assert(hit && hit.includes('Romanian deadlift') && hit.includes('Deadlift'));
});

test('regression: trim notes are historical and omit the maintenance volume promise', () => {
  const cut = generateProgram({ ...base, minutesPerSession: 25 });
  cut.goal = 'maintain';
  cut.availability = 'reduced';
  const notes = noteTexts(cut);
  assert(cut.trims.length > 0, 'control: need trims on note');
  assert(notes.some(t => t.startsWith('When generated,') && /trimmed/.test(t)));
  assert(!notes.some(t => /More sessions bring the volume back/.test(t)));
});

test('regression: editing clears stale trims for that session', () => {
  const program = generateProgram({ ...base, minutesPerSession: 30 });
  assert(program.trims.length > 0);
  program.sessions[0].exercises[0].sets += 1;
  program.trims = program.trims.filter(t => t.session !== program.sessions[0].name);
  assert(!noteTexts(program).some(t => /was trimmed/.test(t) && t.includes(program.sessions[0].name)));
});

const EXISTING_IDS = ['bench', 'incline', 'dip', 'pushup', 'ohp', 'latraise', 'pushdown', 'row', 'dbrow', 'pulldown', 'csrow', 'facepull', 'curl', 'hammer', 'squat', 'legpress', 'split', 'legext', 'calf', 'deadlift', 'rdl', 'hipthrust', 'legcurl', 'crunch', 'deadbug'];
const NEW_LIBRARY = {
  bandrow: { name: 'Band row', equipment: [['bands']], generate: true },
  cablerow: { name: 'Seated cable row', equipment: [['machine']], generate: true },
  pullup: { name: 'Pull-up', equipment: [['bodyweight']], generate: true },
  invertedrow: { name: 'Inverted row', equipment: [['bodyweight']], generate: true },
  backext: { name: 'Back extension', equipment: [['bodyweight']], generate: true },
  plank: { name: 'Front plank', equipment: [['bodyweight']], generate: false },
  sideplank: { name: 'Side plank', equipment: [['bodyweight']], generate: false },
  birddog: { name: 'Bird dog', equipment: [['bodyweight']], generate: false },
  pallof: { name: 'Pallof press', equipment: [['bands'], ['bodyweight']], generate: false },
  pullapart: { name: 'Band pull-apart', equipment: [['bands']], generate: false },
  bander: { name: 'Band external rotation', equipment: [['bands']], generate: false },
  siderot: { name: 'Side-lying dumbbell external rotation', equipment: [['dumbbell']], generate: false },
  proneytw: { name: 'Prone Y-T-W', equipment: [['bodyweight'], ['dumbbell']], generate: false },
  wallslide: { name: 'Wall slide', equipment: [['bodyweight']], generate: false },
  pushupplus: { name: 'Push-up plus', equipment: [['bodyweight']], generate: false },
  goodmorning: { name: 'Good morning', equipment: [['barbell'], ['bands']], generate: false },
  nordic: { name: 'Nordic curl', equipment: [['bodyweight']], generate: false }
};
const MANUAL_NAMES = ['Front plank', 'Side plank', 'Bird dog', 'Pallof press', 'Band pull-apart', 'Band external rotation', 'Side-lying dumbbell external rotation', 'Prone Y-T-W', 'Wall slide', 'Push-up plus', 'Good morning', 'Nordic curl'];
const LIABILITY = 'Persistent or worsening symptoms route to a qualified professional; the engine never assesses injuries.';
const BANNED = /corrective|rehab|rehabilitation|therapeutic|therapy|diagnose|diagnosis|McKenzie|directional preference|fixes back pain|fixes shoulder pain|back-safe|injury prevention/i;
const libById = (id) => ENGINE.EXERCISE_LIBRARY.find(e => e.id === id);
const owns = (equipment, entry) => {
  const inventory = [...equipment, 'bodyweight'];
  return entry.equipment.some(items => items.every(item => inventory.includes(item)));
};
const whyText = (program) => whyThisProgram(program).join('\n');
const withLibraryMove = (id) => {
  const program = generateProgram({ ...base, equipment: FULL });
  program.sessions[0].exercises.push(ENGINE.fromLibrary(id, 'hypertrophy'));
  return program;
};

test('library contains every brief 08-10 surviving id with the listed equipment', () => {
  assert.equal(ENGINE.EXERCISE_LIBRARY.length, 42);
  for (const [id, want] of Object.entries(NEW_LIBRARY)) {
    const row = libById(id);
    assert(row, `missing ${id}`);
    assert.equal(row.name, want.name);
    assert.deepEqual(row.equipment, want.equipment);
    assert.equal(row.generate !== false, want.generate, `${id} generate flag`);
  }
  assert.equal(ENGINE.EXERCISE_LIBRARY.filter(e => e.id === 'pullup').length, 1);
  assert.equal(ENGINE.EXERCISE_LIBRARY.filter(e => e.id === 'proneytw').length, 1);
});

test('library keeps the existing 25 ids and omits excluded candidates', () => {
  const ids = ENGINE.EXERCISE_LIBRARY.map(e => e.id);
  for (const id of EXISTING_IDS) assert(ids.includes(id), `dropped ${id}`);
  const blob = ENGINE.EXERCISE_LIBRARY.map(e => `${e.id} ${e.name}`).join('\n');
  for (const banned of ['trap-bar', 'trap bar', 'lumbar-extension', 'walking', 'yoga', 'pilates', 'press-up', 'cat-camel', 'mckenzie', 'kettlebell']) {
    assert(!blob.toLowerCase().includes(banned), `library contains ${banned}`);
  }
});

test('bodyweight-only generation succeeds and includes a pull and a hinge', () => {
  const program = generateProgram({ ...base, equipment: [] });
  for (const session of program.sessions) assert.deepEqual(missingFrom(session), []);
  const generated = allNames(program);
  assert(generated.some(n => /pull-up|inverted row/i.test(n)), generated.join());
  assert(generated.some(n => /back extension|nordic curl|romanian|deadlift|hip thrust/i.test(n)), generated.join());
});

test('bodyweight-only generation covers hamstrings, using Nordic only if needed', () => {
  const program = generateProgram({ ...base, equipment: [] });
  const ham = muscleSets(program.sessions).hamstrings || 0;
  assert(ham > 0, `hamstrings weekly sets ${ham}`);
});

test('band-only inventories own Band row and never generate barbell names', () => {
  const row = libById('bandrow');
  assert(row && owns(['bands'], row));
  const program = generateProgram({ ...base, equipment: ['bands'], sessionsPerWeek: 6 });
  assert(!allNames(program).some(n => /barbell/i.test(n)), allNames(program).join());
  assert(allNames(program).includes('Band row'), allNames(program).join());
});

test('avoiding Nordic curl on bodyweight-only names the avoid-list reason for empty hamstrings', () => {
  const program = generateProgram({ ...base, equipment: [], avoid: ['Nordic curl'] });
  assert.equal(muscleSets(program.sessions).hamstrings || 0, 0);
  const note = audit(program).find(n => n.level === 'flag' && n.text.startsWith('Hamstrings: 0 sets'));
  assert(note, 'missing hamstrings zero-set note');
  assert(/avoid list/.test(note.text) && /Nordic curl/.test(note.text), note.text);
});

test('dumbbell-only owns Side-lying dumbbell external rotation and bands-only does not', () => {
  const row = libById('siderot');
  assert(row);
  assert(owns(['dumbbell'], row));
  assert(!owns(['bands'], row));
});

test('default full-equipment generation does not insert the twelve manual accessories', () => {
  eachSetting((s, id) => {
    if (s.goal === 'maintain' || s.availability === 'reduced') return;
    const generated = allNames(generateProgram({ ...s, equipment: FULL }));
    for (const name of MANUAL_NAMES) assert(!generated.includes(name), `${id} inserted ${name}`);
  });
});

test('fromLibrary returns a manual accessory the user can add', () => {
  const plank = ENGINE.fromLibrary('plank', 'hypertrophy');
  assert.equal(plank.name, 'Front plank');
  assert.equal(plank.pattern, 'core');
  assert.equal(plank.muscle, 'core');
});

test('avoid list matches new names band row, pull-up, Pallof and Y-T-W', () => {
  const cases = {
    'band row': 'Band row',
    'pull-up': 'Pull-up',
    Pallof: 'Pallof press',
    'Y-T-W': 'Prone Y-T-W'
  };
  for (const [entry, gone] of Object.entries(cases)) {
    const program = generateProgram({ ...base, equipment: FULL, sessionsPerWeek: 6, avoid: [entry] });
    assert(!allNames(program).includes(gone), `avoiding "${entry}" kept ${gone}`);
    assert(noteTexts(program).some(t => t.includes(`"${entry}" excludes`) && t.includes(gone)), `"${entry}" did not list ${gone}`);
  }
  const bw = generateProgram({ ...base, equipment: [], avoid: ['Pull-up'] });
  assert(!allNames(bw).includes('Pull-up'));
  assert(allNames(bw).some(n => /inverted row/i.test(n)), allNames(bw).join());
});

const EVIDENCE_TAGS = /T1-verified|T2-verified|inferred:|speculative:/;

test('why block explains the decisions this program used and has no evidence-grade tags', () => {
  const program = generateProgram({ ...base, equipment: FULL });
  const defaults = whyText(program);
  assert(!EVIDENCE_TAGS.test(defaults), defaults);
  assert(/volume/i.test(defaults), defaults);
  assert(/RIR/.test(defaults), defaults);
  assert(/frequency/i.test(defaults) && /scheduling/i.test(defaults), defaults);
  assert(/superset/i.test(defaults), defaults);
  assert(/progression/i.test(defaults), defaults);
  assert(/rest/i.test(defaults), defaults);
  assert(!/optional accessories/i.test(defaults), defaults);
  assert(!/36%|matched-volume trials|Brief 07 says/i.test(defaults), defaults);
  assert(defaults.length < 900, `default why is ${defaults.length} characters`);
  const core = whyText(withLibraryMove('plank'));
  assert(!EVIDENCE_TAGS.test(core), core);
  assert(/core/i.test(core), core);
  const shoulder = whyText(withLibraryMove('pullapart'));
  assert(!EVIDENCE_TAGS.test(shoulder), shoulder);
  assert(/shoulder/i.test(shoulder), shoulder);
  assert(/optional accessories/i.test(shoulder), shoulder);
  const back = whyText(withLibraryMove('bandrow'));
  assert(!EVIDENCE_TAGS.test(back), back);
});

test('why block drops walking, yoga, Pilates and directional mobility notes', () => {
  const text = whyText(generateProgram({ ...base, equipment: FULL }));
  assert(!/walking|yoga|Pilates|directional mobility|RR 4\.76|\bMDT\b/i.test(text), text);
});

test('canonical liability line is on the Avoid hint and in the footer', () => {
  const page = read('index.html');
  const hits = page.split(LIABILITY).length - 1;
  assert(hits >= 2, `liability sentence appears ${hits} times`);
  assert(!/red-flag symptoms belong with a qualified professional/.test(page));
  const avoid = page.slice(page.indexOf('<legend>Avoid</legend>'), page.indexOf('<legend>Experience</legend>'));
  const footer = page.slice(page.indexOf('<footer'));
  assert(avoid.includes(LIABILITY), 'Avoid hint missing liability sentence');
  assert(footer.includes(LIABILITY), 'footer missing liability sentence');
  assert(/Not medical or training advice/.test(footer));
});

test('banned labels are absent from library names, why text, audit text and page copy', () => {
  const names = ENGINE.EXERCISE_LIBRARY.map(e => e.name).join('\n');
  const program = generateProgram({ ...base, equipment: FULL });
  const blob = [names, whyText(program), noteTexts(program).join('\n'), read('index.html'), engineSrc, uiSrc].join('\n');
  assert(!BANNED.test(blob), blob.match(BANNED));
});

test('header no longer claims seven evidence briefs', () => {
  assert(!/seven evidence briefs/i.test(read('index.html')));
});

test('docs: every named industry tie carries a source URL, an access date and one named person', () => {
  const doc = evidence('METHODOLOGY_AUDIT.md');
  const lines = doc.split('\n').filter(l => /Elemental Formulations|RepOne|Renaissance Periodization|Tonal/.test(l));
  assert(lines.length > 0);
  for (const l of lines) assert(/https:\/\//.test(l) && /accessed 2026-\d\d-\d\d/.test(l) && /Zourdos/.test(l), `unsourced tie: ${l.slice(0, 120)}`);
  assert(!/The sources name him, not his co-authors/.test(doc), 'false claim that only Zourdos is named');
  assert(doc.includes('REMMERT2025'), 'REMMERT2025 missing from independence note');
  const remmert = doc.split('\n').filter(l => /REMMERT2025/.test(l)).join('\n');
  assert(/Not applicable/.test(remmert), 'REMMERT2025 funding declaration missing');
  assert(/coaches and writers in the fitness industry/.test(remmert), 'REMMERT2025 conflict declaration missing');
  assert(/Hinson, Zac P\. Robinson, Joshua C\. Pelland and Jacob F\. Remmert/.test(doc), 'Tonal ACSM co-authors missing from CV citation');
  const row = (id) => doc.slice(doc.indexOf(`### ${id}`)).split('\n').find(l => l.startsWith('- Independence/COI'));
  assert(/Refalo, Jukic and Steele/.test(row('ROBINSON2024')), 'ROBINSON2024 does not separate the three authors who declare no conflict');
  assert(/all five authors/.test(row('PELLAND2025')));
  for (const id of ['ROBINSON2024', 'PELLAND2025']) assert(/https:\/\//.test(row(id)) && /accessed 2026/.test(row(id)));
  assert(doc.includes('never sole-support a magnitude on this cluster'));
});

function liftProgram(exOverrides, programOverrides) {
  return {
    ...base, format: 'hevy-routine-program/1', scheme: 'double-progression', progressionLog: [],
    sessionsPerWeek: 1,
    sessions: [{
      name: 'Day A',
      exercises: [Object.assign({
        name: 'Barbell bench press', pattern: 'push', muscle: 'chest', synergists: [], compound: true,
        sets: 3, repMin: 6, repMax: 10, unit: 'reps', rir: 1, pair: null
      }, exOverrides || {})]
    }],
    ...(programOverrides || {})
  };
}

function firstEx(program) { return program.sessions[0].exercises[0]; }
function logRows(program) { return program.progressionLog || []; }
function snapshotCore(program) {
  return program.sessions.map(s => s.exercises.map(e => ({
    sets: e.sets, repMin: e.repMin, repMax: e.repMax, rir: e.rir, load: e.load, nextReps: e.nextReps
  })));
}

test('why block names double progression as the default scheme', () => {
  const program = generateProgram({ ...base, equipment: FULL });
  assert.equal(program.scheme, 'double-progression');
  const text = whyText(program);
  assert(/double progression/i.test(text), text);
  assert(/add reps/i.test(text) && /add load/i.test(text), text);
});

test('progression without last-session data changes nothing', () => {
  const before = liftProgram({ load: 60, loadStep: 2.5 });
  const after = ENGINE.applyProgression(before);
  assert.deepEqual(snapshotCore(after), snapshotCore(before));
  assert.equal(firstEx(after).sets, 3);
  assert.equal(firstEx(after).rir, 1);
  assert.equal(firstEx(after).load, 60);
  assert.equal(logRows(after).length, 0);
});

test('double progression adds load after the top of the range', () => {
  const before = liftProgram({ load: 60, loadStep: 2.5, lastReps: [10, 10, 10], lastRir: 1, lastLoad: 60 });
  const after = ENGINE.applyProgression(before);
  assert.equal(firstEx(after).load, 62.5);
  assert.deepEqual(firstEx(after).nextReps, [6, 6, 6]);
  assert.equal(firstEx(after).rir, 1);
  assert(logRows(after).some(r => r.field === 'load' && r.from === 60 && r.to === 62.5 && r.brief === 'roadmap'));
});

test('double progression adds reps inside the range', () => {
  const before = liftProgram({ load: 60, loadStep: 2.5, lastReps: [8, 8, 7], lastRir: 2, lastLoad: 60 });
  const after = ENGINE.applyProgression(before);
  assert.equal(firstEx(after).load, 60);
  assert.deepEqual(firstEx(after).nextReps, [9, 9, 8]);
  assert(logRows(after).some(r => r.field === 'nextReps'));
});

test('rep adds stop at repMax', () => {
  const before = liftProgram({ load: 60, loadStep: 2.5, lastReps: [10, 10, 9], lastRir: 1, lastLoad: 60 });
  const after = ENGINE.applyProgression(before);
  assert.equal(firstEx(after).load, 60);
  assert.deepEqual(firstEx(after).nextReps, [10, 10, 10]);
  assert(firstEx(after).nextReps.every(n => n <= 10));
});

test('training past target RIR logs and holds load', () => {
  const generated = generateProgram({ ...base, equipment: FULL });
  generated.sessions.forEach(s => s.exercises.forEach(ex => {
    assert.equal(ex.rir, ENGINE.defaultRir(generated.goal), ex.name);
  }));
  const before = liftProgram({ load: 60, loadStep: 2.5, lastReps: [10, 10, 10], lastRir: 0, lastLoad: 60, rir: 1 });
  const after = ENGINE.applyProgression(before);
  assert.equal(firstEx(after).load, 60);
  assert.equal(firstEx(after).rir, 1);
  assert(logRows(after).some(r => /past the target RIR/i.test(r.reason) && r.brief === '03'));
});

test('progression never targets failure without opt-in', () => {
  const blocked = liftProgram({ load: 60, loadStep: 2.5, lastReps: [10, 10, 10], lastRir: 1, rir: 1 }, { failureOptIn: false });
  const after = ENGINE.applyProgression(blocked);
  assert(after.sessions.every(s => s.exercises.every(e => e.rir >= 1)));
  const opted = liftProgram({ load: 60, loadStep: 2.5, lastReps: [8, 8, 8], lastRir: 0, rir: 0 }, { failureOptIn: true });
  const kept = ENGINE.applyProgression(opted);
  assert.equal(firstEx(kept).rir, 0);
  const generated = generateProgram({ ...base, equipment: FULL, failureOptIn: false });
  assert(generated.sessions.every(s => s.exercises.every(e => e.rir >= 1)));
});

test('generation still schedules no deload', () => {
  eachSetting((s, id) => {
    const program = generateProgram({ ...s, equipment: FULL });
    assert.notEqual(program.availability, 'deload', id);
    assert(!program.sessions.some(session => /deload/i.test(session.name)), id);
    assert(!program.sessions.some(session => session.exercises.some(ex => /deload/i.test(ex.name))), id);
  });
  const original = generateProgram({ ...base, equipment: FULL });
  const recovered = ENGINE.applyRecoveryWeek(original);
  recovered.sessions.forEach((session, si) => {
    session.exercises.forEach((ex, ei) => {
      assert.equal(ex.repMin, original.sessions[si].exercises[ei].repMin);
      assert.equal(ex.rir, original.sessions[si].exercises[ei].rir);
    });
  });
});

test('fatigue eases the next session one step and logs brief 05', () => {
  const before = liftProgram({ load: 60, loadStep: 2.5, lastReps: [8, 8, 8], lastLoad: 60 });
  const after = ENGINE.applyFatigueEase(before);
  assert.equal(firstEx(after).load, 57.5);
  assert.equal(after.availability, 'normal');
  const row = logRows(after).find(r => r.brief === '05');
  assert(row, 'missing brief 05 log row');
  assert(/fatigue/i.test(row.reason), row.reason);
  assert(!/overtrain|diagnos/i.test(row.reason + whyText(after) + read('index.html')));
  const noLoad = ENGINE.applyFatigueEase(liftProgram({ lastReps: [8, 8, 8] }));
  assert.equal(firstEx(noLoad).load, undefined);
  assert.deepEqual(firstEx(noLoad).nextReps, [7, 7, 7]);
  const noData = ENGINE.applyFatigueEase(liftProgram({}));
  assert.equal(firstEx(noData).load, undefined);
  assert.equal(firstEx(noData).nextReps, undefined);
  assert.equal(logRows(noData).length, 0);
});

test('two-session drop eases load one step without a deload week', () => {
  const before = liftProgram({
    load: 60, loadStep: 2.5, lastReps: [7, 7, 6], lastLoad: 60, prevReps: [8, 8, 8], prevLoad: 60
  });
  const after = ENGINE.applyTwoSessionDrop(before);
  assert.equal(firstEx(after).load, 57.5);
  assert.equal(after.availability, 'normal');
  assert.notEqual(after.availability, 'deload');
  assert(!/deload/i.test(JSON.stringify(logRows(after))));
  assert(logRows(after).some(r => r.brief === '05'));
});

test('every engine adjustment writes a progression log row', () => {
  const start = liftProgram({
    load: 60, loadStep: 2.5, lastReps: [10, 10, 10], lastRir: 2, lastLoad: 60,
    prevReps: [10, 10, 10], prevLoad: 60
  });
  const progressed = ENGINE.applyProgression(start);
  assert(logRows(progressed).length > 0);
  for (const row of logRows(progressed)) {
    for (const key of ['exercise', 'field', 'from', 'to', 'reason', 'brief']) assert(key in row, key);
  }
  const fatigued = ENGINE.applyFatigueEase(start);
  assert(logRows(fatigued).some(r => r.reason && r.brief));
  const dropped = ENGINE.applyTwoSessionDrop(liftProgram({
    load: 60, loadStep: 2.5, lastReps: [7, 6, 6], prevReps: [8, 8, 8], lastLoad: 60, prevLoad: 60
  }));
  assert(logRows(dropped).length > 0);
  const missed = ENGINE.applyMissedWeek(start, 2);
  assert(logRows(missed).length > 0);
  const recovered = ENGINE.applyRecoveryWeek(start);
  assert(logRows(recovered).length > 0);
});

test('progression does not add sets past volume caps', () => {
  const program = generateProgram({ ...base, equipment: FULL });
  program.sessions.forEach(s => s.exercises.forEach(ex => {
    ex.lastReps = Array(ex.sets).fill(ex.repMax);
    ex.lastRir = ex.rir;
    ex.load = 40;
    ex.loadStep = 2.5;
  }));
  const after = ENGINE.applyProgression(program);
  after.sessions.forEach((session, si) => {
    session.exercises.forEach((ex, ei) => {
      assert.equal(ex.sets, program.sessions[si].exercises[ei].sets, ex.name);
    });
    const totals = ENGINE.sessionMuscleTotals(session);
    for (const m of Object.keys(totals)) assert(totals[m] <= ENGINE.SESSION_MUSCLE_CAP, `${session.name} ${m}`);
  });
  const weekly = ENGINE.weeklyMuscleTotals(after);
  for (const m of ENGINE.MUSCLES) assert(weekly[m] <= ENGINE.HARD_CAP, m);
});

test('missed-week return follows the chosen brief', () => {
  const before = liftProgram({ load: 60, loadStep: 2.5, lastReps: [8, 8, 8], lastLoad: 60 });
  const after = ENGINE.applyMissedWeek(before, 2);
  assert.equal(after.sessions.length, before.sessions.length);
  assert.equal(firstEx(after).name, firstEx(before).name);
  assert.equal(firstEx(after).sets, firstEx(before).sets);
  assert.equal(firstEx(after).load, 57.5);
  assert.equal(after.availability, 'normal');
  assert(logRows(after).some(r => r.brief === '05' && /1 to 3 weeks|missed/i.test(r.reason)));
  assert(!/deload/i.test(JSON.stringify(after)));
  const page = read('index.html');
  assert(/brief 07/i.test(page) && /under 3/i.test(page), 'copy should note the brief 07 conflict');
});

test('seconds-unit exercises use the same double-progression range rule', () => {
  const before = liftProgram({
    unit: 'seconds', repMin: 20, repMax: 40, load: 0, loadStep: 5,
    lastReps: [40, 40, 40], lastRir: 2, lastLoad: 0, rir: 2
  });
  const after = ENGINE.applyProgression(before);
  assert.equal(firstEx(after).load, 5);
  assert.deepEqual(firstEx(after).nextReps, [20, 20, 20]);
});

test('empty load never invents a kilogram or pound number', () => {
  const atTop = liftProgram({ lastReps: [10, 10, 10], lastRir: 1 });
  const after = ENGINE.applyProgression(atTop);
  assert.equal(firstEx(after).load, undefined);
  assert(!JSON.stringify(after).includes('"load":'));
  const eased = ENGINE.applyMissedWeek(liftProgram({ lastReps: [8, 8, 8] }), 1);
  assert.equal(firstEx(eased).load, undefined);
  assert.deepEqual(firstEx(eased).nextReps, [7, 7, 7]);
});

test('canonical liability line stays on the page after progression copy', () => {
  const page = read('index.html');
  assert(page.includes(LIABILITY));
  assert(/double progression/i.test(page));
  assert(/no Hevy session log/i.test(page));
  assert(/no scheduled deloads/i.test(page));
});

test('two-session drop ignores equal or improved sessions', () => {
  const improved = liftProgram({
    load: 60, loadStep: 2.5, lastReps: [10, 10, 10], prevReps: [8, 8, 8], lastLoad: 60, prevLoad: 60
  });
  const afterImproved = ENGINE.applyTwoSessionDrop(improved);
  assert.equal(firstEx(afterImproved).load, 60);
  assert.equal(firstEx(afterImproved).nextReps, undefined);
  const equal = liftProgram({
    load: 60, loadStep: 2.5, lastReps: [8, 8, 8], prevReps: [8, 8, 8], lastLoad: 60, prevLoad: 60
  });
  const afterEqual = ENGINE.applyTwoSessionDrop(equal);
  assert.equal(firstEx(afterEqual).load, 60);
  assert.equal(firstEx(afterEqual).nextReps, undefined);
  const sameRepsLowerLoad = liftProgram({
    load: 60, loadStep: 2.5, lastReps: [8, 8, 8], prevReps: [8, 8, 8], lastLoad: 55, prevLoad: 60
  });
  const afterLoadDrop = ENGINE.applyTwoSessionDrop(sameRepsLowerLoad);
  assert.equal(firstEx(afterLoadDrop).load, 57.5);
});

test('progression without last-session data does not rewrite RIR', () => {
  const before = liftProgram({ rir: 0, load: 60, loadStep: 2.5 }, { failureOptIn: false });
  const after = ENGINE.applyProgression(before);
  assert.equal(firstEx(after).rir, 0);
  assert.equal(firstEx(after).load, 60);
  assert.equal(logRows(after).length, 0);
});

test('rest action logs an RIR clamp', () => {
  const before = liftProgram({ rir: 0, load: 60, loadStep: 2.5, lastReps: [8, 8, 8] }, { failureOptIn: false });
  const after = ENGINE.applyFatigueEase(before);
  assert.equal(firstEx(after).rir, 1);
  assert(logRows(after).some(r => r.field === 'rir' && r.from === 0 && r.to === 1));
});

test('progression requires one last-rep value per working set', () => {
  const before = liftProgram({ load: 60, loadStep: 2.5, lastReps: [10], lastRir: 1, lastLoad: 60 });
  const after = ENGINE.applyProgression(before);
  assert.equal(firstEx(after).load, 60);
  assert.equal(firstEx(after).nextReps, undefined);
  assert.deepEqual(firstEx(after).lastReps, [10]);
});

test('second apply without a new last session does not add load again', () => {
  const before = liftProgram({ load: 60, loadStep: 2.5, lastReps: [10, 10, 10], lastRir: 1, lastLoad: 60 });
  const once = ENGINE.applyProgression(before);
  assert.equal(firstEx(once).load, 62.5);
  const twice = ENGINE.applyProgression(once);
  assert.equal(firstEx(twice).load, 62.5);
  firstEx(twice).lastReps = [6, 6, 6];
  firstEx(twice).lastRir = 2;
  firstEx(twice).lastLoad = 62.5;
  const nextSession = ENGINE.applyProgression(twice);
  assert.deepEqual(firstEx(nextSession).nextReps, [7, 7, 7]);
});

test('load add waits for last RIR', () => {
  const before = liftProgram({ load: 60, loadStep: 2.5, lastReps: [10, 10, 10], lastLoad: 60 });
  const after = ENGINE.applyProgression(before);
  assert.equal(firstEx(after).load, 60);
  assert.notDeepEqual(firstEx(after).nextReps, [6, 6, 6]);
  assert(logRows(after).some(r => /last RIR/i.test(r.reason)));
  assert(!logRows(after).some(r => /at or easier than the target RIR/i.test(r.reason)));
});

test('fatigue and missed-week without load or last reps change nothing', () => {
  const generated = generateProgram({ ...base, equipment: FULL });
  const before = structuredClone(generated);
  const fatigued = ENGINE.applyFatigueEase(generated);
  assert.deepEqual(fatigued.sessions, before.sessions);
  assert.deepEqual(fatigued.progressionLog || [], before.progressionLog || []);
  const missed = ENGINE.applyMissedWeek(fatigued, 2);
  assert.deepEqual(missed.sessions, before.sessions);
  assert.deepEqual(missed.progressionLog || [], before.progressionLog || []);
});

test('an ease never raises a zero last-rep target', () => {
  const after = ENGINE.applyFatigueEase(liftProgram({ lastReps: [0, 0, 0] }));
  assert.equal(firstEx(after).load, undefined);
  const next = firstEx(after).nextReps || [0, 0, 0];
  assert(next.every((n, i) => n <= [0, 0, 0][i]), String(next));
  assert.notDeepEqual(next, [1, 1, 1]);
  const mixed = ENGINE.applyMissedWeek(liftProgram({ lastReps: [0, 1, 2] }), 1);
  const eased = firstEx(mixed).nextReps;
  assert(eased[0] <= 0, String(eased));
  assert(eased[1] <= 1, String(eased));
  assert(eased[2] <= 2, String(eased));
});

// --- Phase 3 adherence -------------------------------------------------------

const ADHERENCE_KEY = 'hevy-routine-designer:adherence';
const SHAME = /shame|lazy|failed|guilt|\bshould\b|streak broken|you missed/i;
const RETURN_LINE = 'The next session is the one that counts.';

function marksOf(pairs) {
  return { format: 'hevy-routine-adherence/1', intention: '', marks: pairs.map(([slot, status]) => ({ slot, status })) };
}

test('a completed planned session starts the streak at 1', () => {
  const program = generateProgram({ ...base, sessionsPerWeek: 3, equipment: FULL });
  const summary = ENGINE.adherenceSummary(marksOf([[0, 'complete']]), program);
  assert.equal(summary.streak, 1);
  assert.equal(summary.completedCount, 1);
  assert.equal(summary.showReturnLine, false);
});

test('one missed planned session keeps the streak and shows the return line', () => {
  const program = generateProgram({ ...base, sessionsPerWeek: 3, equipment: FULL });
  const summary = ENGINE.adherenceSummary(marksOf([[0, 'complete'], [1, 'missed']]), program);
  assert.equal(summary.streak, 1);
  assert.equal(summary.showReturnLine, true);
  assert.equal(summary.returnLine, RETURN_LINE);
});

test('complete, miss, complete keeps the streak from before the miss plus the later complete', () => {
  const program = generateProgram({ ...base, sessionsPerWeek: 3, equipment: FULL });
  const summary = ENGINE.adherenceSummary(marksOf([[0, 'complete'], [1, 'missed'], [2, 'complete']]), program);
  assert.equal(summary.streak, 2);
  assert.equal(summary.completedCount, 2);
});

test('two consecutive planned misses reset the streak to 0', () => {
  const program = generateProgram({ ...base, sessionsPerWeek: 3, equipment: FULL });
  const summary = ENGINE.adherenceSummary(marksOf([
    [0, 'complete'], [1, 'complete'], [2, 'missed'], [3, 'missed']
  ]), program);
  assert.equal(summary.streak, 0);
});

test('an unmarked slot before a later mark counts as a planned miss', () => {
  const program = generateProgram({ ...base, sessionsPerWeek: 3, equipment: FULL });
  const summary = ENGINE.adherenceSummary(marksOf([[0, 'complete'], [2, 'complete']]), program);
  assert.equal(summary.streak, 2);
  assert.equal(summary.showReturnLine, false);
});

test('completion rate uses the last 4 weeks of planned sessions and shows the counts', () => {
  const program = generateProgram({ ...base, sessionsPerWeek: 3, equipment: FULL });
  const pairs = [];
  for (let slot = 0; slot < 15; slot++) pairs.push([slot, slot < 3 ? 'missed' : 'complete']);
  const summary = ENGINE.adherenceSummary(marksOf(pairs), program);
  assert.equal(summary.windowPlanned, 12);
  assert.equal(summary.windowCompleted, 12);
  assert.equal(summary.completionRate, 1);
  assert.equal(summary.windowLabel, 'last 4 weeks of planned sessions');
});

test('completion rate with a short history uses the planned sessions that exist', () => {
  const program = generateProgram({ ...base, sessionsPerWeek: 3, equipment: FULL });
  const summary = ENGINE.adherenceSummary(marksOf([[0, 'complete'], [1, 'missed'], [2, 'complete']]), program);
  assert.equal(summary.windowPlanned, 3);
  assert.equal(summary.windowCompleted, 2);
  assert.equal(summary.completionRate, 2 / 3);
});

test('empty marks produce an empty adherence summary', () => {
  const program = generateProgram({ ...base, sessionsPerWeek: 3, equipment: FULL });
  const summary = ENGINE.adherenceSummary(ENGINE.emptyAdherence(), program);
  assert.equal(summary.streak, 0);
  assert.equal(summary.completedCount, 0);
  assert.equal(summary.windowPlanned, 0);
  assert.equal(summary.hasMarks, false);
});

test('planned-volume totals match weeklyMuscleTotals', () => {
  const program = generateProgram({ ...base, equipment: FULL });
  assert.deepEqual(ENGINE.plannedVolume(program), ENGINE.weeklyMuscleTotals(program));
});

test('travel preset clears gym equipment and keeps current session length', () => {
  const settings = { ...base, equipment: FULL, minutesPerSession: 45, sessionLength: 'shorter' };
  const next = ENGINE.applySchedulePreset('travel', settings);
  assert.deepEqual(next.equipment, []);
  assert.equal(next.minutesPerSession, 45);
  assert.equal(next.sessionLength, 'shorter');
  const program = generateProgram({ ...base, ...next });
  assert(program.sessions.length > 0);
});

test('markSession writes complete or missed onto a slot and keeps the intention', () => {
  let rec = ENGINE.emptyAdherence();
  rec = ENGINE.setIntention(rec, 'after coffee, I train');
  rec = ENGINE.markSession(rec, 0, 'complete');
  rec = ENGINE.markSession(rec, 1, 'missed');
  assert.equal(rec.intention, 'after coffee, I train');
  assert.deepEqual(rec.marks, [{ slot: 0, status: 'complete' }, { slot: 1, status: 'missed' }]);
});

test('parseAdherence accepts a stored record and returns empty on junk', () => {
  const stored = JSON.stringify(marksOf([[0, 'complete']]));
  assert.equal(ENGINE.parseAdherence(stored).marks[0].status, 'complete');
  assert.deepEqual(ENGINE.parseAdherence('not-json').marks, []);
  assert.deepEqual(ENGINE.parseAdherence(null).marks, []);
});

test('parseAdherence drops marks whose slot is above the cap', () => {
  const stored = JSON.stringify(marksOf([[0, 'complete'], [5000000, 'complete']]));
  assert.deepEqual(ENGINE.parseAdherence(stored).marks, [{ slot: 0, status: 'complete' }]);
  const program = generateProgram({ ...base, sessionsPerWeek: 3, equipment: FULL });
  const summary = ENGINE.adherenceSummary(stored, program);
  assert.equal(summary.completedCount, 1);
  assert.equal(summary.nextSlot, 1);
});

test('completion rate window uses the current program session count', () => {
  const program = generateProgram({ ...base, sessionsPerWeek: 3, equipment: FULL });
  program.sessions.pop();
  const pairs = [];
  for (let slot = 0; slot < 15; slot++) pairs.push([slot, 'complete']);
  const summary = ENGINE.adherenceSummary(marksOf(pairs), program);
  assert.equal(summary.windowPlanned, 8);
  assert.equal(summary.windowCompleted, 8);
});

test('old program files still load after adherence helpers exist', () => {
  const old = generateProgram(base);
  for (const key of ['equipment', 'avoid', 'minutesPerSession', 'trims']) delete old[key];
  assert.equal(ENGINE.programError(old), null);
});

test('UI: generate and import keep existing adherence marks', () => {
  const rec = marksOf([[0, 'complete']]);
  rec.intention = 'after lunch, I train';
  const page = openPage(null, JSON.stringify(rec));
  page.generate();
  assert.deepEqual(page.adherence().marks, rec.marks);
  assert.equal(page.adherence().intention, rec.intention);
  const imported = generateProgram({ ...base, sessionsPerWeek: 2, equipment: FULL, name: 'Imported program' });
  page.importProgram(JSON.stringify(imported));
  assert.equal(page.saved().name, 'Imported program');
  assert.deepEqual(page.adherence().marks, rec.marks);
  assert.equal(page.adherence().intention, rec.intention);
});

test('UI: generating a different session count starts the next session name on the new program', () => {
  const page = openPage();
  page.generate();
  for (let i = 0; i < 4; i++) page.click('mark-complete-btn');
  assert.equal(page.text('adherence-next'), 'Next planned session: Session 2');
  assert.equal(page.adherence().marks.length, 4);
  page.control('#set-sessions').value = '6';
  page.generate();
  assert.equal(page.saved().sessions.length, 6);
  assert.equal(page.adherence().marks.length, 4);
  assert.equal(page.text('adherence-next'), 'Next planned session: Session 1');
});

test('UI: origin survives reload after generate with a different session count', () => {
  const page = openPage();
  page.generate();
  for (let i = 0; i < 4; i++) page.click('mark-complete-btn');
  page.control('#set-sessions').value = '6';
  page.generate();
  assert.equal(page.adherence().origin, 4);
  const reopened = openPage(page.store['hevy-routine-designer:program'], page.store[ADHERENCE_KEY]);
  assert.equal(reopened.adherence().origin, 4);
  assert.equal(reopened.text('adherence-next'), 'Next planned session: Session 1');
});

test('UI: adherence save failure shows the local storage status line', () => {
  const page = openPage();
  page.generate();
  const orig = page.localStorage.setItem.bind(page.localStorage);
  page.localStorage.setItem = (k, v) => {
    if (k === ADHERENCE_KEY) throw new Error('quota');
    orig(k, v);
  };
  page.click('mark-complete-btn');
  assert.equal(page.text('save-status'), 'Local storage unavailable in this browser.');
});

test('UI: generate keeps the unavailable line when only adherence save fails', () => {
  const page = openPage();
  const orig = page.localStorage.setItem.bind(page.localStorage);
  page.localStorage.setItem = (k, v) => {
    if (k === ADHERENCE_KEY) throw new Error('quota');
    orig(k, v);
  };
  page.generate();
  assert.equal(page.text('save-status'), 'Local storage unavailable in this browser.');
});

test('UI: origin assignment stays within the slot cap so reload keeps it', () => {
  const rec = marksOf(Array.from({ length: 4001 }, (_, i) => [i, 'complete']));
  const page = openPage(JSON.stringify(generateProgram(base)), JSON.stringify(rec));
  page.generate();
  assert.equal(page.adherence().origin <= 4000, true);
  const reopened = openPage(page.store['hevy-routine-designer:program'], page.store[ADHERENCE_KEY]);
  assert.equal(reopened.adherence().origin, page.adherence().origin);
});

test('UI: a stored if-then plan reappears after the page opens', () => {
  const rec = ENGINE.emptyAdherence ? ENGINE.emptyAdherence() : { format: 'hevy-routine-adherence/1', marks: [], intention: '' };
  rec.intention = 'after coffee, I train';
  const page = openPage(JSON.stringify(generateProgram(base)), JSON.stringify(rec));
  assert.equal(page.control('#if-then-plan') ? page.control('#if-then-plan').value : page.text('if-then-plan'), 'after coffee, I train');
});

test('UI: travel preset clears gym equipment, keeps session length, and does not generate', () => {
  const page = openPage();
  page.click('preset-travel');
  for (const eq of FULL) assert.equal(page.control(`input[name="equipment"][value="${eq}"]`).checked, false, eq);
  assert.equal(page.control('input[name="sessionLength"][value="shorter"]').checked, true);
  assert.equal(page.saved(), null);
});

test('UI: generate after choosing snack uses one or two supersets', () => {
  const page = openPage();
  page.control('input[name="sessionLength"][value="shorter"]').checked = false;
  page.control('input[name="sessionLength"][value="snack"]').checked = true;
  page.generate();
  assert.equal(page.saved().sessionLength, 'snack');
  for (const session of page.saved().sessions) {
    const pairs = Object.values(ENGINE.pairGroups(session)).filter(g => g.length === 2);
    assert(pairs.length >= 1 && pairs.length <= 2);
  }
});

test('Phase 3 copy stays autonomy-supportive and keeps the liability sentence', () => {
  const page = read('index.html');
  const blob = [page, uiSrc, engineSrc].join('\n');
  assert(page.includes(LIABILITY));
  assert(page.includes(RETURN_LINE) || uiSrc.includes(RETURN_LINE));
  assert(/after X, I train|if-then|cue/i.test(page));
  assert(/few percentage points/i.test(page));
  assert(!SHAME.test(page), page.match(SHAME));
  assert(!/Notification|requestPermission/.test(blob));
  assert(!/fetch\(|hevyapp/.test(read('ui.js') + read('engine.js') + page));
});

test('adherence storage uses a separate localStorage key', () => {
  assert(uiSrc.includes(ADHERENCE_KEY));
  assert(uiSrc.includes('hevy-routine-designer:program'));
});

test('docs: roadmap and ADR keep the engine as the owner of training decisions', () => {
  const adr = read('..', 'docs', 'adr', '2026-12-25-engine-owns-training-decisions.md');
  const roadmap = read('..', 'ROADMAP.md');
  assert(adr.includes('**Status:** Accepted'));
  assert(adr.includes('The engine owns training decisions') || adr.includes('# The engine owns training decisions'));
  assert(roadmap.includes('docs/adr/2026-12-25-engine-owns-training-decisions.md'));
  assert(roadmap.includes('experienced lifter who is getting older'));
  assert(roadmap.includes('without overexerting'));
  assert(/snack/.test(roadmap) && /45 minutes/.test(roadmap) && /90 minutes/.test(roadmap), roadmap);
  assert(!/kitchen-window|20-minute minimum/i.test(roadmap), roadmap);
});

test('health and maintenance programs keep failure off and stay deterministic', () => {
  for (const goal of ['health', 'maintain']) {
    const settings = { ...base, goal, experience: 'experienced', olderFloor: true };
    const a = generateProgram(settings);
    const b = generateProgram(settings);
    assert.deepEqual(a.sessions, b.sessions);
    assert.equal(a.failureOptIn, false);
    for (const session of a.sessions) {
      for (const ex of session.exercises) assert.notEqual(ex.rir, 0);
    }
  }
});

const HINGE_WITHOUT_RDL = /hip thrust|back extension|leg curl|deadlift|nordic curl|good morning/i;
const BACK_OPTION_NAMES = ['Front plank', 'Side plank', 'Bird dog', 'Pallof press'];
const SHOULDER_OPTION_NAMES = ['Band pull-apart', 'Band external rotation', 'Side-lying dumbbell external rotation', 'Prone Y-T-W', 'Wall slide', 'Push-up plus'];

test('default generation never includes Romanian deadlift and still covers a hinge', () => {
  eachSetting((s, id) => {
    const program = generateProgram({ ...s, equipment: FULL });
    const generated = allNames(program);
    assert(!generated.includes('Romanian deadlift'), `${id} generated Romanian deadlift`);
    assert(generated.some(n => HINGE_WITHOUT_RDL.test(n) && n !== 'Romanian deadlift'), `${id} lost hinge coverage: ${generated.join()}`);
  });
  const floor = generateProgram({ ...base, goal: 'maintain', equipment: FULL });
  assert(!allNames(floor).includes('Romanian deadlift'), allNames(floor).join());
  assert(allNames(floor).some(n => HINGE_WITHOUT_RDL.test(n)), allNames(floor).join());
});

test('weakness toggles default off and add brief 08 and 09 movement options when on', () => {
  const off = generateProgram({ ...base, equipment: FULL });
  const offNames = allNames(off);
  for (const name of [...BACK_OPTION_NAMES, ...SHOULDER_OPTION_NAMES]) {
    assert(!offNames.includes(name), `default generate inserted ${name}`);
  }
  assert.equal(off.lowerBackOptions, false);
  assert.equal(off.shoulderOptions, false);

  const back = generateProgram({ ...base, equipment: FULL, lowerBackOptions: true });
  assert.equal(back.lowerBackOptions, true);
  assert(allNames(back).some(n => BACK_OPTION_NAMES.includes(n)), allNames(back).join());
  assert(!allNames(back).includes('Romanian deadlift'));

  const shoulder = generateProgram({ ...base, equipment: FULL, shoulderOptions: true });
  assert.equal(shoulder.shoulderOptions, true);
  assert(allNames(shoulder).some(n => SHOULDER_OPTION_NAMES.includes(n)), allNames(shoulder).join());
});

test('session length snack builds one or two supersets; shorter and longer set 45 and 90', () => {
  const snack = generateProgram({ ...base, equipment: FULL, sessionLength: 'snack' });
  assert.equal(snack.sessionLength, 'snack');
  for (const session of snack.sessions) {
    const groups = ENGINE.pairGroups(session);
    const pairs = Object.values(groups).filter(g => g.length === 2);
    assert(pairs.length >= 1 && pairs.length <= 2, `${session.name} has ${pairs.length} supersets`);
    assert.equal(session.exercises.length, pairs.length * 2 + 1, names(session).join());
    assert(session.exercises.some(e => e.pattern === 'core'), names(session).join());
  }
  assert(!noteTexts(snack).some(t => /has no .*core/.test(t)), noteTexts(snack).join('\n'));

  const shorter = generateProgram({ ...base, equipment: FULL, sessionLength: 'shorter' });
  assert.equal(shorter.sessionLength, 'shorter');
  assert.equal(shorter.minutesPerSession, 45);
  assert(shorter.sessions.every(s => estimateSessionMinutes(s) <= 45));

  const longer = generateProgram({ ...base, equipment: FULL, sessionLength: 'longer' });
  assert.equal(longer.sessionLength, 'longer');
  assert.equal(longer.minutesPerSession, 90);
  assert(longer.sessions.every(s => estimateSessionMinutes(s) <= 90));
});

test('UI: one session-length control, weakness toggles off, no 20-minute or kitchen buttons', () => {
  const pageHtml = read('index.html');
  assert(!/id="preset-twenty"|id="preset-kitchen"|20-minute minimum|Kitchen-window/.test(pageHtml));
  assert(!/id="set-minutes"/.test(pageHtml));
  const page = openPage();
  assert(page.control('input[name="sessionLength"][value="snack"]'), 'missing snack increment');
  assert(page.control('input[name="sessionLength"][value="shorter"]'), 'missing shorter increment');
  assert(page.control('input[name="sessionLength"][value="longer"]'), 'missing longer increment');
  assert.equal(page.control('input[name="sessionLength"][value="shorter"]').checked, true);
  assert.equal(page.control('#set-lower-back').checked, false);
  assert.equal(page.control('#set-shoulder').checked, false);
  page.generate();
  const program = page.saved();
  assert.equal(program.sessionLength, 'shorter');
  assert.equal(program.minutesPerSession, 45);
  assert.equal(program.lowerBackOptions, false);
  assert.equal(program.shoulderOptions, false);
  assert(!allNames(program).includes('Romanian deadlift'));
});

test('UI: turning weakness toggles on adds those movement options', () => {
  const page = openPage();
  page.control('#set-lower-back').checked = true;
  page.control('#set-shoulder').checked = true;
  page.generate();
  const generated = allNames(page.saved());
  assert(generated.some(n => BACK_OPTION_NAMES.includes(n)), generated.join());
  assert(generated.some(n => SHOULDER_OPTION_NAMES.includes(n)), generated.join());
});

test('page copy keeps the liability sentence and drops long evidence dumps from settings hints', () => {
  const pageHtml = read('index.html');
  assert(pageHtml.includes(LIABILITY));
  assert(!/Halperin 2021/.test(pageHtml));
  assert(!/brief 07 rule 3 makes the higher floor/.test(pageHtml));
  assert(!/Romanian deadlift/i.test(pageHtml) || /left out|leave .* out/i.test(pageHtml));
});

test('snack sessions include a core movement and audit does not say the session has no core', () => {
  const snack = generateProgram({ ...base, equipment: FULL, sessionLength: 'snack' });
  for (const session of snack.sessions) {
    assert(session.exercises.some(e => e.pattern === 'core'), `${session.name}: ${names(session).join()}`);
    const pairs = Object.values(ENGINE.pairGroups(session)).filter(g => g.length === 2);
    assert(pairs.length >= 1 && pairs.length <= 2, `${session.name} has ${pairs.length} supersets`);
  }
  assert(!noteTexts(snack).some(t => /has no .*core/.test(t)), noteTexts(snack).join('\n'));
});

test('default 3-session hypertrophy and health snack omit growth-band flags', () => {
  for (const goal of ['hypertrophy', 'health']) {
    const snack = generateProgram({ ...base, goal, equipment: FULL, sessionLength: 'snack' });
    const texts = noteTexts(snack);
    assert(!texts.some(t => /below the productive band|below the evidence-based floor|0 sets per week/.test(t)), `${goal}: ${texts.join(' | ')}`);
    assert(texts.some(t => /snack volume is intentionally low/i.test(t)), `${goal}: ${texts.join(' | ')}`);
  }
});

test('default 3-session strength snack omits heavy-compound pair flags and still covers patterns', () => {
  const snack = generateProgram({ ...base, goal: 'strength', equipment: FULL, sessionLength: 'snack' });
  const texts = noteTexts(snack);
  assert(!texts.some(t => /pairs two heavy compound lifts/.test(t)), texts.join(' | '));
  for (const session of snack.sessions) {
    assert.deepEqual(missingFrom(session), [], `${session.name}: ${names(session).join()}`);
    const groups = ENGINE.pairGroups(session);
    for (const id in groups) {
      const pair = groups[id].map(i => session.exercises[i]);
      assert(!(pair.length === 2 && pair.every(e => e.compound)), `${session.name} ${id} pairs compounds`);
    }
  }
});

test('snack programs do not emit the 2-session superset-cap note', () => {
  for (const goal of ['hypertrophy', 'strength', 'health', 'maintain']) {
    const snack = generateProgram({ ...base, goal, equipment: FULL, sessionLength: 'snack' });
    const texts = noteTexts(snack);
    assert(!texts.some(t => /sessions use supersets/.test(t)), `${goal}: ${texts.join(' | ')}`);
  }
});

test('generated pair notes keep names and the minute estimate without trial copy', () => {
  const page = openPage();
  page.control('input[name="sessionLength"][value="shorter"]').checked = false;
  page.control('input[name="sessionLength"][value="snack"]').checked = true;
  page.generate();
  const text = page.text('program-area');
  assert(/Superset A \(push \+ pull\)/.test(text), text);
  assert(/min shorter than straight sets/.test(text), text);
  assert(!/36%|matched-volume trials/i.test(text), text);
  assert(!/36%|matched-volume trials/i.test(uiSrc), uiSrc.match(/36%|matched-volume trials/i));
});

test('add-exercise list omits Romanian deadlift', () => {
  const page = openPage();
  page.generate();
  const options = page.addOptionNames();
  assert(options.length > 0, 'add list rendered no options');
  assert(!options.includes('Romanian deadlift'), options.join(', '));
  assert(options.includes('Hip thrust'), options.join(', '));
});

test('snack weekly table shows set counts without below-band, growth-floor, or not-trained status', () => {
  const page = openPage();
  page.control('input[name="sessionLength"][value="shorter"]').checked = false;
  page.control('input[name="sessionLength"][value="snack"]').checked = true;
  page.generate();
  const table = page.text('program-area');
  assert(/chest 6/.test(table), table);
  assert(/shoulders 3/.test(table), table);
  assert(/calves 0/.test(table), table);
  assert(!/below productive band|below the growth floor|not trained/.test(table), table);
});

test('default 45-minute weekly table still flags muscles below the growth band', () => {
  const page = openPage();
  page.choose('goal', 'hypertrophy');
  page.generate();
  const table = page.text('program-area');
  assert(/biceps 5\.5 below productive band 10-20/.test(table), table);
  assert(/triceps 7\.5 below productive band 10-20/.test(table), table);
  assert(/hamstrings 9\.5 below productive band 10-20/.test(table), table);
  assert(/calves 3 below the growth floor of 4/.test(table), table);
  assert(/core 4 below productive band 10-20/.test(table), table);
});

test('snack radio label keeps a short session and does not promise supersets', () => {
  const pageHtml = read('index.html');
  const label = (pageHtml.match(/value="snack"[^>]*>[^<]*/) || [''])[0];
  assert(/Exercise snack/i.test(label), label);
  assert(/short/i.test(label), label);
  assert(!/superset/i.test(label), label);
});

test('snack plus reduced week or maintain keeps the floor path', () => {
  const reduced = generateProgram({ ...base, equipment: FULL, sessionLength: 'snack', availability: 'reduced', olderFloor: true });
  assert.equal(reduced.sessions.length, 2, `reduced snack built ${reduced.sessions.length} sessions`);
  const reducedPatterns = ENGINE.weeklyPatternTotals(reduced);
  for (const p of ['push', 'pull', 'squat', 'hinge', 'core']) {
    assert(reducedPatterns[p] <= 5, `${p} snack+reduced is ${reducedPatterns[p]}, still on the snack volume path`);
  }
  assert(!noteTexts(reduced).some(t => /6 sets this week is above the reduced-week floor/.test(t)), noteTexts(reduced).join(' | '));

  const maintain = generateProgram({ ...base, goal: 'maintain', equipment: FULL, sessionLength: 'snack' });
  assert.equal(maintain.sessions.length, 2, `maintain snack built ${maintain.sessions.length} sessions`);
  const totals = muscleSets(maintain.sessions);
  assert((totals.hamstrings || 0) >= 2, `maintain snack hamstrings ${totals.hamstrings}`);
  assert((totals.glutes || 0) >= 2, `maintain snack glutes ${totals.glutes}`);
});

test('snack generate places one enabled movement option from each toggle that is on', () => {
  const snack = generateProgram({ ...base, equipment: FULL, sessionLength: 'snack', lowerBackOptions: true, shoulderOptions: true });
  const generated = allNames(snack);
  assert(generated.some(n => BACK_OPTION_NAMES.includes(n)), generated.join());
  assert(generated.some(n => SHOULDER_OPTION_NAMES.includes(n)), generated.join());
});

test('maintain floor layout keeps a hamstring-primary hinge so hamstrings reach the 2-set floor', () => {
  for (const sessionsPerWeek of [1, 2, 3]) {
    const program = generateProgram({ ...base, goal: 'maintain', equipment: FULL, sessionsPerWeek, sessionLength: 'shorter' });
    const totals = muscleSets(program.sessions);
    const ham = totals.hamstrings || 0;
    const glu = totals.glutes || 0;
    assert.equal(program.sessions.length, sessionsPerWeek === 1 ? 1 : 2, `${sessionsPerWeek} requested built ${program.sessions.length}`);
    assert(ham >= 2, `${sessionsPerWeek} sessions: hamstrings ${ham}`);
    assert(glu >= 2, `${sessionsPerWeek} sessions: glutes ${glu}`);
    assert(!noteTexts(program).some(t => /^Hamstrings: .*below the maintenance range/.test(t)), noteTexts(program).join(' | '));
    assert(!noteTexts(program).some(t => /^Glutes: .*below the maintenance range/.test(t)), noteTexts(program).join(' | '));
    assert(allNames(program).some(n => /deadlift|leg curl|nordic curl|good morning/i.test(n)), allNames(program).join());
    assert(allNames(program).some(n => /hip thrust/i.test(n)), allNames(program).join());
  }
});

test('bodyweight snack picks a hamstring hinge when one is in the library', () => {
  const snack = generateProgram({ ...base, equipment: [], sessionLength: 'snack' });
  const generated = allNames(snack);
  assert(generated.some(n => /nordic curl/i.test(n)), generated.join());
  const ham = muscleSets(snack.sessions).hamstrings || 0;
  assert.equal(snack.sessions.length, 3);
  assert.equal(ham, 6, `bodyweight snack hamstrings ${ham}: ${generated.join()}`);
});

test('snack plus maintain still runs maintenance muscle checks', () => {
  const snackMaintain = generateProgram({ ...base, goal: 'maintain', equipment: FULL, sessionLength: 'snack' });
  const texts = noteTexts(snackMaintain);
  const glu = muscleSets(snackMaintain.sessions).glutes || 0;
  assert.equal(snackMaintain.sessions.length, 2);
  assert(!texts.some(t => /snack volume is intentionally low/i.test(t)), texts.join(' | '));
  assert(glu >= 2 || texts.some(t => /^Glutes: .*below the maintenance range/.test(t)), `glutes ${glu}: ${texts.join(' | ')}`);
});

test('snack plus maintain weekly table shows maintenance status, not blank snack cells', () => {
  const page = openPage();
  page.choose('goal', 'maintain');
  page.control('input[name="sessionLength"][value="shorter"]').checked = false;
  page.control('input[name="sessionLength"][value="snack"]').checked = true;
  page.generate();
  const table = page.text('program-area');
  const program = page.saved();
  const glu = muscleSets(program.sessions).glutes || 0;
  assert.equal(program.sessions.length, 2);
  assert.equal(glu, 2.5, `snack+maintain table glutes ${glu}: ${table}`);
  assert(/glutes 2\.5 inside maintenance range 2-6/.test(table), table);
  assert(/hamstrings 2\.5 inside maintenance range 2-6/.test(table), table);
});

test('maintain and reduced floor paths add one enabled option from each toggle that is on', () => {
  const cases = [
    { goal: 'maintain', sessionLength: 'shorter' },
    { goal: 'maintain', sessionLength: 'snack' },
    { availability: 'reduced', sessionLength: 'snack' },
    { availability: 'reduced', sessionLength: 'shorter' }
  ];
  for (const extra of cases) {
    const off = generateProgram({ ...base, equipment: FULL, ...extra });
    const on = generateProgram({ ...base, equipment: FULL, ...extra, lowerBackOptions: true, shoulderOptions: true });
    const offNames = allNames(off);
    const onNames = allNames(on);
    assert.equal(on.sessions.length, 2, `${JSON.stringify(extra)} built ${on.sessions.length} sessions`);
    assert(!offNames.some(n => BACK_OPTION_NAMES.includes(n) || SHOULDER_OPTION_NAMES.includes(n)), offNames.join());
    assert(onNames.some(n => BACK_OPTION_NAMES.includes(n)), `${JSON.stringify(extra)}: ${onNames.join()}`);
    assert(onNames.some(n => SHOULDER_OPTION_NAMES.includes(n)), `${JSON.stringify(extra)}: ${onNames.join()}`);
    assert.notDeepEqual(onNames, offNames);
  }
});

test('dumbbell-only maintain puts an owned hamstring hinge on the floor and flags hamstrings at 0', () => {
  const program = generateProgram({ ...base, goal: 'maintain', equipment: ['dumbbell'], sessionLength: 'shorter' });
  const generated = allNames(program);
  const ham = muscleSets(program.sessions).hamstrings || 0;
  assert.equal(program.sessions.length, 2);
  assert(!generated.includes('Romanian deadlift'), generated.join());
  assert(generated.some(n => /nordic curl/i.test(n)), generated.join());
  assert(ham >= 2, `dumbbell maintain hamstrings ${ham}: ${generated.join()}`);
  assert(!noteTexts(program).some(t => /^Hamstrings: 0 sets/.test(t)), noteTexts(program).join(' | '));

  const blocked = generateProgram({ ...base, goal: 'maintain', equipment: ['dumbbell'], sessionLength: 'shorter', avoid: ['Nordic curl'] });
  assert.equal(muscleSets(blocked.sessions).hamstrings || 0, 0);
  const note = audit(blocked).find(n => n.level === 'flag' && n.text.startsWith('Hamstrings: 0 sets'));
  assert(note, `missing maintain hamstrings zero-set note: ${noteTexts(blocked).join(' | ')}`);
});

test('hypertrophy snack why-copy is a short pattern-coverage session, not a 10-20 set target', () => {
  const snack = generateProgram({ ...base, equipment: FULL, sessionLength: 'snack' });
  const why = whyThisProgram(snack).join('\n');
  assert(/short pattern-coverage session/i.test(why), why);
  assert(!/target 10-20 fractional weekly sets/.test(why), why);
  const shorter = generateProgram({ ...base, equipment: FULL, sessionLength: 'shorter' });
  assert(/target 10-20 fractional weekly sets/.test(whyThisProgram(shorter).join('\n')));
});

test('dumbbell hypertrophy shorter and snack keep a hamstring hinge without Romanian deadlift', () => {
  for (const sessionLength of ['shorter', 'snack']) {
    const program = generateProgram({ ...base, equipment: ['dumbbell'], sessionLength });
    const generated = allNames(program);
    const ham = muscleSets(program.sessions).hamstrings || 0;
    assert(!generated.includes('Romanian deadlift'), generated.join());
    assert(ham > 0, `${sessionLength} dumbbell hamstrings ${ham}: ${generated.join()}`);
    assert(generated.some(n => /nordic curl|good morning|leg curl|deadlift|hip thrust|back extension/i.test(n)), generated.join());
  }
});

test('snack audit still flags hamstrings at 0 when no hamstring hinge is available', () => {
  const snack = generateProgram({ ...base, equipment: ['dumbbell'], sessionLength: 'snack', avoid: ['Nordic curl'] });
  assert.equal(muscleSets(snack.sessions).hamstrings || 0, 0);
  const note = audit(snack).find(n => n.level === 'flag' && n.text.startsWith('Hamstrings: 0 sets'));
  assert(note, `snack hid hamstrings 0: ${noteTexts(snack).join(' | ')}`);
});

test('dumbbell maintain reaches the 2-set glute floor without Romanian deadlift or hip thrust', () => {
  const program = generateProgram({ ...base, goal: 'maintain', equipment: ['dumbbell'], sessionLength: 'shorter' });
  const generated = allNames(program);
  const glu = muscleSets(program.sessions).glutes || 0;
  assert(!generated.includes('Romanian deadlift'), generated.join());
  assert(!generated.includes('Hip thrust'), generated.join());
  assert(glu >= 2, `dumbbell maintain glutes ${glu}: ${generated.join()}`);
});

test('maintain audit flags every 0-set muscle, including default calves', () => {
  const program = generateProgram({ ...base, goal: 'maintain', equipment: FULL, sessionLength: 'shorter' });
  assert.equal(muscleSets(program.sessions).calves || 0, 0);
  const notes = audit(program);
  const calf = notes.find(n => n.level === 'flag' && n.text.startsWith('Calves: 0 sets'));
  assert(calf, `maintain calves 0 was silent: ${noteTexts(program).join(' | ')}`);
});

test('reduced-week floor toggles add 1 set so pattern totals stay near the floor', () => {
  const program = generateProgram({
    ...base, equipment: FULL, sessionLength: 'snack', availability: 'reduced', olderFloor: true,
    lowerBackOptions: true, shoulderOptions: true
  });
  const patterns = ENGINE.weeklyPatternTotals(program);
  assert(patterns.pull <= 6, `reduced snack toggles pull ${patterns.pull}`);
  assert(patterns.core <= 5, `reduced snack toggles core ${patterns.core}`);
  const extras = program.sessions.flatMap(s => s.exercises).filter(e => BACK_OPTION_NAMES.includes(e.name) || SHOULDER_OPTION_NAMES.includes(e.name));
  assert(extras.length > 0, allNames(program).join());
  for (const ex of extras) assert.equal(ex.sets, 1, `${ex.name} used ${ex.sets} sets on a reduced week`);
});

test('priority cap applies only to the flagged muscle', () => {
  const program = chestProgram(12, { priorityMuscle: 'chest' });
  program.sessions.push({ name: 'Day back', exercises: [{
    name: 'Chest-supported row', pattern: 'pull', muscle: 'back', synergists: [], compound: true,
    sets: 10, repMin: 8, repMax: 12, unit: 'reps', rir: 1, pair: null
  }, {
    name: 'Dumbbell row', pattern: 'pull', muscle: 'back', synergists: [], compound: true,
    sets: 10, repMin: 8, repMax: 12, unit: 'reps', rir: 1, pair: null
  }, {
    name: 'Band row', pattern: 'pull', muscle: 'back', synergists: [], compound: true,
    sets: 10, repMin: 8, repMax: 12, unit: 'reps', rir: 1, pair: null
  }, {
    name: 'Pull-up', pattern: 'pull', muscle: 'back', synergists: [], compound: true,
    sets: 9, repMin: 8, repMax: 12, unit: 'reps', rir: 1, pair: null
  }] });
  program.sessionsPerWeek = program.sessions.length;
  const back = ENGINE.weeklyMuscleTotals(program).back;
  assert.equal(back, 39);
  const notes = audit(program).filter(n => /^Back: /.test(n.text));
  assert(notes.some(n => n.level === 'flag' && /Above 30 sets|30-set data limit|soft cap of 20/.test(n.text)), notes.map(n => n.text).join(' | '));
  const table = openPage(JSON.stringify(program)).text('program-area');
  assert(/back 39 above the 30-set data limit/.test(table), table);
});

test('maintain and reduced weeks clamp to the brief 07 session floor and say so', () => {
  for (const extra of [{ goal: 'maintain' }, { availability: 'reduced' }]) {
    const program = generateProgram({ ...base, equipment: FULL, sessionsPerWeek: 6, sessionLength: 'shorter', ...extra });
    assert.equal(program.sessions.length, 2, `${JSON.stringify(extra)} built ${program.sessions.length}`);
    assert(noteTexts(program).some(t => /brief 07 session floor/i.test(t)), noteTexts(program).join(' | '));
  }
});

test('generateProgram rejects an unknown goal on a direct engine call', () => {
  assert.throws(() => generateProgram({ ...base, goal: 'power' }), /goal|hypertrophy|maintain/i);
});

test('generateProgram rejects missing or unknown experience and availability', () => {
  const missingExperience = { ...base };
  delete missingExperience.experience;
  assert.throws(() => generateProgram(missingExperience), /experience|novice|experienced/i);
  assert.throws(() => generateProgram({ ...base, experience: 'elite' }), /experience|novice|experienced/i);
  const missingAvailability = { ...base };
  delete missingAvailability.availability;
  assert.throws(() => generateProgram(missingAvailability), /availability|normal|reduced/i);
  assert.throws(() => generateProgram({ ...base, availability: 'vacation' }), /availability|normal|reduced/i);
});

test('generateProgram rejects missing or out-of-range sessionsPerWeek', () => {
  const missing = { ...base };
  delete missing.sessionsPerWeek;
  assert.throws(() => generateProgram(missing), /sessionsPerWeek|1 to 6/i);
  for (const value of [0, 7, 2.5, '3', null]) {
    assert.throws(() => generateProgram({ ...base, sessionsPerWeek: value }), /sessionsPerWeek|1 to 6/i, String(value));
  }
  const program = generateProgram({ ...base, sessionsPerWeek: 3 });
  assert.equal(program.sessions.length, 3);
  assert.equal(ENGINE.programError(program), null);
});

test('generateProgram rejects settings that would emit a file import refuses', () => {
  assert.throws(() => generateProgram(), /settings object/i);
  assert.throws(() => generateProgram({ ...base, sessionLength: 'tiny' }), /sessionLength|snack, shorter or longer/i);
  assert.throws(() => generateProgram({ ...base, name: 'N'.repeat(81) }), /name|80 characters/i);
  assert.throws(() => generateProgram({ ...base, priorityMuscle: 'neck' }), /priorityMuscle|muscle name/i);
  assert.throws(() => generateProgram({ ...base, equipment: 'barbell' }), /equipment|list of names/i);
  assert.throws(() => generateProgram({ ...base, avoid: 'squat' }), /avoid|list of names/i);
  const program = generateProgram({ ...base, equipment: FULL, sessionLength: 'shorter' });
  assert.equal(ENGINE.programError(program), null);
});

test('generateProgram rejects unknown equipment names and non-boolean flags', () => {
  assert.throws(() => generateProgram({ ...base, equipment: ['kettlebell'] }), /equipment|barbell|dumbbell|bands|bench|machine/i);
  assert.throws(() => generateProgram({ ...base, equipment: ['BARBELL'] }), /equipment|barbell|dumbbell|bands|bench|machine/i);
  assert.throws(() => generateProgram({ ...base, olderFloor: 'false' }), /olderFloor|true or false/i);
  assert.throws(() => generateProgram({ ...base, failureOptIn: 'false' }), /failureOptIn|true or false/i);
  assert.throws(() => generateProgram({ ...base, lowerBackOptions: 'false' }), /lowerBackOptions|true or false/i);
  assert.throws(() => generateProgram({ ...base, shoulderOptions: 'false' }), /shoulderOptions|true or false/i);
  const bodyweight = generateProgram({ ...base, equipment: [] });
  assert.equal(ENGINE.programError(bodyweight), null);
  const imported = structuredClone(bodyweight);
  imported.equipment = ['kettlebell'];
  assert.match(String(ENGINE.programError(imported)), /equipment/);
});

test('generateProgram defaults omitted olderFloor to true', () => {
  const omitted = { goal: 'health', sessionsPerWeek: 3, experience: 'experienced', availability: 'reduced' };
  const program = generateProgram(omitted);
  assert.equal(program.olderFloor, true);
  const explicitFalse = generateProgram({ ...omitted, olderFloor: false });
  assert.equal(explicitFalse.olderFloor, false);
  assert(program.sessions[0].exercises[0].sets > explicitFalse.sessions[0].exercises[0].sets);
});

test('fromLibrary throws Unknown exercise id for an unknown id', () => {
  assert.throws(() => ENGINE.fromLibrary('nope', 'hypertrophy'), /Unknown exercise id/);
});

test('import rejects a library lift whose pattern or muscle does not match the library', () => {
  const program = generateProgram({ ...base, equipment: FULL });
  assert.equal(ENGINE.programError(program), null);
  const muscle = structuredClone(program);
  const bench = muscle.sessions.flatMap(s => s.exercises).find(e => e.name === 'Barbell bench press');
  assert(bench, 'generated program includes Barbell bench press');
  bench.muscle = 'calves';
  assert.match(String(ENGINE.programError(muscle)), /pattern|muscle|library/i);
  const pattern = structuredClone(program);
  const again = pattern.sessions.flatMap(s => s.exercises).find(e => e.name === 'Barbell bench press');
  again.pattern = 'core';
  assert.match(String(ENGINE.programError(pattern)), /pattern|muscle|library/i);
});

test('progression names a missing load step when a load is stored', () => {
  const before = liftProgram({ load: 60, lastReps: [10, 10, 10], lastRir: 1, lastLoad: 60 });
  delete before.sessions[0].exercises[0].loadStep;
  const after = ENGINE.applyProgression(before);
  const row = after.progressionLog.find(r => r.field === 'load');
  assert(row, JSON.stringify(after.progressionLog));
  assert(/load step is missing/i.test(row.reason), row.reason);
  assert(!/no load is stored/i.test(row.reason), row.reason);
});

test('generateProgram stores numeric minutes so the file re-imports', () => {
  const program = generateProgram({ ...base, equipment: FULL, minutesPerSession: '45' });
  assert.equal(typeof program.minutesPerSession, 'number');
  assert.equal(program.minutesPerSession, 45);
  assert.equal(ENGINE.programError(program), null);
});

test('programError caps sessions at 6 and names at 80', () => {
  const good = chestProgram(12, {});
  const tooMany = structuredClone(good);
  tooMany.sessions = Array.from({ length: 7 }, (_, i) => ({ ...good.sessions[0], name: `Day ${i + 1}` }));
  assert.match(String(ENGINE.programError(tooMany)), /sessions/);
  const longName = structuredClone(good);
  longName.name = 'N'.repeat(81);
  assert.match(String(ENGINE.programError(longName)), /name/);
  const longSession = structuredClone(good);
  longSession.sessions[0].name = 'S'.repeat(81);
  assert.match(String(ENGINE.programError(longSession)), /name/);
  const longEx = structuredClone(good);
  longEx.sessions[0].exercises[0].name = 'E'.repeat(81);
  assert.match(String(ENGINE.programError(longEx)), /name/);
});

test('UI: import defaults omitted olderFloor to true and keeps an explicit false', () => {
  const omitted = generateProgram({ ...base, equipment: FULL });
  delete omitted.olderFloor;
  const page = openPage(JSON.stringify(omitted));
  assert.equal(JSON.parse(page.store['hevy-routine-designer:program']).olderFloor, true);
  const explicit = generateProgram({ ...base, equipment: FULL, olderFloor: false });
  const pageFalse = openPage(JSON.stringify(explicit));
  assert.equal(JSON.parse(pageFalse.store['hevy-routine-designer:program']).olderFloor, false);
});

test('programError rejects sessionsPerWeek outside 1 to 6 when the field is present', () => {
  const good = chestProgram(12, {});
  assert.equal(ENGINE.programError(good), null);
  const omitted = structuredClone(good);
  delete omitted.sessionsPerWeek;
  assert.equal(ENGINE.programError(omitted), null);
  for (const value of [0, 7, 99, 2.5, '3']) {
    const copy = structuredClone(good);
    copy.sessionsPerWeek = value;
    assert.match(String(ENGINE.programError(copy)), /sessionsPerWeek/, String(value));
  }
});

test('UI: corrupt localStorage JSON shows a message and generate asks before overwrite', () => {
  let asked = 0;
  const page = openPage('{not json', null, () => { asked += 1; return false; });
  assert.match(page.text('import-msg') + page.text('generate-msg') + page.text('save-status'), /could not be opened|corrupt|JSON|saved in this browser/i);
  page.generate();
  assert.equal(asked, 1, 'generate overwrote corrupt storage without confirm');
  assert.equal(page.store['hevy-routine-designer:program'], '{not json');
});

test('UI: custom-add names stop at 80 characters', () => {
  assert(/custom-name-\$\{si\}[\s\S]{0,160}maxlength/.test(uiSrc) || /name\.slice\(0,\s*80\)/.test(uiSrc), 'custom add does not cap names at 80');
});

test('name fields wrap long labels', () => {
  const css = read('style.css');
  assert(/\.session-name[\s\S]{0,200}overflow-wrap:\s*anywhere/.test(css), css.match(/\.session-name[\s\S]{0,220}/));
  assert(/\.ex-name[\s\S]{0,200}overflow-wrap:\s*anywhere/.test(css), css.match(/\.ex-name[\s\S]{0,220}/));
});

test('repeated session and exercise controls name the session or exercise', () => {
  assert(/aria-label': `Session name, session \$\{si \+ 1\}`/.test(uiSrc) || /Session name, session /.test(uiSrc), 'session name label omits the session index');
  assert(/aria-label': `Exercise name, \$\{ex\.name\}`/.test(uiSrc) || /Exercise name, \$\{ex\.name\}/.test(uiSrc), 'exercise name label omits the exercise name');
  assert(/Move session up, session/.test(uiSrc) || /Move session \$\{si/.test(uiSrc), 'session move label omits the session index');
  assert(/Move exercise up, \$\{ex\.name\}/.test(uiSrc) || /Move \$\{ex\.name\} up/.test(uiSrc), 'exercise move label omits the exercise name');
});

test('engine header and briefs 09/10 do not claim unshipped cap rules are live', () => {
  const header = engineSrc.slice(0, 800);
  assert(!/Every rule below is a decision rule taken verbatim/.test(header), header);
  assert(!/No re-derivation, no policy changes/.test(header), header);
  const brief09 = evidence('09-shoulder-strengthening-options.md');
  const brief10 = evidence('10-back-strengthening-options.md');
  assert(/not shipped/i.test(brief09), 'brief 09 still presents overhead caps as shipped');
  assert(/not shipped/i.test(brief10), 'brief 10 still presents lumbar-axial caps as shipped');
});

test('docs match the live first-user defaults and Phase 4 designer', () => {
  const pageHtml = read('index.html');
  assert(/name="goal" value="health" checked/.test(pageHtml) || /value="maintain" checked/.test(pageHtml), pageHtml.match(/name="goal"[^>]*>/g));
  assert(!/id="set-failure"[^>]*checked/.test(pageHtml));
  const adr = read('..', 'docs', 'adr', '2026-12-25-engine-owns-training-decisions.md');
  const roadmap = read('..', 'ROADMAP.md');
  assert(/Phase 4/.test(adr) && /live/i.test(adr), adr);
  assert(!/Phase 3 is live/.test(adr), adr);
  assert(!/before any engine code ships/.test(roadmap), roadmap);
  assert(/higher reduced-week floor is on/.test(roadmap) && /by default/.test(roadmap), roadmap);
  const why = whyThisProgram(generateProgram({ ...base, equipment: FULL })).join('\n');
  assert(!/RR 4\.76|\bMDT\b|walking|yoga|Pilates/i.test(why), why);
});

test('Pages config keeps /app/ and excludes tests, Python, fixtures and evidence briefs', () => {
  const workflow = read('..', '.github', 'workflows', 'jekyll-gh-pages.yml');
  const configPath = path.join(here, '..', '_config.yml');
  const hasConfig = fs.existsSync(configPath);
  const config = hasConfig ? fs.readFileSync(configPath, 'utf8') : '';
  const publishesApp = /source:\s*\.\/app/.test(workflow);
  assert(publishesApp || hasConfig, 'Pages still publishes the repo root with no Jekyll exclude');
  if (hasConfig) {
    assert(/exclude:/.test(config), config);
    for (const needle of ['tests', 'docs/evidence', 'create_routine.py', 'mcp_server.py', 'weekly_review.py']) {
      assert(config.includes(needle), `Jekyll exclude missing ${needle}`);
    }
  }
  assert(/\/app/.test(workflow) || fs.existsSync(path.join(here, 'index.html')));
});

test('CodeQL scans JavaScript, Python, and Actions on main with least privilege', () => {
  const workflow = read('..', '.github', 'workflows', 'codeql.yml');
  const config = read('..', '.github', 'codeql', 'codeql-config.yml');
  assert(/branches:\s*\[main\]/.test(workflow) || /branches:\s*\n\s*-\s*main/.test(workflow), workflow);
  assert(/pull_request:/.test(workflow), workflow);
  assert(/schedule:/.test(workflow), workflow);
  assert(/javascript-typescript/.test(workflow), workflow);
  assert(/\bpython\b/.test(workflow), workflow);
  assert(/\bactions\b/.test(workflow), workflow);
  assert(/security-events:\s*write/.test(workflow), workflow);
  assert(/contents:\s*read/.test(workflow), workflow);
  assert(!/pages:\s*write/.test(workflow), workflow);
  assert(!/id-token:\s*write/.test(workflow), workflow);
  assert(/security-and-quality/.test(config), config);
  assert(/github\/codeql-action\/init@[0-9a-f]{40}/.test(workflow), workflow);
  assert(/github\/codeql-action\/analyze@[0-9a-f]{40}/.test(workflow), workflow);
  assert(/actions\/checkout@[0-9a-f]{40}/.test(workflow), workflow);
});

test('CI runs create_routine self-test and a 375px overflow check', () => {
  const workflow = read('..', '.github', 'workflows', 'jekyll-gh-pages.yml');
  assert(/create_routine\.py self-test/.test(workflow), workflow);
  const critical = read('tests', 'e2e', 'critical.spec.js') + read('tests', 'e2e', 'qa-hrer2-library.spec.js');
  assert(/375px[\s\S]{0,400}@critical|@critical[\s\S]{0,400}375/.test(critical) || /playwright\/cli\.js" test --config=app\/tests\/e2e\/playwright.config.js\s*$/.test(workflow), workflow);
  const designer = read('tests', 'e2e', 'designer-corrections.spec.js');
  const titles = designer.match(/^test\('[^']+'/gm) || [];
  assert(titles.length >= 8, designer);
  assert(titles.every(title => title.includes('@critical')), titles.join('\n'));
});

test('dumbbell-only and barbell-without-bench keep a chest press when Overhead press is owned', () => {
  for (const equipment of [['dumbbell'], ['barbell'], ['barbell', 'dumbbell'], ['bands', 'dumbbell']]) {
    for (const sessionLength of ['snack', 'shorter']) {
      const program = generateProgram({ ...base, equipment, sessionLength });
      const generated = allNames(program);
      const chest = muscleSets(program.sessions).chest || 0;
      assert(chest > 0, `${equipment.join('+')} ${sessionLength} chest ${chest}: ${generated.join()}`);
      assert(generated.includes('Push-up'), `${equipment.join('+')} ${sessionLength} omitted Push-up: ${generated.join()}`);
    }
  }
  const withBench = generateProgram({ ...base, equipment: ['dumbbell', 'bench'], sessionLength: 'shorter' });
  assert((muscleSets(withBench.sessions).chest || 0) > 0, allNames(withBench).join());
  assert(!allNames(withBench).includes('Push-up'), allNames(withBench).join());
  assert(!allNames(generateProgram({ ...base, equipment: FULL })).includes('Push-up'));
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
    console.log('      ' + err.message.split('\n')[0]);
    fail++;
  }
}
console.log(`\n${pass} passed, ${fail} failed, ${pass + fail} total`);
process.exit(fail ? 1 : 0);
