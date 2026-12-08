import { expect, test } from '@playwright/test';

test('showcase home renders in French', async ({ page }) => {
  const response = await page.goto('http://127.0.0.1:3000/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/Carter/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('main, section').first()).toBeAttached();
});

test('management page reaches the central API', async ({ page }) => {
  await page.goto('http://127.0.0.1:3000/gestion');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('gestion privée');
  await expect(
    page.getByText('Application Next.js opérationnelle. API : disponible.'),
  ).toBeVisible();
});

test('technical API and OAuth are safe without external credentials', async ({ request }) => {
  const health = await request.get('http://127.0.0.1:4000/health');
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok', service: 'api' });
  const auth = await request.get('http://127.0.0.1:3000/api/auth/providers');
  expect(auth.status()).toBe(503);
  expect(await auth.json()).toEqual({ error: 'Authentication is not configured' });
});
