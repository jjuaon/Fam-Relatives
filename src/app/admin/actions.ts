"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/data";
import { maskNickname } from "@/lib/mask";
import { siteOrigin } from "@/lib/origin";
import { getDict } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { GENDERS, ROLES, roleAtLeast } from "@/lib/types";

const uuid = z.string().uuid();

const dateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable();

const personSchema = z.object({
  nickname: z.string().trim().min(1).max(60),
  first_name: z.string().trim().max(80).nullable(),
  last_name: z.string().trim().max(80).nullable(),
  gender: z.enum(GENDERS),
  birth_date: dateField,
  death_date: dateField,
  is_living: z.boolean(),
  notes: z.string().trim().max(2000).nullable(),
});

const text = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
};

function parsePerson(fd: FormData) {
  return personSchema.parse({
    nickname: text(fd, "nickname") ?? "",
    first_name: text(fd, "first_name"),
    last_name: text(fd, "last_name"),
    gender: text(fd, "gender") ?? "unknown",
    birth_date: text(fd, "birth_date"),
    death_date: text(fd, "death_date"),
    is_living: fd.get("is_living") === "on",
    notes: text(fd, "notes"),
  });
}

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

async function uploadPfp(personId: string, file: File | null): Promise<string | null> {
  if (!file || file.size === 0) return null;
  const ext = MIME_EXT[file.type];
  if (!ext || file.size > 2 * 1024 * 1024) throw new Error("Photo must be JPG/PNG/WebP up to 2 MB");
  const supabase = await createClient();
  const path = `${personId}/${randomBytes(8).toString("hex")}.${ext}`;
  const { error } = await supabase.storage.from("avatars").upload(path, file, {
    contentType: file.type,
  });
  if (error) throw error;
  return path;
}

// ------------------------------------------------------------------ people

const REL = z.enum(["child", "parent", "sibling", "partner"]);
type Rel = z.infer<typeof REL>;
type Supabase = Awaited<ReturnType<typeof createClient>>;

const ignoreDuplicate = (error: { code?: string } | null) => {
  if (error && error.code !== "23505") throw error;
};

/** One spouse per person; anyone after that is saved as girlfriend. */
async function partnerKindFor(supabase: Supabase, ...ids: string[]): Promise<"spouse" | "girlfriend"> {
  // These ids go into a PostgREST filter string, so they must be plain UUIDs (no filter syntax).
  const list = ids.map((i) => uuid.parse(i)).join(",");
  const { data, error } = await supabase
    .from("partnerships")
    .select("id")
    .eq("kind", "spouse")
    .or(`person_a.in.(${list}),person_b.in.(${list})`)
    .limit(1);
  // No `kind` column yet (migration 0002 not applied): behave like before.
  if (error) return "spouse";
  return data && data.length > 0 ? "girlfriend" : "spouse";
}

/** Inserts a partnership; falls back to the old shape if migration 0002 (kind column) is not applied yet. */
async function insertPartnership(supabase: Supabase, a: string, b: string, kind: "spouse" | "girlfriend") {
  let { error } = await supabase.from("partnerships").insert({ person_a: a, person_b: b, kind });
  if (error && /kind/i.test(error.message ?? "") && kind === "spouse") {
    ({ error } = await supabase.from("partnerships").insert({ person_a: a, person_b: b }));
  }
  return error;
}

/** Checked BEFORE the new person is inserted, so a failure never leaves an orphan behind. */
async function assertCanLink(supabase: Supabase, rel: Rel, anchorId: string) {
  if (rel !== "parent" && rel !== "sibling") return;
  const { t } = await getDict();
  const { data } = await supabase.from("parent_child").select("parent_id").eq("child_id", anchorId);
  const count = data?.length ?? 0;
  if (rel === "parent" && count >= 2) throw new Error(t.errParentsFull);
  if (rel === "sibling" && count === 0) throw new Error(t.errNeedParent);
}

/**
 * Connects a freshly created person to `anchorId`:
 *  child   -> anchor (and optionally the other parent) become the new person's parents
 *  parent  -> new person becomes a parent of anchor; two parents are also made partners
 *  sibling -> new person gets the same parents as the anchor
 *  partner -> a partnership with the anchor (spouse, or girlfriend if the anchor already has a spouse)
 */
