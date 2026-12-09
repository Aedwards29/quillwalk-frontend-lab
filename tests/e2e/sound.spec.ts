import { test, expect, type Page } from '@playwright/test';

async function intoNook(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter as a guest' }).click();
  await page.waitForURL('**/enter');
  await page.keyboard.press('s');   // S skips the entrance
  await page.waitForURL('**/nook');
}

test.slow();

test('sound stays off until chosen, has a master volume, scenes and Mute all (M), and is not switched back on by itself', async ({ page }) => {
  await intoNook(page);
  await expect(page.getByRole('button', { name: 'Sound off' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Room' }).getByRole('button', { name: 'Gramophone' }).click();
  const panel = page.getByRole('region', { name: 'The gramophone' });

  await panel.getByRole('button', { name: /Set the needle down/ }).click();
  await expect(page.getByRole('button', { name: 'Sound on' })).toBeVisible();

  const volume = panel.getByRole('slider', { name: 'Volume' });
  await expect(volume).toHaveAttribute('aria-valuetext', 'Volume 80%');
  // The per-channel mixers sit behind one disclosure, so the panel opens on the few controls most people use.
  await panel.getByText('Fine-tune each sound').click();
  await expect(panel.getByRole('slider', { name: 'Weather' })).toHaveAttribute('aria-valuetext', /Weather \d+%/);

  await panel.getByRole('button', { name: 'By the fire' }).click();
  await expect(panel.getByRole('button', { name: 'By the fire' })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('slider', { name: 'Fireplace' })).toHaveAttribute('aria-valuetext', 'Fireplace 85%');

  await panel.getByRole('button', { name: 'Mute all' }).click();
  await expect(panel.getByRole('button', { name: 'Unmute all' })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('body').press('m');
  await expect(panel.getByRole('button', { name: 'Mute all' })).toHaveAttribute('aria-pressed', 'false');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Sound off' })).toBeVisible();
});
