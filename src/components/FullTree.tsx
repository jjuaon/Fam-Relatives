"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dagre from "@dagrejs/dagre";
import {
  Background,
  BackgroundVariant,
  BaseEdge,
  Controls,
  Handle,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  getSmoothStepPath,
  useReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import DraftPanel, { type Draft, type RelKind } from "@/components/DraftPanel";
import { Avatar } from "@/components/PersonCard";
import PersonPanel from "@/components/PersonPanel";
import PersonSearch from "@/components/PersonSearch";
import type { Lang } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { buildIndex, pickDefaultFocus } from "@/lib/hourglass";
import { checkAdd, girlfriendIds, nextPartnerKind, type AddCheck } from "@/lib/relations";
import { computeStats, lifeInfo, scopeFor } from "@/lib/stats";
import type { PartnerKind, PersonNode, TreeData } from "@/lib/types";

const NODE_W = 208;
const NODE_H = 68;
const UNION = 12;
// Horizontal distances (px) from a card's right edge, so each family has its own tidy "trunk" line.
const BRACKET = 20; // vertical bar joining two partners who have children
const DOT = 46; // the couple's junction dot
const BUS = 86; // vertical line shared by all the couple's children
const BUS_STEP = 20; // extra offset per additional couple of the same person, so trunks never merge
const SOLO_BUS = 110; // trunk for a single parent (kept apart from a couple's trunk)
const UNIT_GAP = 24; // gap between stacked partners; holds the short bar that joins them

// Palette
const INK = "#355872";
const SKY = "#7AAACE";

type PersonData = { person: PersonNode; selected: boolean; mine: boolean; life: string | null; draft: boolean; tag: string | null };
type UnionData = { a: string; b: string; kids: string[]; kind: PartnerKind; slot: number };

function PersonFlowNode({ data }: NodeProps<Node<PersonData>>) {
  const { person, selected, mine, life, draft, tag } = data;
  const surname = person.masked ? null : (person.lastName ?? person.firstName);
  return (
    <div
      className={`flex cursor-pointer items-center gap-3 rounded-2xl border bg-gradient-to-br from-white to-cream px-3 shadow-[0_10px_24px_-12px_rgba(53,88,114,0.55)] transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-12px_rgba(53,88,114,0.7)] ${
        draft
          ? "border-2 border-dashed border-ink bg-mist/30 ring-4 ring-mist/60"
          : selected
            ? "border-ink ring-4 ring-mist"
            : mine
              ? "border-ink/70 ring-2 ring-mist/70"
              : "border-sky/60"
      }`}
      style={{ width: NODE_W, height: NODE_H }}
    >
      <Handle id="l" type="target" position={Position.Left} className="!opacity-0" />
      <Handle id="t" type="target" position={Position.Top} className="!opacity-0" />
      <Avatar person={person} size={42} />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="flex min-w-0 items-center gap-1.5">
          <span
            className={`truncate text-base font-semibold ${draft && !person.nickname.trim() ? "italic text-ink/50" : "text-ink"}`}
          >
            {person.nickname}
          </span>
          {tag && (
            <span className="shrink-0 rounded-full bg-mist/60 px-1.5 py-px text-[10px] font-medium leading-4 text-ink">
              {tag}
            </span>
          )}
        </span>
        {surname && <span className="truncate text-xs text-ink/65">{surname}</span>}
        {life && <span className="truncate text-[11px] text-ink/55">{life}</span>}
      </span>
      <Handle id="r" type="source" position={Position.Right} className="!opacity-0" />
      <Handle id="b" type="source" position={Position.Bottom} className="!opacity-0" />
    </div>
  );
}

function UnionFlowNode() {
  return (
    <div className="h-full w-full rounded-full border-2 border-cream bg-sky shadow">
      <Handle id="l" type="target" position={Position.Left} className="!opacity-0" />
      <Handle id="r" type="source" position={Position.Right} className="!opacity-0" />
    </div>
  );
}

/** Orthogonal edge whose vertical segment sits at a fixed x, so edges of one family share one trunk. */
function TreeEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, style }: EdgeProps) {
  const [path] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 14,
    centerX: (data as { busX?: number } | undefined)?.busX,
  });
  return <BaseEdge id={id} path={path} style={style} />;
}

