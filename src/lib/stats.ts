import { buildIndex } from "@/lib/hourglass";
import type { PersonNode, TreeData } from "@/lib/types";

export interface PersonStats {
  parents: number;
  siblings: number;
  partners: number;
  children: number;
  grandchildren: number;
  ancestors: number;
  descendants: number;
  generationsUp: number;
  generationsDown: number;
  ageYears: number | null;
}

/** Walks `next` repeatedly; returns everything found and how many generations deep it went. */
function walk(start: string, next: (id: string) => string[], maxLevels = Infinity) {
  const seen = new Set<string>([start]);
  const found = new Set<string>();
  let level = [start];
  let depth = 0;
  while (level.length && depth < maxLevels) {
    const upcoming: string[] = [];
    for (const id of level) {
      for (const n of next(id)) {
        if (!seen.has(n)) {
          seen.add(n);
          found.add(n);
          upcoming.push(n);
        }
      }
    }
    if (!upcoming.length) break;
    depth++;
    level = upcoming;
  }
  return { found, depth };
}

/** Age in whole years. `today` is passed in (YYYY-MM-DD) to keep rendering pure. */
function ageYears(person: PersonNode, today: string): number | null {
  if (person.masked || !person.birthDate) return null;
  const end = person.deathDate ?? today;
  const [by, bm, bd] = person.birthDate.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  if ([by, bm, bd, ey, em, ed].some((n) => Number.isNaN(n))) return null;
  let age = ey - by;
  if (em < bm || (em === bm && ed < bd)) age--;
  return age >= 0 ? age : null;
}

export function computeStats(tree: TreeData, id: string, today: string): PersonStats | null {
  const { byId, parentsOf, childrenOf, partnersOf } = buildIndex(tree);
  const person = byId.get(id);
  if (!person) return null;

  const parents = parentsOf.get(id) ?? [];
  const children = childrenOf.get(id) ?? [];
  const siblings = new Set<string>();
  for (const p of parents) for (const c of childrenOf.get(p) ?? []) if (c !== id) siblings.add(c);

  const grandchildren = new Set<string>();
  for (const c of children) for (const g of childrenOf.get(c) ?? []) grandchildren.add(g);

  const up = walk(id, (x) => parentsOf.get(x) ?? []);
  const down = walk(id, (x) => childrenOf.get(x) ?? []);

  return {
    parents: parents.length,
    siblings: siblings.size,
    partners: (partnersOf.get(id) ?? []).length,
    children: children.length,
    grandchildren: grandchildren.size,
    ancestors: up.found.size,
    descendants: down.found.size,
    generationsUp: up.depth,
    generationsDown: down.depth,
    ageYears: ageYears(person, today),
  };
}

/**
 * People to highlight when someone is tapped: the person, their partners and
 * siblings, up to `levels` generations of ancestors and descendants.
 */
export function scopeFor(tree: TreeData, id: string, levels = 2): Set<string> {
  const { parentsOf, childrenOf, partnersOf } = buildIndex(tree);
  const scope = new Set<string>([id]);
  for (const p of partnersOf.get(id) ?? []) scope.add(p);
  for (const a of walk(id, (x) => parentsOf.get(x) ?? [], levels).found) scope.add(a);
  for (const d of walk(id, (x) => childrenOf.get(x) ?? [], levels).found) scope.add(d);
  for (const p of parentsOf.get(id) ?? []) for (const c of childrenOf.get(p) ?? []) scope.add(c);
  return scope;
}
