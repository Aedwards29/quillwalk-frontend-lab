import { test, expect, type Page } from '@playwright/test';

async function enterNook(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await page.getByRole('button', { name: /Skip/ }).click();
  await expect(page).toHaveURL(/\/nook$/);
}
const roomMenu = (page: Page) => page.getByRole('navigation', { name: 'Room' });

test('3D room renders a single canvas and every hotspot opens and closes from the Room menu', async ({ page }) => {
  // CI renders WebGL on the CPU (SwiftShader), which is slow at desktop sizes; allow extra time.
  test.slow();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enterNook(page);
  await expect(page.locator('canvas')).toHaveCount(1, { timeout: 15000 });
  for (const [label, title] of [['Bookshelf', 'The bookshelf'], ['Desk', 'Your desk'], ['Mantelpiece', 'Keepsakes of your journeys'], ['Window', 'At the window'], ['Gramophone', 'The gramophone']]) {
    await roomMenu(page).getByRole('button', { name: label }).click();
    const region = page.getByRole('region', { name: title });
    await expect(region).toBeVisible();
    await expect(region.getByRole('heading', { name: title })).toBeFocused();
    await region.getByRole('button', { name: 'Back to the armchair' }).click();
    await expect(region).toBeHidden();
    await expect(roomMenu(page).getByRole('button', { name: label })).toBeFocused();
  }
  // Rapid repeated clicks never leave the room stuck.
  for (let i = 0; i < 6; i++) await roomMenu(page).getByRole('button', { name: i % 2 ? 'Window' : 'Bookshelf' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('window controls change time and weather; lightning is off by default', async ({ page }) => {
  await enterNook(page);
  await roomMenu(page).getByRole('button', { name: 'Window' }).click();
  const region = page.getByRole('region', { name: 'At the window' });
  await region.getByRole('button', { name: 'Sunset' }).click();
  await expect(region.getByRole('button', { name: 'Sunset' })).toHaveAttribute('aria-pressed', 'true');
  await region.getByRole('button', { name: 'Thunderstorm' }).click();
  await expect(region.getByLabel(/lightning/)).not.toBeChecked();
});

test('sound stays off until the reader turns it on', async ({ page }) => {
  await enterNook(page);
  await expect(page.getByRole('button', { name: 'Sound off' })).toHaveAttribute('aria-pressed', 'false');
  await roomMenu(page).getByRole('button', { name: 'Gramophone' }).click();
  await page.getByRole('button', { name: /Set the needle down/ }).click();
  await expect(page.getByRole('button', { name: 'Sound on' })).toHaveAttribute('aria-pressed', 'true');
});

test('illustrated room works without 3D and keeps the full Room menu', async ({ page }) => {
  await enterNook(page);
  await page.getByRole('button', { name: 'Comfort' }).click();
  await page.getByRole('button', { name: 'Illustrated room' }).click();
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(roomMenu(page).getByRole('button')).toHaveCount(5);
});

test('falls back to the illustrated room when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error test override
    HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
      if (type.startsWith('webgl')) return null;
      return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest);
    };
  });
  await enterNook(page);
  await expect(page.getByText(/can’t show the 3D room/)).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await roomMenu(page).getByRole('button', { name: 'Mantelpiece' }).click();
  await expect(page.getByRole('region', { name: 'Keepsakes of your journeys' })).toBeVisible();
});

test('curtains draw and lamps dim from the room panels, and the choice is remembered', async ({ page }) => {
  await enterNook(page);
  await roomMenu(page).getByRole('button', { name: 'Window' }).click();
  const win = page.getByRole('region', { name: 'At the window' });
  await win.getByRole('button', { name: 'Drawn' }).click();
  await expect(win.getByRole('button', { name: 'Drawn' })).toHaveAttribute('aria-pressed', 'true');
  await win.getByRole('button', { name: 'Back to the armchair' }).click();
  await roomMenu(page).getByRole('button', { name: 'Desk' }).click();
  const desk = page.getByRole('region', { name: 'Your desk' });
  await desk.getByLabel(/Lamplight/).fill('0');
  await expect(desk.getByText('Lamplight: off')).toBeVisible();
  await page.reload();
  const env = await page.evaluate(() => JSON.parse(localStorage.getItem('qwlab.environment') ?? '{}').state);
  expect(env.curtains).toBe('closed');
  expect(env.lampLevel).toBe(0);
});
