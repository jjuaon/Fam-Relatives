export const ROLES = ["pending", "member", "editor", "admin", "owner"] as const;
export type Role = (typeof ROLES)[number];

export function roleAtLeast(role: Role | null | undefined, min: Role): boolean {
  if (!role) return false;
  return ROLES.indexOf(role) >= ROLES.indexOf(min);
}

export const GENDERS = ["male", "female", "other", "unknown"] as const;
export type Gender = (typeof GENDERS)[number];

/** A person as the UI sees it. Anonymous/pending viewers only ever get `masked: true` nodes. */
export interface PersonNode {
  id: string;
  /** Real nickname for members, masked nickname for everyone else. */
  nickname: string;
  gender: Gender;
  masked: boolean;
  firstName?: string | null;
  lastName?: string | null;
  birthDate?: string | null;
  deathDate?: string | null;
  isLiving?: boolean;
  pfpUrl?: string | null;
  notes?: string | null;
}

export type PartnerKind = "spouse" | "girlfriend";

export interface TreeData {
  persons: PersonNode[];
  parentChild: { parentId: string; childId: string }[];
  partnerships: { a: string; b: string; kind: PartnerKind }[];
}

export interface Viewer {
  configured: boolean;
  userId: string | null;
  email: string | null;
  displayName: string | null;
  role: Role | null; // null = not logged in
  personId: string | null;
}