const nodeTypes = { person: PersonFlowNode, union: UnionFlowNode };
const edgeTypes = { tree: TreeEdge };

const DRAFT_ID = "__draft__";

/** The tree plus the person being added, wired up the way the saved person will be. */
function withDraft(
  tree: TreeData,
  rel: RelKind,
  anchorId: string,
  otherParentId: string,
  kind: PartnerKind,
): TreeData {
  const persons: PersonNode[] = [...tree.persons, { id: DRAFT_ID, nickname: "", gender: "unknown", masked: false }];
  const parentChild = [...tree.parentChild];
  const partnerships = [...tree.partnerships];
  const parentsOfAnchor = tree.parentChild.filter((r) => r.childId === anchorId).map((r) => r.parentId);
  if (rel === "child") {
    parentChild.push({ parentId: anchorId, childId: DRAFT_ID });
    if (otherParentId) parentChild.push({ parentId: otherParentId, childId: DRAFT_ID });
  } else if (rel === "parent") {
    parentChild.push({ parentId: DRAFT_ID, childId: anchorId });
    if (parentsOfAnchor.length === 1) {
      partnerships.push({ a: parentsOfAnchor[0], b: DRAFT_ID, kind: nextPartnerKind(tree, parentsOfAnchor[0]) });
    }
  } else if (rel === "sibling") {
    for (const parentId of parentsOfAnchor) parentChild.push({ parentId, childId: DRAFT_ID });
  } else {
    partnerships.push({ a: anchorId, b: DRAFT_ID, kind });
  }
  return { persons, parentChild, partnerships };
}

/**
 * Left-to-right layout built from "family units". Everyone linked by a partnership
 * (spouse or girlfriend) belongs to one unit, drawn as a tight vertical stack of cards, so
 * partners always sit right next to each other. dagre only positions whole units
 * (one per generation column); the little junction dot for a couple's children is
 * then placed by hand just right of the couple. A couple with no children has no
 * dot at all: a short vertical bar between the two cards joins them instead.
 */