async function linkRelative(
  supabase: Supabase,
  rel: Rel,
  anchorId: string,
  newId: string,
  otherParentId?: string | null,
) {
  if (rel === "child") {
    ignoreDuplicate((await supabase.from("parent_child").insert({ parent_id: anchorId, child_id: newId })).error);
    if (otherParentId && otherParentId !== anchorId) {
      ignoreDuplicate(
        (await supabase.from("parent_child").insert({ parent_id: otherParentId, child_id: newId })).error,
      );
    }
  } else if (rel === "parent") {
    ignoreDuplicate((await supabase.from("parent_child").insert({ parent_id: newId, child_id: anchorId })).error);
    const { data } = await supabase.from("parent_child").select("parent_id").eq("child_id", anchorId);
    const parents = (data ?? []).map((r) => r.parent_id as string);
    if (parents.length === 2) {
      const kind = await partnerKindFor(supabase, parents[0], parents[1]);
      ignoreDuplicate(await insertPartnership(supabase, parents[0], parents[1], kind));
    }
  } else if (rel === "sibling") {
    const { data } = await supabase.from("parent_child").select("parent_id").eq("child_id", anchorId);
    const rows = (data ?? []).map((r) => ({ parent_id: r.parent_id as string, child_id: newId }));
    if (rows.length) {
      const { error } = await supabase.from("parent_child").insert(rows);
      if (error) throw error;
    }
  } else {
    const kind = await partnerKindFor(supabase, anchorId);
    ignoreDuplicate(await insertPartnership(supabase, anchorId, newId, kind));
  }
}

export async function createPerson(formData: FormData) {
  const viewer = await requireRole("editor");
  const values = parsePerson(formData);
  const supabase = await createClient();

  // Created from the tree panel as "add child / parent / sibling / partner of X".
  const rel = REL.safeParse(text(formData, "rel"));
  const of = text(formData, "of");
  const anchor = rel.success && of ? uuid.parse(of) : null;
  if (rel.success && anchor) await assertCanLink(supabase, rel.data, anchor);

  const { data, error } = await supabase
    .from("persons")
    .insert({ ...values, nickname_masked: maskNickname(values.nickname), created_by: viewer.userId })
    .select("id")
    .single();
  if (error) throw error;

  if (rel.success && anchor) await linkRelative(supabase, rel.data, anchor, data.id);

  const file = formData.get("pfp");
  const path = await uploadPfp(data.id, file instanceof File ? file : null);
  if (path) {
    const { error: pfpError } = await supabase.from("persons").update({ pfp_path: path }).eq("id", data.id);
    if (pfpError) throw pfpError;
  }

  revalidatePath("/", "layout");
  redirect(`/admin/people/${data.id}`);
}

export type AddResult = { ok?: boolean; id?: string; error?: string } | null;

/** Inline "add relative" from the tree panel. Editors and above (enforced again by RLS). */
export async function addRelative(
  rel: Rel,
  anchorId: string,
  _prev: AddResult,
  formData: FormData,
): Promise<AddResult> {
  const viewer = await requireRole("editor");
  try {
    const relation = REL.parse(rel);
    const anchor = uuid.parse(anchorId);
    const values = parsePerson(formData);
    const otherRaw = text(formData, "other_parent");
    const other = otherRaw ? uuid.parse(otherRaw) : null;

    const supabase = await createClient();
    await assertCanLink(supabase, relation, anchor);
    const { data, error } = await supabase
      .from("persons")
      .insert({ ...values, nickname_masked: maskNickname(values.nickname), created_by: viewer.userId })
      .select("id")
      .single();
    if (error) throw error;
    await linkRelative(supabase, relation, anchor, data.id, other);

    revalidatePath("/", "layout");
    return { ok: true, id: data.id };
  } catch (e) {
    const message = e instanceof Error ? e.message : ((e as { message?: string })?.message ?? "Something went wrong");
    return { error: message };
  }
}

export async function updatePerson(id: string, formData: FormData) {
  await requireRole("editor");
  id = uuid.parse(id);
  const values = parsePerson(formData);
  const supabase = await createClient();

  const update: Record<string, unknown> = {
    ...values,
    nickname_masked: maskNickname(values.nickname),
  };
  const file = formData.get("pfp");
  const path = await uploadPfp(id, file instanceof File ? file : null);
  let oldPath: string | null = null;
  if (path) {
    const { data: old } = await supabase.from("persons").select("pfp_path").eq("id", id).single();
    update.pfp_path = path;
    oldPath = old?.pfp_path ?? null;
  }

  const { error } = await supabase.from("persons").update(update).eq("id", id);
  if (error) {
    // Do not leave the new upload orphaned; keep the old photo.
    if (path) await supabase.storage.from("avatars").remove([path]);
    throw error;
  }
  if (oldPath) await supabase.storage.from("avatars").remove([oldPath]);
  revalidatePath("/", "layout");
  redirect(`/admin/people/${id}`);
}

export async function deletePerson(id: string) {
  await requireRole("admin");
  id = uuid.parse(id);
  const supabase = await createClient();
  const { error } = await supabase
    .from("persons")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  redirect("/");
}

// ------------------------------------------------------------------ relationships


export async function addParent(childId: string, formData: FormData) {
  await requireRole("editor");
  childId = uuid.parse(childId);
  const parentId = uuid.parse(formData.get("other"));
  if (parentId === childId) return;
  const supabase = await createClient();
  const { error } = await supabase.from("parent_child").insert({ parent_id: parentId, child_id: childId });
  if (error && error.code !== "23505") throw error;
  revalidatePath("/", "layout");
}

