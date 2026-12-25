'use strict';

const { test, expect } = require('playwright/test');

const generate = page => page.locator('#generate-btn').click();
const sessionMinutes = text => Number((String(text).match(/≈\s*(\d+)\s*min/) || [])[1]);

test.beforeEach(async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
});

test('default settings generate a three-session program inside the 65-minute budget', async ({ page }) => {
  await expect(page.getByRole('radio', { name: 'Muscle growth' })).toBeChecked();
  await expect(page.locator('#set-sessions')).toHaveValue('3');
  await expect(page.locator('#set-minutes')).toHaveValue('65');
  await generate(page);

  await expect(page.getByLabel('Session name')).toHaveCount(3);
  await expect(page.getByLabel('Exercise name').first()).toBeVisible();
  await expect(page.locator('#generate-msg')).toBeEmpty();
  await expect(page.locator('#notes-box')).toContainText(/No flags|Notes from the engine/);

  const metas = await page.locator('.session-meta').allTextContents();
  expect(metas).toHaveLength(3);
  for (const meta of metas) {
    const minutes = sessionMinutes(meta);
    expect(minutes).toBeGreaterThan(0);
    expect(minutes).toBeLessThanOrEqual(65);
  }
});

test('renaming a session and an exercise survives a reload', async ({ page }) => {
  await generate(page);
  const session = page.getByLabel('Session name').first();
  const exercise = page.getByLabel('Exercise name').first();
  await session.fill('Push day');
  await session.blur();
  await exercise.fill('Custom press');
  await exercise.blur();
  await expect(session).toHaveValue('Push day');
  await expect(exercise).toHaveValue('Custom press');

  await page.reload();
  await expect(page.getByLabel('Session name').first()).toHaveValue('Push day');
  await expect(page.getByLabel('Exercise name').first()).toHaveValue('Custom press');
});

test('a 30-minute budget trims sessions and lists the cuts', async ({ page }) => {
  await page.locator('#set-minutes').fill('30');
  await generate(page);

  await expect(page.locator('#notes-box')).toContainText(/When generated, Session 1 was trimmed to fit your 30-minute budget/);
  const metas = await page.locator('.session-meta').allTextContents();
  expect(metas.length).toBeGreaterThan(0);
  for (const meta of metas) expect(sessionMinutes(meta)).toBeLessThanOrEqual(30);
});

test('a budget that cannot fit names the session and the shortfall', async ({ page }) => {
  await generate(page);
  const before = await page.getByLabel('Session name').evaluateAll(els => els.map(e => e.value));
  await page.locator('#set-minutes').fill('5');
  await generate(page);

  await expect(page.locator('#generate-msg')).toContainText(/Session 1 needs at least 10 minutes/);
  await expect(page.locator('#generate-msg')).toContainText(/5 minutes over the 5-minute budget/);
  await expect(page.locator('#generate-msg')).toContainText(/Raise the minutes per session/);
  expect(await page.getByLabel('Session name').evaluateAll(els => els.map(e => e.value))).toEqual(before);
});
