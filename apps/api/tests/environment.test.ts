import { describe, expect, it } from 'vitest';
import { parseApiConfig } from '../src/config/environment.js';

describe('configuration API', () => {
  it('applique des valeurs locales sûres sans vrais identifiants', () => {
    const config = parseApiConfig({});
    expect(config.PORT).toBe(4000);
    expect(config.HOST).toBe('127.0.0.1');
    expect(config.DATABASE_URL).toBeUndefined();
    expect(config.CORS_ALLOWED_ORIGINS).toEqual(['http://localhost:3000', 'http://localhost:3001']);
  });

  it.each([
    { PORT: '0' },
    { PORT: '65536' },
    { PORT: 'not-a-port' },
    { CORS_ALLOWED_ORIGINS: '*' },
    { CORS_ALLOWED_ORIGINS: 'https://example.test/path' },
    { CORS_ALLOWED_ORIGINS: 'https://user:password@example.test' },
    { DATABASE_URL: 'https://database.example.test' },
    { API_SERVICE_CREDENTIAL: 'short' },
  ])('refuse une configuration invalide', (environment) => {
    expect(() => parseApiConfig(environment)).toThrow('Configuration API invalide');
  });

  it('ne révèle aucune valeur invalide dans ses erreurs', () => {
    expect(() => parseApiConfig({ DATABASE_URL: 'private-secret-value' })).toThrow('DATABASE_URL');
    try {
      parseApiConfig({ DATABASE_URL: 'private-secret-value' });
    } catch (error) {
      expect(String(error)).not.toContain('private-secret-value');
    }
  });
});
