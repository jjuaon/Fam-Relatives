import type { PartnerKind, PersonNode, TreeData } from "@/lib/types";

export type RowKey =
  | "up3"
  | "up2"
  | "up1"
  | "self"
  | "down1"
  | "down2"
  | "down3";

export interface HourglassRow {
  key: RowKey;
  people: { person: PersonNode; tag?: "self" | "sibling" | "partner" | "girlfriend" }[];
}

const UP_KEYS: RowKey[] = ["up1", "up2", "up3"];
const DOWN_KEYS: RowKey[] = ["down1", "down2", "down3"];

export function buildIndex(tree: TreeData) {
  const byId = new Map(tree.persons.map((p) => [p.id, p]));
  const parentsOf = new Map<string, string[]>();
  const childrenOf = new Map<string, string[]>();
  const partnersOf = new Map<string, string[]>();
  const partnerKind = new Map<string, PartnerKind>();
  const push = (m: Map<string, string[]>, k: string, v: string) => {
    const list = m.get(k);
    if (list) {
      if (!list.includes(v)) list.push(v);
    } else m.set(k, [v]);
  };
  for (const r of tree.parentChild) {
    push(parentsOf, r.childId, r.parentId);
    push(childrenOf, r.parentId, r.childId);
  }
  for (const r of tree.partnerships) {
    push(partnersOf, r.a, r.b);
    push(partnersOf, r.b, r.a);
    partnerKind.set([r.a, r.b].sort().join("|"), r.kind);
  }
  return { byId, parentsOf, childrenOf, partnersOf, partnerKind };
}

/**
 * Builds the rows of the hourglass around `focusId`: ancestors above (up to 3
 * generations), then the focus person with siblings and partners, then
 * descendants below (up to 3 generations). Empty rows are dropped.
 */
export function buildHourglass(tree: TreeData, focusId: string): HourglassRow[] {
  const { byId, parentsOf, childrenOf, partnersOf, partnerKind } = buildIndex(tree);
  const focus = byId.get(focusId);
  if (!focus) return [];

  const seen = new Set<string>([focusId]);
  const rows: HourglassRow[] = [];

  // Ancestors
  const up: HourglassRow[] = [];
  let level = [focusId];
  for (const key of UP_KEYS) {
    const next: string[] = [];
    for (const id of level) {
      for (const p of parentsOf.get(id) ?? []) {
        if (!seen.has(p) && byId.has(p)) {
          seen.add(p);
          next.push(p);
        }
      }
    }
    if (!next.length) break;
    up.push({ key, people: next.map((id) => ({ person: byId.get(id)! })) });
    level = next;
  }
  rows.push(...up.reverse());

  // Self row: focus, partners, siblings
  const selfRow: HourglassRow = { key: "self", people: [{ person: focus, tag: "self" }] };
  for (const id of partnersOf.get(focusId) ?? []) {
    if (!seen.has(id) && byId.has(id)) {
      seen.add(id);
      selfRow.people.push({
        person: byId.get(id)!,
        tag: partnerKind.get([focusId, id].sort().join("|")) === "girlfriend" ? "girlfriend" : "partner",
      });
    }
  }
  const siblingIds = new Set<string>();
  for (const parent of parentsOf.get(focusId) ?? []) {
    for (const c of childrenOf.get(parent) ?? []) siblingIds.add(c);
  }
  for (const id of siblingIds) {
    if (!seen.has(id) && byId.has(id)) {
      seen.add(id);
      selfRow.people.push({ person: byId.get(id)!, tag: "sibling" });
    }
  }
  rows.push(selfRow);

  // Descendants
  level = [focusId];
  for (const key of DOWN_KEYS) {
    const next: string[] = [];
    for (const id of level) {
      for (const c of childrenOf.get(id) ?? []) {
        if (!seen.has(c) && byId.has(c)) {
          seen.add(c);
          next.push(c);
        }
      }
    }
    if (!next.length) break;
    rows.push({ key, people: next.map((id) => ({ person: byId.get(id)! })) });
    level = next;
  }

  return rows;
}

/** Best default focus: the viewer's own person, else a root ancestor with descendants. */
export function pickDefaultFocus(tree: TreeData, preferred: string | null): string | null {
  if (preferred && tree.persons.some((p) => p.id === preferred)) return preferred;
  const hasParent = new Set(tree.parentChild.map((r) => r.childId));
  const withChildren = new Set(tree.parentChild.map((r) => r.parentId));
  const root = tree.persons.find((p) => !hasParent.has(p.id) && withChildren.has(p.id));
  return (root ?? tree.persons[0])?.id ?? null;
}
