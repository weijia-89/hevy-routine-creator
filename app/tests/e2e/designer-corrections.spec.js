'use strict';

const { test, expect } = require('playwright/test');

const LIABILITY = 'Persistent or worsening symptoms route to a qualified professional; the engine never assesses injuries.';
const BACK_OPTIONS = ['Front plank', 'Side plank', 'Bird dog', 'Pallof press'];
const SHOULDER_OPTIONS = ['Band pull-apart', 'Band external rotation', 'Side-lying dumbbell external rotation', 'Prone Y-T-W', 'Wall slide', 'Push-up plus'];

const generate = page => page.locator('#generate-btn').click();
const exerciseNames = page => page.getByLabel('Exercise name').evaluateAll(els => els.map(e => e.value));

test.beforeEach(async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('pattern is read-only text after generate and after a library add @critical', async ({ page }) => {
  await generate(page);
  await expect(page.locator('.ex select[aria-label="Movement pattern"]')).toHaveCount(0);
  const pattern = page.locator('.ex').first().locator('[aria-label="Movement pattern"]');
  await expect(pattern).toBeVisible();
  await expect(pattern).toHaveJSProperty('tagName', 'P');
  const shown = (await pattern.innerText()).trim();
  expect(['push', 'pull', 'squat', 'hinge', 'core']).toContain(shown);

  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  await session.locator('.add-ex-form select').first().selectOption('hipthrust');
  await session.getByRole('button', { name: 'Add to session' }).click();
  const added = page.locator('.ex').filter({ has: page.locator('input.ex-name[value="Hip thrust"]') }).last();
  await expect(added.locator('select[aria-label="Movement pattern"]')).toHaveCount(0);
  await expect(added.locator('[aria-label="Movement pattern"]')).toHaveText('hinge');
});

test('custom exercise still asks for a pattern at add time, then shows it read-only @critical', async ({ page }) => {
  await generate(page);
  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  await session.locator('.add-ex-form select').first().selectOption('custom');
  await expect(session.locator('.custom-ex select').first()).toBeVisible();
  await session.locator('#custom-name-0').fill('Suitcase carry');
  await session.locator('#custom-pattern-0').selectOption('core');
  await session.getByRole('button', { name: 'Add to session' }).click();
  const added = page.locator('.ex').filter({ has: page.locator('input.ex-name[value="Suitcase carry"]') });
  await expect(added.locator('select[aria-label="Movement pattern"]')).toHaveCount(0);
  await expect(added.locator('[aria-label="Movement pattern"]')).toHaveText('core');
});

test('primary muscle is read-only after generate and after a library add @critical', async ({ page }) => {
  await generate(page);
  await expect(page.locator('.ex select[aria-label="Primary muscle"]')).toHaveCount(0);
  const muscle = page.locator('.ex').first().locator('[aria-label="Primary muscle"]');
  await expect(muscle).toBeVisible();
  await expect(muscle).toHaveJSProperty('tagName', 'P');
  await expect(muscle).toHaveText('chest');

  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  await session.locator('.add-ex-form select').first().selectOption('hipthrust');
  await session.getByRole('button', { name: 'Add to session' }).click();
  const added = page.locator('.ex').filter({ has: page.locator('input.ex-name[value="Hip thrust"]') }).last();
  await expect(added.locator('select[aria-label="Primary muscle"]')).toHaveCount(0);
  await expect(added.locator('[aria-label="Primary muscle"]')).toHaveText('glutes');
});

test('library lifts keep a read-only unit, and progression fields stay folded until opened @critical', async ({ page }) => {
  await generate(page);
  const first = page.locator('.ex').first();
  await expect(first.locator('select[aria-label="Rep unit"]')).toHaveCount(0);
  await expect(first.locator('[aria-label="Rep unit"]')).toHaveText('reps');
  await expect(first.getByLabel('Last reps')).toBeHidden();
  await first.getByText('Last session and load').click();
  await expect(first.getByLabel('Last reps')).toBeVisible();
});

test('custom exercise still asks for a muscle at add time, then shows it read-only @critical', async ({ page }) => {
  await generate(page);
  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  await session.locator('.add-ex-form select').first().selectOption('custom');
  await session.locator('#custom-name-0').fill('Suitcase carry');
  await session.locator('#custom-pattern-0').selectOption('core');
  await session.locator('#custom-muscle-0').selectOption('core');
  await session.getByRole('button', { name: 'Add to session' }).click();
  const added = page.locator('.ex').filter({ has: page.locator('input.ex-name[value="Suitcase carry"]') });
  await expect(added.locator('select[aria-label="Primary muscle"]')).toHaveCount(0);
  await expect(added.locator('[aria-label="Primary muscle"]')).toHaveText('core');
  await expect(added.locator('select[aria-label="Rep unit"]')).toHaveCount(1);
});

test('default generate leaves Romanian deadlift out and still covers hinge @critical', async ({ page }) => {
  await generate(page);
  const names = await exerciseNames(page);
  expect(names).not.toContain('Romanian deadlift');
  expect(names.some(name => /hip thrust|back extension|leg curl|^deadlift$/i.test(name))).toBeTruthy();
  await expect(page.locator('body')).toContainText(/Romanian deadlifts are left out/i);
  await expect(page.locator('body')).toContainText(LIABILITY);
});

test('add-exercise list omits Romanian deadlift @critical', async ({ page }) => {
  await generate(page);
  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  const options = await session.locator('.add-ex-form select').first().locator('option').evaluateAll(els => els.map(e => e.textContent));
  expect(options).not.toContain('Romanian deadlift');
  expect(options).toContain('Hip thrust');
});

test('weakness toggles are off by default and add movement options when on @critical', async ({ page }) => {
  const back = page.locator('#set-lower-back');
  const shoulder = page.locator('#set-shoulder');
  await expect(back).not.toBeChecked();
  await expect(shoulder).not.toBeChecked();
  await generate(page);
  let names = await exerciseNames(page);
  for (const name of [...BACK_OPTIONS, ...SHOULDER_OPTIONS]) expect(names).not.toContain(name);

  await back.check();
  await generate(page);
  names = await exerciseNames(page);
  expect(names.some(name => BACK_OPTIONS.includes(name))).toBeTruthy();
  expect(names).not.toContain('Romanian deadlift');

  await shoulder.check();
  await generate(page);
  names = await exerciseNames(page);
  expect(names.some(name => SHOULDER_OPTIONS.includes(name))).toBeTruthy();
});

test('one session-length control offers snack, 45 minutes and 90 minutes @critical', async ({ page }) => {
  await expect(page.locator('#preset-twenty')).toHaveCount(0);
  await expect(page.locator('#preset-kitchen')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '20-minute minimum' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Kitchen-window' })).toHaveCount(0);
  await expect(page.locator('#set-minutes')).toHaveCount(0);

  const lengths = page.locator('input[name="sessionLength"]');
  await expect(lengths).toHaveCount(3);
  await expect(page.locator('input[name="sessionLength"][value="snack"]')).toBeVisible();
  await expect(page.locator('input[name="sessionLength"][value="shorter"]')).toBeChecked();
  await expect(page.locator('input[name="sessionLength"][value="longer"]')).toBeVisible();
  await expect(page.getByText(/Exercise snack/i)).toBeVisible();
  await expect(page.getByText(/Shorter workout/i)).toBeVisible();
  await expect(page.getByText(/Longer workout/i)).toBeVisible();

  await page.locator('input[name="sessionLength"][value="snack"]').check();
  await generate(page);
  const snack = await page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')));
  expect(snack.sessionLength).toBe('snack');
  for (const session of snack.sessions) {
    const pairs = {};
    for (const ex of session.exercises) {
      if (!ex.pair) continue;
      pairs[ex.pair] = (pairs[ex.pair] || 0) + 1;
    }
    const pairCount = Object.values(pairs).filter(n => n === 2).length;
    expect(pairCount).toBeGreaterThanOrEqual(1);
    expect(pairCount).toBeLessThanOrEqual(2);
    expect(session.exercises.length).toBe(pairCount * 2 + 1);
    expect(session.exercises.some(ex => ex.pattern === 'core')).toBeTruthy();
  }

  await page.locator('input[name="sessionLength"][value="shorter"]').check();
  await generate(page);
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')))).minutesPerSession).toBe(45);

  await page.locator('input[name="sessionLength"][value="longer"]').check();
  await generate(page);
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')))).minutesPerSession).toBe(90);
});

async function assertControlsInsideCards(page, width) {
  await page.setViewportSize({ width, height: width === 375 ? 812 : 800 });
  await generate(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow, width + ' page overflow').toBeFalsy();

  const cards = page.locator('.ex');
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    const cardBox = await card.boundingBox();
    expect(cardBox, 'card box at ' + width).toBeTruthy();
    const controls = card.locator('select, input');
    const n = await controls.count();
    for (let j = 0; j < n; j++) {
      const box = await controls.nth(j).boundingBox();
      if (!box) continue;
      expect(box.x, 'control left at ' + width).toBeGreaterThanOrEqual(cardBox.x - 1);
      expect(box.x + box.width, 'control right at ' + width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 1);
    }
  }
}

test('exercise-card controls stay inside the card at 1280 @critical', async ({ page }) => {
  await assertControlsInsideCards(page, 1280);
});

test('exercise-card controls stay inside the card at 375 @critical', async ({ page }) => {
  await assertControlsInsideCards(page, 375);
});
