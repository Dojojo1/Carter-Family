import type {
  BotNoticesResponse,
  BotPostedNoticesRequest,
  BotPostedNoticesResponse,
  DiscordChannel,
  DiscordChannelsSyncResponse,
  DiscordMember,
  DiscordMembersSyncResponse,
  DiscordRole,
  DiscordRolesSyncResponse,
  GreetingRequest,
  GreetingResponse,
  RecruitmentCloseRequest,
  RecruitmentDecideRequest,
  RecruitmentForm,
  RecruitmentOpenedResponse,
  RecruitmentApplicationRequest,
  RecruitmentApplicationResponse,
  RecruitmentStartRequest,
  RecruitmentStartResponse,
  RegistreCheckedResponse,
  RecruitmentGoneResponse,
  RulesAcceptRequest,
  RulesAcceptResponse,
  RegistreMovement,
  TicketActionResponse,
  RegistreMovementResponse,
} from '@carter-family/contracts';
import {
  apiErrorResponseSchema,
  botNoticesResponseSchema,
  botPostedNoticesResponseSchema,
  discordChannelsSyncResponseSchema,
  discordMembersSyncResponseSchema,
  discordRolesSyncResponseSchema,
  greetingResponseSchema,
  recruitmentFormSchema,
  recruitmentOpenedResponseSchema,
  recruitmentApplicationResponseSchema,
  recruitmentStartResponseSchema,
  registreCheckedResponseSchema,
  recruitmentGoneResponseSchema,
  rulesAcceptResponseSchema,
  registreMovementResponseSchema,
  ticketActionResponseSchema,
} from '@carter-family/contracts';
import type { z } from 'zod';

type ApiClientErrorCode =
  | 'INVALID_RESPONSE'
  | 'REQUEST_FAILED'
  | 'REQUEST_TIMEOUT'
  | 'REQUEST_ABORTED'
  | 'MISSING_CREDENTIAL';

export class ApiClientError extends Error {
  readonly code: ApiClientErrorCode;
  readonly status: number | undefined;

