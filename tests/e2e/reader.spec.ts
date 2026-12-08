import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function startStory(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await page.getByRole('button', { name: /Skip/ }).click();
  await page.waitForURL('**/nook');
  await page.goto('/book/dracula');
  await page.getByRole('button', { name: /Express setup/ }).click();
  await page.getByRole('button', { name: /Previous page/ }).click();
  await page.getByRole('button', { name: /Previous page/ }).click();
  await page.getByLabel('Your character’s name').fill('Ada Vale');
  await page.getByRole('button', { name: /Turn the page/ }).click();
  await page.getByRole('button', { name: /Turn the page/ }).click();
  await page.getByRole('button', { name: 'Begin Chapter One' }).click();
  await page.waitForURL(/\/read\//);
}

test('reads chapter one: streaming, choices, custom action, retry, page turns and resume', async ({ page }) => {
  await startStory(page);
  await expect(page.getByRole('heading', { name: 'What do you do?' })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(/Ada Vale, physician by trade/)).toBeVisible();
  const axe = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'] })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

  // Choice -> new page streams in
  await page.getByRole('button', { name: 'Ask the room who left it.' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'ink is still drying' })).toBeVisible();
  await expect(page.getByText('Ask the room who left it.')).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole('heading', { name: 'What do you do?' })).toBeVisible();

  // Simulated failure, then retry
  await page.getByLabel(/simulate a lost connection/).check();
  await page.getByLabel('Or write your own action').fill('I follow the clerk outside');
  await page.getByRole('button', { name: 'Write it' }).click();
  await expect(page.getByRole('alert')).toContainText('ink ran dry');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('I follow the clerk outside')).toBeVisible({ timeout: 10000 });

  // Page back through history
  await page.getByRole('button', { name: /Previous page/ }).click();
  await expect(page.getByText('Ask the room who left it.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'What do you do?' })).toHaveCount(0);

  // Resume from the desk after leaving
  await page.getByRole('link', { name: /Back to the nook/ }).click();
  await page.getByRole('navigation', { name: 'Room' }).getByRole('button', { name: 'Desk' }).click();
  await page.getByRole('link', { name: 'Continue reading' }).click();
  await expect(page.getByText('Ask the room who left it.')).toBeVisible();
  await page.getByRole('button', { name: /Next page/ }).click();
  await expect(page.getByText('I follow the clerk outside')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'What do you do?' })).toBeVisible();
});

test('text size can be changed and is remembered', async ({ page }) => {
  await startStory(page);
  await page.getByRole('button', { name: /larger text/ }).click();
  await page.reload();
  const scale = await page.evaluate(() => localStorage.getItem('qwlab.reader.fontScale'));
  expect(Number(scale)).toBeGreaterThan(1);
});
