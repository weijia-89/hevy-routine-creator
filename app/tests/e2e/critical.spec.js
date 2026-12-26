'use strict';

const { test, expect } = require('playwright/test');

const generate = page => page.locator('#generate-btn').click();
const muscleRow = (page, muscle) => page.getByRole('row', { name: new RegExp(muscle, 'i') });
const weeklySets = (page, muscle) => muscleRow(page, muscle).getByRole('cell').first();
const sets = page => page.locator('#program-area').getByLabel('Sets', { exact: true });
const exerciseNames = page => page.getByLabel('Exercise name').evaluateAll(els => els.map(e => e.value));
const chestNotes = page => page.locator('#notes-box').getByRole('listitem').filter({ hasText: /chest/i });

// Every setting, every editable value and the weekly table, as the user sees them.
const visibleState = page => page.locator('body').evaluate(body => [
  ...[...body.querySelectorAll('input:not([type=file]), select')].map(e =>
    (e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value)),
  body.querySelector('#program-area').innerText
]);

const importText = (page, text) => page.locator('#import-file').setInputFiles(
  { name: 'program.json', mimeType: 'application/json', buffer: Buffer.from(text) });

// 10 weekly chest sets over two sessions: the bottom of the experienced band (10-20), inside novice (8-12).
const chestProgram = overrides => JSON.stringify({
  format: 'hevy-routine-program/1', name: 'Chest only', goal: 'hypertrophy', sessionsPerWeek: 2,
  experience: 'experienced', availability: 'normal', olderFloor: true, failureOptIn: false,
  priorityMuscle: '', equipment: ['barbell', 'bench'], avoid: [], minutesPerSession: null,
  sessions: ['Day A', 'Day B'].map(name => ({
    name,
    exercises: [{
      name: 'Barbell bench press', pattern: 'push', muscle: 'chest', synergists: [], compound: true,
      sets: 5, repMin: 6, repMax: 10, unit: 'reps', rir: 1, pair: null
    }]
  })),
  ...overrides
});

test.beforeEach(async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
});

test('generates a program for the chosen goal and sessions @critical', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

  await page.goto('/');
  await page.getByRole('radio', { name: 'Strength' }).check();
  await page.locator('#set-sessions').selectOption('4');
  await generate(page);

  await expect(page.getByLabel('Session name')).toHaveCount(4);
  // Strength compounds start at 3 reps; the default goal starts them at 6.
  await expect(page.getByLabel('Reps from').first()).toHaveValue('3');
  await expect(weeklySets(page, 'chest')).toHaveText(/^[1-9]/);
  expect(errors).toEqual([]);
});

test('a set edit updates the weekly totals and survives a reload @critical', async ({ page }) => {
  await page.goto('/');
  await generate(page);

  const muscle = (await page.getByLabel('Primary muscle').first().innerText()).trim();
  const setsBefore = Number(await sets(page).first().inputValue());
  const totalBefore = Number(await weeklySets(page, muscle).textContent());
  await sets(page).first().fill(String(setsBefore + 2));
  await expect(weeklySets(page, muscle)).toHaveText(String(totalBefore + 2));

  await page.reload();
  await expect(sets(page).first()).toHaveValue(String(setsBefore + 2));
  await expect(weeklySets(page, muscle)).toHaveText(String(totalBefore + 2));
});

test('leaving the weekly set band shows a note and returning clears it @critical', async ({ page }) => {
  await page.goto('/');
  await importText(page, chestProgram());
  await expect(weeklySets(page, 'chest')).toHaveText('10');
  await expect(chestNotes(page)).toHaveCount(0);

  await sets(page).first().fill('1');
  await expect(weeklySets(page, 'chest')).toHaveText('6');
  await expect(chestNotes(page)).toHaveCount(1);

  await sets(page).first().fill('5');
  await expect(weeklySets(page, 'chest')).toHaveText('10');
  await expect(chestNotes(page)).toHaveCount(0);
});

test('bands-only equipment never yields a barbell exercise @critical', async ({ page }) => {
  await page.goto('/');
  const equipment = page.getByRole('group', { name: 'Equipment' });
  for (const name of ['Barbell', 'Dumbbells', 'Bench']) await equipment.getByRole('checkbox', { name }).uncheck();
  await generate(page);

  await expect(page.getByLabel('Exercise name')).not.toHaveCount(0);
  // Named here rather than read from the engine, so a wrong equipment tag also fails.
  // Romanian deadlift is left out because it also works with bands.
  const barbell = /barbell|^(overhead press|back squat|deadlift|hip thrust)$/i;
  expect((await exerciseNames(page)).filter(name => barbell.test(name))).toEqual([]);
});

test('the avoid list blocks a required pattern and drops an avoided exercise @critical', async ({ page }) => {
  await page.goto('/');
  await page.locator('#set-avoid').fill('push');
  await generate(page);
  await expect(page.locator('#generate-msg')).toContainText(/push/i);
  await expect(page.getByLabel('Exercise name')).toHaveCount(0);

  await page.locator('#set-avoid').fill('');
  await generate(page);
  await expect(page.locator('#generate-msg')).toBeEmpty();
  const [avoided] = await exerciseNames(page);

  await page.locator('#set-avoid').fill(avoided);
  await generate(page);
  await expect(page.getByLabel('Exercise name').first()).not.toHaveValue(avoided);
  expect(await exerciseNames(page)).not.toContain(avoided);
});

