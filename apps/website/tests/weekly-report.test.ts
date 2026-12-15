import { describe, expect, it } from 'vitest';
import { reportDue } from '../src/server/report-schedule';
import { renderReport, REPORT_DEFAULTS, SAMPLE_REPORT } from '../src/utils/weekly-report';

// Semaine du lundi 14 décembre 2026 (Paris, UTC+1) : le dimanche 20 à 21 h = 20:00 UTC.
const WEEK = '2026-12-13T23:00:00.000Z';
const at = (iso: string) => new Date(iso);

describe('Sunday report schedule', () => {
  it('waits for Sunday at the chosen hour', () => {
    expect(reportDue(at('2026-12-20T19:59:00Z'), 21, null)).toBeNull();
    expect(reportDue(at('2026-12-20T20:00:00Z'), 21, null)?.start.toISOString()).toBe(WEEK);
  });

  it('sends each week once', () => {
    expect(reportDue(at('2026-12-20T20:05:00Z'), 21, WEEK)).toBeNull();
  });

  it('catches up a missed report the night after, not later', () => {
    expect(reportDue(at('2026-12-21T07:00:00Z'), 21, null)?.start.toISOString()).toBe(WEEK);
    expect(reportDue(at('2026-12-21T09:00:00Z'), 21, null)).toBeNull();
  });

  it('falls back to 21 h on a broken hour', () => {
    expect(reportDue(at('2026-12-20T20:00:00Z'), Number('abc'), null)).not.toBeNull();
  });
});

describe('Sunday report message', () => {
  const template = { title: REPORT_DEFAULTS.reportTitle, body: REPORT_DEFAULTS.reportBody };

  it('fills the week figures', () => {
    const message = renderReport(template, SAMPLE_REPORT);
    expect(message.title).toBe('📊 Bilan de la semaine du 14 décembre');
    expect(message.description).toContain('🥇 Tony Vargas — 154');
    expect(message.description).toContain('7 à jour, 2 en retard (Nico Brandt, Eva Lindqvist)');
    expect(message.description).toContain('Crack (40)');
  });

  it('says so when the week is empty', () => {
    const message = renderReport(template, {
      ...SAMPLE_REPORT,
      podium: [],
      quotas: null,
      urgent: [],
    });
    expect(message.description).toContain('personne n’a encore rien déclaré');
    expect(message.description).toContain('aucun quota fixé');
    expect(message.description).toContain('rien d’urgent');
  });
});
