import { describe, expect, it } from 'vitest';
import { botNoticeSchema, recruitmentFormSchema } from '@carter-family/contracts';
import { MIN_AGE, RECRUITMENT_FORM } from '../src/config/recruitment-form';
import { fillGreeting, RULES_BODY_MAX, RULES_DEFAULTS } from '../src/utils/recruitment-message';
import {
  checkComplete,
  checkStep,
  isRecruiter,
  recapEmbed,
  ticketChannelName,
} from '../src/server/recruitment-rules';

const firstStep = {
  hrpAge: '19',
  rpName: 'Tony Vargas',
  rpAge: '30',
  rpSex: 'Homme',
  uniqueId: '1234',
};

describe('recruitment form', () => {
  it('fits Discord limits', () => {
    expect(recruitmentFormSchema.safeParse(RECRUITMENT_FORM).success).toBe(true);
  });

  it('accepts a complete window and drops unknown answers', () => {
    expect(checkStep(RECRUITMENT_FORM, 0, { ...firstStep, other: 'x' })).toEqual({
      answers: firstStep,
    });
  });

  it('refuses a missing answer, a too young candidate and an unknown window', () => {
    expect(checkStep(RECRUITMENT_FORM, 0, { ...firstStep, rpName: ' ' })).toHaveProperty('error');
    expect(checkStep(RECRUITMENT_FORM, 0, { ...firstStep, hrpAge: String(MIN_AGE - 1) })).toEqual({
      error: `Il faut avoir au moins ${MIN_AGE} ans hors RP pour candidater.`,
    });
    expect(checkStep(RECRUITMENT_FORM, 0, { ...firstStep, hrpAge: 'dix-neuf' })).toHaveProperty(
      'error',
    );
    expect(checkStep(RECRUITMENT_FORM, 7, {})).toHaveProperty('error');
  });

  it('saves a draft with empty required answers but still checks the others', () => {
    expect(checkStep(RECRUITMENT_FORM, 0, { rpName: ' Tony ' }, { draft: true })).toEqual({
      answers: { rpName: 'Tony' },
    });
    expect(checkStep(RECRUITMENT_FORM, 0, { hrpAge: '12' }, { draft: true })).toHaveProperty(
      'error',
    );
  });

  it('sends only when every required answer is there', () => {
    expect(checkComplete(RECRUITMENT_FORM, firstStep)).toMatch(/^Partie 2 : /);
    const all = Object.fromEntries(
      RECRUITMENT_FORM.steps
        .flatMap((s) => s.questions)
        .map((q) => [q.id, q.id === 'hrpAge' ? '19' : 'x']),
    );
    expect(checkComplete(RECRUITMENT_FORM, all)).toBeNull();
  });

  it('lets an optional answer stay empty', () => {
    const second = { phone: '555', qualities: 'a', flaws: 'b', why: 'c', experience: '' };
    expect(checkStep(RECRUITMENT_FORM, 1, second)).toEqual({
      answers: { phone: '555', qualities: 'a', flaws: 'b', why: 'c' },
    });
  });
});

describe('recruitment ticket', () => {
  it('names the channel without accents or spaces', () => {
    expect(ticketChannelName('Élodie  O’Brien')).toBe('recrutement-elodie-o-brien');
    expect(ticketChannelName('★★')).toBe('recrutement-candidat');
  });

  it('builds the recap with the answers and the previous applications', () => {
    const embed = recapEmbed(
      RECRUITMENT_FORM,
      {
        userId: '42',
        userName: 'tony',
        answers: firstStep,
        past: [{ createdAt: new Date('2026-10-01T12:00:00Z'), decision: 'REFUSED' }],
      },
      0,
    );
    expect(embed.title).toBe('Candidature : Tony Vargas');
    expect(embed.fields).toHaveLength(5);
    expect(embed.description).toContain('refusée');
  });

  it('lets only the chosen roles decide', () => {
    expect(isRecruiter(['1', '2'], ['3', '2'])).toBe(true);
    expect(isRecruiter([], ['3'])).toBe(false);
  });
});

describe('rules message', () => {
  it('fits a Discord embed with its accept button', () => {
    expect([...RULES_DEFAULTS.rulesBody].length).toBeLessThanOrEqual(RULES_BODY_MAX);
    const notice = {
      to: { type: 'channel', id: '123456789012345678' },
      embed: { title: RULES_DEFAULTS.rulesTitle, description: RULES_DEFAULTS.rulesBody, color: 0 },
      button: { id: 'rules:accept', label: RULES_DEFAULTS.rulesButtonLabel, style: 3 },
    };
    expect(botNoticeSchema.safeParse(notice).success).toBe(true);
  });
});

describe('greeting words', () => {
  it('replaces the known words and leaves the others', () => {
    const values = {
      nom: 'Tony',
      pseudo: 'tony',
      membres: '42',
      serveur: 'Family Carter',
      date: 'jeudi 26 décembre',
    };
    expect(
      fillGreeting('{nom} (@{pseudo}), {membres}e membre de {serveur}, {date} {autre}', values),
    ).toBe('Tony (@tony), 42e membre de Family Carter, jeudi 26 décembre {autre}');
  });
});
