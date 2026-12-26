'use strict';

const { test, expect } = require('playwright/test');

const generate = page => page.locator('#generate-btn').click();
const sessionMinutes = text => Number((String(text).match(/≈\s*(\d+)\s*min/) || [])[1]);

test.beforeEach(async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
});

test('default settings generate a three-session program inside the 45-minute shorter workout', async ({ page }) => {
  await expect(page.getByRole('radio', { name: 'General health' })).toBeChecked();
  await expect(page.locator('#set-sessions')).toHaveValue('3');
  await expect(page.locator('input[name="sessionLength"][value="shorter"]')).toBeChecked();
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
    expect(minutes).toBeLessThanOrEqual(45);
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

test('a snack session length builds one or two supersets', async ({ page }) => {
  await page.locator('input[name="sessionLength"][value="snack"]').check();
  await generate(page);
  const program = await page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')));
  expect(program.sessionLength).toBe('snack');
  for (const session of program.sessions) {
    const pairs = {};
    for (const ex of session.exercises) {
      if (ex.pair) pairs[ex.pair] = (pairs[ex.pair] || 0) + 1;
    }
    const pairCount = Object.values(pairs).filter(n => n === 2).length;
    expect(pairCount).toBeGreaterThanOrEqual(1);
    expect(pairCount).toBeLessThanOrEqual(2);
  }
});

test('a longer workout stays inside the 90-minute budget', async ({ page }) => {
  await generate(page);
  await page.locator('input[name="sessionLength"][value="longer"]').check();
  await generate(page);
  const metas = await page.locator('.session-meta').allTextContents();
  expect(metas.length).toBeGreaterThan(0);
  for (const meta of metas) expect(sessionMinutes(meta)).toBeLessThanOrEqual(90);
});

const relLuminance = (r, g, b) => {
  const lin = c => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

const contrastRatio = (a, b) => {
  const [hi, lo] = [relLuminance(...a), relLuminance(...b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const parseRgb = value => {
  const m = String(value).match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (!m) throw new Error('expected rgb color, got ' + value);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
};

test('on a 375px viewport each move button is at least 44 by 44', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await generate(page);

  const buttons = page.getByRole('button', { name: /Move (session|exercise) (up|down)/ });
  const count = await buttons.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const box = await buttons.nth(i).boundingBox();
    expect(box, 'move button ' + i + ' has a box').toBeTruthy();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

test('the session-length control stays visible', async ({ page }) => {
  await expect(page.locator('input[name="sessionLength"][value="shorter"]')).toBeVisible();
});
