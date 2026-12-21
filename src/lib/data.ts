import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  roleAtLeast,
  type Gender,
  type PartnerKind,
  type PersonNode,
  type Role,
  type TreeData,
  type Viewer,
} from "@/lib/types";

export const getViewer = cache(async (): Promise<Viewer> => {
  const empty: Viewer = {
    configured: isSupabaseConfigured(),
    userId: null,
    email: null,
    displayName: null,
    role: null,
    personId: null,
  };
  if (!empty.configured) return empty;

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return empty;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name, email, person_id")
    .eq("user_id", data.user.id)
    .maybeSingle();

  return {
    configured: true,
    userId: data.user.id,
    email: profile?.email ?? data.user.email ?? null,
    displayName: profile?.display_name ?? null,
    role: (profile?.role as Role | undefined) ?? "pending",
    personId: profile?.person_id ?? null,
  };
});

/** For pages/actions that need a minimum role. Redirects to login otherwise. */
export async function requireRole(min: Role): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer.userId) redirect("/login");
  if (!roleAtLeast(viewer.role, min)) redirect("/?denied=1");
  return viewer;
}

interface PublicTreeJson {
  persons: { id: string; nickname_masked: string; gender: Gender }[];
  parent_child: { parent_id: string; child_id: string }[];
  partnerships: { person_a: string; person_b: string }[];
}

const emptyTree: TreeData = { persons: [], parentChild: [], partnerships: [] };

/**
 * Members and above get full data through RLS-protected tables.
 * Everyone else (anonymous or pending) only gets the pre-masked public_tree() RPC.
 */
export async function getTree(viewer: Viewer): Promise<TreeData> {
  if (!viewer.configured) return emptyTree;
  const supabase = await createClient();

  if (!roleAtLeast(viewer.role, "member")) {
    const { data, error } = await supabase.rpc("public_tree");
    if (error || !data) return emptyTree;
    const json = data as PublicTreeJson;
    return {
      persons: json.persons.map((p) => ({
        id: p.id,
        nickname: p.nickname_masked,
        gender: p.gender,
        masked: true,
      })),
      parentChild: json.parent_child.map((r) => ({ parentId: r.parent_id, childId: r.child_id })),
      // Anonymous viewers never learn the kind of a relationship.
      partnerships: json.partnerships.map((r) => ({ a: r.person_a, b: r.person_b, kind: "spouse" as const })),
    };
  }

  const [persons, pc, psWithKind] = await Promise.all([
    supabase.from("persons").select("*").is("deleted_at", null).order("created_at"),
    supabase.from("parent_child").select("parent_id, child_id"),
    supabase.from("partnerships").select("person_a, person_b, kind"),
  ]);
  // Before migration 0002 is applied the `kind` column does not exist: fall back so nothing disappears.
  const ps = psWithKind.error
    ? await supabase.from("partnerships").select("person_a, person_b")
    : psWithKind;

  const rows = persons.data ?? [];
  const paths = rows.map((r) => r.pfp_path as string | null).filter((p): p is string => !!p);
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage.from("avatars").createSignedUrls(paths, 60 * 60);
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl);
    }
  }

  const nodes: PersonNode[] = rows.map((r) => ({
    id: r.id,
    nickname: r.nickname,
    gender: r.gender,
    masked: false,
    firstName: r.first_name,
    lastName: r.last_name,
    birthDate: r.birth_date,
    deathDate: r.death_date,
    isLiving: r.is_living,
    notes: r.notes,
    pfpUrl: r.pfp_path ? (signed.get(r.pfp_path) ?? null) : null,
  }));
  const ids = new Set(nodes.map((n) => n.id));

  return {
    persons: nodes,
    parentChild: (pc.data ?? [])
      .filter((r) => ids.has(r.parent_id) && ids.has(r.child_id))
      .map((r) => ({ parentId: r.parent_id, childId: r.child_id })),
    partnerships: ((ps.data ?? []) as { person_a: string; person_b: string; kind?: string }[])
      .filter((r) => ids.has(r.person_a) && ids.has(r.person_b))
      .map((r) => ({ a: r.person_a, b: r.person_b, kind: (r.kind === "girlfriend" ? "girlfriend" : "spouse") as PartnerKind })),
  };
}