test('an exported program imports into a fresh browser unchanged @critical', async ({ page, browser }, testInfo) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Muscular endurance' }).check();
  await page.locator('#set-sessions').selectOption('2');
  await page.locator('#set-avoid').fill('Dip');
  await generate(page);
  await sets(page).first().fill('7');
  const exported = await visibleState(page);

  const downloading = page.waitForEvent('download');
  await page.locator('#export-btn').click();
  const download = await downloading;
  const file = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(file);

  const fresh = await browser.newContext();
  const page2 = await fresh.newPage();
  await page2.goto('/');
  await expect(page2.getByLabel('Exercise name')).toHaveCount(0);
  const choosing = page2.waitForEvent('filechooser');
  await page2.locator('#import-btn').click();
  await (await choosing).setFiles(file);
  await expect.poll(() => visibleState(page2)).toEqual(exported);
  await fresh.close();
});

test('a malformed import shows an error and keeps the current program @critical', async ({ page }) => {
  await page.goto('/');
  await generate(page);
  const before = await visibleState(page);

  for (const text of ['{"format":', '{"format":"something-else"}']) {
    await importText(page, text);
    await expect(page.locator('#import-msg')).not.toBeEmpty();
    expect(await visibleState(page)).toEqual(before);
    await page.reload();
    expect(await visibleState(page)).toEqual(before);
  }
});

test('an incomplete import leaves the current program, storage and editor unchanged @critical', async ({ page }) => {
  await page.goto('/');
  await generate(page);
  const before = await visibleState(page);
  const storageBefore = await page.evaluate(() => localStorage.getItem('hevy-routine-designer:program'));
  await importText(page, '{"format":"hevy-routine-program/1","sessions":[{"exercises":[{}]}]}');
  await expect(page.locator('#import-msg')).not.toBeEmpty();
  expect(await visibleState(page)).toEqual(before);
  expect(await page.evaluate(() => localStorage.getItem('hevy-routine-designer:program'))).toEqual(storageBefore);
});

test('a rejected import with a valid format tag leaves the program editable @critical', async ({ page }) => {
  await page.goto('/');
  await importText(page, chestProgram());
  await expect(weeklySets(page, 'chest')).toHaveText('10');

  await importText(page, '{"format":"hevy-routine-program/1","sessions":[{"exercises":[]}]}');
  await expect(page.locator('#import-msg')).not.toBeEmpty();
  await sets(page).first().fill('6');
  await expect(weeklySets(page, 'chest')).toHaveText('11');
});

test('clearing a set count and typing a new one keeps the typed number @critical', async ({ page }) => {
  await page.goto('/');
  await importText(page, chestProgram());
  await sets(page).first().click();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('6');
  await expect(sets(page).first()).toHaveValue('6');
});

test('move session and exercise buttons reorder without errors @critical', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto('/');
  await generate(page);
  const sessionsBefore = await page.getByLabel('Session name').evaluateAll(els => els.map(e => e.value));
  const firstSession = page.locator('.session').first();
  const exercisesBefore = await firstSession.getByLabel('Exercise name').evaluateAll(els => els.map(e => e.value));
  await firstSession.getByRole('button', { name: 'Move exercise down' }).first().click();
  const exercisesAfter = await firstSession.getByLabel('Exercise name').evaluateAll(els => els.map(e => e.value));
  expect(exercisesAfter[1]).toBe(exercisesBefore[0]);

  await page.getByRole('button', { name: 'Move session down' }).first().click();
  const sessionsAfter = await page.getByLabel('Session name').evaluateAll(els => els.map(e => e.value));
  expect(sessionsAfter).toEqual([sessionsBefore[1], sessionsBefore[0], sessionsBefore[2]]);
  expect(errors).toEqual([]);
});

test('a novice above the 8-12 set band sees a note @critical', async ({ page }) => {
  await page.goto('/');
  await importText(page, chestProgram({ experience: 'novice' }));
  await expect(chestNotes(page)).toHaveCount(0);
  await sets(page).first().fill('10');
  await expect(weeklySets(page, 'chest')).toHaveText('15');
  await expect(chestNotes(page)).toHaveCount(1);
});

const LIABILITY = 'Persistent or worsening symptoms route to a qualified professional; the engine never assesses injuries.';

test('Avoid hint and footer carry the canonical liability sentence @critical', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('group', { name: 'Avoid' })).toContainText(LIABILITY);
  await expect(page.locator('.site-footer')).toContainText(LIABILITY);
  await expect(page.locator('.lede')).not.toContainText(/seven evidence briefs/i);
});