function layout(tree: TreeData) {
  const { byId, parentsOf, childrenOf, partnersOf, partnerKind } = buildIndex(tree);
  const keyOf = (a: string, b: string) => [a, b].sort().join("|");
  const kindOf = (a: string, b: string): PartnerKind => partnerKind.get(keyOf(a, b)) ?? "spouse";
  const hasParents = (id: string) => (parentsOf.get(id)?.length ?? 0) > 0;

  // 1. Units = connected groups of partners.
  const orderUnit = (members: string[]) => {
    if (members.length < 3) {
      return [...members].sort((a, b) => Number(hasParents(b)) - Number(hasParents(a)));
    }
    const degree = (id: string) => (partnersOf.get(id) ?? []).filter((x) => members.includes(x)).length;
    const start = [...members].sort(
      (a, b) => degree(b) - degree(a) || Number(hasParents(b)) - Number(hasParents(a)),
    )[0];
    const spouses = members.filter(
      (m) => m !== start && (partnersOf.get(start) ?? []).includes(m) && kindOf(start, m) === "spouse",
    );
    const rest = members.filter((m) => m !== start && !spouses.includes(m));
    return [...spouses, start, ...rest]; // spouse above, girlfriends below
  };

  const unitOf = new Map<string, number>();
  const units: string[][] = [];
  for (const p of tree.persons) {
    if (unitOf.has(p.id)) continue;
    const members: string[] = [];
    const queue = [p.id];
    unitOf.set(p.id, units.length);
    while (queue.length) {
      const id = queue.shift()!;
      members.push(id);
      for (const other of partnersOf.get(id) ?? []) {
        if (byId.has(other) && !unitOf.has(other)) {
          unitOf.set(other, units.length);
          queue.push(other);
        }
      }
    }
    units.push(orderUnit(members));
  }

  // 2. dagre places the units (rank = generation).
  const unitHeight = (n: number) => n * NODE_H + (n - 1) * UNIT_GAP;
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "LR", nodesep: 40, ranksep: 170 });
  g.setDefaultEdgeLabel(() => ({}));
  units.forEach((members, i) => g.setNode(`unit:${i}`, { width: NODE_W, height: unitHeight(members.length) }));
  // Edges are added in the same top-to-bottom order as the parents are stacked, so dagre keeps
  // each couple's children next to each other and in matching order (fewer crossing lines).
  const seenUnitEdge = new Set<string>();
  units.forEach((members, a) => {
    const childRank = new Map<string, { sum: number; n: number }>();
    members.forEach((parent, idx) => {
      for (const r of tree.parentChild) {
        if (r.parentId !== parent || !byId.has(r.childId)) continue;
        const cur = childRank.get(r.childId) ?? { sum: 0, n: 0 };
        childRank.set(r.childId, { sum: cur.sum + idx, n: cur.n + 1 });
      }
    });
    const ordered = [...childRank.entries()].sort((x, y) => x[1].sum / x[1].n - y[1].sum / y[1].n);
    for (const [child] of ordered) {
      const b = unitOf.get(child);
      if (b === undefined || a === b) continue;
      const k = `${a}>${b}`;
      if (seenUnitEdge.has(k)) continue;
      seenUnitEdge.add(k);
      g.setEdge(`unit:${a}`, `unit:${b}`);
    }
  });
  dagre.layout(g);

  // A person with partners on both sides: put the partner whose children sit higher on top, so the
  // couples' child lines do not have to cross.
  const childY = (parent: string, withPartner?: string) => {
    const ys = (childrenOf.get(parent) ?? [])
      .filter((c) => byId.has(c) && (withPartner === undefined || (parentsOf.get(c) ?? []).includes(withPartner)))
      .map((c) => g.node(`unit:${unitOf.get(c)}`).y);
    return ys.length ? ys.reduce((x, y) => x + y, 0) / ys.length : null;
  };
  units.forEach((members, i) => {
    if (members.length !== 3) return;
    const [first, mid, last] = members;
    const yFirst = childY(first, mid) ?? childY(first);
    const yLast = childY(last, mid) ?? childY(last);
    if (yFirst !== null && yLast !== null && yFirst > yLast) units[i] = [last, mid, first];
  });

  const personPos = new Map<string, { x: number; y: number }>();
  units.forEach((members, i) => {
    const n = g.node(`unit:${i}`);
    const top = n.y - unitHeight(members.length) / 2;
    members.forEach((id, k) => personPos.set(id, { x: n.x - NODE_W / 2, y: top + k * (NODE_H + UNIT_GAP) }));
  });
  const centerY = (id: string) => personPos.get(id)!.y + NODE_H / 2;
  const rightOf = (id: string) => personPos.get(id)!.x + NODE_W;

  // 3. Edges, couple dots, and the short bars between partners.
  const edges: Edge[] = [];
  const edgeIds = new Set<string>();
  const addEdge = (
    id: string,
    source: string,
    target: string,
    opts: {
      sh: string;
      th: string;
      type: "tree" | "straight";
      busX?: number;
      dashed?: boolean;
      color?: string;
      width?: number;
    },
  ) => {
    if (edgeIds.has(id)) return;
    edgeIds.add(id);
    edges.push({
      id,
      source,
      target,
      sourceHandle: opts.sh,
      targetHandle: opts.th,
      type: opts.type,
      data: opts.busX === undefined ? undefined : { busX: opts.busX },
      style: {
        stroke: opts.color ?? SKY,
        strokeWidth: opts.width ?? 2,
        strokeDasharray: opts.dashed ? "5 5" : undefined,
      },
    } as Edge);
  };

  const dots = new Map<string, UnionData>();
  const pending: (() => void)[] = []; // children edges: need the trunk slots decided first
  for (const [child, rawParents] of parentsOf) {
    if (!byId.has(child)) continue;
    const parents = rawParents.filter((p) => byId.has(p));
    let pair: [string, string] | null = null;
    for (let i = 0; i < parents.length && !pair; i++) {
      for (let j = i + 1; j < parents.length && !pair; j++) {
        if ((partnersOf.get(parents[i]) ?? []).includes(parents[j])) pair = [parents[i], parents[j]];
      }
    }
    if (pair) {
      const key = keyOf(pair[0], pair[1]);
      let dot = dots.get(key);
      if (!dot) {
        dot = { a: pair[0], b: pair[1], kids: [], kind: kindOf(pair[0], pair[1]), slot: 0 };
        dots.set(key, dot);
      }
      dot.kids.push(child);
      const owner = dot;
      pending.push(() =>
        addEdge(`u:${key}->${child}`, `u:${key}`, child, {
          sh: "r",
          th: "l",
          type: "tree",
          busX: rightOf(pair![0]) + BUS + owner.slot * BUS_STEP,
        }),
      );
      for (const p of parents) {
        if (p !== pair[0] && p !== pair[1]) {
          addEdge(`${p}->${child}`, p, child, { sh: "r", th: "l", type: "tree", busX: rightOf(p) + SOLO_BUS });
        }
      }
    } else {
      for (const p of parents) {
        addEdge(`${p}->${child}`, p, child, { sh: "r", th: "l", type: "tree", busX: rightOf(p) + SOLO_BUS });
      }
    }
  }

  // Couples that share a person: the upper couple gets the trunk closest to the cards, so their lines
  // never have to cross the lower couple's trunk.
  const dotInfo = [...dots.values()].map((d) => ({ d, y: (centerY(d.a) + centerY(d.b)) / 2 }));
  for (const x of dotInfo) {
    x.d.slot = dotInfo.filter(
      (o) => o !== x && o.y < x.y && [o.d.a, o.d.b].some((p) => p === x.d.a || p === x.d.b),
    ).length;
  }
  pending.forEach((run) => run());

  const unionNodes: Node<UnionData>[] = [];
  for (const [key, d] of dots) {
    const x = rightOf(d.a) + DOT;
    const y = (centerY(d.a) + centerY(d.b)) / 2;
    unionNodes.push({
      id: `u:${key}`,
      type: "union",
      position: { x: x - UNION / 2, y: y - UNION / 2 },
      data: d,
      style: { width: UNION, height: UNION },
      selectable: false,
      draggable: false,
    });
    for (const p of [d.a, d.b]) {
      addEdge(`${p}->u:${key}`, p, `u:${key}`, {
        sh: "r",
        th: "l",
        type: "tree",
        busX: rightOf(p) + BRACKET,
        dashed: d.kind === "girlfriend",
      });
    }
  }

  // Partners that sit next to each other get a short bar: solid = spouse, dashed = girlfriend.
  for (const s of tree.partnerships) {
    const members = units[unitOf.get(s.a) ?? -1];
    if (!members) continue;
    const ia = members.indexOf(s.a);
    const ib = members.indexOf(s.b);
    if (Math.abs(ia - ib) !== 1) continue;
    if (dots.has(keyOf(s.a, s.b))) continue; // couples with children are joined by the curved bracket only
    const [top, bottom] = ia < ib ? [s.a, s.b] : [s.b, s.a];
    addEdge(`link:${top}|${bottom}`, top, bottom, {
      sh: "b",
      th: "t",
      type: "straight",
      dashed: s.kind === "girlfriend",
      color: s.kind === "girlfriend" ? SKY : INK,
      width: 3,
    });
  }

  return { personPos, unionNodes, edges };
}

