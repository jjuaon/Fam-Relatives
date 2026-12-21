"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import dagre from "@dagrejs/dagre";
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { PersonNode, TreeData } from "@/lib/types";
import { Avatar, GenderIcon, genderTone } from "@/components/PersonCard";

const NODE_W = 170;
const NODE_H = 76;
const UNION = 10;

type PersonData = { person: PersonNode };

function PersonFlowNode({ data }: NodeProps<Node<PersonData>>) {
  const { person } = data;
  return (
    <div
      className={`flex cursor-pointer items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-sm ring-1 ${genderTone[person.gender].split(" ").pop()}`}
      style={{ width: NODE_W, height: NODE_H }}
    >
      <Handle type="target" position={Position.Top} className="!opacity-0" />
      <Avatar person={person} size={44} />
      <span className="flex min-w-0 items-center gap-1 text-base font-semibold">
        <GenderIcon gender={person.gender} className="shrink-0 text-xs opacity-70" />
        <span className="truncate">{person.nickname}</span>
      </span>
      <Handle type="source" position={Position.Bottom} className="!opacity-0" />
    </div>
  );
}

function UnionFlowNode() {
  return (
    <div className="h-full w-full rounded-full bg-amber-600">
      <Handle type="target" position={Position.Top} className="!opacity-0" />
      <Handle type="source" position={Position.Bottom} className="!opacity-0" />
    </div>
  );
}

const nodeTypes = { person: PersonFlowNode, union: UnionFlowNode };

/**
 * Each couple becomes a tiny "union" node: both partners point to it and their
 * children hang below it. That keeps partners side by side in the dagre layout.
 */
function layout(tree: TreeData): { nodes: Node[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "TB", nodesep: 36, ranksep: 70 });
  g.setDefaultEdgeLabel(() => ({}));

  const parentsOf = new Map<string, Set<string>>();
  for (const r of tree.parentChild) {
    if (!parentsOf.has(r.childId)) parentsOf.set(r.childId, new Set());
    parentsOf.get(r.childId)!.add(r.parentId);
  }

  const unionKey = (a: string, b: string) => [a, b].sort().join("|");
  const unions = new Map<string, [string, string]>();
  for (const s of tree.partnerships) unions.set(unionKey(s.a, s.b), [s.a, s.b]);

  const edges: Edge[] = [];
  const edgeIds = new Set<string>();
  const addEdge = (source: string, target: string, dashed = false) => {
    const id = `${source}->${target}`;
    if (edgeIds.has(id)) return;
    edgeIds.add(id);
    g.setEdge(source, target);
    edges.push({
      id,
      source,
      target,
      type: "smoothstep",
      style: { stroke: "#a8a29e", strokeWidth: 1.5, strokeDasharray: dashed ? "4 3" : undefined },
    });
  };

  for (const p of tree.persons) g.setNode(p.id, { width: NODE_W, height: NODE_H });
  for (const [key, [a, b]] of unions) {
    g.setNode(`u:${key}`, { width: UNION, height: UNION });
    addEdge(a, `u:${key}`);
    addEdge(b, `u:${key}`);
  }

  for (const [child, parents] of parentsOf) {
    const list = [...parents];
    // Find a couple among this child's parents; otherwise connect parents directly.
    let used = false;
    for (let i = 0; i < list.length && !used; i++) {
      for (let j = i + 1; j < list.length && !used; j++) {
        const key = unionKey(list[i], list[j]);
        if (unions.has(key)) {
          addEdge(`u:${key}`, child);
          used = true;
        }
      }
    }
    if (!used) for (const parent of list) addEdge(parent, child);
  }

  dagre.layout(g);

  const nodes: Node[] = tree.persons.map((p) => {
    const pos = g.node(p.id);
    return {
      id: p.id,
      type: "person",
      position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 },
      data: { person: p },
    };
  });
  for (const key of unions.keys()) {
    const pos = g.node(`u:${key}`);
    nodes.push({
      id: `u:${key}`,
      type: "union",
      position: { x: pos.x - UNION / 2, y: pos.y - UNION / 2 },
      data: {},
      style: { width: UNION, height: UNION },
      selectable: false,
      draggable: false,
    });
  }
  return { nodes, edges };
}

export default function FullTree({ tree }: { tree: TreeData }) {
  const router = useRouter();
  const { nodes, edges } = useMemo(() => layout(tree), [tree]);

  return (
    <div className="h-[calc(100vh-9rem)] min-h-[420px] w-full rounded-2xl bg-white ring-1 ring-stone-200">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        nodesConnectable={false}
        nodesDraggable={false}
        fitView
        minZoom={0.1}
        onNodeClick={(_, node) => {
          if (node.type === "person") router.push(`/?p=${node.id}`);
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable />
      </ReactFlow>
    </div>
  );
}
