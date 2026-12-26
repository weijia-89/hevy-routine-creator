'use strict';

const { test, expect } = require('playwright/test');

const LIABILITY = 'Persistent or worsening symptoms route to a qualified professional; the engine never assesses injuries.';
const RETURN_LINE = 'The next session is the one that counts.';
const SHAME = /shame|lazy|failed|guilt|\bshould\b|streak broken|you missed/i;
const DIET_MEDICAL = /calorie|diet plan|weight loss|body fat|diagnos|medical advice|treats injury|cures/i;
const BANNED = /corrective|rehab|rehabilitation|therapeutic|therapy|diagnose|diagnosis|McKenzie|directional preference|fixes back pain|fixes shoulder pain|back-safe|injury prevention/i;
const GYM_EQUIPMENT = ['Barbell', 'Dumbbells', 'Bands', 'Bench', 'Gym machines and cables'];
const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'];
const BARBELL_NAMES = /barbell|^(overhead press|back squat|deadlift|hip thrust)$/i;

const generate = page => page.locator('#generate-btn').click();
const exerciseNames = page => page.getByLabel('Exercise name').evaluateAll(els => els.map(e => e.value));
const adherence = page => page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:adherence')));
const importText = (page, text) => page.locator('#import-file').setInputFiles(
  { name: 'program.json', mimeType: 'application/json', buffer: Buffer.from(text) });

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

async function tableTotals(page) {
  const rows = page.locator('.summary tbody tr');
  const count = await rows.count();
  const out = {};
  for (let i = 0; i < count; i++) {
    const muscle = (await rows.nth(i).locator('th').innerText()).trim();
    const sets = (await rows.nth(i).locator('td.num').innerText()).trim();
    out[muscle] = sets;
  }
  return out;
}

async function chartTotals(page) {
  return page.locator('#planned-volume-chart .volume-row').evaluateAll(rows => {
    const out = {};
    for (const row of rows) {
      const muscle = row.querySelector('span').textContent.trim();
      const sets = row.querySelector('[data-sets]').getAttribute('data-sets');
      const shown = row.querySelector('span:last-child').textContent.trim();
      out[muscle] = { sets, shown };
    }
    return out;
  });
}

