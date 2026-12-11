import { expect, test } from '@playwright/test';

test('showcase home renders in French', async ({ page }) => {
  const response = await page.goto('http://127.0.0.1:3000/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/Carter/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('main, section').first()).toBeAttached();
});

test('management requires signing in', async ({ page }) => {
  await page.goto('http://127.0.0.1:3000/gestion/membres');
  await expect(page).toHaveURL(/\/gestion\/connexion$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Connexion');
  await expect(page.getByLabel('Nom et prénom')).toBeVisible();
  // Sans configuration Discord, pas de bouton Discord.
  await expect(page.getByRole('link', { name: 'Se connecter avec Discord' })).toHaveCount(0);
});

test('technical API and OAuth are safe without external credentials', async ({ request }) => {
  const health = await request.get('http://127.0.0.1:3000/api/health');
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok', service: 'website' });
  const ready = await request.get('http://127.0.0.1:3000/api/ready');
  expect(ready.status()).toBe(200);
  expect(await ready.json()).toEqual({ status: 'ready', checks: { database: 'disabled' } });
  // Connexion Discord non configurée : retour à la page de connexion, jamais vers Discord.
  const discord = await request.get('http://127.0.0.1:3000/gestion/discord', { maxRedirects: 0 });
  expect(discord.status()).toBe(307);
  expect(discord.headers()['location']).toContain('/gestion/connexion?discord=indisponible');
});