test('bodyweight-only generate covers pull and hinge @critical', async ({ page }) => {
  await page.goto('/');
  const equipment = page.getByRole('group', { name: 'Equipment' });
  for (const name of ['Barbell', 'Dumbbells', 'Bands', 'Bench', 'Gym machines and cables']) {
    await equipment.getByRole('checkbox', { name }).uncheck();
  }
  await generate(page);
  await expect(page.locator('#generate-msg')).toBeEmpty();
  await expect(page.getByLabel('Session name')).not.toHaveCount(0);
  const names = await exerciseNames(page);
  expect(names.some(name => /pull-up|inverted row/i.test(name))).toBeTruthy();
  expect(names.some(name => /back extension|nordic curl|deadlift|romanian deadlift|hip thrust/i.test(name))).toBeTruthy();
});

test('avoiding Pull-up after a bodyweight generate still generates if another pull remains @critical', async ({ page }) => {
  await page.goto('/');
  const equipment = page.getByRole('group', { name: 'Equipment' });
  for (const name of ['Barbell', 'Dumbbells', 'Bands', 'Bench', 'Gym machines and cables']) {
    await equipment.getByRole('checkbox', { name }).uncheck();
  }
  await generate(page);
  await expect(page.getByLabel('Session name')).not.toHaveCount(0);
  await page.locator('#set-avoid').fill('Pull-up');
  await generate(page);
  await expect(page.locator('#generate-msg')).toBeEmpty();
  const names = await exerciseNames(page);
  expect(names).not.toContain('Pull-up');
  expect(names.some(name => /inverted row/i.test(name))).toBeTruthy();
});

test('user can add Front plank from the library @critical', async ({ page }) => {
  await page.goto('/');
  await generate(page);
  const namesBefore = await exerciseNames(page);
  expect(namesBefore).not.toContain('Front plank');
  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  const select = session.locator('.add-ex-form select').first();
  await expect(select.locator('option', { hasText: 'Band row' })).toHaveCount(1);
  await expect(select.locator('option', { hasText: 'Pull-up' })).toHaveCount(1);
  await expect(select.locator('option', { hasText: 'Front plank' })).toHaveCount(1);
  await expect(select.locator('option', { hasText: 'Band pull-apart' })).toHaveCount(1);
  await select.selectOption('plank');
  await session.getByRole('button', { name: 'Add to session' }).click();
  expect(await exerciseNames(page)).toContain('Front plank');
});

test('default generate fatigue with no load or last reps changes nothing @critical', async ({ page }) => {
  await page.goto('/');
  await generate(page);
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')));
  await page.locator('#fatigue-btn').click();
  await expect(page.locator('#progression-msg')).toContainText(/Nothing was eased/);
  await expect(page.locator('#progression-msg')).not.toContainText(/Fatigue ease applied/);
  await expect(page.locator('.progression-log li')).toHaveCount(0);
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')));
  expect(after.sessions).toEqual(before.sessions);
  expect(after.progressionLog || []).toEqual([]);
});

test('apply progression after last-session reps at the top of the range writes a log row @critical', async ({ page }) => {
  await page.goto('/');
  await generate(page);
  const card = page.locator('.ex').first();
  const sets = Number(await card.getByLabel('Sets', { exact: true }).inputValue());
  const repMax = await card.getByLabel('Reps to').inputValue();
  await card.getByText('Last session and load').click();
  await card.getByLabel('Last reps', { exact: true }).fill(Array(sets).fill(repMax).join(', '));
  await card.getByLabel('Last RIR', { exact: true }).fill(await card.getByLabel('Effort, reps in reserve').inputValue());
  await card.getByLabel('Load', { exact: true }).fill('60');
  await card.getByLabel('Load step', { exact: true }).fill('2.5');
  await page.locator('#apply-progression-btn').click();
  await expect(page.locator('.progression-log')).toContainText(/load|nextReps|brief/i);
  await expect(page.locator('.progression-log li')).not.toHaveCount(0);
});

test('marking a session complete shows the streak and survives reload @critical', async ({ page }) => {
  await page.goto('/');
  await generate(page);
  await expect(page.locator('#adherence-empty')).toBeVisible();
  await page.locator('#mark-complete-btn').click();
  await expect(page.locator('#adherence-streak')).toContainText('1');
  await expect(page.locator('#adherence-completed')).toContainText('1');
  await page.reload();
  await expect(page.locator('#adherence-streak')).toContainText('1');
  await expect(page.locator('#adherence-completed')).toContainText('1');
});

test('generated page copy stays off banned labels and shows optional notes @critical', async ({ page }) => {
  await page.goto('/');
  await generate(page);
  const body = await page.locator('body').innerText();
  expect(body).not.toMatch(/corrective|rehab|therapeutic|fixes back pain|fixes shoulder pain/i);
  const why = page.locator('.why');
  await expect(why).toContainText(/volume/i);
  await expect(why).toContainText(/RIR/);
  await expect(why).not.toContainText(/T1-verified|T2-verified|inferred:|speculative:/);
  await expect(why).not.toContainText(/walking|yoga|Pilates|directional mobility/i);
  await expect(why).not.toContainText(/prevents back pain|best exercise for back/i);
  const names = await exerciseNames(page);
  for (const banned of ['Walking', 'Yoga', 'Pilates', 'Cat-camel', 'McKenzie']) {
    expect(names.join('\n')).not.toMatch(new RegExp(banned, 'i'));
  }
});
