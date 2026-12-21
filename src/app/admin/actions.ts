"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/data";
import { maskNickname } from "@/lib/mask";
import { siteOrigin } from "@/lib/origin";
import { createClient } from "@/lib/supabase/server";
import { GENDERS, ROLES } from "@/lib/types";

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

export async function createPerson(formData: FormData) {
  const viewer = await requireRole("editor");
  const values = parsePerson(formData);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("persons")
    .insert({ ...values, nickname_masked: maskNickname(values.nickname), created_by: viewer.userId })
    .select("id")
    .single();
  if (error) throw error;

  // Created from the tree panel as "add child / parent / partner of X".
  const rel = text(formData, "rel");
  const of = text(formData, "of");
  if (rel && of) {
    const other = uuid.parse(of);
    const link =
      rel === "child"
        ? supabase.from("parent_child").insert({ parent_id: other, child_id: data.id })
        : rel === "parent"
          ? supabase.from("parent_child").insert({ parent_id: data.id, child_id: other })
          : rel === "partner"
            ? supabase.from("partnerships").insert({ person_a: other, person_b: data.id })
            : null;
    if (link) {
      const { error: linkError } = await link;
      if (linkError) throw linkError;
    }
  }

  const file = formData.get("pfp");
  const path = await uploadPfp(data.id, file instanceof File ? file : null);
  if (path) {
    const { error: pfpError } = await supabase.from("persons").update({ pfp_path: path }).eq("id", data.id);
    if (pfpError) throw pfpError;
  }

  revalidatePath("/", "layout");
  redirect(`/admin/people/${data.id}`);
}

export async function updatePerson(id: string, formData: FormData) {
  await requireRole("editor");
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
  const parentId = uuid.parse(formData.get("other"));
  if (parentId === childId) return;
  const supabase = await createClient();
  const { error } = await supabase.from("parent_child").insert({ parent_id: parentId, child_id: childId });
  if (error && error.code !== "23505") throw error;
  revalidatePath("/", "layout");
}

export async function addChild(parentId: string, formData: FormData) {
  await requireRole("editor");
  const childId = uuid.parse(formData.get("other"));
  if (parentId === childId) return;
  const supabase = await createClient();
  const { error } = await supabase.from("parent_child").insert({ parent_id: parentId, child_id: childId });
  if (error && error.code !== "23505") throw error;
  revalidatePath("/", "layout");
}

export async function removeParentChild(parentId: string, childId: string) {
  await requireRole("editor");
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
  const other = uuid.parse(formData.get("other"));
  if (other === personId) return;
  const supabase = await createClient();
  const { error } = await supabase.from("partnerships").insert({ person_a: personId, person_b: other });
  if (error && error.code !== "23505") throw error;
  revalidatePath("/", "layout");
}

export async function removePartnership(id: string) {
  await requireRole("editor");
  const supabase = await createClient();
  const { error } = await supabase.from("partnerships").delete().eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
}

// ------------------------------------------------------------------ users

export async function setUserRole(userId: string, formData: FormData) {
  await requireRole("admin");
  const role = z.enum(ROLES).parse(formData.get("role"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_user_role", { p_user: userId, p_role: role });
  if (error) throw error;
  revalidatePath("/admin/users");
}

export async function setUserPerson(userId: string, formData: FormData) {
  await requireRole("admin");
  const raw = formData.get("person");
  const person = typeof raw === "string" && raw ? uuid.parse(raw) : null;
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_user_person", { p_user: userId, p_person: person });
  if (error) throw error;
  revalidatePath("/admin/users");
}

export async function addAllowedEmail(formData: FormData) {
  const viewer = await requireRole("admin");
  const email = z.string().email().parse(formData.get("email")).toLowerCase();
  const role = z.enum(["member", "editor"]).parse(formData.get("role"));
  const supabase = await createClient();
  const { error } = await supabase
    .from("allowed_emails")
    .upsert({ email, role, created_by: viewer.userId });
  if (error) throw error;
  revalidatePath("/admin/users");
}

export async function removeAllowedEmail(email: string) {
  await requireRole("admin");
  const supabase = await createClient();
  const { error } = await supabase.from("allowed_emails").delete().eq("email", email);
  if (error) throw error;
  revalidatePath("/admin/users");
}

export type InviteResult = { link?: string; error?: string } | null;

export async function createInvite(_prev: InviteResult, formData: FormData): Promise<InviteResult> {
  const viewer = await requireRole("admin");
  try {
    const role = z.enum(["member", "editor"]).parse(formData.get("role"));
    const note = text(formData, "note");
    const maxUses = z.coerce.number().int().min(1).max(50).parse(formData.get("max_uses") ?? 1);
    const token = randomBytes(24).toString("base64url");
    const supabase = await createClient();
    const { error } = await supabase.from("invites").insert({
      token_hash: createHash("sha256").update(token).digest("hex"),
      role,
      note,
      max_uses: maxUses,
      created_by: viewer.userId,
    });
    if (error) return { error: error.message };
    return { link: `${await siteOrigin()}/invite/${token}` };
  } catch {
    return { error: "Invalid input" };
  }
}
