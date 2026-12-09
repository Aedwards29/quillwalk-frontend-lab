import { test, expect, type Page } from '@playwright/test';

async function enterNook(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await page.getByRole('button', { name: /Skip/ }).click();
  await page.waitForURL('**/nook');
}
const roomMenu = (page: Page) => page.getByRole('navigation', { name: 'Room' });

test('everyone sits in the one room, and an old saved room choice is forgotten', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('qwlab.environment')) localStorage.setItem('qwlab.environment', JSON.stringify({ state: { room: 'illustrated', detail: 'low' }, version: 3 }));
  });
  await enterNook(page);
  await expect(page.locator('[data-layered-nook]')).toHaveCount(1);
  const env = await page.evaluate(() => JSON.parse(localStorage.getItem('qwlab.environment') ?? '{}'));
  expect(env.version).toBe(4);
  expect(env.state.room).toBeUndefined();
});

test.describe('the journal', () => {

  test('the journal on the desk keeps saved stories, finished playthroughs and moments that mattered', async ({ page }) => {
    await enterNook(page);
    await roomMenu(page).getByRole('button', { name: 'Desk' }).click();
    await page.getByRole('button', { name: 'Open my journal' }).click();
    // It opens as a real book first: asleep, then opened, then turned, then read as a list.
    const book = page.getByRole('dialog', { name: 'Your journal book' });
    await expect(book).toBeVisible();
    await book.getByRole('button', { name: 'Open the journal', exact: true }).click();
    await expect(book.getByRole('button', { name: 'Next page' })).toBeEnabled({ timeout: 15000 });
    await book.getByRole('button', { name: 'Next page' }).click();
    await expect(book.getByText('Showing: Saved stories and finished playthroughs.')).toBeAttached({ timeout: 15000 });
    await book.getByRole('button', { name: 'Read as a list' }).click();
    await expect(book).toHaveCount(0);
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

  test('the look-around hint fades once you have looked around', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('phone') || info.project.name.startsWith('tablet'), 'Keyboard check.');
    await enterNook(page);
    await expect(page.locator('[data-layered-nook][data-ready="true"]')).toHaveCount(1, { timeout: 30000 });
    const hint = page.getByText(/scroll to lean in/);
    await expect(hint).toHaveCSS('opacity', '1');
    await page.keyboard.press('ArrowLeft');
    await expect(hint).toHaveCSS('opacity', '0');
  });
});
