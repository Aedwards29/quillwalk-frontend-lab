import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The room is live under the entrance now, and CI draws it in software.
test.slow();

/** Fails the test if the prototype ever talks to a real Quillwalk backend or any /api route. */
function guardNetwork(page: Page) {
  const offending: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (/quillwalk\.(com|app)$/.test(url.hostname) || url.pathname.startsWith('/api') || url.hostname.endsWith('replit.dev')) {
      offending.push(req.url());
    }
  });
  return offending;
}

async function expectNoSeriousA11yIssues(page: Page) {
  // Measure the settled page: contrast mid-fade (the room's chrome eases in as you sit down) isn't what readers see.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity));
  const results = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"] }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

test('guest enters, watches or skips the entrance, and reaches the nook', async ({ page }) => {
  const offending = guardNetwork(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Living novels you live');
  await expectNoSeriousA11yIssues(page);

  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await expect(page).toHaveURL(/\/enter$/);
  await page.getByRole('button', { name: /Skip/ }).click();
  await expect(page).toHaveURL(/\/nook$/);
  await expect(page.getByRole('heading', { name: 'The Timeless Reading Nook' })).toBeAttached();
  await expect(page.getByRole('navigation', { name: 'Room' }).getByRole('button')).toHaveCount(5);
  await expectNoSeriousA11yIssues(page);

  await page.getByRole('navigation', { name: 'Room' }).getByRole('button', { name: 'Mantelpiece' }).click();
  const panel = page.getByRole('region', { name: 'Keepsakes of your journeys' });
  await expect(panel).toContainText('Coming soon');
  await expect(panel).toContainText('not achievements');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();

  expect(offending).toEqual([]);
});

test('entrance finishes on its own and returning readers skip it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  // The whole entrance: the room loading behind the doors (seconds, in software) and then the walk.
  // The way rests at the little doors, where a world is chosen; only the Nook can be chosen.
  const choose = page.getByRole('region', { name: 'Which world will you enter?' });
  await expect(choose).toBeVisible({ timeout: 60000 });
  await expect(choose.getByRole('button', { name: /Celestial Observatory/ })).toBeDisabled();
  await expect(choose.getByText('Coming soon')).toHaveCount(2);
  await choose.getByRole('button', { name: /^Continue to/ }).click();
  await expect(page).toHaveURL(/\/nook$/, { timeout: 60000 });
  await page.reload();
  await expect(page).toHaveURL(/\/nook$/);
  await page.goto('/');
  await expect(page.getByText(/Welcome back/)).toBeVisible();
  await page.getByRole('button', { name: 'Enter the Nook' }).click();
  await expect(page).toHaveURL(/\/nook$/);
});

test('reduced motion shortens the entrance to a fade', async ({ browser }, info) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', baseURL: info.project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  // No travel video: the choice is shown over the still wall, and Continue goes straight to the seat.
  await expect(page.locator('video')).toHaveCount(0);
  await page.getByRole('button', { name: /^Continue to/ }).click();
  await expect(page).toHaveURL(/\/nook$/, { timeout: 8000 });
  await ctx.close();
});

test('demo sign-in collects no email or password', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign in' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('input[type=password], input[type=email]')).toHaveCount(0);
  await dialog.getByLabel(/call you/).fill('Mina');
  await dialog.getByRole('button', { name: /demo reader/ }).click();
  await expect(page.getByRole('button', { name: /Skip/ })).toBeVisible();
  await page.keyboard.press('s');   // S skips the entrance
  await page.waitForURL('**/nook');
  await page.goto('/');
  await expect(page.getByText('Welcome back, Mina.')).toBeVisible();
});

test('viewport allows zoom and the page is keyboard reachable', async ({ page }) => {
  await page.goto('/');
  const viewport = await page.locator('meta[name=viewport]').getAttribute('content');
  expect(viewport).not.toMatch(/user-scalable\s*=\s*no|maximum-scale/);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
});
