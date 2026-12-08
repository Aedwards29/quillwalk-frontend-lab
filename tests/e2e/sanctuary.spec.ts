import { test, expect, type Page } from '@playwright/test';

// Touch devices start in the illustrated room; these tests are about the 3D room unless they say otherwise.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('qwlab.environment')) localStorage.setItem('qwlab.environment', JSON.stringify({ state: { room: '3d' }, version: 2 }));
  });
});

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

test('illustrated room works without 3D and keeps the full Room menu', async ({ page }) => {
  await enterNook(page);
  await page.getByRole('button', { name: 'Comfort' }).click();
  await page.getByRole('button', { name: 'Illustrated room' }).click();
  await expect(page.locator('canvas[data-engine]')).toHaveCount(0);
  await expect(page.locator('canvas[data-painted-nook]')).toHaveCount(1);
  await expect(roomMenu(page).getByRole('button')).toHaveCount(5);
});

test('the illustrated room comes alive: click the painting to visit a place, switch the lamp and look around', async ({ page }, info) => {
  test.slow(); // drives the WebGL room, which CI renders in software
  test.skip(!info.project.name.startsWith('desktop'), 'Painting coordinates are worked out for the desktop view.');
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('qwlab.environment', JSON.stringify({ state: { room: 'illustrated' }, version: 2 }));
  });
  await enterNook(page);
  const painting = page.locator('canvas[data-painted-nook][data-ready=true]');
  await expect(painting).toHaveCount(1, { timeout: 20000 });
  // The fireplace, in the seated view at 1440 x 900.
  const box = (await painting.boundingBox())!;
  const at = (u: number, v: number) => {
    const aspect = box.width / box.height; const art = 1672 / 941;
    const w = Math.min(1, aspect / art) / 1.1; const h = Math.min(1, art / aspect) / 1.1;
    return { x: box.x + ((u - 0.5) / w + 0.5) * box.width, y: box.y + ((v - 0.5) / h + 0.5) * box.height };
  };
  const fire = at(1440 / 1672, 650 / 941);
  await page.mouse.click(fire.x, fire.y);
  await expect(page.getByRole('region', { name: 'Keepsakes of your journeys' })).toBeVisible();
  await page.getByRole('button', { name: 'Return to my chair' }).click();
  await expect(page.getByRole('region')).toHaveCount(0);
  // The view eases back to the chair; on slow software rendering that can take well over 2 s.
  await expect(page.locator('canvas[data-painted-nook]')).toHaveAttribute('data-settled', 'true', { timeout: 15000 });
  // The desk lamp switches the lamps off and on again.
  const lamp = at(613 / 1672, 540 / 941);
  await page.mouse.click(lamp.x, lamp.y);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('qwlab.environment')!).state.lampLevel)).toBe(0);
  await page.mouse.click(lamp.x, lamp.y);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('qwlab.environment')!).state.lampLevel)).toBeGreaterThan(0.5);
  // Arrow keys and a drag look around without opening anything.
  await page.keyboard.press('ArrowRight');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
  await page.mouse.down(); await page.mouse.move(box.x + box.width / 4, box.y + box.height / 3, { steps: 5 }); await page.mouse.up();
  await expect(page.getByRole('region')).toHaveCount(0);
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
  await win.getByRole('button', { name: 'Return to my chair' }).click();
  await roomMenu(page).getByRole('button', { name: 'Desk' }).click();
  const desk = page.getByRole('region', { name: 'Your desk' });
  await desk.getByLabel(/Lamplight/).fill('0');
  await expect(desk.getByText('Lamplight: off')).toBeVisible();
  await page.reload();
  const env = await page.evaluate(() => JSON.parse(localStorage.getItem('qwlab.environment') ?? '{}').state);
  expect(env.curtains).toBe('closed');
  expect(env.lampLevel).toBe(0);
});
