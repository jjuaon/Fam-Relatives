import { buildIndex } from "@/lib/hourglass";
import type { PartnerKind, TreeData } from "@/lib/types";

export type RelKind = "child" | "parent" | "sibling" | "partner";

export type AddCheck =
  | { ok: true; note?: "girlfriend" }
  | { ok: false; reason: "parentsFull" | "needParent" };

export function hasSpouse(tree: TreeData, id: string): boolean {
  const { partnersOf, partnerKind } = buildIndex(tree);
  return (partnersOf.get(id) ?? []).some((o) => partnerKind.get([id, o].sort().join("|")) === "spouse");
}

/** One spouse per person; anyone after that is saved as girlfriend. */
export function nextPartnerKind(tree: TreeData, a: string, b?: string): PartnerKind {
  return hasSpouse(tree, a) || (b !== undefined && hasSpouse(tree, b)) ? "girlfriend" : "spouse";
}

/** Whether `rel` can be added to `anchorId`. The database enforces the same rules. */
export function checkAdd(tree: TreeData, rel: RelKind, anchorId: string): AddCheck {
  const parents = tree.parentChild.filter((r) => r.childId === anchorId).length;
  if (rel === "parent" && parents >= 2) return { ok: false, reason: "parentsFull" };
  if (rel === "sibling" && parents === 0) return { ok: false, reason: "needParent" };
  if (rel === "partner" && hasSpouse(tree, anchorId)) return { ok: true, note: "girlfriend" };
  return { ok: true };
}
