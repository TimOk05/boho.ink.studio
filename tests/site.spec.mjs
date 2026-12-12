import { expect, test } from '@playwright/test';
import axe from 'axe-core';

const url = '/boho.ink.studio/';

for (const [width, height] of [[390, 844], [768, 1024], [1440, 1000]]) {
  test(`layout, assets and accessibility at ${width}px`, async ({ page }) => {
    const errors = [];
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.url());
    });
    page.on('requestfailed', request => errors.push(request.url()));

    await page.setViewportSize({ width, height });
    await page.goto(url);
    const layout = await page.evaluate(async () => {
      await document.fonts.ready;
      for (const img of document.images) img.loading = 'eager';
      await Promise.all([...document.images].map(img => img.decode()));
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        loadedImages: [...document.images].filter(img => img.naturalWidth > 0).length,
        font: [...document.fonts].some(font => font.family === 'Instrument' && font.status === 'loaded')
      };
    });
    expect(layout).toEqual({ overflow: false, loadedImages: 4, font: true });
    if (width === 390) await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
    else await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await page.addScriptTag({ content: axe.source });
    const violations = await page.evaluate(() => window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })
      .then(result => result.violations.map(violation => ({ id: violation.id, nodes: violation.nodes.map(node => node.target) }))));
    expect(violations).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('mobile menu returns focus on Escape and moves focus to its destination on selection', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  const menu = page.getByRole('button', { name: 'Menu' });
  const nav = page.getByRole('navigation');
  await expect(nav).toBeHidden();
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'Tattoo styles' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.click();
  await nav.getByRole('link', { name: 'Placement' }).click();
  await expect(page).toHaveURL(/#placement$/);
  await expect(page.locator('#placement')).toBeFocused();
  await expect(nav).toBeHidden();
});

test('guide selection carries placement into an editable enquiry draft', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('radio', { name: 'Forearm' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Upper arm' })).toBeChecked();
  await expect(page.locator('.placement-map')).toHaveAttribute('data-placement', 'arm');
  await expect(page.getByText('A rounded bouquet', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: 'Use this placement in my notes' }).click();
  const placement = page.getByLabel('Placement', { exact: true });
  await expect(placement).toBeFocused();
  await expect(placement).toHaveValue('Upper arm');
  await placement.fill('Inner forearm');
  await expect(placement).toHaveValue('Inner forearm');
});

test('validation preserves notes and copy and edit stay in the browser', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const outgoing = [];
  page.on('request', request => {
    if (request.method() !== 'GET' || !request.url().startsWith('http://127.0.0.1:4193/')) outgoing.push(request.url());
  });
  await page.goto(url);
  const motif = page.getByLabel('Motif or reference');
  await motif.fill('Daisy and a lavender sprig');
  await page.getByRole('button', { name: 'Preview my notes' }).click();
  await expect(page.getByLabel('Rough size')).toBeFocused();
  await expect(page.getByText('Enter a rough size or write “Unsure”.')).toBeVisible();
  await expect(motif).toHaveValue('Daisy and a lavender sprig');
  await page.getByLabel('Rough size').fill('6 cm');
  await page.getByLabel('Placement', { exact: true }).fill('Forearm');
  await page.getByRole('button', { name: 'Preview my notes' }).click();
  await expect(page.getByRole('heading', { name: 'Your enquiry notes' })).toBeFocused();
  await expect(page.getByText('Nothing has been sent.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Copy notes' }).click();
  await expect(page.getByRole('status')).toHaveText('Notes copied. Nothing has been sent.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Rough size: 6 cm');
  await expect(page.getByRole('link', { name: 'Continue on Get Ink' })).toHaveAttribute('href', 'https://www.getink.app/artists/bohoink');
  await page.getByRole('button', { name: 'Edit notes' }).click();
  await expect(motif).toBeFocused();
  await expect(motif).toHaveValue('Daisy and a lavender sprig');
  expect(outgoing).toEqual([]);
});

test('clipboard denial keeps the draft selectable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('Denied')) }
    });
  });
  await page.goto(url);
  await page.getByLabel('Motif or reference').fill('Daisy');
  await page.getByLabel('Rough size').fill('Unsure');
  await page.getByLabel('Placement', { exact: true }).fill('Unsure');
  await page.getByRole('button', { name: 'Preview my notes' }).click();
  await page.getByRole('button', { name: 'Copy notes' }).click();
  await expect(page.getByRole('status')).toHaveText(/Copy the selected notes manually/);
  const draft = page.getByLabel('Your text to copy');
  await expect(draft).toBeFocused();
  expect(await draft.evaluate(input => input.selectionEnd)).toBeGreaterThan(50);
});

test('drawing replays and honours changes to reduced motion', async ({ page }) => {
  await page.goto(url);
  const replay = page.getByRole('button', { name: 'Replay drawing' });
  const path = page.locator('.drawing-stem').first();
  await replay.click();
  await expect.poll(() => path.evaluate(el => el.getAnimations().length)).toBe(1);
  await expect.poll(() => path.evaluate(el => getComputedStyle(el).strokeDashoffset)).toBe('0px');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(replay).toBeHidden();
  await expect.poll(() => path.evaluate(el => el.getAnimations().length)).toBe(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(replay).toBeVisible();
});

test('static page retains navigation, gallery links and the Get Ink link without scripts', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4193' + url);
    await expect(page.getByRole('navigation')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preview my notes' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'Open Get Ink' })).toBeVisible();
    await expect(page.locator('.style a[target="_blank"]')).toHaveCount(3);
  } finally {
    await context.close();
  }
});
