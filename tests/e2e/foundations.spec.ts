import { expect, test } from '@playwright/test';

test('public and management pages reach the central API', async ({ page }) => {
  for (const [path, title] of [
    ['/', 'site public'],
    ['/gestion', 'gestion privée'],
  ] as const) {
    await page.goto('http://127.0.0.1:3000' + path);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
    await expect(
      page.getByText('Application Next.js opérationnelle. API : disponible.'),
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  }
});

test('technical API and OAuth are safe without external credentials', async ({ request }) => {
  const health = await request.get('http://127.0.0.1:4000/health');
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok', service: 'api' });
  const auth = await request.get('http://127.0.0.1:3000/api/auth/providers');
  expect(auth.status()).toBe(503);
  expect(await auth.json()).toEqual({ error: 'Authentication is not configured' });
});