  constructor(code: ApiClientErrorCode, status?: number) {
    // Ne jamais propager URL, credentials, texte réseau ou corps de réponse.
    super(code);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

/**
 * Panne passagère du site (injoignable, trop lent, en redémarrage ou en erreur 5xx) : la même
 * requête peut réussir plus tard. Un refus (4xx) ne se répare pas en réessayant.
 */
export function isTemporaryApiError(error: unknown): boolean {
  if (!(error instanceof ApiClientError)) return false;
  if (error.code === 'REQUEST_TIMEOUT') return true;
  if (error.code !== 'REQUEST_FAILED' && error.code !== 'INVALID_RESPONSE') return false;
  return error.status === undefined || error.status >= 500;
}

interface ApiClientOptions {
  baseUrl: string;
  timeoutMs?: number;
  fetch?: typeof globalThis.fetch;
  /** Clé partagée avec le site, exigée par les routes réservées au bot. */
  serviceCredential?: string | undefined;
}

export interface ApiClient {
  /** Remplace la liste des rôles du serveur connue du site (ADR 0006). */
  putDiscordRoles(roles: DiscordRole[], signal?: AbortSignal): Promise<DiscordRolesSyncResponse>;
  /** Remplace la liste des salons texte connue du site ; il en tire les coffres (ADR 0014). */
  putDiscordChannels(
    channels: DiscordChannel[],
    signal?: AbortSignal,
  ): Promise<DiscordChannelsSyncResponse>;
  /** Envoie tous les membres du serveur et leurs rôles : grades et accès du site (ADR 0019). */
  putDiscordMembers(
    members: DiscordMember[],
    signal?: AbortSignal,
  ): Promise<DiscordMembersSyncResponse>;
  /** Transmet une ligne de registre d'entrepôt (ADR 0007). */
  postRegistreMovement(
    movement: RegistreMovement,
    signal?: AbortSignal,
  ): Promise<RegistreMovementResponse>;
  /** Messages à poster (agenda, bilan, avertissements) ; le site les marque comme remis. */
  claimBotNotices(signal?: AbortSignal): Promise<BotNoticesResponse>;
  /** Messages postés pour un repère du site, qui pourra demander de les effacer (ADR 0028). */
  reportPostedNotices(
    posted: BotPostedNoticesRequest['posted'],
    signal?: AbortSignal,
  ): Promise<BotPostedNoticesResponse>;
  /** Questions du formulaire de recrutement (ADR 0035). */
  getRecruitmentForm(signal?: AbortSignal): Promise<RecruitmentForm>;
  /** Clic sur « Candidater » : ticket à créer, déjà ouvert, ou recrutement fermé (ADR 0037). */
  startRecruitment(
    request: RecruitmentStartRequest,
    signal?: AbortSignal,
  ): Promise<RecruitmentStartResponse>;
  /** Formulaire du ticket : lire le brouillon, enregistrer une partie, envoyer. */
  recruitmentApplication(
    request: RecruitmentApplicationRequest,
    signal?: AbortSignal,
  ): Promise<RecruitmentApplicationResponse>;
  /** Salon du ticket créé ; faux s'il est en trop (la personne en a déjà un). */
  reportRecruitmentOpened(
    applicationId: string,
    channelId: string,
    signal?: AbortSignal,
  ): Promise<RecruitmentOpenedResponse>;
  /** Salon d'un ticket supprimé à la main : le site archive la candidature. */
  reportTicketGone(channelId: string, signal?: AbortSignal): Promise<RecruitmentGoneResponse>;
  /** « Accepter » ou « Refuser » dans un ticket ; le site vérifie les rôles. */
  decideRecruitment(
    request: RecruitmentDecideRequest,
    signal?: AbortSignal,
  ): Promise<TicketActionResponse>;
  /** « Fermer » : messages et photos du ticket, archivés par le site (délai plus long). */
  closeRecruitment(
    request: RecruitmentCloseRequest,
    signal?: AbortSignal,
  ): Promise<TicketActionResponse>;
  /** Salon de registre vérifié jusqu'à ce message (ADR 0039). */
  reportRegistreChecked(
    channelId: string,
    messageId: string,
    signal?: AbortSignal,
  ): Promise<RegistreCheckedResponse>;
  /** « J'accepte le règlement » : le rôle à donner, choisi sur le site (ADR 0038). */
  acceptRules(request: RulesAcceptRequest, signal?: AbortSignal): Promise<RulesAcceptResponse>;
  /** Message d'arrivée ou de départ à poster, s'il y en a un. */
  getGreeting(request: GreetingRequest, signal?: AbortSignal): Promise<GreetingResponse>;
}

/** L'envoi des photos d'un ticket fermé peut peser des dizaines de Mo. */
const CLOSE_TIMEOUT_MS = 30_000;
/** Le site dessine les cartes d'arrivée et de départ (aussi celles de test, remises avec les messages). */
const DRAWING_TIMEOUT_MS = 15_000;

/** Transport technique : aucune politique de retry implicite. */
export function createApiClient(options: ApiClientOptions): ApiClient {
  let baseUrl: URL;
  try {
    baseUrl = new URL(options.baseUrl);
  } catch {
    throw new Error('API base URL must be a valid HTTP(S) origin.');
  }
  if (!['http:', 'https:'].includes(baseUrl.protocol) || baseUrl.username || baseUrl.password) {
    throw new Error('API base URL must be HTTP(S), without embedded credentials.');
  }
  if (baseUrl.pathname !== '/' || baseUrl.search || baseUrl.hash) {
    throw new Error('API base URL must be an origin, without path, query or fragment.');
  }
  const timeoutMs = options.timeoutMs ?? 3_000;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30_000) {
    throw new Error('API timeout must be between 1 and 30000 ms.');
  }
  const fetchRequest = options.fetch ?? globalThis.fetch;

  /** Toutes les routes du bot : clé de service, corps JSON, réponse vérifiée par son contrat. */
  async function send<T>(
    schema: z.ZodType<T>,
    method: 'PUT' | 'POST',
    path: string,
    body: unknown,
    signal: AbortSignal | undefined,
    requestTimeoutMs = timeoutMs,
  ): Promise<T> {
    if (signal?.aborted) throw new ApiClientError('REQUEST_ABORTED');
    if (!options.serviceCredential) throw new ApiClientError('MISSING_CREDENTIAL');
    const headers = {
      accept: 'application/json',
      'content-type': 'application/json',
      authorization: `Bearer ${options.serviceCredential}`,
    };
    const timeout = AbortSignal.timeout(requestTimeoutMs);
    const combinedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    try {
      const response = await fetchRequest(new URL(path, baseUrl), {
        method,
        headers,
        body: JSON.stringify(body),
        signal: combinedSignal,
        redirect: 'error',
      });
      const payload: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        // Vérifier le contrat sans laisser un message serveur arbitraire traverser la frontière.
        if (!apiErrorResponseSchema.safeParse(payload).success) {
          throw new ApiClientError('INVALID_RESPONSE', response.status);
        }
        throw new ApiClientError('REQUEST_FAILED', response.status);
      }
      const result = schema.safeParse(payload);
      if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
      return result.data;
    } catch (error) {
      if (error instanceof ApiClientError) throw error;
      if (signal?.aborted) throw new ApiClientError('REQUEST_ABORTED');
      if (timeout.aborted) throw new ApiClientError('REQUEST_TIMEOUT');
      throw new ApiClientError('REQUEST_FAILED');
    }
  }

