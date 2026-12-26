'use strict';

const { test, expect } = require('playwright/test');

const LIABILITY = 'Persistent or worsening symptoms route to a qualified professional; the engine never assesses injuries.';
const BANNED = /corrective|rehab|rehabilitation|therapeutic|therapy|diagnose|diagnosis|McKenzie|directional preference|fixes back pain|fixes shoulder pain|back-safe|injury prevention/i;
const PROGRESSION_LABELS = ['Load', 'Load step', 'Last reps', 'Last RIR', 'Last load', 'Previous reps', 'Previous load', 'Next reps'];

const generate = page => page.locator('#generate-btn').click();
const card = page => page.locator('.ex').first();
const field = (page, label) => card(page).getByLabel(label, { exact: label !== 'Exercise name' });
async function openProgress(page) {
  const details = card(page).locator('details.ex-progress');
  if (!(await details.evaluate(el => el.open))) await details.locator('summary').click();
}
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('hevy-routine-designer:program')));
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

async function fillTopOfRange(page, extras) {
  await openProgress(page);
  const sets = Number(await field(page, 'Sets').inputValue());
  const repMax = await field(page, 'Reps to').inputValue();
  await field(page, 'Last reps').fill(Array(sets).fill(repMax).join(', '));
  if (!extras || extras.rir !== false) {
    await field(page, 'Last RIR').fill(await card(page).getByLabel('Effort, reps in reserve').inputValue());
  }
  if (!extras || extras.load !== false) {
    await field(page, 'Load').fill('60');
    await field(page, 'Load step').fill('2.5');
  }
  return sets;
}

