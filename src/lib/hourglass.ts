import type { PartnerKind, TreeData } from "@/lib/types";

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

/** Best default focus: the viewer's own person, else a root ancestor with descendants. */
export function pickDefaultFocus(tree: TreeData, preferred: string | null): string | null {
  if (preferred && tree.persons.some((p) => p.id === preferred)) return preferred;
  const hasParent = new Set(tree.parentChild.map((r) => r.childId));
  const withChildren = new Set(tree.parentChild.map((r) => r.parentId));
  const root = tree.persons.find((p) => !hasParent.has(p.id) && withChildren.has(p.id));
  return (root ?? tree.persons[0])?.id ?? null;
}
