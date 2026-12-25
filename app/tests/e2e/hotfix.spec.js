'use strict';

const { test, expect } = require('playwright/test');

const LS_KEY = 'hevy-routine-designer:program';

const INCOMPLETE_JSON = JSON.stringify({
  format: 'hevy-routine-program/1',
  sessions: [{ exercises: [{}] }]
});

const sessionNames = page => page.getByLabel('Session name').evaluateAll(els => els.map(e => e.value));
const exerciseNamesIn = (page, si) => page.locator('.session').nth(si).getByLabel('Exercise name')
  .evaluateAll(els => els.map(e => e.value));

const importText = (page, text) => page.locator('#import-file').setInputFiles(
  { name: 'program.json', mimeType: 'application/json', buffer: Buffer.from(text) });

const editorState = page => page.evaluate(key => ({
  storage: localStorage.getItem(key),
  settings: [...document.querySelectorAll('#settings-form input, #settings-form select')].map(e =>
    (e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value)),
  program: document.querySelector('#program-area').innerText
}), LS_KEY);

test.beforeEach(async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('moves a session and an exercise without throwing @critical', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  await page.locator('#generate-btn').click();
  await expect(page.getByLabel('Session name')).toHaveCount(3);

  const sessionsBefore = await sessionNames(page);
  expect(sessionsBefore.length).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'Move session down' }).first().click();
  const sessionsAfter = await sessionNames(page);
  expect(sessionsAfter[0]).toBe(sessionsBefore[1]);
  expect(sessionsAfter[1]).toBe(sessionsBefore[0]);

  const exercisesBefore = await exerciseNamesIn(page, 0);
  expect(exercisesBefore.length).toBeGreaterThan(1);
  await page.locator('.session').nth(0).getByRole('button', { name: 'Move exercise down' }).first().click();
  const exercisesAfter = await exerciseNamesIn(page, 0);
  expect(exercisesAfter[0]).toBe(exercisesBefore[1]);
  expect(exercisesAfter[1]).toBe(exercisesBefore[0]);

  expect(errors).toEqual([]);
});

test('refuses an incomplete import and keeps the current program @critical', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  await page.locator('#set-name').fill('Keep this program');
  await page.locator('#generate-btn').click();
  await expect(page.locator('#program-area').getByRole('heading', { name: 'Keep this program' })).toBeVisible();

  const before = await editorState(page);
  expect(before.storage).toBeTruthy();

  await importText(page, INCOMPLETE_JSON);
  await expect(page.locator('#import-msg')).not.toBeEmpty();

  // Re-render from in-memory state. A refused import must leave that state intact.
  await page.locator('#set-failure').click();
  await page.locator('#set-failure').click();
  expect(await editorState(page)).toEqual(before);
  await expect(page.locator('#import-msg')).toContainText(/not imported/i);
  await page.reload();
  expect(await editorState(page)).toEqual(before);
  expect(errors).toEqual([]);
});
