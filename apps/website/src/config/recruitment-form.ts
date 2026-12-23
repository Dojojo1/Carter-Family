import type { RecruitmentForm } from '@carter-family/contracts';

/** Âge hors RP minimum pour candidater (ADR 0035). */
export const MIN_AGE = 17;

/**
 * Questions du formulaire de recrutement, posées sur Discord en trois fenêtres (5 questions au plus
 * par fenêtre, libellés de 45 caractères au plus : limites de Discord). La carte d'identité est
 * envoyée en photo dans le ticket.
 */
export const RECRUITMENT_FORM = {
  steps: [
    {
      title: 'Recrutement Famille Carter (1/3)',
      questions: [
        {
          id: 'hrpAge',
          label: `Âge hors RP (${MIN_AGE} ans minimum)`,
          style: 'short',
          placeholder: 'Ex. : 19',
          required: true,
          maxLength: 3,
        },
        { id: 'rpName', label: 'Nom et prénom RP', style: 'short', required: true, maxLength: 60 },
        { id: 'rpAge', label: 'Âge RP', style: 'short', required: true, maxLength: 3 },
        { id: 'rpSex', label: 'Sexe RP', style: 'short', required: true, maxLength: 20 },
        { id: 'uniqueId', label: 'ID unique', style: 'short', required: true, maxLength: 20 },
      ],
    },
    {
      title: 'Recrutement Famille Carter (2/3)',
      questions: [
        {
          id: 'phone',
          label: 'Numéro de téléphone RP',
          style: 'short',
          required: true,
          maxLength: 20,
        },
        {
          id: 'qualities',
          label: 'Tes qualités',
          style: 'paragraph',
          required: true,
          maxLength: 1000,
        },
        { id: 'flaws', label: 'Tes défauts', style: 'paragraph', required: true, maxLength: 1000 },
        {
          id: 'why',
          label: 'Pourquoi la Famille Carter ?',
          style: 'paragraph',
          required: true,
          maxLength: 1000,
        },
        {
          id: 'experience',
          label: 'Expérience en organisation (facultatif)',
          style: 'paragraph',
          required: false,
          maxLength: 1000,
        },
      ],
    },
    {
      title: 'Recrutement Famille Carter (3/3)',
      questions: [
        {
          id: 'availability',
          label: 'Tes disponibilités',
          style: 'paragraph',
          placeholder: 'Jours et heures où tu joues',
          required: true,
          maxLength: 500,
        },
        {
          id: 'source',
          label: 'Comment nous as-tu connus ?',
          style: 'paragraph',
          required: true,
          maxLength: 500,
        },
      ],
    },
  ],
} satisfies RecruitmentForm;

/** Libellé de chaque question, pour le récapitulatif et la page Recrutement. */
export const QUESTION_LABELS: Record<string, string> = Object.fromEntries(
  RECRUITMENT_FORM.steps.flatMap((s) => s.questions.map((q) => [q.id, q.label])),
);
