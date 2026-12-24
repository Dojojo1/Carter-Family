import type { BotEmbed, RecruitmentForm } from '@carter-family/contracts';
import { MIN_AGE, QUESTION_LABELS } from '../config/recruitment-form';
import { plainText } from '../utils/plain-text';

// Règles du formulaire de recrutement (ADR 0035), sans base : testées seules.

export type Answers = Record<string, string>;

/**
 * Réponses d'une fenêtre vérifiées, ou le message à montrer pour la refaire. Un brouillon (`draft`)
 * peut laisser des questions obligatoires vides : elles sont exigées à l'envoi.
 */
export function checkStep(
  form: RecruitmentForm,
  step: number,
  raw: Record<string, string>,
  { draft = false } = {},
): { answers: Answers } | { error: string } {
  const questions = form.steps[step]?.questions;
  if (!questions) return { error: 'Partie inconnue : rouvre le formulaire.' };
  const answers: Answers = {};
  for (const q of questions) {
    const value = (raw[q.id] ?? '').replace(/\r\n/g, '\n').trim();
    if (q.required && !value && !draft) return { error: `« ${q.label} » est obligatoire.` };
    if (value.length > q.maxLength)
      return { error: `« ${q.label} » : ${q.maxLength} caractères au plus.` };
    if (value) answers[q.id] = value;
  }
  if ('hrpAge' in answers) {
    const age = Number(answers.hrpAge);
    if (!/^\d{1,3}$/.test(answers.hrpAge)) return { error: 'Âge hors RP : écris un nombre.' };
    if (age < MIN_AGE)
      return { error: `Il faut avoir au moins ${MIN_AGE} ans hors RP pour candidater.` };
  }
  return { answers };
}

/** Toutes les réponses prêtes à l'envoi, ou la première chose à compléter. */
export function checkComplete(form: RecruitmentForm, answers: Answers): string | null {
  for (const step of form.steps.keys()) {
    const checked = checkStep(form, step, answers);
    if ('error' in checked) return `Partie ${step + 1} : ${checked.error}`;
  }
  return null;
}

/** Réponses lues en base : seulement des textes, rangés par question. */
export function readAnswers(value: unknown): Answers {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
}

/** Nom du salon du ticket : « recrutement-prenom-nom », sans accents ni espaces. */
export function ticketChannelName(name: string): string {
  const slug = plainText(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `recrutement-${slug || 'candidat'}`;
}

export interface PastApplication {
  createdAt: Date;
  decision: 'ACCEPTED' | 'REFUSED' | null;
}

const DECISION_WORDS = { ACCEPTED: 'acceptée', REFUSED: 'refusée' } as const;

/** Encadré du ticket : réponses dans l'ordre du formulaire, puis les candidatures précédentes. */
export function recapEmbed(
  form: RecruitmentForm,
  input: { userId: string; userName: string; answers: Answers; past: PastApplication[] },
  color: number,
): BotEmbed {
  const fields = form.steps
    .flatMap((s) => s.questions)
    .filter((q) => input.answers[q.id])
    .map((q) => ({
      name: QUESTION_LABELS[q.id] ?? q.label,
      value: (input.answers[q.id] ?? '').slice(0, 1024),
    }));
  const history = input.past.length
    ? [
        '',
        `**Candidatures précédentes (${input.past.length})** :`,
        ...input.past
          .slice(0, 10)
          .map(
            (p) =>
              `• <t:${Math.floor(p.createdAt.getTime() / 1000)}:d> : ${p.decision ? DECISION_WORDS[p.decision] : 'fermée sans décision'}`,
          ),
      ]
    : [];
  return {
    title: `Candidature : ${input.answers.rpName ?? input.userName}`.slice(0, 256),
    description: [`Discord : <@${input.userId}> (${input.userName})`, ...history].join('\n'),
    color,
    fields,
  };
}

/** Vrai si l'un des rôles de la personne voit les tickets. */
export function isRecruiter(recruitRoleIds: string[], roleIds: string[]): boolean {
  return recruitRoleIds.some((id) => roleIds.includes(id));
}