test.beforeEach(async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('generate shows progression fields, empty log, scheme copy and liability', async ({ page }) => {
  await generate(page);
  await expect(page.getByRole('heading', { name: 'Progression', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Progression log' })).toBeVisible();
  await expect(page.locator('#progression-heading').locator('xpath=..')).toContainText(/Double progression is the default scheme/);
  await expect(page.locator('#progression-heading').locator('xpath=..')).toContainText(/no Hevy session log/);
  await expect(page.locator('.why')).toContainText(/double progression/i);
  await expect(page.locator('.progression-log')).toContainText('No engine adjustments yet');
  await openProgress(page);
  for (const label of PROGRESSION_LABELS) await expect(field(page, label)).toBeVisible();
  await expect(page.getByRole('group', { name: 'Avoid' })).toContainText(LIABILITY);
  await expect(page.locator('.site-footer')).toContainText(LIABILITY);
  await expect(page.locator('section[aria-labelledby="rest-heading"]')).toContainText(LIABILITY);
  const body = await page.locator('body').innerText();
  expect(body).not.toMatch(BANNED);
  expect(body).not.toMatch(/overtrain/i);
});

test('missing last-session data changes nothing and writes no log row', async ({ page }) => {
  await generate(page);
  const before = await saved(page);
  await page.locator('#apply-progression-btn').click();
  await expect(page.locator('#progression-msg')).toContainText(/Nothing was changed/);
  await expect(page.locator('.progression-log li')).toHaveCount(0);
  const after = await saved(page);
  expect(after.sessions).toEqual(before.sessions);
  expect(after.progressionLog || []).toEqual([]);
});

test('incomplete last-session reps change nothing', async ({ page }) => {
  await generate(page);
  await openProgress(page);
  await field(page, 'Last reps').fill('10');
  await field(page, 'Load').fill('60');
  await field(page, 'Load step').fill('2.5');
  const before = await saved(page);
  await page.locator('#apply-progression-btn').click();
  await expect(page.locator('#progression-msg')).toContainText(/one last-session rep value per working set/);
  expect((await saved(page)).sessions[0].exercises[0].load).toBe(before.sessions[0].exercises[0].load);
  await expect(page.locator('.progression-log li')).toHaveCount(0);
});

test('top of the range adds load only with last RIR and a load step', async ({ page }) => {
  await generate(page);
  const sets = await fillTopOfRange(page, { rir: false });
  await page.locator('#apply-progression-btn').click();
  await expect(field(page, 'Load')).toHaveValue('60');
  await expect(field(page, 'Next reps')).toHaveValue('');
  await expect(page.locator('.progression-log')).toContainText(/last RIR was missing/i);

  await field(page, 'Last RIR').fill(await card(page).getByLabel('Effort, reps in reserve').inputValue());
  await page.locator('#apply-progression-btn').click();
  await expect(field(page, 'Load')).toHaveValue('62.5');
  const repMin = await field(page, 'Reps from').inputValue();
  await expect(field(page, 'Next reps')).toHaveValue(Array(sets).fill(repMin).join(', '));
  await expect(page.locator('.progression-log li')).not.toHaveCount(0);
  await expect(page.locator('.progression-log')).toContainText(/brief/i);
});

test('top of the range without a stored load does not invent a load number', async ({ page }) => {
  await generate(page);
  await fillTopOfRange(page, { load: false });
  await page.locator('#apply-progression-btn').click();
  await expect(field(page, 'Load')).toHaveValue('');
  await expect(page.locator('.progression-log')).toContainText(/does not invent a load number/);
  expect((await saved(page)).sessions[0].exercises[0].load).toBeUndefined();
});

test('unfinished sets add one rep and keep load', async ({ page }) => {
  await generate(page);
  const sets = Number(await field(page, 'Sets').inputValue());
  const last = Array(sets).fill('8');
  last[sets - 1] = '7';
  await openProgress(page);
  await field(page, 'Last reps').fill(last.join(', '));
  await field(page, 'Last RIR').fill('2');
  await field(page, 'Load').fill('60');
  await field(page, 'Load step').fill('2.5');
  await page.locator('#apply-progression-btn').click();
  await expect(field(page, 'Load')).toHaveValue('60');
  const next = last.map((n, i) => String(Number(n) + 1));
  await expect(field(page, 'Next reps')).toHaveValue(next.join(', '));
  await expect(page.locator('.progression-log')).toContainText(/adds one rep/i);
});

test('training past target RIR holds load and writes a log row', async ({ page }) => {
  await generate(page);
  await fillTopOfRange(page);
  await field(page, 'Last RIR').fill('0');
  await page.locator('#apply-progression-btn').click();
  await expect(field(page, 'Load')).toHaveValue('60');
  await expect(page.locator('.progression-log')).toContainText(/trained past the target RIR/i);
});

test('default generate fatigue with no load or last reps changes nothing', async ({ page }) => {
  await generate(page);
  const before = await saved(page);
  await page.locator('#fatigue-btn').click();
  await expect(page.locator('#progression-msg')).toContainText(/Nothing was eased/);
  await expect(page.locator('#progression-msg')).not.toContainText(/Fatigue ease applied/);
  await expect(page.locator('.progression-log li')).toHaveCount(0);
  const after = await saved(page);
  expect(after.sessions).toEqual(before.sessions);
  expect(after.progressionLog || []).toEqual([]);
});

test('default generate missed-week with no load or last reps changes nothing', async ({ page }) => {
  await generate(page);
  const before = await saved(page);
  await page.locator('#missed-week-btn').click();
  await expect(page.locator('#progression-msg')).toContainText(/Nothing was eased/);
  await expect(page.locator('#progression-msg')).not.toContainText(/Missed-week return applied/);
  await expect(page.locator('.progression-log li')).toHaveCount(0);
  expect((await saved(page)).sessions).toEqual(before.sessions);
});

test('fatigue eases the next session one load step and logs brief 05', async ({ page }) => {
  await generate(page);
  await openProgress(page);
  await field(page, 'Load').fill('60');
  await field(page, 'Load step').fill('2.5');
  await page.locator('#fatigue-btn').click();
  await expect(field(page, 'Load')).toHaveValue('57.5');
  await expect(page.locator('.progression-log')).toContainText(/fatigue/i);
  await expect(page.locator('.progression-log')).toContainText(/brief 05/);
  await expect(page.locator('#progression-msg')).toContainText(/Fatigue ease applied/);
  const log = await page.locator('.progression-log').innerText();
  expect(log).not.toMatch(/deload/i);
});

test('two-session drop eases load only when performance dropped', async ({ page }) => {
  await generate(page);
  const sets = Number(await field(page, 'Sets').inputValue());
  const same = Array(sets).fill('8').join(', ');
  await openProgress(page);
  await field(page, 'Last reps').fill(same);
  await field(page, 'Previous reps').fill(same);
  await field(page, 'Load').fill('60');
  await field(page, 'Load step').fill('2.5');
  await field(page, 'Last load').fill('60');
  await field(page, 'Previous load').fill('60');
  await page.locator('#drop-btn').click();
  await expect(page.locator('#progression-msg')).toContainText(/No drop was entered/);
  await expect(field(page, 'Load')).toHaveValue('60');
  await expect(page.locator('.progression-log li')).toHaveCount(0);

  await field(page, 'Last reps').fill(Array(sets).fill('7').join(', '));
  await page.locator('#drop-btn').click();
  await expect(field(page, 'Load')).toHaveValue('57.5');
  await expect(page.locator('.progression-log')).toContainText(/two-session drop/i);
  await expect(page.getByRole('radio', { name: 'Normal week' })).toBeChecked();
});

test('two-session drop without previous reps changes nothing', async ({ page }) => {
  await generate(page);
  await page.locator('#drop-btn').click();
  await expect(page.locator('#progression-msg')).toContainText(/previous-session rep value/);
  await expect(page.locator('.progression-log li')).toHaveCount(0);
});

test('missed-week return keeps the routine and backs load off one step', async ({ page }) => {
  await generate(page);
  const name = await field(page, 'Exercise name').inputValue();
  const sets = await field(page, 'Sets').inputValue();
  await openProgress(page);
  await field(page, 'Load').fill('60');
  await field(page, 'Load step').fill('2.5');
  await page.locator('#missed-weeks').selectOption('2');
  await page.locator('#missed-week-btn').click();
  await expect(field(page, 'Exercise name')).toHaveValue(name);
  await expect(field(page, 'Sets')).toHaveValue(sets);
  await expect(field(page, 'Load')).toHaveValue('57.5');
  await expect(page.getByRole('radio', { name: 'Normal week' })).toBeChecked();
  await expect(page.locator('.progression-log')).toContainText(/brief 05/);
  await expect(page.locator('section[aria-labelledby="rest-heading"]')).toContainText(/brief 07/);
});

test('recovery week halves sets, keeps reps and RIR, and writes log rows', async ({ page }) => {
  await generate(page);
  const sets = Number(await field(page, 'Sets').inputValue());
  const repsTo = await field(page, 'Reps to').inputValue();
  const rir = await card(page).getByLabel('Effort, reps in reserve').inputValue();
  await page.locator('#recovery-btn').click();
  await expect(field(page, 'Sets')).toHaveValue(String(Math.max(1, Math.ceil(sets / 2))));
  await expect(field(page, 'Reps to')).toHaveValue(repsTo);
  await expect(card(page).getByLabel('Effort, reps in reserve')).toHaveValue(rir);
  await expect(page.getByRole('radio', { name: /Reduced week/ })).toBeChecked();
  await expect(page.locator('.progression-log')).toContainText(/Recovery week halves sets/);
});

test('export and import keep progression fields and the log', async ({ page, browser }, testInfo) => {
  await generate(page);
  await fillTopOfRange(page);
  await page.locator('#apply-progression-btn').click();
  await expect(field(page, 'Load')).toHaveValue('62.5');
  const stored = await saved(page);

  const downloading = page.waitForEvent('download');
  await page.locator('#export-btn').click();
  const download = await downloading;
  const file = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(file);

  const fresh = await browser.newContext();
  const page2 = await fresh.newPage();
  page2.on('dialog', dialog => dialog.accept());
  await page2.goto('/');
  await page2.locator('#import-file').setInputFiles(file);
  await expect(page2.getByLabel('Load', { exact: true }).first()).toHaveValue('62.5');
  await expect(page2.getByLabel('Last reps', { exact: true }).first()).toHaveValue(stored.sessions[0].exercises[0].lastReps.join(', '));
  await expect(page2.getByLabel('Next reps', { exact: true }).first()).not.toHaveValue('');
  await expect(page2.locator('.progression-log li')).toHaveCount(stored.progressionLog.length);
  await fresh.close();
});

test('old files without progression fields still import', async ({ page }) => {
  await importText(page, JSON.stringify(liveProgram()));
  await expect(page.locator('#import-msg')).toBeEmpty();
  await expect(page.locator('#set-name')).toHaveValue('From the live site');
  await expect(page.getByLabel('Exercise name').first()).toHaveValue('Barbell row');
  await expect(page.getByLabel('Load', { exact: true }).first()).toHaveValue('');
  await expect(page.getByLabel('Last reps', { exact: true }).first()).toHaveValue('');
  await expect(page.locator('.progression-log')).toContainText('No engine adjustments yet');
  await field(page, 'Sets').fill('5');
  await expect(page.getByRole('row', { name: /back/i }).getByRole('cell').first()).toHaveText('5');
});

test('progression fields keep labels, 24px targets and 4.5:1 label contrast at 1280 and 375', async ({ page }) => {
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 800 });
    await generate(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow, width + ' overflow').toBeFalsy();

    await openProgress(page);
    for (const label of PROGRESSION_LABELS) {
      const input = field(page, label);
      await expect(input).toBeVisible();
      const box = await input.boundingBox();
      expect(box, label + ' box at ' + width).toBeTruthy();
      expect(box.height, label + ' height at ' + width).toBeGreaterThanOrEqual(24);
      expect(box.width, label + ' width at ' + width).toBeGreaterThanOrEqual(24);
    }

    const metrics = await page.evaluate(labels => {
      const cardEl = document.querySelector('.ex');
      return labels.map(name => {
        const input = [...cardEl.querySelectorAll('input')].find(el => el.getAttribute('aria-label') === name);
        const lab = (input.id && cardEl.querySelector(`label[for="${input.id}"]`)) || input.closest('label');
        return {
          name,
          labelled: !!(lab || input.getAttribute('aria-label')),
          labelColor: getComputedStyle(lab).color,
          border: getComputedStyle(input).borderTopColor
        };
      });
    }, PROGRESSION_LABELS);
    for (const row of metrics) {
      expect(row.labelled, row.name).toBeTruthy();
      expect(contrastRatio(parseRgb(row.labelColor), [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(parseRgb(row.border), [255, 255, 255])).toBeGreaterThanOrEqual(3);
    }

    for (const sel of ['#apply-progression-btn', '#fatigue-btn', '#drop-btn', '#missed-week-btn']) {
      const box = await page.locator(sel).boundingBox();
      expect(box.height, sel + ' at ' + width).toBeGreaterThanOrEqual(24);
    }
    await expect(page.locator('label[for="missed-weeks"]')).toBeVisible();
  }
});

test('keyboard can fill last-session reps and apply progression', async ({ page }) => {
  await generate(page);
  await openProgress(page);
  await field(page, 'Last reps').focus();
  await expect(field(page, 'Last reps')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(field(page, 'Last RIR')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(field(page, 'Last load')).toBeFocused();

  const sets = Number(await field(page, 'Sets').inputValue());
  const repMax = await field(page, 'Reps to').inputValue();
  await field(page, 'Last reps').fill(Array(sets).fill(repMax).join(', '));
  await field(page, 'Last RIR').fill(await card(page).getByLabel('Effort, reps in reserve').inputValue());
  await field(page, 'Load').fill('60');
  await field(page, 'Load step').fill('2.5');
  await page.locator('#apply-progression-btn').focus();
  await expect(page.locator('#apply-progression-btn')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.progression-log li')).not.toHaveCount(0);
  await expect(field(page, 'Load')).toHaveValue('62.5');
});

test('apply progression with no program leaves the empty state in place', async ({ page }) => {
  await expect(page.locator('.empty-state')).toContainText('No program yet');
  await page.locator('#apply-progression-btn').click();
  await expect(page.locator('.empty-state')).toContainText('No program yet');
  await expect(page.getByLabel('Exercise name')).toHaveCount(0);
});