test.beforeEach(async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('empty state invites a mark and does not scold', async ({ page }) => {
  await expect(page.locator('#adherence-empty')).toBeVisible();
  await expect(page.locator('#adherence-empty')).toContainText(/no sessions marked yet/i);
  await expect(page.locator('#adherence-empty')).toContainText(/mark/i);
  await expect(page.locator('#adherence-rate')).toContainText(/no marks yet/i);
  await expect(page.locator('#adherence-return')).toBeHidden();
  const empty = await page.locator('#adherence-empty').innerText();
  expect(empty).not.toMatch(SHAME);
  expect(empty).not.toMatch(/nothing|lazy|behind|missed/i);
  await generate(page);
  await expect(page.locator('#adherence-empty')).toBeVisible();
  await expect(page.locator('#adherence-next')).toContainText('Next planned session: Session 1');
});

test('marking a session complete updates streak and completed count and survives reload', async ({ page }) => {
  await generate(page);
  await page.locator('#mark-complete-btn').click();
  await expect(page.locator('#adherence-empty')).toBeHidden();
  await expect(page.locator('#adherence-streak')).toHaveText('Streak: 1 planned session');
  await expect(page.locator('#adherence-completed')).toHaveText('Sessions marked complete: 1');
  await expect(page.locator('#adherence-return')).toBeHidden();
  await page.reload();
  await expect(page.locator('#adherence-streak')).toHaveText('Streak: 1 planned session');
  await expect(page.locator('#adherence-completed')).toHaveText('Sessions marked complete: 1');
  await expect(page.locator('#adherence-empty')).toBeHidden();
});

test('a skip after a complete keeps the streak and shows the return line', async ({ page }) => {
  await generate(page);
  await page.locator('#mark-complete-btn').click();
  await page.locator('#mark-missed-btn').click();
  await expect(page.locator('#adherence-streak')).toHaveText('Streak: 1 planned session');
  await expect(page.locator('#adherence-completed')).toHaveText('Sessions marked complete: 1');
  await expect(page.locator('#adherence-return')).toBeVisible();
  await expect(page.locator('#adherence-return')).toHaveText(RETURN_LINE);
  await page.locator('#mark-complete-btn').click();
  await expect(page.locator('#adherence-streak')).toHaveText('Streak: 2 planned sessions');
  await expect(page.locator('#adherence-return')).toBeHidden();
});

test('two consecutive skips reset the streak to 0', async ({ page }) => {
  await generate(page);
  await page.locator('#mark-complete-btn').click();
  await page.locator('#mark-complete-btn').click();
  await expect(page.locator('#adherence-streak')).toHaveText('Streak: 2 planned sessions');
  await page.locator('#mark-missed-btn').click();
  await expect(page.locator('#adherence-streak')).toHaveText('Streak: 2 planned sessions');
  await page.locator('#mark-missed-btn').click();
  await expect(page.locator('#adherence-streak')).toHaveText('Streak: 0 planned sessions');
  await expect(page.locator('#adherence-return')).toBeHidden();
});

test('completion rate shows counts over the last 4 weeks of planned sessions', async ({ page }) => {
  await generate(page);
  await expect(page.locator('#adherence-rate')).toContainText('last 4 weeks of planned sessions');
  await page.locator('#mark-complete-btn').click();
  await expect(page.locator('#adherence-rate')).toHaveText('Completion rate, last 4 weeks of planned sessions: 1 of 1');
  await page.locator('#mark-missed-btn').click();
  await expect(page.locator('#adherence-rate')).toHaveText('Completion rate, last 4 weeks of planned sessions: 1 of 2');

  for (let i = 0; i < 13; i++) await page.locator('#mark-complete-btn').click();
  await expect(page.locator('#adherence-rate')).toHaveText('Completion rate, last 4 weeks of planned sessions: 12 of 12');
  await expect(page.locator('#adherence-completed')).toHaveText('Sessions marked complete: 14');
});

test('if-then plan saves and reappears after reload', async ({ page }) => {
  await generate(page);
  await page.locator('#if-then-plan').fill('after coffee, I train');
  await expect(page.locator('#if-then-shown')).toHaveText('Saved plan: after coffee, I train');
  await page.reload();
  await expect(page.locator('#if-then-plan')).toHaveValue('after coffee, I train');
  await expect(page.locator('#if-then-shown')).toHaveText('Saved plan: after coffee, I train');
});

test('20-minute and kitchen-window presets set minutes to 20 and do not generate', async ({ page }) => {
  await expect(page.locator('#set-minutes')).toHaveValue('65');
  await page.locator('#preset-twenty').click();
  await expect(page.locator('#set-minutes')).toHaveValue('20');
  await expect(page.getByLabel('Exercise name')).toHaveCount(0);
  await expect(page.locator('.empty-state')).toContainText('No program yet');

  await page.locator('#set-minutes').fill('65');
  await page.locator('#preset-kitchen').click();
  await expect(page.locator('#set-minutes')).toHaveValue('20');
  await expect(page.getByLabel('Exercise name')).toHaveCount(0);
});

test('travel preset clears gym equipment, keeps minutes, and Generate uses the bodyweight path', async ({ page }) => {
  await expect(page.locator('#set-minutes')).toHaveValue('65');
  await page.locator('#preset-travel').click();
  const equipment = page.getByRole('group', { name: 'Equipment' });
  for (const name of GYM_EQUIPMENT) await expect(equipment.getByRole('checkbox', { name })).not.toBeChecked();
  await expect(page.locator('#set-minutes')).toHaveValue('65');
  await expect(page.getByLabel('Exercise name')).toHaveCount(0);

  await generate(page);
  await expect(page.locator('#generate-msg')).toBeEmpty();
  await expect(page.getByLabel('Session name')).not.toHaveCount(0);
  const names = await exerciseNames(page);
  expect(names.filter(name => BARBELL_NAMES.test(name))).toEqual([]);
  expect(names.some(name => /pull-up|inverted row/i.test(name))).toBeTruthy();
  expect(names.some(name => /back extension|nordic curl|deadlift|romanian deadlift|hip thrust/i.test(name))).toBeTruthy();
});

test('user can edit filled preset values before Generate', async ({ page }) => {
  await page.locator('#preset-twenty').click();
  await expect(page.locator('#set-minutes')).toHaveValue('20');
  await page.locator('#set-minutes').fill('30');
  await generate(page);
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')))).minutesPerSession).toBe(30);

  await page.locator('#preset-travel').click();
  await page.getByRole('group', { name: 'Equipment' }).getByRole('checkbox', { name: 'Barbell' }).check();
  await generate(page);
  const names = await exerciseNames(page);
  expect(names.some(name => /barbell/i.test(name))).toBeTruthy();
});

test('planned-volume chart matches weekly table totals', async ({ page }) => {
  await generate(page);
  await expect(page.locator('#planned-volume-chart')).toContainText(/matching the weekly table/i);
  await expect(page.locator('#planned-volume-chart')).toContainText(/not completed volume/i);
  const table = await tableTotals(page);
  const chart = await chartTotals(page);
  for (const muscle of MUSCLES) {
    expect(table[muscle], muscle + ' table').toBeTruthy();
    expect(chart[muscle], muscle + ' chart').toBeTruthy();
    expect(chart[muscle].shown, muscle).toBe(table[muscle]);
    expect(chart[muscle].sets, muscle).toBe(table[muscle]);
  }

  const firstSets = page.locator('#program-area').getByLabel('Sets', { exact: true }).first();
  const muscle = await page.getByLabel('Primary muscle').first().inputValue();
  const before = Number(table[muscle]);
  await firstSets.fill(String(Number(await firstSets.inputValue()) + 2));
  const tableAfter = await tableTotals(page);
  const chartAfter = await chartTotals(page);
  expect(Number(tableAfter[muscle])).toBe(before + 2);
  expect(chartAfter[muscle].shown).toBe(tableAfter[muscle]);
});

test('Generate with a different session count keeps marks and names Session 1 as next', async ({ page }) => {
  await generate(page);
  for (let i = 0; i < 4; i++) await page.locator('#mark-complete-btn').click();
  await expect(page.locator('#adherence-next')).toHaveText('Next planned session: Session 2');
  await expect(page.locator('#adherence-completed')).toHaveText('Sessions marked complete: 4');

  await page.locator('#set-sessions').selectOption('6');
  await generate(page);
  await expect(page.getByLabel('Session name')).toHaveCount(6);
  await expect(page.locator('#adherence-completed')).toHaveText('Sessions marked complete: 4');
  await expect(page.locator('#adherence-streak')).toHaveText('Streak: 4 planned sessions');
  await expect(page.locator('#adherence-next')).toHaveText('Next planned session: Session 1');
  expect((await adherence(page)).marks).toHaveLength(4);

  await page.reload();
  await expect(page.locator('#adherence-completed')).toHaveText('Sessions marked complete: 4');
  await expect(page.locator('#adherence-next')).toHaveText('Next planned session: Session 1');
});

test('Phase 3 copy stays off shame, diet and diagnosis claims and keeps the liability sentence', async ({ page }) => {
  await generate(page);
  await page.locator('#mark-complete-btn').click();
  await page.locator('#mark-missed-btn').click();
  const body = await page.locator('body').innerText();
  expect(body).not.toMatch(SHAME);
  expect(body).not.toMatch(DIET_MEDICAL);
  expect(body).not.toMatch(BANNED);
  await expect(page.getByRole('group', { name: 'Avoid' })).toContainText(LIABILITY);
  await expect(page.locator('.site-footer')).toContainText(LIABILITY);
  await expect(page.locator('section[aria-labelledby="rest-heading"]')).toContainText(LIABILITY);
  await expect(page.locator('section[aria-labelledby="adherence-heading"]')).toContainText(/few percentage points/);
  await expect(page.getByLabel('If-then plan')).toBeVisible();
  const hint = await page.locator('#if-then-plan').locator('xpath=following-sibling::p[contains(@class,"field-hint")]').innerText();
  expect(hint).toMatch(/cue/i);
  expect(hint).not.toMatch(/\bshould\b/i);
});

test('old program import still works and generate or import keep marks', async ({ page }) => {
  await importText(page, JSON.stringify(liveProgram()));
  await expect(page.locator('#import-msg')).toBeEmpty();
  await expect(page.locator('#set-name')).toHaveValue('From the live site');
  await expect(page.getByLabel('Exercise name').first()).toHaveValue('Barbell row');
  await expect(page.locator('#adherence-empty')).toBeVisible();

  await page.locator('#mark-complete-btn').click();
  await page.locator('#if-then-plan').fill('after lunch, I train');
  await expect(page.locator('#adherence-completed')).toHaveText('Sessions marked complete: 1');

  await generate(page);
  await expect(page.locator('#adherence-completed')).toHaveText('Sessions marked complete: 1');
  await expect(page.locator('#if-then-plan')).toHaveValue('after lunch, I train');
  expect((await adherence(page)).marks).toEqual([{ slot: 0, status: 'complete' }]);

  const stored = await page.evaluate(() => localStorage.getItem('hevy-routine-designer:program'));
  await importText(page, stored);
  await expect(page.locator('#import-msg')).toBeEmpty();
  await expect(page.locator('#adherence-completed')).toHaveText('Sessions marked complete: 1');
  await expect(page.locator('#if-then-plan')).toHaveValue('after lunch, I train');
  expect((await adherence(page)).marks).toEqual([{ slot: 0, status: 'complete' }]);
});

test('Phase 3 labels, empty states, button hierarchy, hidden return line and chart stay usable at 1280 and 375', async ({ page }) => {
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 800 });
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await expect(page.getByRole('group', { name: 'Schedule-fit presets' })).toBeVisible();
    await expect(page.getByRole('button', { name: '20-minute minimum' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Kitchen-window' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Travel' })).toBeVisible();
    await expect(page.locator('label[for="if-then-plan"]')).toHaveText('If-then plan');
    await expect(page.locator('#adherence-empty')).toBeVisible();
    await expect(page.locator('#adherence-return')).toBeHidden();
    await expect(page.locator('#planned-volume-chart')).toContainText(/chart appears once a program exists/i);

    const generateClass = await page.locator('#generate-btn').getAttribute('class');
    const completeClass = await page.locator('#mark-complete-btn').getAttribute('class');
    const skipClass = await page.locator('#mark-missed-btn').getAttribute('class');
    const presetClass = await page.locator('#preset-twenty').getAttribute('class');
    expect(generateClass).toMatch(/btn-primary/);
    expect(completeClass).toMatch(/btn-primary/);
    expect(skipClass).not.toMatch(/btn-primary/);
    expect(presetClass).not.toMatch(/btn-primary/);

    await generate(page);
    await expect(page.locator('#planned-volume-chart h3')).toHaveText('Planned weekly volume');
    await expect(page.locator('.summary h2')).toHaveText('Weekly sets per muscle');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow, width + ' overflow').toBeFalsy();

    for (const sel of ['#preset-twenty', '#preset-kitchen', '#preset-travel', '#mark-complete-btn', '#mark-missed-btn', '#if-then-plan']) {
      const box = await page.locator(sel).boundingBox();
      expect(box, sel + ' box at ' + width).toBeTruthy();
      expect(box.height, sel + ' height at ' + width).toBeGreaterThanOrEqual(24);
      expect(box.width, sel + ' width at ' + width).toBeGreaterThanOrEqual(24);
    }

    const metrics = await page.evaluate(() => {
      const pick = sel => {
        const el = document.querySelector(sel);
        const style = getComputedStyle(el);
        return { color: style.color, background: style.backgroundColor, border: style.borderTopColor };
      };
      return {
        ifThenLabel: getComputedStyle(document.querySelector('label[for="if-then-plan"]')).color,
        empty: getComputedStyle(document.querySelector('#adherence-empty')).color,
        next: getComputedStyle(document.querySelector('#adherence-next')).color,
        hint: getComputedStyle(document.querySelector('label[for="if-then-plan"]').parentElement.querySelector('.field-hint')).color,
        complete: pick('#mark-complete-btn'),
        skip: pick('#mark-missed-btn'),
        preset: pick('#preset-twenty'),
        plan: pick('#if-then-plan'),
        pageBg: getComputedStyle(document.body).backgroundColor
      };
    });
    const bg = parseRgb(metrics.pageBg);
    expect(contrastRatio(parseRgb(metrics.ifThenLabel), bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(parseRgb(metrics.empty), bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(parseRgb(metrics.next), bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(parseRgb(metrics.hint), bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(parseRgb(metrics.complete.color), parseRgb(metrics.complete.background))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(parseRgb(metrics.skip.color), parseRgb(metrics.skip.background))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(parseRgb(metrics.preset.color), parseRgb(metrics.preset.background))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(parseRgb(metrics.plan.border), bg)).toBeGreaterThanOrEqual(3);
  }
});

test('keyboard can reach mark buttons and the if-then field', async ({ page }) => {
  await generate(page);
  await page.locator('#mark-complete-btn').focus();
  await expect(page.locator('#mark-complete-btn')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#adherence-streak')).toHaveText('Streak: 1 planned session');

  await page.locator('#mark-missed-btn').focus();
  await expect(page.locator('#mark-missed-btn')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#if-then-plan')).toBeFocused();
  await page.keyboard.type('after coffee, I train');
  await expect(page.locator('#if-then-shown')).toHaveText('Saved plan: after coffee, I train');
});
