'use strict';

const { test, expect } = require('playwright/test');

test.beforeEach(async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
});

test('generate keeps minutes, equipment and avoid from the form', async ({ page }) => {
  const equipment = page.getByRole('group', { name: 'Equipment' });
  await equipment.getByRole('checkbox', { name: 'Gym machines and cables' }).uncheck();
  await page.locator('input[name="sessionLength"][value="longer"]').check();
  await page.locator('#set-avoid').fill('Dip, Lat pulldown');
  await page.locator('#generate-btn').click();

  await expect(page.locator('input[name="sessionLength"][value="longer"]')).toBeChecked();
  await expect(page.locator('#set-avoid')).toHaveValue('Dip, Lat pulldown');
  await expect(equipment.getByRole('checkbox', { name: 'Gym machines and cables' })).not.toBeChecked();
  await expect(page.getByLabel('Exercise name').first()).toHaveCount(1);
});

test('recovery week halves sets in the editor', async ({ page }) => {
  await page.locator('#generate-btn').click();
  const sets = page.locator('#program-area').getByLabel('Sets', { exact: true });
  const before = Number(await sets.first().inputValue());
  await page.locator('#recovery-btn').click();
  await expect(sets.first()).toHaveValue(String(Math.max(1, Math.ceil(before / 2))));
  await expect(page.getByRole('radio', { name: /Reduced week/ })).toBeChecked();
});

test('remove drops only the chosen exercise', async ({ page }) => {
  await page.locator('#generate-btn').click();
  const block = page.locator('.session').first();
  const names = await block.getByLabel('Exercise name').evaluateAll(els => els.map(e => e.value));
  expect(names.length).toBeGreaterThan(1);
  const targetIndex = 1;
  const target = names[targetIndex];
  await block.locator('[data-action="remove-exercise"]').nth(targetIndex).click();
  const left = await block.getByLabel('Exercise name').evaluateAll(els => els.map(e => e.value));
  expect(left).not.toContain(target);
  expect(left).toEqual(names.filter((_, i) => i !== targetIndex));
});

test('adding an exercise clears that session\'s trim notes', async ({ page }) => {
  await page.locator('#generate-btn').click();
  await expect(page.locator('#notes-box')).toContainText(/When generated, Session 1 was trimmed|Notes from the engine/);
  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  await session.locator('.add-ex-form select').first().selectOption('facepull');
  await session.getByRole('button', { name: 'Add to session' }).click();
  await expect(page.locator('#notes-box')).not.toContainText(/When generated, Session 1 was trimmed/);
});

test('failure RIR stays blocked until opt-in', async ({ page }) => {
  await page.locator('#generate-btn').click();
  const rir = page.getByLabel('Effort, reps in reserve').first();
  await expect(rir.locator('option[value="0"]')).toBeDisabled();
  await page.locator('#set-failure').check();
  await expect(rir.locator('option[value="0"]')).toBeEnabled();
});

test('priority muscle select lists engine muscles and restores chest after reload', async ({ page }) => {
  const muscles = await page.evaluate(() => ENGINE.MUSCLES);
  const values = await page.locator('#set-priority option').evaluateAll(els => els.map(e => e.value));
  expect(values[0]).toBe('');
  expect(values.slice(1)).toEqual(muscles);

  await page.locator('#set-priority').selectOption('chest');
  await page.locator('#generate-btn').click();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')));
  expect(stored.priorityMuscle).toBe('chest');

  await page.reload();
  await expect(page.locator('#set-priority')).toHaveValue('chest');
});
