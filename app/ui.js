'use strict';

/* UI layer for the program designer. Rendering only; every training rule
   lives in engine.js and traces to a brief in docs/evidence/. */

(function () {
  const LS_KEY = 'hevy-routine-designer:program';
  const ADHERENCE_KEY = 'hevy-routine-designer:adherence';

  const appEl = document.getElementById('program-area');
  const settingsForm = document.getElementById('settings-form');

  let program = null;
  let adherence = ENGINE.emptyAdherence();
  let ignoreInput = false;
  let adherenceSaveOk = true;
  let storedCorrupt = false;

  // --- tiny DOM builder (no innerHTML with untrusted text) -----------------
  function h(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) {
      if (c === null || c === undefined) continue;
      node.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  let fieldSeq = 0;
  function field(labelText, control, hint) {
    if (control && !control.id) {
      fieldSeq += 1;
      control.id = 'fld-' + fieldSeq;
    }
    return h('div', { class: 'field' },
      h('label', { for: control.id }, labelText),
      control,
      hint ? h('p', { class: 'field-hint' }, hint) : null);
  }

  // --- settings -------------------------------------------------------------
  function readSettings() {
    const goal = settingsForm.querySelector('input[name="goal"]:checked').value;
    const sessionsPerWeek = parseInt(settingsForm.querySelector('#set-sessions').value, 10);
    const experience = settingsForm.querySelector('input[name="experience"]:checked').value;
    const availability = settingsForm.querySelector('input[name="availability"]:checked').value;
    const sessionLength = (settingsForm.querySelector('input[name="sessionLength"]:checked') || {}).value || 'shorter';
    const minutes = ENGINE.SESSION_LENGTHS[sessionLength];
    return {
      name: settingsForm.querySelector('#set-name').value.trim() || 'My program',
      goal,
      sessionsPerWeek: isNaN(sessionsPerWeek) ? 3 : sessionsPerWeek,
      experience,
      availability,
      olderFloor: settingsForm.querySelector('#set-older').checked,
      failureOptIn: settingsForm.querySelector('#set-failure').checked,
      priorityMuscle: settingsForm.querySelector('#set-priority').value,
      equipment: Array.from(settingsForm.querySelectorAll('input[name="equipment"]:checked')).map(cb => cb.value),
      avoid: settingsForm.querySelector('#set-avoid').value.split(',').map(s => s.trim()).filter(Boolean),
      sessionLength,
      lowerBackOptions: settingsForm.querySelector('#set-lower-back').checked,
      shoulderOptions: settingsForm.querySelector('#set-shoulder').checked,
      minutesPerSession: minutes == null ? null : minutes
    };
  }

  function syncSettingsForm() {
    if (!program) return;
    settingsForm.querySelector('#set-name').value = program.name;
    settingsForm.querySelector(`input[name="goal"][value="${program.goal}"]`).checked = true;
    settingsForm.querySelector('#set-sessions').value = String(program.sessions.length);
    settingsForm.querySelector(`input[name="experience"][value="${program.experience}"]`).checked = true;
    settingsForm.querySelector(`input[name="availability"][value="${program.availability}"]`).checked = true;
    settingsForm.querySelector('#set-older').checked = !!program.olderFloor;
    settingsForm.querySelector('#set-failure').checked = !!program.failureOptIn;
    settingsForm.querySelector('#set-priority').value = program.priorityMuscle || '';
    settingsForm.querySelectorAll('input[name="equipment"]').forEach(cb => {
      cb.checked = !program.equipment || program.equipment.includes(cb.value);
    });
    settingsForm.querySelector('#set-avoid').value = (program.avoid || []).join(', ');
    const length = program.sessionLength
      || (program.minutesPerSession == null ? 'longer'
        : program.minutesPerSession >= 75 ? 'longer'
          : program.minutesPerSession <= 30 ? 'snack' : 'shorter');
    const lengthInput = settingsForm.querySelector(`input[name="sessionLength"][value="${length}"]`);
    if (lengthInput) lengthInput.checked = true;
    settingsForm.querySelector('#set-lower-back').checked = !!program.lowerBackOptions;
    settingsForm.querySelector('#set-shoulder').checked = !!program.shoulderOptions;
  }

  // --- state helpers ---------------------------------------------------------
  function exerciseAt(si, ei) { return program.sessions[si].exercises[ei]; }

  function dropTrimsForSession(si) {
    if (!program?.trims?.length) return;
    const name = program.sessions[si].name;
    program.trims = program.trims.filter(t => t.session !== name);
  }

  function clampInt(raw, lo, hi, fallback) {
    const n = parseInt(raw, 10);
    if (isNaN(n)) return fallback;
    return Math.min(hi, Math.max(lo, n));
  }

  function applyPath(path, raw, typing) {
    const parts = path.split('.');
    const kind = parts[0];
    if (kind === 's') {
      const si = +parts[1];
      dropTrimsForSession(si);
      const session = program.sessions[si];
      const f = parts[2];
      if (f === 'name') session.name = String(raw).slice(0, 80) || session.name;
    } else if (kind === 'e') {
      dropTrimsForSession(+parts[1]);
      const ex = exerciseAt(+parts[1], +parts[2]);
      const f = parts[3];
      if (f === 'name') ex.name = String(raw).slice(0, 80) || ex.name;
      else if (f === 'sets') ex.sets = clampInt(raw, 1, 10, ex.sets);
      else if (f === 'repMin' || f === 'repMax') {
        const v = clampInt(raw, 1, 600, ex[f]);
        const crossed = f === 'repMin' ? v > ex.repMax : v < ex.repMin;
        // The 1 of a half-typed 15 crosses the other end, so wait for the finished number.
        if (crossed && typing) return;
        if (crossed) ex.repMin = ex.repMax = v;
        else ex[f] = v;
      }
      else if (f === 'unit') ex.unit = raw === 'seconds' ? 'seconds' : 'reps';
      else if (f === 'muscle') ex.muscle = raw;
      else if (f === 'rir') {
        let v = clampInt(raw, 0, 5, ex.rir);
        if (v === 0 && !program.failureOptIn) v = 1;
        ex.rir = v;
      }
      else if (f === 'pair') ex.pair = raw === '' ? null : raw;
      else if (f === 'load' || f === 'loadStep' || f === 'lastLoad' || f === 'prevLoad') {
        if (String(raw).trim() === '') delete ex[f];
        else {
          const n = Number(raw);
          if (Number.isFinite(n) && (f !== 'loadStep' || n > 0)) ex[f] = n;
        }
      }
      else if (f === 'lastRir') {
        if (String(raw).trim() === '') delete ex.lastRir;
        else ex.lastRir = clampInt(raw, 0, 5, ex.lastRir == null ? 1 : ex.lastRir);
      }
      else if (f === 'lastReps' || f === 'prevReps' || f === 'nextReps') {
        const text = String(raw).trim();
        if (!text) delete ex[f];
        else {
          const parts = text.split(/[,\s]+/).filter(Boolean).map(p => parseInt(p, 10));
          if (parts.length && parts.every(n => Number.isInteger(n) && n >= 0 && n <= 600)) ex[f] = parts;
        }
      }
    }
  }

  function listValue(list) { return Array.isArray(list) ? list.join(', ') : ''; }
  function numValue(n) { return n == null || n === '' ? '' : String(n); }

  function saveLocal() {
    try {
      const stored = structuredClone(program);
      ENGINE.clearIncompletePairs(stored);
      localStorage.setItem(LS_KEY, JSON.stringify(stored));
      if (!adherenceSaveOk) {
        document.getElementById('save-status').textContent = 'Local storage unavailable in this browser.';
        return;
      }
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      document.getElementById('save-status').textContent = 'Saved locally at ' + stamp;
    } catch (e) {
      document.getElementById('save-status').textContent = 'Local storage unavailable in this browser.';
    }
  }

  function saveAdherence() {
    try {
      localStorage.setItem(ADHERENCE_KEY, JSON.stringify(adherence));
      adherenceSaveOk = true;
    } catch (e) {
      adherenceSaveOk = false;
      document.getElementById('save-status').textContent = 'Local storage unavailable in this browser.';
    }
  }

  function bindAdherenceToProgram() {
    adherence = ENGINE.parseAdherence(adherence);
    const nextSlot = ENGINE.adherenceSummary(adherence, program).nextSlot;
    adherence.origin = nextSlot <= ENGINE.MAX_ADHERENCE_SLOT ? nextSlot : ENGINE.MAX_ADHERENCE_SLOT;
  }

  function fillPreset(id) {
    const mapped = ENGINE.applySchedulePreset(id, readSettings());
    settingsForm.querySelectorAll('input[name="equipment"]').forEach(cb => {
      cb.checked = (mapped.equipment || []).includes(cb.value);
    });
  }

  function nextSessionLabel() {
    if (!program) return '';
    const rec = ENGINE.parseAdherence(adherence);
    const slot = ENGINE.adherenceSummary(rec, program).nextSlot;
    const origin = rec.origin || 0;
    const session = program.sessions[Math.max(0, slot - origin) % program.sessions.length];
    return session ? session.name : '';
  }

  function renderAdherence() {
    const summary = ENGINE.adherenceSummary(adherence, program);
    const emptyEl = document.getElementById('adherence-empty');
    const streakEl = document.getElementById('adherence-streak');
    const completedEl = document.getElementById('adherence-completed');
    const rateEl = document.getElementById('adherence-rate');
    const returnEl = document.getElementById('adherence-return');
    const nextEl = document.getElementById('adherence-next');
    const shownEl = document.getElementById('if-then-shown');
    const planEl = document.getElementById('if-then-plan');
    const chartEl = document.getElementById('planned-volume-chart');
    if (emptyEl) emptyEl.hidden = summary.hasMarks;
    if (streakEl) streakEl.textContent = 'Streak: ' + summary.streak + (summary.streak === 1 ? ' planned session' : ' planned sessions');
    if (completedEl) completedEl.textContent = 'Sessions marked complete: ' + summary.completedCount;
    if (rateEl) {
      rateEl.textContent = summary.hasMarks
        ? 'Completion rate, ' + summary.windowLabel + ': ' + summary.windowCompleted + ' of ' + summary.windowPlanned
        : 'Completion rate, last 4 weeks of planned sessions: no marks yet';
    }
    if (returnEl) {
      returnEl.hidden = !summary.showReturnLine;
      returnEl.textContent = ENGINE.RETURN_LINE;
    }
    if (nextEl) {
      nextEl.textContent = program
        ? 'Next planned session: ' + nextSessionLabel()
        : 'Generate or import a program to mark planned sessions.';
    }
    if (planEl && planEl.value !== adherence.intention) planEl.value = adherence.intention;
    if (shownEl) {
      shownEl.textContent = adherence.intention
        ? 'Saved plan: ' + adherence.intention
        : '';
    }
    if (chartEl) {
      chartEl.textContent = '';
      chartEl.appendChild(h('h3', {}, 'Planned weekly volume'));
      if (!program) {
        chartEl.appendChild(h('p', { class: 'muted' }, 'The chart appears once a program exists. It uses the same planned hard-set totals as the weekly table.'));
      } else {
        const totals = ENGINE.plannedVolume(program);
        const peak = Math.max(1, ...ENGINE.MUSCLES.map(m => totals[m] || 0));
        chartEl.appendChild(h('p', { class: 'muted' }, 'Planned hard sets from the current program, matching the weekly table. This is not completed volume.'));
        for (const m of ENGINE.MUSCLES) {
          const v = Math.round((totals[m] || 0) * 10) / 10;
          const width = Math.round((v / peak) * 100);
          chartEl.appendChild(h('div', { class: 'volume-row' },
            h('span', {}, m),
            h('span', { class: 'volume-bar', style: 'width:' + width + '%', 'data-empty': v === 0 ? 'true' : null, 'data-muscle': m, 'data-sets': String(v) }),
            h('span', {}, v % 1 === 0 ? v.toFixed(0) : v.toFixed(1))));
        }
      }
    }
    saveAdherence();
  }

  // --- rendering --------------------------------------------------------------
  function render() {
    const active = document.activeElement;
    const focusPath = active && active.getAttribute ? active.getAttribute('data-path') : null;
    const selStart = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
    const selEnd = active && typeof active.selectionEnd === 'number' ? active.selectionEnd : null;

    appEl.textContent = '';
    if (!program) {
      appEl.appendChild(h('div', { class: 'empty-state' },
        h('h2', {}, 'No program yet'),
        h('p', {}, 'Choose a goal, a session count and the options above, then select ',
          h('strong', {}, 'Generate starter program'),
          '. The session-length control sets a snack, a 45-minute workout, or a 90-minute workout. The notes list flags anything outside the evidence-based range after you edit.')));
      renderNotes([]);
      renderAdherence();
      return;
    }

    appEl.appendChild(renderProgramHeader());
    appEl.appendChild(renderSessions());
    appEl.appendChild(renderSummary());
    appEl.appendChild(renderWhy());
    appEl.appendChild(renderProgressionLog());
    renderNotes(ENGINE.audit(program));
    renderAdherence();
    saveLocal();

    if (focusPath) {
      const el = appEl.querySelector('[data-path="' + focusPath + '"]');
      if (el) {
        el.focus();
        if (selStart !== null && typeof el.setSelectionRange === 'function') {
          try { el.setSelectionRange(selStart, selEnd); } catch (e) { /* input types without selection */ }
        }
      }
    }
  }

  // After a keystroke: update what depends on the program, never the field being typed in.
  function refreshTotals() {
    appEl.querySelectorAll('.session').forEach((el, si) => {
      const session = program.sessions[si];
      el.setAttribute('aria-label', session.name);
      el.querySelector('.session-meta').textContent = sessionMeta(session);
      const pairLines = el.querySelector('.pair-lines');
      if (pairLines) pairLines.replaceWith(renderSupersetLines(session));
    });
    appEl.querySelector('.summary').replaceWith(renderSummary());
    renderNotes(ENGINE.audit(program));
    renderAdherence();
    saveLocal();
  }

  // Puts the stored values back into the fields of one session head or exercise.
  function showStored(path) {
    const [kind, si, ei] = path.split('.');
    const item = kind === 's' ? program.sessions[+si] : exerciseAt(+si, +ei);
    const prefix = path.slice(0, path.lastIndexOf('.') + 1);
    appEl.querySelectorAll(`input[data-path^="${prefix}"]`).forEach(el => {
      const key = el.getAttribute('data-path').slice(prefix.length);
      const value = item[key];
      el.value = Array.isArray(value) ? value.join(', ') : (value == null ? '' : value);
    });
  }

  function sessionMeta(session) {
    const totalSets = session.exercises.reduce((a, e) => a + e.sets, 0);
    return `≈ ${ENGINE.estimateSessionMinutes(session)} min · ${totalSets} sets (rough estimate)`;
  }

  function renderProgramHeader() {
    const goalLabel = { hypertrophy: 'Hypertrophy', strength: 'Strength', endurance: 'Endurance', health: 'General health', maintain: 'Maintenance' }[program.goal] || program.goal;
    return h('div', { class: 'program-head' },
      h('h2', {}, program.name),
      h('p', { class: 'muted' },
        goalLabel + ' · ' + program.sessions.length + (program.sessions.length === 1 ? ' session' : ' sessions') + ' per week' +
        (program.availability === 'reduced' ? ' · reduced week' : '')));
  }

  function renderSessions() {
    const wrap = h('div', { class: 'sessions' });
    program.sessions.forEach((session, si) => wrap.appendChild(renderSession(session, si)));
    return wrap;
  }

  function renderSession(session, si) {
    const head = h('div', { class: 'session-head' },
      h('h3', {}, h('label', {}, 'Session name', h('input', {
        type: 'text', value: session.name, 'data-path': `s.${si}.name`,
        'aria-label': `Session name, session ${si + 1}`, class: 'session-name'
      }))),
      h('p', { class: 'session-meta muted' }, sessionMeta(session)),
      h('div', { class: 'row-actions' },
        moveBtn('up', `s.${si}`, `Move session up, session ${si + 1}`),
        moveBtn('down', `s.${si}`, `Move session down, session ${si + 1}`),
        h('button', {
          type: 'button', class: 'btn btn-quiet', 'data-action': 'remove-session', 'data-si': si
        }, 'Remove session')));

    const list = h('div', { class: 'ex-list' });
    session.exercises.forEach((ex, ei) => list.appendChild(renderExercise(ex, si, ei)));
    const pairLines = renderSupersetLines(session);
    if (pairLines) list.appendChild(pairLines);
    list.appendChild(renderAddForm(si));

    return h('section', { class: 'session', 'aria-label': session.name }, head, list);
  }

  function moveBtn(dir, target, label) {
    return h('button', {
      type: 'button', class: 'btn btn-icon', 'data-action': `move-${dir}`,
      'data-target': target, 'aria-label': label, title: label
    }, dir === 'up' ? '↑' : '↓');
  }

  function renderExercise(ex, si, ei) {
    const p = `e.${si}.${ei}`;
    const rirOptions = [];
    for (let v = 0; v <= 5; v++) {
      const disabled = v === 0 && !program.failureOptIn;
      rirOptions.push(h('option', { value: v, selected: ex.rir === v, disabled: disabled }, v === 0 ? '0 (failure)' : String(v)));
    }
    const pairOptions = [h('option', { value: '', selected: !ex.pair }, 'None')];
    for (const id of ['A', 'B', 'C']) {
      pairOptions.push(h('option', { value: id, selected: ex.pair === id }, `Group ${id}`));
    }
    const patternText = h('p', { class: 'pattern-readout', 'aria-label': 'Movement pattern' }, ex.pattern);
    const muscleText = h('p', { class: 'pattern-readout', 'aria-label': 'Primary muscle' }, ex.muscle);
    const lib = EXERCISE_LIBRARY.find(entry => entry.name === ex.name);
    const unitControl = lib
      ? h('p', { class: 'pattern-readout', 'aria-label': 'Rep unit' }, ex.unit === 'seconds' ? 'seconds' : 'reps')
      : h('select', { 'data-path': `${p}.unit`, 'aria-label': 'Rep unit' },
        h('option', { value: 'reps', selected: ex.unit !== 'seconds' }, 'reps'),
        h('option', { value: 'seconds', selected: ex.unit === 'seconds' }, 'seconds'));
    const progressOpen = ['load', 'loadStep', 'lastReps', 'lastRir', 'lastLoad', 'prevReps', 'prevLoad', 'nextReps']
      .some(key => ex[key] != null && ex[key] !== '');

    return h('div', { class: 'ex' },
      h('div', { class: 'ex-top' },
        h('label', {}, 'Exercise name', h('input', { type: 'text', value: ex.name, 'data-path': `${p}.name`, 'aria-label': `Exercise name, ${ex.name}`, class: 'ex-name' })),
        h('div', { class: 'row-actions' },
          moveBtn('up', p, `Move exercise up, ${ex.name}`),
          moveBtn('down', p, `Move exercise down, ${ex.name}`),
          h('button', { type: 'button', class: 'btn btn-quiet', 'data-action': 'remove-exercise', 'data-si': si, 'data-ei': ei }, 'Remove'))),
      h('div', { class: 'ex-fields' },
        field('Pattern', patternText),
        field('Muscle', muscleText),
        field('Sets', h('input', { type: 'number', min: 1, max: 10, value: ex.sets, 'data-path': `${p}.sets`, inputmode: 'numeric' })),
        field('Reps from', h('input', { type: 'number', min: 1, max: 600, value: ex.repMin, 'data-path': `${p}.repMin`, inputmode: 'numeric' })),
        field('Reps to', h('input', { type: 'number', min: 1, max: 600, value: ex.repMax, 'data-path': `${p}.repMax`, inputmode: 'numeric' })),
        field('Unit', unitControl),
        field('Effort (RIR)', h('select', { 'data-path': `${p}.rir`, 'aria-label': 'Effort, reps in reserve' }, rirOptions)),
        field('Superset', h('select', { 'data-path': `${p}.pair`, 'aria-label': 'Superset group' }, pairOptions)),
        h('details', { class: 'ex-progress', open: progressOpen },
          h('summary', {}, 'Last session and load'),
          h('div', { class: 'ex-fields' },
            field('Load', h('input', { type: 'number', step: 'any', value: numValue(ex.load), 'data-path': `${p}.load`, 'aria-label': 'Load', inputmode: 'decimal' })),
            field('Load step', h('input', { type: 'number', step: 'any', min: 0, value: numValue(ex.loadStep), 'data-path': `${p}.loadStep`, 'aria-label': 'Load step', inputmode: 'decimal' })),
            field('Last reps', h('input', { type: 'text', class: 'rep-list', value: listValue(ex.lastReps), 'data-path': `${p}.lastReps`, 'aria-label': 'Last reps' })),
            field('Last RIR', h('input', { type: 'number', min: 0, max: 5, value: numValue(ex.lastRir), 'data-path': `${p}.lastRir`, 'aria-label': 'Last RIR', inputmode: 'numeric' })),
            field('Last load', h('input', { type: 'number', step: 'any', value: numValue(ex.lastLoad), 'data-path': `${p}.lastLoad`, 'aria-label': 'Last load', inputmode: 'decimal' })),
            field('Prev reps', h('input', { type: 'text', class: 'rep-list', value: listValue(ex.prevReps), 'data-path': `${p}.prevReps`, 'aria-label': 'Previous reps' })),
            field('Prev load', h('input', { type: 'number', step: 'any', value: numValue(ex.prevLoad), 'data-path': `${p}.prevLoad`, 'aria-label': 'Previous load', inputmode: 'decimal' })),
            field('Next reps', h('input', { type: 'text', class: 'rep-list', value: listValue(ex.nextReps), 'data-path': `${p}.nextReps`, 'aria-label': 'Next reps' }))))));
  }

  function renderSupersetLines(session) {
    const groups = ENGINE.pairGroups(session);
    const lines = [];
    for (const id in groups) {
      const idx = groups[id];
      if (idx.length !== 2) continue;
      const a = session.exercises[idx[0]];
      const b = session.exercises[idx[1]];
      if (a.pattern === b.pattern) continue;
      const straight = (a.sets + b.sets) * (40 + 105);
      const paired = (a.sets + b.sets) * 40 + Math.max(a.sets, b.sets) * 45;
      const saved = Math.max(0, Math.round((straight - paired) / 60));
      lines.push(h('p', { class: 'pair-note muted' },
        `Superset ${id} (${a.pattern} + ${b.pattern}): the opposing muscle rests while the other works. This pair is roughly ${saved} min shorter than straight sets.`));
    }
    return lines.length ? h('div', { class: 'pair-lines' }, lines) : null;
  }

  function renderAddForm(si) {
    const groups = {};
    for (const pt of PATTERNS) groups[pt] = EXERCISE_LIBRARY.filter(e => e.pattern === pt && e.id !== 'rdl');
    const sel = h('select', { id: `lib-${si}` },
      h('option', { value: '' }, 'Choose an exercise…'),
      PATTERNS.map(pt => h('optgroup', { label: pt },
        groups[pt].map(e => h('option', { value: e.id }, e.name)))),
      h('option', { value: 'custom' }, 'Custom exercise…'));
    const custom = h('div', { class: 'custom-ex', hidden: true },
      field('Name', h('input', { type: 'text', id: `custom-name-${si}`, class: 'ex-name', maxlength: 80 })),
      field('Pattern', h('select', { id: `custom-pattern-${si}` }, PATTERNS.map(pt => h('option', { value: pt }, pt)))),
      field('Muscle', h('select', { id: `custom-muscle-${si}` }, MUSCLES.map(m => h('option', { value: m }, m)))),
      field('Compound', h('input', { type: 'checkbox', id: `custom-compound-${si}` })));
    const msg = h('p', { class: 'field-hint', role: 'status' }, '');
    sel.addEventListener('change', () => { custom.hidden = sel.value !== 'custom'; });
    const form = h('form', { class: 'add-ex-form' },
      field('Exercise', sel),
      custom,
      h('button', { type: 'submit', class: 'btn' }, 'Add to session'),
      msg);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = sel.value;
      if (!v) { msg.textContent = 'Choose an exercise first.'; return; }
      let ex;
      if (v === 'custom') {
        const name = document.getElementById(`custom-name-${si}`).value.trim().slice(0, 80);
        if (!name) { msg.textContent = 'Give the custom exercise a name.'; return; }
        ex = {
          name,
          pattern: document.getElementById(`custom-pattern-${si}`).value,
          muscle: document.getElementById(`custom-muscle-${si}`).value,
          synergists: [],
          compound: document.getElementById(`custom-compound-${si}`).checked,
          sets: 3, unit: 'reps', pair: null
        };
        const reps = ENGINE.defaultReps(program.goal, ex.compound);
        ex.repMin = reps[0]; ex.repMax = reps[1]; ex.rir = ENGINE.defaultRir(program.goal);
      } else {
        ex = ENGINE.fromLibrary(v, program.goal, { sets: 3 });
      }
      dropTrimsForSession(si);
      program.sessions[si].exercises.push(ex);
      msg.textContent = '';
      render();
    });
    return h('details', { class: 'add-ex' }, h('summary', {}, 'Add exercise'), form);
  }

  function renderSummary() {
    const totals = ENGINE.weeklyMuscleTotals(program);
    const band = ENGINE.bandFor(program);
    const isGrowth = program.goal !== 'maintain' && program.availability !== 'reduced';
    const capFor = m => (program.priorityMuscle === m ? ENGINE.PRIORITY_CAP : ENGINE.HARD_CAP);
    const softCapFor = m => (program.priorityMuscle === m ? ENGINE.PRIORITY_CAP : ENGINE.SOFT_CAP);
    const bandLabel = isGrowth ? `productive band ${band[0]}-${band[1]}` : `maintenance range ${band[0]}-${band[1]}`;
    const caption = isGrowth
      ? 'Weekly hard sets per muscle, fractional counting'
      : 'Weekly hard sets per muscle against the maintenance range';

    const rows = MUSCLES.map(m => {
      const v = Math.round(totals[m] * 10) / 10;
      let status;
      // Blank snack status only for true snack layouts; floor-path snacks keep maintain/reduced flags.
      const snackLayout = program.sessionLength === 'snack' && program.goal !== 'maintain' && program.availability !== 'reduced';
      if (snackLayout && !(m === 'hamstrings' && v === 0)) status = '';
      else if (v === 0) status = 'not trained';
      else if (v < band[0]) status = isGrowth && v < ENGINE.FLOOR_GROWTH ? 'below the growth floor of ' + ENGINE.FLOOR_GROWTH : 'below ' + bandLabel;
      else if (v > capFor(m)) status = 'above the ' + capFor(m) + '-set data limit';
      else if (v > softCapFor(m)) status = 'above the soft cap of ' + softCapFor(m);
      else status = (v > band[1] ? 'above ' : 'inside ') + bandLabel;
      return h('tr', {},
        h('th', { scope: 'row' }, m),
        h('td', { class: 'num' }, v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)),
        h('td', { class: 'muted' }, status));
    });

    return h('section', { class: 'summary', 'aria-label': 'Weekly set summary' },
      h('h2', {}, 'Weekly sets per muscle'),
      h('table', {},
        h('caption', {}, caption + '. A set gives its primary muscle 1 and each helper muscle 0.5; sets above 3 RIR do not count (brief 02).'),
        h('thead', {}, h('tr', {},
          h('th', { scope: 'col' }, 'Muscle'),
          h('th', { scope: 'col' }, 'Sets/week'),
          h('th', { scope: 'col' }, 'Status'))),
        h('tbody', {}, rows)));
  }

  function renderWhy() {
    return h('section', { class: 'why', 'aria-label': 'Why this program' },
      h('h2', {}, 'Why this program'),
      h('ul', {}, ENGINE.whyThisProgram(program).map(t => h('li', {}, t))));
  }

  function renderProgressionLog() {
    const rows = program.progressionLog || [];
    return h('section', { class: 'progression-log', 'aria-label': 'Progression log' },
      h('h2', {}, 'Progression log'),
      rows.length
        ? h('ul', {}, rows.map(r => h('li', {},
          `${r.exercise}: ${r.field} ${JSON.stringify(r.from)} to ${JSON.stringify(r.to)}. ${r.reason} (brief ${r.brief})`)))
        : h('p', { class: 'muted' }, 'No engine adjustments yet. Apply progression or a rest action to write a row.'));
  }

  function renderNotes(notes) {
    const box = document.getElementById('notes-box');
    box.textContent = '';
    box.appendChild(h('h2', {}, 'Notes from the engine'));
    if (!program) {
      box.appendChild(h('p', { class: 'muted' }, 'Notes appear once a program exists.'));
      return;
    }
    if (!notes.length) {
      box.appendChild(h('p', { class: 'muted' }, 'No flags. Every check sits inside the range the briefs support.'));
      return;
    }
    box.appendChild(h('ul', { class: 'notes-list' },
      notes.map(n => h('li', { class: n.level === 'flag' ? 'note-flag' : 'note-info' }, n.text))));
  }

  // --- actions -------------------------------------------------------------
  function moveSession(si, dir) {
    const j = si + dir;
    if (j < 0 || j >= program.sessions.length) return;
    const s = program.sessions;
    [s[si], s[j]] = [s[j], s[si]];
    render();
  }

  function moveExercise(si, ei, dir) {
    const list = program.sessions[si].exercises;
    const j = ei + dir;
    if (j < 0 || j >= list.length) return;
    [list[ei], list[j]] = [list[j], list[ei]];
    render();
  }

  function exportProgram() {
    if (!program) return;
    const blob = new Blob([JSON.stringify(program, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (program.name || 'program').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  }

  function importProgram(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const msg = document.getElementById('import-msg');
      let data = null;
      try { data = JSON.parse(reader.result); } catch (e) { /* programError reports it */ }
      const error = ENGINE.programError(data);
      if (error) {
        msg.textContent = `That file was not imported, and nothing was changed. ${error}`;
        return;
      }
      ignoreInput = true;
      program = data;
      if (program.olderFloor == null) program.olderFloor = true;
      bindAdherenceToProgram();
      msg.textContent = '';
      syncSettingsForm();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      render();
      ignoreInput = false;
    };
    reader.readAsText(file);
  }

  // --- wiring ---------------------------------------------------------------
  settingsForm.addEventListener('change', () => { /* settings read at generate time */ });
  settingsForm.querySelector('#set-failure').addEventListener('change', () => {
    if (program) {
      program.failureOptIn = settingsForm.querySelector('#set-failure').checked;
      render();
    }
  });

  document.getElementById('preset-travel').addEventListener('click', () => fillPreset('travel'));

  document.getElementById('mark-complete-btn').addEventListener('click', () => {
    if (!program) return;
    const slot = ENGINE.adherenceSummary(adherence, program).nextSlot;
    adherence = ENGINE.markSession(adherence, slot, 'complete');
    renderAdherence();
  });
  document.getElementById('mark-missed-btn').addEventListener('click', () => {
    if (!program) return;
    const slot = ENGINE.adherenceSummary(adherence, program).nextSlot;
    adherence = ENGINE.markSession(adherence, slot, 'missed');
    renderAdherence();
  });
  document.getElementById('if-then-plan').addEventListener('change', () => {
    adherence = ENGINE.setIntention(adherence, document.getElementById('if-then-plan').value);
    renderAdherence();
  });
  document.getElementById('if-then-plan').addEventListener('input', () => {
    adherence = ENGINE.setIntention(adherence, document.getElementById('if-then-plan').value);
    saveAdherence();
    const shownEl = document.getElementById('if-then-shown');
    if (shownEl) shownEl.textContent = adherence.intention ? 'Saved plan: ' + adherence.intention : '';
  });

  document.getElementById('generate-btn').addEventListener('click', () => {
    const settings = readSettings();
    if ((program || storedCorrupt) && !window.confirm('Generate a new program? The current program in the editor will be replaced. Export it first if you want to keep it.')) return;
    storedCorrupt = false;
    const msg = document.getElementById('generate-msg');
    try {
      program = ENGINE.generateProgram(settings);
    } catch (err) {
      msg.textContent = err.message;
      return;
    }
    bindAdherenceToProgram();
    msg.textContent = '';
    syncSettingsForm();
    render();
  });

  document.getElementById('recovery-btn').addEventListener('click', () => {
    if (!program) return;
    if (!window.confirm('Apply a recovery week? Set counts are halved (minimum one set per exercise); loads and effort stay unchanged. This reflects brief 05: rest is user-initiated, never scheduled by the engine.')) return;
    program = ENGINE.applyRecoveryWeek(program);
    syncSettingsForm();
    render();
  });

  function setProgressionMsg(text) {
    const el = document.getElementById('progression-msg');
    if (el) el.textContent = text;
  }

  function completeLastReps(ex) {
    return Array.isArray(ex.lastReps) && ex.lastReps.length === ex.sets;
  }

  function anyCompleteLastReps() {
    return program.sessions.some(s => s.exercises.some(completeLastReps));
  }

  document.getElementById('apply-progression-btn').addEventListener('click', () => {
    if (!program) return;
    if (!window.confirm('Apply double progression from the last-session numbers you entered? Reps rise inside the stored range; at the top of the range the engine adds one load step when a load is stored. Effort targets stay as they are (brief 03).')) return;
    if (!anyCompleteLastReps()) {
      setProgressionMsg('Enter one last-session rep value per working set. Nothing was changed.');
      return;
    }
    const before = JSON.stringify(program.progressionLog || []);
    program = ENGINE.applyProgression(program);
    if (JSON.stringify(program.progressionLog || []) === before) {
      setProgressionMsg('Enter a new last session before applying progression again. Nothing was changed.');
      render();
      return;
    }
    setProgressionMsg('Progression applied. The log lists every change and why.');
    render();
  });

  document.getElementById('fatigue-btn').addEventListener('click', () => {
    if (!program) return;
    if (!window.confirm('Ease the next session by one load step for user-declared fatigue? This follows brief 05. Persistent exhaustion or illness routes to a qualified professional.')) return;
    const before = JSON.stringify({ log: program.progressionLog || [], sessions: program.sessions });
    program = ENGINE.applyFatigueEase(program);
    if (JSON.stringify({ log: program.progressionLog || [], sessions: program.sessions }) === before) {
      setProgressionMsg('Nothing was eased. Enter a load and load step, or one last-session rep value per working set.');
      render();
      return;
    }
    setProgressionMsg('Fatigue ease applied. The log lists every change and why.');
    render();
  });

  document.getElementById('drop-btn').addEventListener('click', () => {
    if (!program) return;
    if (!window.confirm('Ease the next session by one load step for a user-entered two-session drop? Enter last-session and previous-session reps first. This follows brief 05 and is not a scheduled rest week.')) return;
    const ready = program.sessions.some(s => s.exercises.some(e => Array.isArray(e.lastReps) && e.lastReps.length === e.sets && Array.isArray(e.prevReps) && e.prevReps.length === e.sets));
    if (!ready) {
      setProgressionMsg('Enter one last-session and previous-session rep value per working set. Nothing was changed.');
      return;
    }
    const before = JSON.stringify({ log: program.progressionLog || [], sessions: program.sessions });
    program = ENGINE.applyTwoSessionDrop(program);
    if (JSON.stringify({ log: program.progressionLog || [], sessions: program.sessions }) === before) {
      setProgressionMsg('No drop was entered. Nothing was changed.');
      render();
      return;
    }
    setProgressionMsg('Two-session drop ease applied. The log lists every change and why.');
    render();
  });

  document.getElementById('missed-week-btn').addEventListener('click', () => {
    if (!program) return;
    const weeks = parseInt(document.getElementById('missed-weeks').value, 10);
    if (!window.confirm('Resume the same routine with load backed off one step for the first session back? This follows brief 05 for 1 to 3 user-declared weeks off. Brief 07 says under 3 weeks, resume with no program change; this action follows brief 05.')) return;
    const before = JSON.stringify({ log: program.progressionLog || [], sessions: program.sessions });
    program = ENGINE.applyMissedWeek(program, weeks);
    if (JSON.stringify({ log: program.progressionLog || [], sessions: program.sessions }) === before) {
      setProgressionMsg('Nothing was eased. Enter a load and load step, or one last-session rep value per working set.');
      render();
      return;
    }
    setProgressionMsg('Missed-week return applied. The log lists every change and why.');
    render();
  });

  document.getElementById('export-btn').addEventListener('click', exportProgram);
  document.getElementById('import-btn').addEventListener('click', () => document.getElementById('import-file').click());
  document.getElementById('import-file').addEventListener('change', (ev) => {
    if (ev.target.files && ev.target.files[0]) importProgram(ev.target.files[0]);
    ev.target.value = '';
  });

  appEl.addEventListener('input', (ev) => {
    if (ignoreInput) return;
    const path = ev.target.getAttribute && ev.target.getAttribute('data-path');
    if (!path || !program) return;
    const typing = ev.target.tagName === 'INPUT';
    applyPath(path, ev.target.value, typing);
    if (typing) refreshTotals();
    else render();
  });

  // Fires when an edited field loses focus: an empty or out-of-range entry is put right here.
  appEl.addEventListener('change', (ev) => {
    if (ignoreInput) return;
    const path = ev.target.getAttribute && ev.target.getAttribute('data-path');
    if (!path || !program) return;
    applyPath(path, ev.target.value);
    if (ev.target.tagName !== 'INPUT') { render(); return; }
    showStored(path);
    refreshTotals();
  });

  appEl.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-action]');
    if (!btn || !program) return;
    const action = btn.getAttribute('data-action');
    if (action === 'remove-session') {
      if (program.sessions.length === 1) { window.confirm('A program needs at least one session. Generate a new program instead if you want to start over.'); return; }
      if (window.confirm('Remove this session and its exercises?')) {
        dropTrimsForSession(+btn.getAttribute('data-si'));
        program.sessions.splice(+btn.getAttribute('data-si'), 1);
        program.sessionsPerWeek = program.sessions.length;
        render();
      }
    } else if (action === 'remove-exercise') {
      const session = program.sessions[+btn.getAttribute('data-si')];
      if (session.exercises.length === 1) { window.confirm('A session needs at least one exercise. Remove the session instead if you want to drop it.'); return; }
      dropTrimsForSession(+btn.getAttribute('data-si'));
      session.exercises.splice(+btn.getAttribute('data-ei'), 1);
      render();
    } else if (action === 'move-up' || action === 'move-down') {
      const dir = action === 'move-up' ? -1 : 1;
      const parts = btn.getAttribute('data-target').split('.');
      if (parts[0] === 's') moveSession(+parts[1], dir);
      else if (parts[0] === 'e') moveExercise(+parts[1], +parts[2], dir);
    }
  });

  // --- init ------------------------------------------------------------------
  const prioritySel = settingsForm.querySelector('#set-priority');
  for (const m of ENGINE.MUSCLES) prioritySel.appendChild(h('option', { value: m }, m));

  try {
    const stored = localStorage.getItem(LS_KEY);
    const data = stored && JSON.parse(stored);
    const error = data && ENGINE.programError(data);
    if (error) document.getElementById('import-msg').textContent = `The program saved in this browser could not be opened. ${error} It stays saved until you generate or import another.`;
    else if (data) {
      program = data;
      if (program.olderFloor == null) { program.olderFloor = true; saveLocal(); }
      syncSettingsForm();
    }
  } catch (e) {
    storedCorrupt = true;
    document.getElementById('import-msg').textContent = 'The program saved in this browser could not be opened. The saved JSON is corrupt. It stays saved until you generate or import another.';
  }
  try {
    adherence = ENGINE.parseAdherence(localStorage.getItem(ADHERENCE_KEY));
  } catch (e) { adherence = ENGINE.emptyAdherence(); }
  render();
})();
