"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dagre from "@dagrejs/dagre";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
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
import { pickDefaultFocus } from "@/lib/hourglass";
import { computeStats, lifeInfo, scopeFor } from "@/lib/stats";
import type { PersonNode, TreeData } from "@/lib/types";

const NODE_W = 208;
const NODE_H = 68;
const UNION = 12;

// Palette
const INK = "#355872";
const SKY = "#7AAACE";

type PersonData = { person: PersonNode; selected: boolean; mine: boolean; life: string | null; draft: boolean };
type UnionData = { a: string; b: string; kids: string[] };

function PersonFlowNode({ data }: NodeProps<Node<PersonData>>) {
  const { person, selected, mine, life, draft } = data;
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
      <Handle type="target" position={Position.Left} className="!opacity-0" />
      <Avatar person={person} size={42} />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className={`truncate text-base font-semibold ${draft && !person.nickname.trim() ? "italic text-ink/50" : "text-ink"}`}>
          {person.nickname}
        </span>
        {surname && <span className="truncate text-xs text-ink/65">{surname}</span>}
        {life && <span className="truncate text-[11px] text-ink/55">{life}</span>}
      </span>
      <Handle type="source" position={Position.Right} className="!opacity-0" />
    </div>
  );
}

function UnionFlowNode() {
  return (
    <div className="h-full w-full rounded-full border-2 border-cream bg-sky shadow">
      <Handle type="target" position={Position.Left} className="!opacity-0" />
      <Handle type="source" position={Position.Right} className="!opacity-0" />
    </div>
  );
}

const nodeTypes = { person: PersonFlowNode, union: UnionFlowNode };

const DRAFT_ID = "__draft__";

/** The tree plus the person being added, wired up the way the saved person will be. */
function withDraft(tree: TreeData, rel: RelKind, anchorId: string, otherParentId: string): TreeData {
  const persons: PersonNode[] = [...tree.persons, { id: DRAFT_ID, nickname: "", gender: "unknown", masked: false }];
  const parentChild = [...tree.parentChild];
  const partnerships = [...tree.partnerships];
  const parentsOfAnchor = tree.parentChild.filter((r) => r.childId === anchorId).map((r) => r.parentId);
  if (rel === "child") {
    parentChild.push({ parentId: anchorId, childId: DRAFT_ID });
    if (otherParentId) parentChild.push({ parentId: otherParentId, childId: DRAFT_ID });
  } else if (rel === "parent") {
    parentChild.push({ parentId: DRAFT_ID, childId: anchorId });
    if (parentsOfAnchor.length === 1) partnerships.push({ a: parentsOfAnchor[0], b: DRAFT_ID });
  } else if (rel === "sibling") {
    for (const parentId of parentsOfAnchor) parentChild.push({ parentId, childId: DRAFT_ID });
  } else {
    partnerships.push({ a: anchorId, b: DRAFT_ID });
  }
  return { persons, parentChild, partnerships };
}

/**
 * Left-to-right layout. Each couple becomes a tiny "union" node: both partners
 * point to it and their children hang after it, so partners stay together.
 */
function layout(tree: TreeData) {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "LR", nodesep: 24, ranksep: 96 });
  g.setDefaultEdgeLabel(() => ({}));

  const parentsOf = new Map<string, Set<string>>();
  for (const r of tree.parentChild) {
    if (!parentsOf.has(r.childId)) parentsOf.set(r.childId, new Set());
    parentsOf.get(r.childId)!.add(r.parentId);
  }

  const unionKey = (a: string, b: string) => [a, b].sort().join("|");
  const unions = new Map<string, UnionData>();
  for (const s of tree.partnerships) unions.set(unionKey(s.a, s.b), { a: s.a, b: s.b, kids: [] });

  const edges: Edge[] = [];
  const edgeIds = new Set<string>();
  const addEdge = (source: string, target: string) => {
    const id = `${source}->${target}`;
    if (edgeIds.has(id)) return;
    edgeIds.add(id);
    g.setEdge(source, target);
    edges.push({
      id,
      source,
      target,
      type: "smoothstep",
      pathOptions: { borderRadius: 18 },
      style: { stroke: SKY, strokeWidth: 2 },
    } as Edge);
  };

  for (const p of tree.persons) g.setNode(p.id, { width: NODE_W, height: NODE_H });
  for (const [key, u] of unions) {
    g.setNode(`u:${key}`, { width: UNION, height: UNION });
    addEdge(u.a, `u:${key}`);
    addEdge(u.b, `u:${key}`);
  }

  for (const [child, parents] of parentsOf) {
    const list = [...parents];
    // Find a couple among this child's parents; otherwise connect parents directly.
    let used = false;
    for (let i = 0; i < list.length && !used; i++) {
      for (let j = i + 1; j < list.length && !used; j++) {
        const key = unionKey(list[i], list[j]);
        const u = unions.get(key);
        if (u) {
          addEdge(`u:${key}`, child);
          u.kids.push(child);
          used = true;
        }
      }
    }
    if (!used) for (const parent of list) addEdge(parent, child);
  }

  dagre.layout(g);

  const personPos = new Map<string, { x: number; y: number }>();
  for (const p of tree.persons) {
    const pos = g.node(p.id);
    personPos.set(p.id, { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 });
  }
  const unionNodes: Node<UnionData>[] = [];
  for (const [key, u] of unions) {
    const pos = g.node(`u:${key}`);
    unionNodes.push({
      id: `u:${key}`,
      type: "union",
      position: { x: pos.x - UNION / 2, y: pos.y - UNION / 2 },
      data: u,
      style: { width: UNION, height: UNION },
      selectable: false,
      draggable: false,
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
  const layoutTree = useMemo(
    () => (dRel && dAnchor ? withDraft(tree, dRel, dAnchor, dOther) : tree),
    [tree, dRel, dAnchor, dOther],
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
        },
        style: { opacity: !scope || scope.has(p.id) ? 1 : 0.2, transition: "opacity .25s" },
      };
    });
    const unions: Node[] = base.unionNodes.map((u) => ({
      ...u,
      style: { ...u.style, opacity: !scope || unionScope.has(u.id) ? 1 : 0.2, transition: "opacity .25s" },
    }));
    return [...persons, ...unions];
  }, [layoutTree, base, scope, unionScope, selectedId, highlightId, today, lang, t.yearsUnit, t.newPerson, dNickname, dLastName, dGender]);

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
        fitView({ duration: 600, padding: 0.25, maxZoom: 1.1 });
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
  const startDraft = (rel: RelKind) => {
    if (!selected || !stats) return;
    setDraft({
      rel,
      anchorId: selected.id,
      nickname: "",
      lastName: "",
      gender: "unknown",
      otherParentId: rel === "child" && stats.partners.length === 1 ? stats.partners[0].id : "",
    });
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
          nodesConnectable={false}
          nodesDraggable={false}
          elementsSelectable={false}
          fitView
          fitViewOptions={{ padding: 0.25, maxZoom: 1.1 }}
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
