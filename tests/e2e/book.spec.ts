import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function intoNook(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await page.getByRole('button', { name: /Skip/ }).click();
  await page.waitForURL('**/nook');
}

async function axe(page: Page) {
  const r = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'] })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
}

test('choose a book from the shelf, set up a character and preferences, and begin', async ({ page }) => {
  test.slow(); // long journey; CI renders WebGL in software and needs more than 30 s
  await intoNook(page);
  // The illustrated room: book links go straight to the book (the 3D pull-out is covered in shelf.spec).
  await page.getByRole('button', { name: 'Comfort' }).click();
  await page.getByRole('button', { name: 'Earlier painting' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('navigation', { name: 'Room' }).getByRole('button', { name: /Bookshelf/i }).click();
  await page.getByRole('button', { name: 'Science Fiction' }).click();
  await expect(page.getByRole('link', { name: /The Time Machine/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Dracula/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'All shelves' }).click();
  await page.getByRole('link', { name: /Dracula/ }).click();

  await expect(page).toHaveURL(/\/book\/dracula$/);
  await expect(page.getByRole('button', { name: 'Open the book' })).toBeFocused();
  await axe(page);
  await page.getByRole('button', { name: 'Open the book' }).click();

  await expect(page.getByRole('heading', { level: 2, name: 'Dracula' })).toBeFocused();
  await page.getByRole('button', { name: /Turn the page/ }).click();
  await expect(page.getByRole('heading', { name: 'The world' })).toBeFocused();
  await page.getByRole('button', { name: /Turn the page/ }).click();

  // Name is required before turning on
  await page.getByRole('button', { name: /Turn the page/ }).click();
  await expect(page.getByRole('alert')).toContainText('name');
  await page.getByLabel('Your character’s name').fill('Ada Vale');
  await page.getByRole('radio', { name: /Journalist/ }).check();
  await page.getByRole('radio', { name: /Whitby/ }).check();
  await axe(page);
  await page.getByRole('button', { name: /Turn the page/ }).click();

  await expect(page.getByRole('heading', { name: 'How you read' })).toBeVisible();
  await page.getByRole('radio', { name: /Adventure/ }).check();
  await page.getByRole('button', { name: /Turn the page/ }).click();
  await expect(page.getByText(/Ada Vale, journalist, whitby/i)).toBeVisible();
  await page.getByRole('button', { name: 'Begin Chapter One' }).click();
  await expect(page).toHaveURL(/\/read\/s-/);
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await page.getByRole('button', { name: /^You(r character)?$/ }).click();
  await expect(page.getByRole('region', { name: 'Your character' })).toContainText('Ada Vale');

  // Setup is remembered for this book
  await page.goto('/book/dracula');
  await page.getByRole('button', { name: 'Open the book' }).click();
  await page.getByRole('button', { name: /Turn the page/ }).click();
  await page.getByRole('button', { name: /Turn the page/ }).click();
  await expect(page.getByLabel('Your character’s name')).toHaveValue('Ada Vale');
});

test('express setup jumps to the prologue with suggested choices', async ({ page }) => {
  await intoNook(page);
  await page.goto('/book/frankenstein');
  await page.getByRole('button', { name: /Express setup/ }).click();
  await expect(page.getByRole('heading', { name: 'Prologue' })).toBeVisible();
  await page.getByRole('button', { name: /Previous page/ }).click();
  await expect(page.getByRole('heading', { name: 'How you read' })).toBeFocused();
});

test('an unknown book returns to the nook', async ({ page }) => {
  await intoNook(page);
  await page.goto('/book/not-a-book');
  await expect(page).toHaveURL(/\/nook$/);
});
