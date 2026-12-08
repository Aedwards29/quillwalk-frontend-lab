import { test, expect, type Page } from '@playwright/test';

// Touch devices start in the illustrated room; these tests are about the 3D room unless they say otherwise.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('qwlab.environment')) localStorage.setItem('qwlab.environment', JSON.stringify({ state: { room: '3d' }, version: 3 }));
  });
});

async function intoNook(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await page.getByRole('button', { name: /Skip/ }).click();
  await page.waitForURL('**/nook');
  await expect(page.locator('canvas')).toHaveCount(1);
}

test.slow();

test('a genre book is pulled from the 3D shelf, inspected, put back and opened into the book view', async ({ page }) => {
  await intoNook(page);
  await page.getByRole('navigation', { name: 'Room' }).getByRole('button', { name: 'Bookshelf' }).click();
  // Until the 3D shelf has loaded, book links simply navigate; wait for it so the pull-out is tested.
  await expect(page.locator('[data-shelf="3d"]')).toBeAttached({ timeout: 20000 });
  await page.locator('[data-work-id="dracula"]').click();

  // Cover inspection replaces the panel; focus lands on "Open the book" once the book is in hand.
  const open = page.getByRole('button', { name: 'Open the book' });
  await expect(page.getByRole('heading', { level: 2, name: 'Dracula' })).toBeVisible();
  await expect(open).toBeFocused({ timeout: 15000 });

  // Put it back: focus returns to the same book in the panel.
  await page.getByRole('button', { name: 'Put it back' }).click();
  await expect(page.locator('[data-work-id="dracula"]')).toBeFocused({ timeout: 15000 });

  // Escape also puts the book back.
  await page.locator('[data-work-id="dracula"]').click();
  await expect(open).toBeFocused({ timeout: 15000 });
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-work-id="dracula"]')).toBeFocused({ timeout: 15000 });

  // Open: the cover swings, the page morphs into the book view, which starts at the first page.
  await page.locator('[data-work-id="dracula"]').click();
  await expect(open).toBeFocused({ timeout: 15000 });
  await open.click();
  await expect(page).toHaveURL(/\/book\/dracula$/, { timeout: 15000 });
  await expect(page.getByRole('button', { name: /Turn the page/ })).toBeVisible();

  // Back to the shelf: the room reopens at the bookshelf with focus on the book.
  await page.getByRole('link', { name: /Back to the shelf/ }).click();
  await expect(page).toHaveURL(/\/nook$/);
  await expect(page.locator('[data-work-id="dracula"]')).toBeFocused({ timeout: 15000 });
});

test('"Go straight to my books" opens the shelf with focus on the first book; "Return to my chair" closes it', async ({ page }) => {
  await intoNook(page);
  const skip = page.getByRole('link', { name: 'Go straight to my books' });
  await skip.focus();
  await expect(skip).toBeVisible();
  await skip.press('Enter');
  await expect(page.locator('[data-work-id]').first()).toBeFocused({ timeout: 15000 });
  await page.getByRole('button', { name: 'Return to my chair' }).click();
  await expect(page.getByRole('region', { name: 'The bookshelf' })).toHaveCount(0);
});
