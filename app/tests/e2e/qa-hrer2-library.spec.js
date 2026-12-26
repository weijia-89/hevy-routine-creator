'use strict';

const { test, expect } = require('playwright/test');

const LIABILITY = 'Persistent or worsening symptoms route to a qualified professional; the engine never assesses injuries.';
const BANNED = /corrective|rehab|rehabilitation|therapeutic|therapy|diagnose|diagnosis|McKenzie|directional preference|fixes back pain|fixes shoulder pain|back-safe|injury prevention/i;
const MANUAL = ['Front plank', 'Side plank', 'Bird dog', 'Pallof press', 'Band pull-apart', 'Band external rotation', 'Side-lying dumbbell external rotation', 'Prone Y-T-W', 'Wall slide', 'Push-up plus', 'Good morning', 'Nordic curl'];
const NEW_NAMES = ['Band row', 'Seated cable row', 'Pull-up', 'Inverted row', 'Back extension', ...MANUAL];

const generate = page => page.locator('#generate-btn').click();
const exerciseNames = page => page.getByLabel('Exercise name').evaluateAll(els => els.map(e => e.value));
const uncheckEquipment = async (page, names) => {
  const equipment = page.getByRole('group', { name: 'Equipment' });
  for (const name of names) await equipment.getByRole('checkbox', { name }).uncheck();
};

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

test.beforeEach(async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('empty state names Generate starter program and notes wait for a program', async ({ page }) => {
  await expect(page.locator('.empty-state')).toContainText('No program yet');
  await expect(page.locator('.empty-state')).toContainText('Generate starter program');
  await expect(page.locator('#notes-box')).toContainText('Notes appear once a program exists.');
});

test('keyboard Enter on Generate builds the default program', async ({ page }) => {
  await page.locator('#set-name').focus();
  let reached = false;
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement && document.activeElement.id === 'generate-btn')) {
      reached = true;
      break;
    }
  }
  expect(reached).toBeTruthy();
  const focus = await page.locator('#generate-btn').evaluate(el => {
    const cs = getComputedStyle(el);
    return { visible: el.matches(':focus-visible'), style: cs.outlineStyle, width: cs.outlineWidth };
  });
  expect(focus.visible).toBeTruthy();
  expect(focus.style).toBe('solid');
  expect(parseFloat(focus.width)).toBeGreaterThanOrEqual(2);
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Session name')).toHaveCount(3);
});

test('default generate omits the twelve manual accessories and excluded names', async ({ page }) => {
  await generate(page);
  const names = await exerciseNames(page);
  for (const name of MANUAL) expect(names).not.toContain(name);
  expect(names.join('\n')).not.toMatch(/Walking|Yoga|Pilates|Cat-camel|McKenzie|trap bar|kettlebell/i);
});

test('band-only generate uses Band row and never a barbell name', async ({ page }) => {
  await uncheckEquipment(page, ['Barbell', 'Dumbbells', 'Bench', 'Gym machines and cables']);
  await page.getByRole('checkbox', { name: 'Bands' }).check();
  await generate(page);
  await expect(page.locator('#generate-msg')).toBeEmpty();
  const names = await exerciseNames(page);
  expect(names).toContain('Band row');
  expect(names.filter(name => /barbell/i.test(name))).toEqual([]);
  expect(names).not.toContain('Side-lying dumbbell external rotation');
});

test('bodyweight-only generate stays on bodyweight names and covers pull and hinge', async ({ page }) => {
  await uncheckEquipment(page, ['Barbell', 'Dumbbells', 'Bands', 'Bench', 'Gym machines and cables']);
  await generate(page);
  await expect(page.locator('#generate-msg')).toBeEmpty();
  const names = await exerciseNames(page);
  expect(names.some(name => /pull-up|inverted row/i.test(name))).toBeTruthy();
  expect(names.some(name => /back extension|nordic curl/i.test(name))).toBeTruthy();
  expect(names.filter(name => /barbell|dumbbell|cable|machine/i.test(name))).toEqual([]);
});

test('avoiding Pallof, Y-T-W and band row keeps those names out and lists the exclusions', async ({ page }) => {
  await page.locator('#set-avoid').fill('Pallof, Y-T-W, band row');
  await generate(page);
  const names = await exerciseNames(page);
  expect(names).not.toContain('Pallof press');
  expect(names).not.toContain('Prone Y-T-W');
  expect(names).not.toContain('Band row');
  await expect(page.locator('#notes-box')).toContainText(/Pallof/);
  await expect(page.locator('#notes-box')).toContainText(/Y-T-W/);
  await expect(page.locator('#notes-box')).toContainText(/band row/i);
});

test('avoiding pull names the blocked pattern and keeps the empty editor', async ({ page }) => {
  await page.locator('#set-avoid').fill('pull');
  await generate(page);
  await expect(page.locator('#generate-msg')).toContainText(/pull/i);
  await expect(page.getByLabel('Exercise name')).toHaveCount(0);
  await expect(page.locator('.empty-state')).toContainText('No program yet');
});