interface Props {
  tree: TreeData;
  highlightId: string | null;
  hint: string;
  t: Dict;
  lang: Lang;
  canEdit: boolean;
  canDelete: boolean;
  today: string;
}

const FIT = { padding: 0.3, maxZoom: 1.1 }; // roomy enough to clear the search box and controls

// Phones in portrait cannot show a wide left-to-right tree legibly, so there we
// zoom to the relevant branch instead of fitting everyone into view.
const isNarrow = () => window.matchMedia("(max-width: 639px)").matches;

function Inner({ tree, highlightId, hint, t, lang, canEdit, canDelete, today }: Props) {
  const { fitView } = useReactFlow();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const firstRun = useRef(true);

  // While adding someone, lay the tree out with their (dashed) card already in place.
  const dRel = draft?.rel ?? null;
  const dAnchor = draft?.anchorId ?? null;
  const dOther = draft?.otherParentId ?? "";
  const dNickname = draft?.nickname ?? "";
  const dLastName = draft?.lastName ?? "";
  const dGender = draft?.gender ?? "unknown";
  const dKind = draft?.kind ?? "spouse";
  const layoutTree = useMemo(
    () => (dRel && dAnchor ? withDraft(tree, dRel, dAnchor, dOther, dKind) : tree),
    [tree, dRel, dAnchor, dOther, dKind],
  );

  const base = useMemo(() => layout(layoutTree), [layoutTree]);
  const startNodes = useMemo(() => {
    const id = pickDefaultFocus(tree, highlightId);
    return id ? [...scopeFor(tree, id, 2)].map((x) => ({ id: x })) : undefined;
  }, [tree, highlightId]);
  const scope = useMemo(
    () => (selectedId ? scopeFor(layoutTree, selectedId, 2) : null),
    [layoutTree, selectedId],
  );

  // Which union (couple) dots light up: both partners in scope, or one partner plus a shared child.
  const unionScope = useMemo(() => {
    const ids = new Set<string>();
    if (!scope) return ids;
    for (const u of base.unionNodes) {
      const { a, b, kids } = u.data;
      const both = scope.has(a) && scope.has(b);
      const viaChild = (scope.has(a) || scope.has(b)) && kids.some((k) => scope.has(k));
      if (both || viaChild) ids.add(u.id);
    }
    return ids;
  }, [base, scope]);

  const gfTagged = useMemo(() => girlfriendIds(layoutTree), [layoutTree]);

  const nodes = useMemo(() => {
    const persons: Node[] = layoutTree.persons.map((raw) => {
      const isDraft = raw.id === DRAFT_ID;
      const p: PersonNode = isDraft
        ? { ...raw, nickname: dNickname || t.newPerson, lastName: dLastName || null, gender: dGender }
        : raw;
      return {
        id: p.id,
        type: "person",
        position: base.personPos.get(p.id)!,
        data: {
          person: p,
          selected: p.id === selectedId && !isDraft,
          mine: p.id === highlightId,
          life: isDraft ? null : (lifeInfo(p, today, lang, t.yearsUnit)?.value ?? null),
          draft: isDraft,
          tag: gfTagged.has(p.id) ? t.girlfriend : null,
        },
        style: { opacity: !scope || scope.has(p.id) ? 1 : 0.2, transition: "opacity .25s" },
      };
    });
    const unions: Node[] = base.unionNodes.map((u) => ({
      ...u,
      style: { ...u.style, opacity: !scope || unionScope.has(u.id) ? 1 : 0.2, transition: "opacity .25s" },
    }));
    return [...persons, ...unions];
  }, [layoutTree, base, scope, unionScope, selectedId, highlightId, today, lang, t.yearsUnit, t.newPerson, t.girlfriend, gfTagged, dNickname, dLastName, dGender]);

  const edges = useMemo(() => {
    const lit = (id: string) => (scope ? scope.has(id) || unionScope.has(id) : true);
    return base.edges.map((e) => ({
      ...e,
      style: {
        ...e.style,
        ...(e.source.includes(DRAFT_ID) || e.target.includes(DRAFT_ID)
          ? { stroke: INK, strokeDasharray: "7 6" }
          : {}),
        opacity: lit(e.source) && lit(e.target) ? 1 : 0.12,
        transition: "opacity .25s",
      },
    }));
  }, [base, scope, unionScope]);

  // Zoom to the highlighted relatives (or back to everyone). Wait a beat so the
  // canvas has been resized for the side panel first.
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const narrow = isNarrow();
      if (scope) {
        fitView({
          nodes: [...scope].map((id) => ({ id })),
          duration: 600,
          padding: 0.3,
          minZoom: narrow ? 0.6 : 0.1,
          maxZoom: 1.2,
        });
      } else if (!narrow) {
        fitView({ duration: 600, ...FIT });
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [selectedId, scope, fitView]);

  const selected = selectedId ? tree.persons.find((p) => p.id === selectedId) : undefined;
  const stats = selected ? computeStats(tree, selected.id) : null;
  const pick = (id: string | null) => {
    setDraft(null);
    setSelectedId(id);
  };
  const checkRel = (rel: RelKind): AddCheck =>
    selected ? checkAdd(tree, rel, selected.id) : { ok: false, reason: "needParent" };
  const startDraft = (rel: RelKind): AddCheck => {
    if (!selected || !stats) return { ok: false, reason: "needParent" };
    const check = checkAdd(tree, rel, selected.id);
    if (!check.ok) return check;
    setDraft({
      kind: rel === "partner" ? nextPartnerKind(tree, selected.id) : "spouse",
      note: check.note,
      rel,
      anchorId: selected.id,
      nickname: "",
      lastName: "",
      gender: "unknown",
      otherParentId: rel === "child" && stats.partners.length === 1 ? stats.partners[0].id : "",
    });
    return check;
  };
  const draftAnchor = draft ? tree.persons.find((p) => p.id === draft.anchorId) : undefined;
  const draftPartners = draft ? (computeStats(tree, draft.anchorId)?.partners ?? []) : [];
  const searchable = useMemo(
    () =>
      tree.persons.map((p) => ({
        id: p.id,
        nickname: p.nickname,
        firstName: p.firstName,
        lastName: p.lastName,
      })),
    [tree],
  );

  return (
    <div className="relative h-full w-full">
      <div className={`h-full w-full ${selected ? "pr-[calc(min(22rem,60vw)+1rem)] max-md:portrait:pb-[52%] max-md:portrait:pr-0" : ""}`}>
        <ReactFlow
          className="!bg-transparent"
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodesConnectable={false}
          nodesDraggable={false}
          elementsSelectable={false}
          fitView
          fitViewOptions={FIT}
          minZoom={0.1}
          maxZoom={1.6}
          onNodeClick={(_, node) => {
            if (node.type === "person" && node.id !== DRAFT_ID) pick(node.id);
          }}
          onInit={(rf) => {
            if (isNarrow() && startNodes) {
              rf.fitView({ nodes: startNodes, padding: 0.2, minZoom: 0.7, maxZoom: 1.1 });
            }
          }}
          // A stray tap on empty space must not throw away a half-typed new person.
          onPaneClick={() => {
            if (!draft) setSelectedId(null);
          }}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={26} size={1.6} color={SKY} style={{ opacity: 0.35 }} />
          <Controls showInteractive={false} position="bottom-left" />
          <MiniMap
            pannable
            zoomable
            position="bottom-left"
            className="!hidden sm:!block"
            style={{ backgroundColor: "rgba(247, 248, 240, 0.8)", marginLeft: 64 }}
            nodeColor={(n) => (n.type === "union" ? INK : SKY)}
            nodeStrokeWidth={0}
            maskColor="rgba(156, 213, 255, 0.28)"
          />
          <Panel position="top-left" className="!m-3 w-[min(20rem,calc(100vw-2rem))]">
            <PersonSearch
              people={searchable}
              placeholder={t.searchPlaceholder}
              noResults={t.noResults}
              onPick={pick}
            />
          </Panel>
          {!selected && (
            <Panel position="bottom-center" className="!mb-3 hidden sm:block">
              <p className="rounded-full bg-cream/80 px-4 py-1.5 text-sm text-ink shadow ring-1 ring-sky/40 backdrop-blur">
                {hint}
              </p>
            </Panel>
          )}
        </ReactFlow>
      </div>

      {draft && draftAnchor ? (
        <DraftPanel
          key={`${draft.rel}:${draft.anchorId}`}
          draft={draft}
          anchor={draftAnchor}
          partners={draftPartners}
          t={t}
          onChange={(patch) => setDraft((d) => (d ? { ...d, ...patch } : d))}
          onCancel={() => setDraft(null)}
          onSaved={(id) => pick(id)}
        />
      ) : (
        selected &&
        stats && (
          <PersonPanel
            key={selected.id}
            person={selected}
            stats={stats}
            today={today}
            t={t}
            lang={lang}
            canEdit={canEdit}
            canDelete={canDelete}
            onStartDraft={startDraft}
            check={checkRel}
            onClose={() => setSelectedId(null)}
          />
        )
      )}
    </div>
  );
}

export default function FullTree(props: Props) {
  return (
    <ReactFlowProvider>
      <Inner {...props} />
    </ReactFlowProvider>
  );
}
