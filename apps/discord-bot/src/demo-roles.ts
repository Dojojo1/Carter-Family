/**
 * Démo locale : envoie au site des rôles d'exemple, comme le ferait le bot connecté.
 * Usage : pnpm bot:roles-demo (site lancé en local, même API_SERVICE_CREDENTIAL des deux côtés).
 */
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { readBotEnvironment } from './config/environment.js';
import { createBotApiClient } from './services/api.js';
import { toDiscordRoles } from './services/role-sync.js';

if (existsSync('.env')) loadEnvFile('.env');

const GUILD_ID = '900000000000000000';
// Du plus haut au plus bas, comme dans la liste des rôles d'un serveur.
const DEMO_ROLES: [name: string, color: number][] = [
  ['Lead', 0x8b1e2d],
  ['Co-Lead', 0xa3434f],
  ['Bras-Droit', 0xb89a56],
  ['Capo', 0xd8c08a],
  ['Gérant Armes', 0x5e4d2b],
  ['Gérant Drogues', 0x6b8f3a],
  ['Gérant Drogues 2nd', 0x56762e],
  ['Soldat confirmé', 0x7a7f86],
  ['Soldat', 0x5c6168],
  ['Recrue', 0x3f4348],
  ['Carter Family', 0xe7e0d2],
  ['Ami de la famille', 0],
  ['Staff serveur', 0x3b82f6],
];

const environment = readBotEnvironment();
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(environment.API_BASE_URL).hostname)) {
  throw new Error('Role demo requires a loopback API.');
}
const roles = toDiscordRoles(
  [
    { id: GUILD_ID, name: '@everyone', color: 0, position: 0, managed: false },
    { id: '900000000000000099', name: 'Bot Carter', color: 0, position: 14, managed: true },
    ...DEMO_ROLES.map(([name, color], i) => ({
      id: String(900000000000000001n + BigInt(i)),
      name,
      color,
      position: DEMO_ROLES.length - i,
      managed: false,
    })),
  ],
  GUILD_ID,
);
const result = await createBotApiClient(environment).putDiscordRoles(roles);
process.stdout.write(`${result.roles} rôles d'exemple envoyés au site.\n`);
