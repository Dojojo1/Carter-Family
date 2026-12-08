import { expect, test } from '@playwright/test';

test('both independent applications reach the central API', async ({ page }) => {
  for (const [port, title] of [
    [3000, 'site public'],
    [3001, 'gestion privée'],
  ] as const) {
    await page.goto('http://127.0.0.1:' + port);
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
  const auth = await request.get('http://127.0.0.1:3001/api/auth/providers');
  expect(auth.status()).toBe(503);
  expect(await auth.json()).toEqual({ error: 'Authentication is not configured' });
});
