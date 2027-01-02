/** Parties de l'espace de gestion, cochables par grade dans « Le conseil des Accès ». */
export const PERMISSIONS = [
  { key: 'members.view', label: 'Voir les membres' },
  { key: 'members.edit', label: 'Modifier les membres' },
  { key: 'stock.view', label: 'Voir le stock' },
  { key: 'stock.manage', label: 'Gérer objets et entrepôts' },
  { key: 'activities.declare', label: 'Noter ses actions (labo, vente…)' },
  { key: 'transactions.declare', label: 'Noter une transac' },
  { key: 'accounting.view', label: 'Voir la comptabilité' },
  { key: 'accounting.manage', label: 'Écrire en comptabilité' },
  { key: 'personal.viewAll', label: 'Voir les espaces perso' },
  { key: 'warnings.manage', label: 'Gérer les avertissements' },
  { key: 'notes.private', label: 'Voir et écrire les notes privées' },
  { key: 'agenda.family', label: 'Créer un événement famille' },
  { key: 'contracts.view', label: 'Voir les contrats et les groupes' },
  { key: 'contracts.manage', label: 'Gérer les contrats, groupes et zones' },
  { key: 'recruitment.view', label: 'Voir les candidatures' },
  { key: 'photos.manage', label: 'Gérer les photos du site' },
  { key: 'settings.manage', label: 'Gérer les réglages' },
  { key: 'accounts.manage', label: 'Gérer les comptes' },
  { key: 'permissions.manage', label: 'Gérer grades et droits' },
] as const;

export type Permission = (typeof PERMISSIONS)[number]['key'];

const KEYS = new Set<string>(PERMISSIONS.map((p) => p.key));

export function isPermission(value: string): value is Permission {
  return KEYS.has(value);
}

interface Viewer {
  isOwner: boolean;
  grade: { permissions: string[] } | null;
}

/** Le propriétaire a toujours tous les droits ; sinon, ceux cochés pour son grade. */
export function can(viewer: Viewer, permission: Permission): boolean {
  return viewer.isOwner || (viewer.grade?.permissions.includes(permission) ?? false);
}
