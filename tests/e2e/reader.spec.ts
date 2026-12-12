import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function startStory(page: Page, { debug = false } = {}) {
  // The simulated lost connection is a prototype tool, only shown with debug tools on.
  if (debug) await page.addInitScript(() => localStorage.setItem('qwlab.debug', '1'));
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
}

/** Turns forward until the last spread is showing. */
async function toLastPage(page: Page) {
  const next = page.getByRole('button', { name: /Next page|More on the next page/ });
  const status = page.locator('.qw-reader__status');
  await expect(status).not.toHaveText(/ink is still drying/, { timeout: 10000 });
  // Choices are only laid out once the passage has finished streaming and the pages are rebuilt.
  await expect(page.locator('[data-choice-id]').first()).toBeAttached({ timeout: 10000 });
  await page.waitForTimeout(400);
  for (let i = 0; i < 12 && await next.isEnabled(); i++) {
    const before = await status.textContent();
    await next.click();
    await expect(status).not.toHaveText(before ?? '', { timeout: 8000 });
  }
}
async function toFirstPage(page: Page) {
  const prev = page.getByRole('button', { name: /Previous page/ });
  const status = page.locator('.qw-reader__status');
  for (let i = 0; i < 12 && await prev.isEnabled(); i++) {
    const before = await status.textContent();
    await prev.click();
    await expect(status).not.toHaveText(before ?? '', { timeout: 8000 });
  }
}

test('reads chapter one in the book: pages, choices at the foot, own action, retry, resume', async ({ page }) => {
  test.slow(); // long journey; CI renders WebGL in software and needs more than 30 s
  await startStory(page, { debug: true });
  await expect(page.getByRole('group', { name: /^Page 1 of \d+$/ })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(/Ada Vale, physician by trade/)).toBeVisible();
  await toLastPage(page);
  await expect(page.getByRole('heading', { name: 'What do you do?' })).toBeVisible();
  const axe = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'] })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).exclude('.qw-reader__measure').analyze();
  expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

  // A choice writes the next passage and the book turns to it
  await page.getByRole('button', { name: 'Ask the room who left it.' }).click();
  await expect(page.getByText('Ask the room who left it.')).toBeVisible({ timeout: 10000 });
  await toLastPage(page);
  await expect(page.getByRole('heading', { name: 'What do you do?' })).toBeVisible();

  // Simulated failure, then retry
  await page.getByLabel(/simulate a lost connection/).check();
  await page.getByLabel('Or write your own action').fill('I follow the clerk outside');
  await page.getByRole('button', { name: 'Write it' }).click();
  await expect(page.getByRole('alert')).toContainText('ink ran dry');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('I follow the clerk outside')).toBeVisible({ timeout: 10000 });

  // Turning back shows earlier pages; the arrow keys turn too
  const status = page.locator('.qw-reader__status');
  const before = await status.textContent();
  await page.keyboard.press('ArrowLeft');
  await expect(status).not.toHaveText(before ?? '', { timeout: 8000 });
  await toFirstPage(page);
  await expect(status).toHaveText(/^Pages? 1\b/);

  // Leave and resume from the desk
  await page.getByRole('link', { name: /Return to the nook/ }).click();
  // Coming back from a book opens the shelf at that book; on a narrow phone it covers the Room menu,
  // so put it away first, as a reader would.
  await expect(page.locator('section[data-panel="bookshelf"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('section[data-panel="bookshelf"]')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Room' }).getByRole('button', { name: 'Desk' }).click();
  await page.getByRole('link', { name: 'Continue reading' }).click();
  await expect(page.getByRole('group', { name: /^Page 1 of/ })).toBeVisible({ timeout: 10000 });
  await toLastPage(page);
  await expect(page.locator('[data-block]', { hasText: 'I follow the clerk outside' })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'What do you do?' })).toBeVisible();
});

test('text size is remembered and never clips the text; Escape closes the character card, not the book', async ({ page }) => {
  await startStory(page);
  await page.getByRole('button', { name: /larger text/ }).click();
  await page.getByRole('button', { name: /larger text/ }).click();
  await page.reload();
  expect(Number(await page.evaluate(() => localStorage.getItem('qwlab.reader.fontScale')))).toBeGreaterThan(1);
  // The book reopens where the reader left off (the latest spread), at the larger size.
  await expect(page.getByRole('group', { name: /^Page \d+ of \d+$/ }).first()).toBeVisible({ timeout: 10000 });
  // No page on show hides text below its foot, once the pages have been re-poured at the larger size.
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.qw-reader__book .qw-leaf__content')]
    .filter((c) => c.clientHeight > 0).map((c) => c.scrollHeight - c.clientHeight).filter((d) => d > 1)), { timeout: 5000 }).toEqual([]);
  await page.getByRole('button', { name: /character|^You$/ }).click();
  const card = page.getByRole('region', { name: 'Your character' });
  await expect(card).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/read\//);
});

test('a new story opens with a chapter introduction that can be skipped and is shown only once', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await page.getByRole('button', { name: /Skip/ }).click();
  await page.waitForURL('**/nook');
  await page.goto('/book/dracula');
  await page.getByRole('button', { name: /ready-made character/ }).click();
  await page.getByRole('button', { name: 'Begin Chapter One' }).click();
  const intro = page.getByRole('region', { name: 'Chapter introduction' });
  await expect(intro).toBeVisible();
  // The title is announced as a word, not letter by letter.
  await expect(intro.getByRole('heading', { level: 2, name: 'Dracula' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip introduction' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(intro).toHaveCount(0);
  await expect(page).toHaveURL(/\/read\//);   // Escape skipped the intro, it did not leave the book
  await page.reload();
  await expect(page.locator('.qw-reader__status')).toBeVisible();
  await expect(intro).toHaveCount(0);
});

test('on a phone, the page before the choices is not left half empty', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startStory(page);
  await expect(page.locator('[data-choice-id]').first()).toBeAttached({ timeout: 10000 });
  await page.waitForTimeout(400);
  await toFirstPage(page);
  const status = await page.locator('.qw-reader__status').textContent();
  test.skip(/of 1$/.test(status ?? ''), 'the chapter fits on one page');
  // The first page's prose fills at least 60% of the page body.
  const fill = await page.evaluate(() => {
    const body = [...document.querySelectorAll<HTMLElement>('.qw-reader__book .qw-leaf__content')].find((e) => e.clientHeight > 0);
    if (!body) return 0;
    const top = body.getBoundingClientRect().top;
    const last = body.lastElementChild?.getBoundingClientRect();
    return last ? (last.bottom - top) / body.clientHeight : 0;
  });
  expect(fill).toBeGreaterThanOrEqual(0.6);
});
