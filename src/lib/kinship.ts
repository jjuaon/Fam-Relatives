import { buildIndex } from "@/lib/hourglass";
import type { PartnerKind, TreeData } from "@/lib/types";

/**
 * How two people are related, worked out from the parent_child / partnership shape only
 * (so it is safe for masked viewers: no names, dates or relationship kinds are needed).
 */
export interface BloodRel {
  /** The two people being compared (for an in-law result these are the blood relatives). */
  x: string;
  y: string;
  /** Nearest shared ancestor(s); usually a couple, one person for half-siblings or a direct line. */
  ancestors: string[];
  /** Generations from the shared ancestor down to x / y (0 = that person is the ancestor). */
  depthX: number;
  depthY: number;
  /** The line from just below the ancestor down to the person (empty when the person is the ancestor). */
  lineX: string[];
  lineY: string[];
  /** Siblings only: true when both parents are shared. */
  full: boolean;
}

export type Relation =
  | { type: "same" }
  | { type: "partner"; kind: PartnerKind }
  | { type: "blood"; rel: BloodRel }
  | { type: "inlaw"; rel: BloodRel; via: string; viaOf: "a" | "b"; kind: PartnerKind }
  /** a's spouse and b's spouse are siblings (two husbands of sisters, two wives of brothers). */
  | { type: "coinlaw"; rel: BloodRel; viaA: string; viaB: string }
  | { type: "none" };

type Index = ReturnType<typeof buildIndex>;

/** Every ancestor of `id` (and `id` itself at depth 0) with its shortest distance and the step towards `id`. */
function upward(idx: Index, id: string) {
  const seen = new Map<string, { depth: number; child: string | null }>([[id, { depth: 0, child: null }]]);
  let level = [id];
  let depth = 0;
  while (level.length && depth < 40) {
    depth++;
    const next: string[] = [];
    for (const c of level) {
      for (const p of idx.parentsOf.get(c) ?? []) {
        if (!seen.has(p) && idx.byId.has(p)) {
          seen.set(p, { depth, child: c });
          next.push(p);
        }
      }
    }
    level = next;
  }
  return seen;
}

function lineDown(up: ReturnType<typeof upward>, ancestor: string): string[] {
  const line: string[] = [];
  let cur = up.get(ancestor)?.child ?? null;
  while (cur) {
    line.push(cur);
    cur = up.get(cur)?.child ?? null;
  }
  return line;
}

function blood(idx: Index, x: string, y: string): BloodRel | null {
  const ux = upward(idx, x);
  const uy = upward(idx, y);
  let best: { dx: number; dy: number } | null = null;
  for (const [id, a] of ux) {
    const b = uy.get(id);
    if (!b) continue;
    const better =
      !best ||
      a.depth + b.depth < best.dx + best.dy ||
      (a.depth + b.depth === best.dx + best.dy && Math.max(a.depth, b.depth) < Math.max(best.dx, best.dy));
    if (better) best = { dx: a.depth, dy: b.depth };
  }
  if (!best) return null;
  const ancestors = [...ux.keys()].filter((id) => ux.get(id)!.depth === best!.dx && uy.get(id)?.depth === best!.dy);
  return {
    x,
    y,
    ancestors,
    depthX: best.dx,
    depthY: best.dy,
    lineX: lineDown(ux, ancestors[0]),
    lineY: lineDown(uy, ancestors[0]),
    full: ancestors.length >= 2,
  };
}

export function relate(tree: TreeData, a: string, b: string): Relation {
  if (a === b) return { type: "same" };
  const idx = buildIndex(tree);
  if (!idx.byId.has(a) || !idx.byId.has(b)) return { type: "none" };
  const kindOf = (p: string, q: string): PartnerKind => idx.partnerKind.get([p, q].sort().join("|")) ?? "spouse";

  if ((idx.partnersOf.get(a) ?? []).includes(b)) return { type: "partner", kind: kindOf(a, b) };

  const direct = blood(idx, a, b);
  if (direct) return { type: "blood", rel: direct };

  // Related only through a partner: "my cousin's wife", "my uncle's girlfriend".
  for (const p of idx.partnersOf.get(b) ?? []) {
    const rel = p === a ? null : blood(idx, a, p);
    if (rel) return { type: "inlaw", rel, via: p, viaOf: "b", kind: kindOf(b, p) };
  }
  for (const p of idx.partnersOf.get(a) ?? []) {
    const rel = p === b ? null : blood(idx, p, b);
    if (rel) return { type: "inlaw", rel, via: p, viaOf: "a", kind: kindOf(a, p) };
  }

  // Two married-in people whose spouses are siblings: เพื่อนเขย / เพื่อนสะใภ้.
  for (const pa of idx.partnersOf.get(a) ?? []) {
    for (const pb of idx.partnersOf.get(b) ?? []) {
      if (pa === pb || pa === b || pb === a) continue;
      if (kindOf(a, pa) !== "spouse" || kindOf(b, pb) !== "spouse") continue;
      const rel = blood(idx, pa, pb);
      if (rel && rel.depthX === 1 && rel.depthY === 1) return { type: "coinlaw", rel, viaA: pa, viaB: pb };
    }
  }
  return { type: "none" };
}
