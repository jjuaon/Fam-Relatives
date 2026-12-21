import { FaXmark } from "react-icons/fa6";
import InviteForm from "@/components/InviteForm";
import { getTree, getViewer, requireRole } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { ROLES } from "@/lib/types";
import {
  addAllowedEmail,
  removeAllowedEmail,
  setUserPerson,
  setUserRole,
} from "@/app/admin/actions";

const field = "min-h-11 min-w-0 flex-1 rounded-lg border border-sky/60 bg-white px-2 py-2 sm:flex-none";

export default async function UsersPage() {
  await requireRole("admin");
  const [viewer, { t }] = await Promise.all([getViewer(), getDict()]);
  const supabase = await createClient();
  const tree = await getTree(viewer);

  const [{ data: users }, { data: allowed }] = await Promise.all([
    supabase.from("profiles").select("user_id, email, display_name, role, person_id").order("created_at"),
    supabase.from("allowed_emails").select("email, role").order("email"),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="mb-3 text-xl font-bold">{t.users}</h1>
        <ul className="flex flex-col gap-3">
          {(users ?? []).map((u) => {
            const self = u.user_id === viewer.userId;
            return (
              <li key={u.user_id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-sky/40">
                <div className="w-full min-w-0 flex-1 break-words sm:min-w-48">
                  <p className="font-semibold">{u.display_name}</p>
                  <p className="text-sm text-ink/75">{u.email}</p>
                </div>
                <form action={setUserRole.bind(null, u.user_id)} className="flex w-full gap-2 sm:w-auto">
                  <select name="role" defaultValue={u.role} disabled={self} aria-label={t.role} className={field}>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <button disabled={self} className="min-h-11 rounded-lg bg-ink px-3 py-2 text-white disabled:opacity-40">
                    {t.save}
                  </button>
                </form>
                <form action={setUserPerson.bind(null, u.user_id)} className="flex w-full gap-2 sm:w-auto">
                  <select name="person" defaultValue={u.person_id ?? ""} aria-label={t.linkPerson} className={field}>
                    <option value="">{t.linkPerson}</option>
                    {tree.persons.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nickname} {p.firstName ?? ""}
                      </option>
                    ))}
                  </select>
                  <button className="min-h-11 rounded-lg bg-ink px-3 py-2 text-white">{t.save}</button>
                </form>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t.invites}</h2>
        <InviteForm
          labels={{ create: t.createInvite, created: t.inviteCreated, role: t.role, note: "Note" }}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t.allowedEmails}</h2>
        <ul className="flex flex-wrap gap-2">
          {(allowed ?? []).map((a) => (
            <li key={a.email} className="flex items-center gap-2 rounded-full bg-white py-1 pl-3 pr-1 ring-1 ring-sky/60">
              {a.email} · {a.role}
              <form action={removeAllowedEmail.bind(null, a.email)}>
                <button className="rounded-full p-2 text-ink/75 hover:bg-red-100 hover:text-red-700" aria-label={t.remove}>
                  <FaXmark aria-hidden />
                </button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addAllowedEmail} className="flex flex-wrap gap-2">
          <input type="email" name="email" required placeholder="name@gmail.com" className={field} />
          <select name="role" className={field}>
            <option value="member">member</option>
            <option value="editor">editor</option>
          </select>
          <button className="min-h-11 rounded-lg bg-ink px-3 py-2 font-medium text-white">{t.add}</button>
        </form>
      </section>
    </div>
  );
}
