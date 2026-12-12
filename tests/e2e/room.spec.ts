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
  // Diagnostic for CI logs: software renderers should get the on-demand (low-power) room.
  console.log(`[room] low-power drawing: ${await page.locator('[data-layered-nook]').getAttribute('data-low-power') ?? 'off'}`);
  const env = await page.evaluate(() => JSON.parse(localStorage.getItem('qwlab.environment') ?? '{}'));
  expect(env.version).toBe(5);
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

  test('the fire can be put out and lit again', async ({ page }) => {
    await enterNook(page);
    await roomMenu(page).getByRole('button', { name: 'Mantelpiece' }).click();
    await page.getByRole('button', { name: 'Put the fire out' }).click();
    await expect(page.getByText('The fire is out; the embers still glow.')).toBeVisible();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('qwlab.environment')!).state.fireOn)).toBe(false);
    // Choosing a flame colour lights it again.
    await page.getByRole('button', { name: 'Green', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Put the fire out' })).toBeVisible();
  });

  test('the lamp takes a colour, and choosing one switches it on', async ({ page }) => {
    await enterNook(page);
    await roomMenu(page).getByRole('button', { name: 'Desk' }).click();
    await page.getByRole('button', { name: /Switch the lamp off/ }).click();
    await expect(page.getByText('Brightness: off')).toBeVisible();
    await page.getByRole('button', { name: 'Moonlight', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Moonlight', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /Switch the lamp off/ })).toBeVisible();
  });

  test('the window looks out on a chosen scene; space has no hour or weather', async ({ page }) => {
    await enterNook(page);
    await roomMenu(page).getByRole('button', { name: 'Window' }).click();
    const harbour = page.getByRole('button', { name: /^The harbour/ });
    await harbour.click();
    await expect(harbour).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('group', { name: 'Weather' })).toBeVisible();
    await page.getByRole('button', { name: /^Space battle/ }).click();
    await expect(page.getByRole('group', { name: 'Weather' })).toHaveCount(0);
    await expect(page.getByText(/no hour and no weather/)).toBeVisible();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('qwlab.environment')!).state.scene)).toBe('spacebattle');
  });

  test('the look-around hint fades once you have looked around', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('phone') || info.project.name.startsWith('tablet'), 'Keyboard check.');
    await enterNook(page);
    // The hint also fades by itself after 12 s, which a slow (software-rendered) room load can outlast,
    // so check its state at once, press the key, and only then wait for the fade to finish.
    const hint = page.getByText(/scroll to lean in/);
    await expect(hint).toHaveClass(/opacity-100/);
    await page.keyboard.press('ArrowLeft');
    await expect(hint).toHaveClass(/opacity-0/);
    // While the room's textures and shaders load (seconds, on CI) the page can't run the one-second fade.
    await expect(page.locator('[data-layered-nook][data-loaded="true"]')).toHaveCount(1, { timeout: 60000 });
    await expect(hint).toHaveCSS('opacity', '0');
  });
});
