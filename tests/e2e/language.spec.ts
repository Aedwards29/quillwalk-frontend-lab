import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

test.slow();

const messages = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(process.cwd(), 'src/i18n/locales', `${code}.json`), 'utf8'));

async function seriousIssues(page: import('@playwright/test').Page) {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity));
  const results = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'] }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  return results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.length}`);
}

test('the reader picks a language and the whole site follows, and remembers it', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const picker = page.getByRole('combobox', { name: /Language/ });

  await picker.selectOption('fr');
  const fr = messages('fr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(fr['Living novels you live.']!.replace(/\.$/, ''));
  await expect(page.getByRole('button', { name: fr['Enter as a guest']! })).toBeVisible();

  // Remembered on this device.
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

  // Urdu reads right to left.
  await page.getByRole('combobox', { name: /Language/ }).selectOption('ur');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('button', { name: messages('ur')['Enter as a guest']! })).toBeVisible();
  expect(await seriousIssues(page)).toEqual([]);

  await page.getByRole('combobox', { name: /Language/ }).selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
});

test('switching language mid-story re-tells the book in the new language, at the same place', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await page.getByRole('button', { name: /Skip/ }).click();
  await page.waitForURL('**/nook');
  await page.goto('/book/dracula');
  await page.getByRole('button', { name: /ready-made character/ }).click();
  await page.getByRole('button', { name: /Previous page/ }).click();
  await page.getByRole('button', { name: /Previous page/ }).click();
  await page.getByLabel('Your character’s name').fill('Ada Vale');
  await page.getByRole('button', { name: /Turn the page/ }).click();
  await page.getByRole('button', { name: /Turn the page/ }).click();
  await page.getByRole('button', { name: 'Begin Chapter One' }).click();
  await page.waitForURL(/\/read\//);
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  const english = 'Your name is on it.';
  await expect(page.getByText(english, { exact: false }).first()).toBeAttached({ timeout: 15_000 });

  // The comfort settings hold the same picker; here the stored choice is changed and the page reloaded,
  // which takes the same route as a live switch (the reader re-fetches history in the new language).
  await page.evaluate(() => localStorage.setItem('qwlab.language', JSON.stringify({ state: { locale: 'es' }, version: 1 })));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  const es = messages('es')['Your name is on it. Beneath your name, in smaller letters, are the words: before the clock strikes.']!;
  await expect(page.getByText(es.slice(0, 20), { exact: false }).first()).toBeAttached({ timeout: 15_000 });
  await expect(page.getByText(english, { exact: false })).toHaveCount(0);
});