  return {
    putDiscordRoles: (roles, signal) =>
      send(discordRolesSyncResponseSchema, 'PUT', '/api/bot/roles', { roles }, signal),
    putDiscordChannels: (channels, signal) =>
      send(discordChannelsSyncResponseSchema, 'PUT', '/api/bot/channels', { channels }, signal),
    putDiscordMembers: (members, signal) =>
      send(discordMembersSyncResponseSchema, 'PUT', '/api/bot/members', { members }, signal),
    postRegistreMovement: (movement, signal) =>
      send(registreMovementResponseSchema, 'POST', '/api/bot/movements', movement, signal),
    claimBotNotices: (signal) =>
      send(botNoticesResponseSchema, 'POST', '/api/bot/notices', {}, signal, DRAWING_TIMEOUT_MS),
    reportPostedNotices: (posted, signal) =>
      send(botPostedNoticesResponseSchema, 'POST', '/api/bot/notices/posted', { posted }, signal),
    getRecruitmentForm: (signal) =>
      send(recruitmentFormSchema, 'POST', '/api/bot/recruitment/form', {}, signal),
    startRecruitment: (request, signal) =>
      send(recruitmentStartResponseSchema, 'POST', '/api/bot/recruitment/start', request, signal),
    recruitmentApplication: (request, signal) =>
      send(
        recruitmentApplicationResponseSchema,
        'POST',
        '/api/bot/recruitment/application',
        request,
        signal,
      ),
    reportRecruitmentOpened: (applicationId, channelId, signal) =>
      send(
        recruitmentOpenedResponseSchema,
        'POST',
        '/api/bot/recruitment/opened',
        { applicationId, channelId },
        signal,
      ),
    reportTicketGone: (channelId, signal) =>
      send(
        recruitmentGoneResponseSchema,
        'POST',
        '/api/bot/recruitment/gone',
        { channelId },
        signal,
      ),
    decideRecruitment: (request, signal) =>
      send(ticketActionResponseSchema, 'POST', '/api/bot/recruitment/decide', request, signal),
    closeRecruitment: (request, signal) =>
      send(
        ticketActionResponseSchema,
        'POST',
        '/api/bot/recruitment/close',
        request,
        signal,
        CLOSE_TIMEOUT_MS,
      ),
    reportRegistreChecked: (channelId, messageId, signal) =>
      send(
        registreCheckedResponseSchema,
        'POST',
        '/api/bot/registres/checked',
        { channelId, messageId },
        signal,
      ),
    acceptRules: (request, signal) =>
      send(rulesAcceptResponseSchema, 'POST', '/api/bot/rules', request, signal),
    getGreeting: (request, signal) =>
      send(
        greetingResponseSchema,
        'POST',
        '/api/bot/greetings',
        request,
        signal,
        DRAWING_TIMEOUT_MS,
      ),
  };
}
