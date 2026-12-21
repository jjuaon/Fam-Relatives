import type { Lang } from "@/lib/format";
import { buildIndex } from "@/lib/hourglass";
import type { PersonNode, TreeData } from "@/lib/types";

export interface PersonStats {
  /** Nicknames of partners (empty for masked viewers). */
  partnerNames: string[];
  /** For the "add child" form (other parent) and to know if a sibling can be added. */
  partners: { id: string; nickname: string }[];
  parents: number;
  siblings: number;
  children: number;
  descendants: number;
  /** 1 = the oldest generation in the tree. Partners who married in share their spouse's generation. */
  generation: number;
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
function ageYears(birthDate: string, endDate: string): number | null {
  const [by, bm, bd] = birthDate.split("-").map(Number);
  const [ey, em, ed] = endDate.split("-").map(Number);
  if ([by, bm, bd, ey, em, ed].some((n) => Number.isNaN(n))) return null;
  let age = ey - by;
  if (em < bm || (em === bm && ed < bd)) age--;
  return age >= 0 ? age : null;
}

export interface LifeInfo {
  /** Living: "54 ปี". Deceased: "2481–2560" (Buddhist Era in Thai). */
  value: string;
  /** Deceased only: the age reached, e.g. "79 ปี". */
  ageAtDeath?: string;
}

export function lifeInfo(person: PersonNode, today: string, lang: Lang, unit: string): LifeInfo | null {
  if (person.masked || !person.birthDate) return null;
  const year = (d: string) => Number(d.slice(0, 4)) + (lang === "th" ? 543 : 0);
  if (person.deathDate) {
    const age = ageYears(person.birthDate, person.deathDate);
    return {
      value: `${year(person.birthDate)}–${year(person.deathDate)}`,
      ageAtDeath: age === null ? undefined : `${age} ${unit}`,
    };
  }
  const age = ageYears(person.birthDate, today);
  return age === null ? null : { value: `${age} ${unit}` };
}

/**
 * Generation numbers across the whole tree: people with no parents start at 1, a
 * child is one more than its deepest parent, and someone who married in (no parents
 * of their own) takes their spouse's generation. Bounded loop, so cycles cannot hang it.
 */
function generations(tree: TreeData): Map<string, number> {
  const { parentsOf, partnersOf } = buildIndex(tree);
  const gen = new Map<string, number>();
  const hasParents = (id: string) => (parentsOf.get(id)?.length ?? 0) > 0;

  // Roots whose partners are also roots (or who are alone) start at generation 1.
  for (const p of tree.persons) {
    if (!hasParents(p.id) && !(partnersOf.get(p.id) ?? []).some(hasParents)) gen.set(p.id, 1);
  }

  for (let i = 0; i < tree.persons.length + 2; i++) {
    let changed = false;
    for (const p of tree.persons) {
      if (hasParents(p.id)) {
        const known = (parentsOf.get(p.id) ?? []).map((x) => gen.get(x)).filter((g): g is number => g !== undefined);
        if (known.length) {
          const g = Math.max(...known) + 1;
          if (gen.get(p.id) !== g) {
            gen.set(p.id, g);
            changed = true;
          }
        }
      } else {
        const spouse = (partnersOf.get(p.id) ?? []).find((x) => hasParents(x) && gen.has(x));
        if (spouse !== undefined && gen.get(p.id) !== gen.get(spouse)) {
          gen.set(p.id, gen.get(spouse)!);
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return gen;
}

export function computeStats(tree: TreeData, id: string): PersonStats | null {
  const { byId, parentsOf, childrenOf, partnersOf } = buildIndex(tree);
  const person = byId.get(id);
  if (!person) return null;

  const siblings = new Set<string>();
  for (const p of parentsOf.get(id) ?? []) for (const c of childrenOf.get(p) ?? []) if (c !== id) siblings.add(c);

  return {
    partnerNames: person.masked ? [] : (partnersOf.get(id) ?? []).map((x) => byId.get(x)?.nickname ?? "").filter(Boolean),
    partners: person.masked
      ? []
      : (partnersOf.get(id) ?? []).map((x) => ({ id: x, nickname: byId.get(x)?.nickname ?? "" })).filter((x) => x.nickname),
    parents: (parentsOf.get(id) ?? []).length,
    siblings: siblings.size,
    children: (childrenOf.get(id) ?? []).length,
    descendants: walk(id, (x) => childrenOf.get(x) ?? []).found.size,
    generation: generations(tree).get(id) ?? 1,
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
