'use strict';

const { test, expect } = require('playwright/test');

const setsField = page => page.locator('#program-area').getByLabel('Sets', { exact: true }).first();

const importText = (page, text) => page.locator('#import-file').setInputFiles(
  { name: 'program.json', mimeType: 'application/json', buffer: Buffer.from(text) });

// Everything a rejected import must leave alone: storage, settings and the editor.
const fullState = page => page.evaluate(() => ({
  storage: { ...localStorage },
  fields: [...document.querySelectorAll('input:not([type=file]), select')].map(e =>
    (e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value)),
  program: document.querySelector('#program-area').innerText,
  notes: document.querySelector('#notes-box').innerText
}));

// The shape the live version (68c38bb) saves: no equipment, avoid, minutesPerSession or trims.
const liveProgram = () => ({
  format: 'hevy-routine-program/1', name: 'From the live site', goal: 'strength', sessionsPerWeek: 1,
  experience: 'novice', availability: 'normal', olderFloor: false, failureOptIn: false, priorityMuscle: '',
  sessions: [{
    name: 'Day A',
    exercises: [{
      name: 'Barbell row', pattern: 'pull', muscle: 'back', synergists: ['biceps'], compound: true,
      sets: 4, repMin: 3, repMax: 6, unit: 'reps', rir: 2, pair: null
    }]
  }]
});

test.beforeEach(async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
});

test('a rejected import changes no setting, no field and no saved data', async ({ page }) => {
  await page.locator('#set-avoid').fill('Dip');
  await page.locator('#generate-btn').click();
  await page.locator('#set-name').fill('Not generated yet');
  const before = await fullState(page);

  const spoiled = [
    p => { delete p.experience; },
    p => { p.sessions[0].exercises[0].sets = '4'; },
    p => { p.sessions.push({ name: 'Day B', exercises: 'none' }); p.sessionsPerWeek = 2; }
  ];
  for (const spoil of spoiled) {
    const program = liveProgram();
    spoil(program);
    await importText(page, JSON.stringify(program));
    await expect(page.locator('#import-msg')).toContainText(/experience|sets|exercises/);
    expect(await fullState(page)).toEqual(before);
    await page.locator('#import-msg').evaluate(el => { el.textContent = ''; });
  }

  await importText(page, JSON.stringify(liveProgram()));
  await expect(page.locator('#set-name')).toHaveValue('From the live site');
});

test('import refuses an orphan pair letter and a three-exercise pair', async ({ page }) => {
  await page.locator('#generate-btn').click();
  const before = await fullState(page);
  const generated = await page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')));

  const orphan = structuredClone(generated);
  orphan.sessions[0].exercises.forEach(ex => { ex.pair = null; });
  orphan.sessions[0].exercises[0].pair = 'A';
  await importText(page, JSON.stringify(orphan));
  await expect(page.locator('#import-msg')).toContainText(/pair|superset|two/i);
  expect(await fullState(page)).toEqual(before);
  await page.locator('#import-msg').evaluate(el => { el.textContent = ''; });

  const triple = structuredClone(generated);
  triple.sessions[0].exercises.forEach(ex => { ex.pair = null; });
  triple.sessions[0].exercises[0].pair = 'A';
  triple.sessions[0].exercises[1].pair = 'A';
  triple.sessions[0].exercises[2].pair = 'A';
  await importText(page, JSON.stringify(triple));
  await expect(page.locator('#import-msg')).toContainText(/pair|superset|two/i);
  expect(await fullState(page)).toEqual(before);
});

test('a leftover superset letter is cleared on save and the program still reloads', async ({ page }) => {
  await page.locator('#generate-btn').click();
  const first = page.locator('#program-area .ex').first().getByLabel('Superset group');
  await first.selectOption('A');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')));
  const letters = stored.sessions[0].exercises.map(ex => ex.pair).filter(Boolean);
  expect(letters).toEqual([]);
  await page.reload();
  await expect(page.locator('#import-msg')).toBeEmpty();
  await expect(page.locator('#program-area .ex').first()).toBeVisible();
});

test('files from the live version and from b2c386f import, edit and survive a reload', async ({ page }) => {
  const machine = page.getByRole('checkbox', { name: 'Gym machines and cables' });
  const flat = { equipment: ['barbell', 'dumbbell', 'bands', 'bench'], avoid: ['Dip'], minutesPerSession: 45 };
  for (const [extra, length, hasMachine] of [[{}, 'longer', true], [flat, 'shorter', false]]) {
    await importText(page, JSON.stringify({ ...liveProgram(), ...extra }));
    await expect(page.locator(`input[name="sessionLength"][value="${length}"]`)).toBeChecked();
    await expect(page.locator('#import-msg')).toBeEmpty();
    await expect(machine).toBeChecked({ checked: hasMachine });
    await setsField(page).fill('7');
    await page.reload();
    await expect(setsField(page)).toHaveValue('7');
    await expect(page.getByRole('radio', { name: 'Strength' })).toBeChecked();
  }
});
