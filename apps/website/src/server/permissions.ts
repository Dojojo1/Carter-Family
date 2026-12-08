/** Parties de l'espace de gestion, cochables par grade dans « Autorisations ». */
export const PERMISSIONS = [
  { key: 'members.view', label: 'Membres — voir' },
  { key: 'members.edit', label: 'Membres — modifier' },
  { key: 'accounts.manage', label: 'Comptes — gérer' },
  { key: 'permissions.manage', label: 'Autorisations — gérer' },
] as const;

export type Permission = (typeof PERMISSIONS)[number]['key'];

const KEYS = new Set<string>(PERMISSIONS.map((p) => p.key));

export function isPermission(value: string): value is Permission {
  return KEYS.has(value);
}

export interface Viewer {
  isOwner: boolean;
  grade: { permissions: string[] } | null;
}

/** Le propriétaire a toujours tous les droits ; sinon, ceux cochés pour son grade. */
export function can(viewer: Viewer, permission: Permission): boolean {
  return viewer.isOwner || (viewer.grade?.permissions.includes(permission) ?? false);
}
