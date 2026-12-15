import { describe, expect, it } from 'vitest';
import { discordTime } from '../src/utils/agenda-message';
import { renderWarning, WARNING_DEFAULTS } from '../src/utils/warning-message';

const template = { title: WARNING_DEFAULTS.warningTitle, body: WARNING_DEFAULTS.warningBody };
const input = {
  member: 'Tony Vargas',
  reason: 'Absent sans prévenir.',
  by: 'Lia Moreno',
  at: new Date('2026-12-16T20:00:00Z'),
  total: 2,
};

describe('warning message', () => {
  it('names the member, the reason, who gave it and the count', () => {
    const message = renderWarning(template, input, discordTime);
    expect(message.title).toBe('⚠️ Avertissement');
    expect(message.description).toContain('Tony Vargas, tu as reçu un avertissement.');
    expect(message.description).toContain('**Raison** : Absent sans prévenir.');
    expect(message.description).toContain('Donné par Lia Moreno, <t:1797451200:F>.');
    expect(message.description).toContain('**2** avertissement(s)');
  });

  it('says an automatic warning comes from the management', () => {
    const message = renderWarning(template, { ...input, by: null }, discordTime);
    expect(message.description).toContain('Donné par la gestion (automatique)');
  });
});
