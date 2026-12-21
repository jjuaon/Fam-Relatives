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

/**
 * Who gets the "girlfriend" tag: the member of a girlfriend link who has no spouse link of their own
 * (the person who already has a spouse is the one the link was added to). If that is unclear, the newer
 * side (`b`) is tagged.
 */
export function girlfriendIds(tree: TreeData): Set<string> {
  const spouseOf = new Set<string>();
  for (const p of tree.partnerships) {
    if (p.kind === "spouse") {
      spouseOf.add(p.a);
      spouseOf.add(p.b);
    }
  }
  const tagged = new Set<string>();
  for (const p of tree.partnerships) {
    if (p.kind !== "girlfriend") continue;
    if (spouseOf.has(p.a) && !spouseOf.has(p.b)) tagged.add(p.b);
    else if (spouseOf.has(p.b) && !spouseOf.has(p.a)) tagged.add(p.a);
    else tagged.add(p.b);
  }
  return tagged;
}
