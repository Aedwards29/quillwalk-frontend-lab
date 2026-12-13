import { test, expect, type Page } from '@playwright/test';

async function enterNook(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await page.getByRole('button', { name: /Skip/ }).click();
  await expect(page).toHaveURL(/\/nook$/);
}
const roomMenu = (page: Page) => page.getByRole('navigation', { name: 'Room' });

test('the nook renders one room and every place opens and closes from the Room menu', async ({ page }) => {
  // CI renders WebGL on the CPU (SwiftShader), which is slow at desktop sizes; allow extra time.
  test.slow();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enterNook(page);
  await expect(page.locator('[data-layered-nook]')).toHaveCount(1, { timeout: 15000 });
  for (const [label, title] of [['Bookshelf', 'The bookshelf'], ['Desk', 'Your desk'], ['Mantelpiece', 'Keepsakes of your journeys'], ['Window', 'At the window'], ['Gramophone', 'The gramophone']]) {
    await roomMenu(page).getByRole('button', { name: label }).click();
    const region = page.getByRole('region', { name: title });
    await expect(region).toBeVisible();
    await expect(region.getByRole('heading', { name: title })).toBeFocused();
    await region.getByRole('button', { name: 'Return to my chair' }).click();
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

test('without WebGL the nook shows a picture of the room and every place still opens', async ({ page }) => {
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error test override
    HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
      if (type.startsWith('webgl')) return null;
      return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest);
    };
  });
  await enterNook(page);
  await expect(page.getByText(/can’t show the moving room/)).toBeVisible();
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
  await win.getByRole('button', { name: 'Return to my chair' }).click();
  await roomMenu(page).getByRole('button', { name: 'Desk' }).click();
  const desk = page.getByRole('region', { name: 'Your desk' });
  await desk.getByLabel(/Brightness/).fill('0');
  await expect(desk.getByText('Brightness: off')).toBeVisible();
  await page.reload();
  const env = await page.evaluate(() => JSON.parse(localStorage.getItem('qwlab.environment') ?? '{}').state);
  expect(env.curtains).toBe('closed');
  expect(env.lampLevel).toBe(0);
});

test('Leave keeps you signed in; signing out asks first', async ({ page }) => {
  await enterNook(page);
  await page.getByRole('banner').getByRole('button', { name: 'Leave' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(/Welcome back/)).toBeVisible();
  await page.getByRole('button', { name: /Enter the Nook|Continue/ }).first().click();
  await expect(page).toHaveURL(/\/nook$/);
  await page.getByRole('button', { name: 'Comfort' }).click();
  await page.getByRole('button', { name: /Sign out/ }).click();
  await page.getByRole('button', { name: 'Keep me here' }).click();
  await expect(page).toHaveURL(/\/nook$/);
  await page.getByRole('button', { name: /Sign out/ }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Enter as a guest' })).toBeVisible();
});

test('Comfort no longer offers other rooms', async ({ page }) => {
  await enterNook(page);
  await page.getByRole('button', { name: 'Comfort' }).click();
  const panel = page.getByRole('region', { name: 'Comfort settings' });
  await expect(panel.getByRole('button', { name: /Earlier|3D room|painting/ })).toHaveCount(0);
});

test('the bookshelf faces you, a book added shows on it and can be pulled out, and the menu stays on the right', async ({ page }) => {
  test.slow();
  await enterNook(page);
  await expect(page.locator('[data-layered-nook]')).toHaveCount(1, { timeout: 15000 });
  await roomMenu(page).getByRole('button', { name: 'Bookshelf' }).click();
  const region = page.getByRole('region', { name: 'The bookshelf' });
  await expect(region).toBeVisible();
  await expect(page.locator('[data-shelf-view][data-ready="true"]')).toHaveCount(1, { timeout: 30000 });
  // The menu keeps its place on the right and the shelf stands to its left.
  const menu = await region.boundingBox();
  // The shelf layer fills the screen over the room; the free space it stands in is .qw-shelfview__stage (flat fallback: the canvas itself).
  const stage = await page.locator('[data-shelf-view] .qw-shelfview__stage').first().boundingBox();
  if (page.viewportSize()!.width >= 640) expect(stage!.x + stage!.width).toBeLessThanOrEqual(menu!.x + 1);
  else expect(stage!.y + stage!.height).toBeLessThanOrEqual(menu!.y + 1);
  // Adding a book (simulated: only the name is used) lists it, and choosing it pulls it out on the shelf.
  await page.locator('input[type=file]').setInputFiles({ name: 'My Great Novel.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  const added = region.getByRole('list', { name: 'Books you added' }).getByRole('button');
  await expect(added).toHaveCount(1);
  await added.click();
  await expect(page.locator('[data-shelf-view][data-pulled]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-shelf-view]:not([data-pulled])')).toHaveCount(1);
  await expect(region).toBeVisible();
});