test('Add exercise lists every new library name and can add Pallof and Band pull-apart', async ({ page }) => {
  await generate(page);
  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  const select = session.locator('.add-ex-form select').first();
  const options = await select.locator('option').evaluateAll(els => els.map(e => e.textContent));
  for (const name of NEW_NAMES) expect(options).toContain(name);

  await session.getByRole('button', { name: 'Add to session' }).click();
  await expect(session.locator('.add-ex-form [role=status]')).toHaveText('Choose an exercise first.');

  await select.selectOption('pallof');
  await session.getByRole('button', { name: 'Add to session' }).click();
  expect(await exerciseNames(page)).toContain('Pallof press');
  await expect(page.locator('.why')).toContainText(/core/i);
  await expect(page.locator('.why')).not.toContainText(/T1-verified|T2-verified|inferred:|speculative:/);

  await session.getByText('Add exercise').click();
  await session.locator('.add-ex-form select').first().selectOption('pullapart');
  await session.getByRole('button', { name: 'Add to session' }).click();
  expect(await exerciseNames(page)).toContain('Band pull-apart');
  await expect(page.locator('.why')).toContainText(/shoulder/i);
  await expect(page.locator('.why')).toContainText(/optional accessor/i);
});

test('custom exercise fields stay hidden until Custom exercise is chosen', async ({ page }) => {
  await generate(page);
  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  const custom = session.locator('.custom-ex');
  await expect(custom).toBeHidden();
  await session.locator('.add-ex-form select').first().selectOption('plank');
  await expect(custom).toBeHidden();
  await session.locator('.add-ex-form select').first().selectOption('custom');
  await expect(custom).toBeVisible();
  await expect(custom.getByLabel('Name')).toBeVisible();
});

test('export and import keep accessories added from the library', async ({ page, browser }, testInfo) => {
  await generate(page);
  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  await session.locator('.add-ex-form select').first().selectOption('plank');
  await session.getByRole('button', { name: 'Add to session' }).click();
  await session.getByText('Add exercise').click();
  await session.locator('.add-ex-form select').first().selectOption('proneytw');
  await session.getByRole('button', { name: 'Add to session' }).click();

  const downloading = page.waitForEvent('download');
  await page.locator('#export-btn').click();
  const download = await downloading;
  const file = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(file);

  const fresh = await browser.newContext();
  const page2 = await fresh.newPage();
  await page2.goto('/');
  await page2.locator('#import-file').setInputFiles(file);
  await expect(page2.getByLabel('Session name')).not.toHaveCount(0);
  const names = await exerciseNames(page2);
  expect(names).toContain('Front plank');
  expect(names).toContain('Prone Y-T-W');
  await fresh.close();
});

test('move buttons still reorder after a library accessory is added', async ({ page }) => {
  await generate(page);
  const session = page.locator('.session').first();
  await session.getByText('Add exercise').click();
  await session.locator('.add-ex-form select').first().selectOption('wallslide');
  await session.getByRole('button', { name: 'Add to session' }).click();
  const before = await session.getByLabel('Exercise name').evaluateAll(els => els.map(e => e.value));
  expect(before).toContain('Wall slide');
  await session.getByRole('button', { name: 'Move exercise down' }).first().click();
  const after = await session.getByLabel('Exercise name').evaluateAll(els => els.map(e => e.value));
  expect(after[1]).toBe(before[0]);
});

test('generated copy stays off the full banned-label list and keeps why-block notes', async ({ page }) => {
  await generate(page);
  const body = await page.locator('body').innerText();
  expect(body).not.toMatch(BANNED);
  const why = page.locator('.why');
  await expect(why).toContainText(/volume/i);
  await expect(why).toContainText(/RIR/);
  await expect(why).toContainText(/frequency/i);
  await expect(why).toContainText(/superset/i);
  await expect(why).toContainText(/progression/i);
  await expect(why).toContainText(/rest/i);
  await expect(why).not.toContainText(/T1-verified|T2-verified|inferred:|speculative:/);
  await expect(why).not.toContainText(/walking|yoga|Pilates|directional mobility|RR 4\.76/i);
  await expect(why).not.toContainText(/prevents back pain|best exercise for back/i);
  await expect(page.getByRole('group', { name: 'Avoid' })).toContainText(LIABILITY);
  await expect(page.locator('.site-footer')).toContainText(LIABILITY);
});

test('settings controls keep visible labels', async ({ page }) => {
  const unlabeled = await page.evaluate(() => {
    const bad = [];
    document.querySelectorAll('input, select, textarea').forEach(el => {
      if (el.type === 'hidden' || el.hidden) return;
      const labelled = (el.id && document.querySelector('label[for="' + el.id + '"]'))
        || el.closest('label')
        || el.getAttribute('aria-label')
        || el.getAttribute('aria-labelledby');
      if (!labelled) bad.push(el.id || el.name || el.tagName);
    });
    return bad;
  });
  expect(unlabeled).toEqual([]);
});

test('hint, footer, error and primary button text meet 4.5:1 contrast', async ({ page }) => {
  const rows = await page.evaluate(() => {
    const pick = sel => {
      const el = document.querySelector(sel);
      const cs = getComputedStyle(el);
      return { sel, color: cs.color, bg: cs.backgroundColor };
    };
    return [pick('.field-hint'), pick('.site-footer'), pick('.error-text'), pick('.btn-primary')];
  });
  await generate(page);
  const why = await page.locator('.why li').first().evaluate(el => getComputedStyle(el).color);
  expect(contrastRatio(parseRgb(rows[0].color), [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(parseRgb(rows[1].color), [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(parseRgb(rows[2].color), [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(parseRgb(rows[3].color), parseRgb(rows[3].bg))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(parseRgb(why), [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
});

test('a 375px viewport has no horizontal overflow after generate @critical', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await generate(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBeFalsy();
  await expect(page.getByRole('group', { name: 'Avoid' })).toContainText(LIABILITY);
  await page.locator('.session').first().getByText('Add exercise').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.session').first().locator('.add-ex-form select').first()).toBeVisible();
});