export async function addChild(parentId: string, formData: FormData) {
  await requireRole("editor");
  parentId = uuid.parse(parentId);
  const childId = uuid.parse(formData.get("other"));
  if (parentId === childId) return;
  const supabase = await createClient();
  const { error } = await supabase.from("parent_child").insert({ parent_id: parentId, child_id: childId });
  if (error && error.code !== "23505") throw error;
  revalidatePath("/", "layout");
}

export async function removeParentChild(parentId: string, childId: string) {
  await requireRole("editor");
  parentId = uuid.parse(parentId);
  childId = uuid.parse(childId);
  const supabase = await createClient();
  const { error } = await supabase
    .from("parent_child")
    .delete()
    .eq("parent_id", parentId)
    .eq("child_id", childId);
  if (error) throw error;
  revalidatePath("/", "layout");
}

export async function addPartner(personId: string, formData: FormData) {
  await requireRole("editor");
  personId = uuid.parse(personId);
  const other = uuid.parse(formData.get("other"));
  if (other === personId) return;
  const supabase = await createClient();
  const kind = await partnerKindFor(supabase, personId, other);
  const error = await insertPartnership(supabase, personId, other, kind);
  if (error && error.code !== "23505") throw error;
  revalidatePath("/", "layout");
}

export async function removePartnership(id: string) {
  await requireRole("editor");
  id = uuid.parse(id);
  const supabase = await createClient();
  const { error } = await supabase.from("partnerships").delete().eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
}

// ------------------------------------------------------------------ users

export type AccountResult = { ok?: true; error?: string } | null;

/** One Save for a whole account row: changes the role and/or the linked person, only what differs. */
export async function updateAccount(userId: string, _prev: AccountResult, formData: FormData): Promise<AccountResult> {
  await requireRole("admin");
  const { t } = await getDict();
  if (!uuid.safeParse(userId).success) return { error: t.errSaveFailed };
  const field = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  const fail = (message: string): AccountResult => {
    if (message.includes("only an owner")) return { error: t.errOwnerOnly };
    if (message.includes("own role")) return { error: t.errOwnRole };
    return { error: `${t.errSaveFailed} (${message})` };
  };

  const supabase = await createClient();
  const role = field("role");
  if (role && role !== field("role_was")) {
    const parsed = z.enum(ROLES).safeParse(role);
    if (!parsed.success) return { error: t.errSaveFailed };
    const { error } = await supabase.rpc("set_user_role", { p_user: userId, p_role: parsed.data });
    if (error) return fail(error.message);
  }

  const person = field("person");
  if (person !== field("person_was")) {
    if (person && !uuid.safeParse(person).success) return { error: t.errSaveFailed };
    const { error } = await supabase.rpc("set_user_person", { p_user: userId, p_person: person || null });
    if (error) return fail(error.message);
  }

  revalidatePath("/admin");
  return { ok: true };
}

// (_prev, _formData) are only there to fit useActionState
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function removeUser(userId: string, _prev: AccountResult, _formData: FormData): Promise<AccountResult> {
  await requireRole("admin");
  const { t } = await getDict();
  if (!uuid.safeParse(userId).success) return { error: t.errRemoveFailed };
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_user", { p_user: userId });
  if (error) {
    // PGRST202 = the function does not exist yet: migration 0003 has not been run.
    if (error.code === "PGRST202") return { error: t.errNeedMigration };
    const m = error.message;
    if (m.includes("only an owner")) return { error: t.errRemoveOwnerOnly };
    if (m.includes("yourself")) return { error: t.errRemoveSelf };
    if (m.includes("last owner")) return { error: t.errLastOwner };
    if (m.includes("unknown user")) return { error: t.errUnknownUser };
    return { error: `${t.errRemoveFailed} (${m})` };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export type InviteResult = { link?: string; error?: string } | null;

export async function createInvite(_prev: InviteResult, formData: FormData): Promise<InviteResult> {
  // Editors may invite, but only as "member" (and for one person). Admins and owners may also invite editors.
  // The database enforces the same limits (migration 0005), so this is not the only guard.
  const viewer = await requireRole("editor");
  const isAdmin = roleAtLeast(viewer.role, "admin");
  const { t } = await getDict();
  try {
    const role = z.enum(isAdmin ? ["member", "editor"] : ["member"]).parse(formData.get("role"));
    const note = text(formData, "note");
    const maxUses = isAdmin ? z.coerce.number().int().min(1).max(50).parse(formData.get("max_uses") ?? 1) : 1;
    const token = randomBytes(24).toString("base64url");
    const supabase = await createClient();
    const { error } = await supabase.from("invites").insert({
      token_hash: createHash("sha256").update(token).digest("hex"),
      role,
      note,
      max_uses: maxUses,
      created_by: viewer.userId,
    });
    // 42501 = row-level security refused it: for an editor that means migration 0005 has not been run yet.
    if (error) return { error: error.code === "42501" && !isAdmin ? t.errInviteNeedMigration : error.message };
    return { link: `${await siteOrigin()}/invite/${token}` };
  } catch {
    return { error: "Invalid input" };
  }
}
