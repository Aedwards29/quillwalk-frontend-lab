import { test, expect, type Page } from '@playwright/test';

async function enterNook(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await page.getByRole('button', { name: /Skip/ }).click();
  await page.waitForURL('**/nook');
}
const roomMenu = (page: Page) => page.getByRole('navigation', { name: 'Room' });

test('touch devices start in the illustrated room', async ({ page }, info) => {
  test.skip(!info.project.name.startsWith('phone'), 'Only phones start in the illustrated room.');
  await enterNook(page);
  await expect(page.locator('canvas[data-painted-nook]')).toHaveCount(1);
  await expect(page.locator('canvas[data-engine]')).toHaveCount(0);
});

test.describe('in the illustrated room', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('qwlab.environment')) localStorage.setItem('qwlab.environment', JSON.stringify({ state: { room: 'illustrated' }, version: 2 }));
    });
  });

  test('the journal on the desk keeps saved stories, finished playthroughs and moments that mattered', async ({ page }) => {
    await enterNook(page);
    await roomMenu(page).getByRole('button', { name: 'Desk' }).click();
    await page.getByRole('button', { name: 'Open my journal' }).click();
    const journal = page.getByRole('region', { name: 'Your journal' });
    await expect(journal).toBeVisible();
    for (const h of ['Saved stories', 'Finished playthroughs', 'Moments that mattered']) await expect(journal.getByRole('heading', { name: h })).toBeVisible();
    await expect(journal.getByText(/Examples until your own endings/)).toBeVisible();
    await journal.getByRole('button', { name: 'Return to my chair' }).click();
    await expect(page.getByRole('region')).toHaveCount(0);
  });

  test('the fire colour is chosen at the mantelpiece and remembered', async ({ page }) => {
    await enterNook(page);
    await roomMenu(page).getByRole('button', { name: 'Mantelpiece' }).click();
    await page.getByRole('button', { name: 'Blue', exact: true }).click();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('qwlab.environment')!).state.fireColour)).toBe('blue');
  });
});
