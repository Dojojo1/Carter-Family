import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

import {
  type BotActionRefusal,
  type BotActionResult,
  type BotNotice,
  botPostActionSchema,
} from '@carter-family/contracts';

/**
 * Porte privée du bot (ADR 0036) : le site y envoie ses ordres par le réseau interne de Docker,
 * avec sa clé, et reçoit aussitôt le résultat. Une seule action pour l'instant : poster un message.
 */

// Une carte d'arrivée ou de départ (8,4 Mo au plus) en base64, avec le reste du message.
const MAX_BODY_BYTES = 12 * 1024 * 1024;

interface ActionServerOptions {
  credential: string;
  /** Poste le message ; renvoie le salon et le message, ou lève l'erreur de Discord. */
  postNotice: (
    notice: BotNotice,
    nonce: string,
  ) => Promise<{ channelId: string; messageId: string }>;
  onError: (error: unknown) => void;
}

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Clé reçue = clé attendue, en temps constant (les deux empreintes ont la même longueur). */
function authorized(header: string | undefined, credential: string): boolean {
  const provided = header?.startsWith('Bearer ') ? header.slice(7) : '';
  return provided.length > 0 && timingSafeEqual(digest(provided), digest(credential));
}

/** Erreur de discord.js → raison lisible par le site, sans aucun détail de Discord. */
export function refusalOf(error: unknown): BotActionRefusal {
  if (error instanceof Error && error.message === 'NOTICE_CHANNEL_UNAVAILABLE')
    return 'CHANNEL_UNAVAILABLE';
  const code = (error as { code?: unknown } | null)?.code;
  // 10003 : salon inconnu ; 50001 : accès manquant ; 50013 : permission manquante
  if (code === 10003) return 'CHANNEL_UNAVAILABLE';
  if (code === 50001 || code === 50013) return 'MISSING_PERMISSIONS';
  return 'DISCORD_ERROR';
}

async function readBody(request: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function reply(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
}

export function createActionServer({ credential, postNotice, onError }: ActionServerOptions) {
  const server = createServer((request, response) => {
    void (async () => {
      if (request.method !== 'POST' || request.url !== '/actions/post')
        return reply(response, 404, { error: 'NOT_FOUND' });
      if (!authorized(request.headers.authorization, credential))
        return reply(response, 401, { error: 'UNAUTHORIZED' });
      const raw = await readBody(request);
      if (raw === null) return reply(response, 413, { error: 'TOO_LARGE' });
      let json: unknown;
      try {
        json = JSON.parse(raw);
      } catch {
        return reply(response, 400, { error: 'INVALID_JSON' });
      }
      const action = botPostActionSchema.safeParse(json);
      if (!action.success) return reply(response, 400, { error: 'INVALID_ACTION' });
      let result: BotActionResult;
      try {
        result = { ok: true, message: await postNotice(action.data.notice, action.data.nonce) };
      } catch (error) {
        onError(error);
        result = { ok: false, refusal: refusalOf(error) };
      }
      reply(response, 200, result);
    })().catch((error: unknown) => {
      onError(error);
      if (!response.headersSent) reply(response, 500, { error: 'INTERNAL' });
    });
  });
  // une demande bloquée ne garde pas la porte occupée
  server.requestTimeout = 30_000;
  return {
    listen: (port: number) =>
      new Promise<number>((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, () => {
          const address = server.address();
          resolve(typeof address === 'object' && address ? address.port : port);
        });
      }),
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
