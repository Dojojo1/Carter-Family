import type { RecruitmentCloseRequest, RecruitmentForm } from '@carter-family/contracts';

// Tickets de recrutement (ADR 0035) : ce qui ne dépend pas de discord.js, testé seul.

/** Débuts des noms de salon de ticket, posés par le site (« 👤┃prenom-nom », avant « recrutement- »). */
const TICKET_PREFIXES = ['👤┃', 'recrutement-'];

/** Vrai si le nom peut être celui d'un ticket ; le site seul sait si c'en est un. */
export function isTicketName(name: string): boolean {
  return TICKET_PREFIXES.some((prefix) => name.startsWith(prefix));
}
/** Photos gardées à la fermeture : 3 au plus, 8 Mo chacune. */
export const MAX_TICKET_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
/** Une partie est complète quand toutes ses questions obligatoires ont une réponse. */
export function partDone(form: RecruitmentForm, step: number, answers: Record<string, string>) {
  return (form.steps[step]?.questions ?? []).every((q) => !q.required || Boolean(answers[q.id]));
}

/** Messages gardés à la fermeture. */
export const MAX_TRANSCRIPT = 500;

const PHOTO_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

/** Ce que veut dire un bouton ou une fenêtre du bot (`customId`), ou null s'il n'est pas à lui. */
export type RecruitAction =
  | { kind: 'open' }
  | { kind: 'form' }
  | { kind: 'part'; step: number }
  | { kind: 'page'; step: number }
  | { kind: 'save'; step: number }
  | { kind: 'send' }
  | { kind: 'askClose' }
  | { kind: 'cancelClose' }
  | { kind: 'ticket'; action: 'accept' | 'refuse' | 'close' };

export function readCustomId(customId: string): RecruitAction | null {
  if (customId === 'recruit:open') return { kind: 'open' };
  if (customId === 'ticket:form') return { kind: 'form' };
  if (customId === 'recruit:send') return { kind: 'send' };
  const step = /^recruit:(part|page|save):([0-4])$/.exec(customId);
  if (step) return { kind: step[1] as 'part' | 'page' | 'save', step: Number(step[2]) };
  // « Fermer le ticket » demande confirmation ; « Oui, fermer » ferme pour de bon
  if (customId === 'ticket:close') return { kind: 'askClose' };
  if (customId === 'ticket:close:no') return { kind: 'cancelClose' };
  if (customId === 'ticket:close:yes') return { kind: 'ticket', action: 'close' };
  const ticket = /^ticket:(accept|refuse)$/.exec(customId);
  if (ticket) return { kind: 'ticket', action: ticket[1] as 'accept' | 'refuse' };
  return null;
}

export interface TicketMessage {
  author: string;
  bot: boolean;
  createdAt: Date;
  content: string;
  attachments: { url: string; contentType: string | null; size: number }[];
}

/** Messages du salon, du plus ancien au plus récent, tels que le site les garde. */
export function buildTranscript(messages: TicketMessage[]): RecruitmentCloseRequest['transcript'] {
  return [...messages]
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .slice(-MAX_TRANSCRIPT)
    .map((m) => {
      const files = m.attachments.length ? ` [${m.attachments.length} pièce(s) jointe(s)]` : '';
      return {
        author: m.author.slice(0, 100) || 'inconnu',
        at: m.createdAt.toISOString(),
        content: `${m.content}${files}`.slice(0, 4000),
      };
    });
}

/** Photos envoyées par des personnes (pas par le bot), les premières d'abord, dans la limite. */
export function pickPhotos(messages: TicketMessage[]): { url: string; mime: string }[] {
  return [...messages]
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .filter((m) => !m.bot)
    .flatMap((m) => m.attachments)
    .filter((a) => a.contentType && PHOTO_TYPES.has(a.contentType) && a.size <= MAX_PHOTO_BYTES)
    .slice(0, MAX_TICKET_PHOTOS)
    .map((a) => ({ url: a.url, mime: a.contentType as string }));
}
