import { FaXmark } from "react-icons/fa6";
import { field } from "@/components/admin/PeopleTab";
import Pager from "@/components/admin/Pager";
import SortHeader from "@/components/admin/SortHeader";
import InviteForm from "@/components/InviteForm";
import type { Dict } from "@/lib/i18n";
import { compareText, compareWith, hrefWith, paginate, type Params } from "@/lib/list";
import { ROLES, type TreeData } from "@/lib/types";
import { addAllowedEmail, removeAllowedEmail, setUserPerson, setUserRole } from "@/app/admin/actions";
import Link from "next/link";

export interface UserRow {
  user_id: string;
  email: string | null;
  display_name: string | null;
  role: (typeof ROLES)[number];
  person_id: string | null;
  created_at: string | null;
}

const label = "flex min-w-0 flex-col gap-1 text-sm font-medium text-ink/80";
const saveBtn = "min-h-11 shrink-0 rounded-lg bg-ink px-3 py-2 text-white hover:bg-ink/90 disabled:opacity-40";

export default function UsersTab({
  users,
  allowed,
  tree,
  viewerId,
  sp,
  t,
}: {
  users: UserRow[];
  allowed: { email: string; role: string }[];
  tree: TreeData;
  viewerId: string | null;
  sp: Params;
  t: Dict;
}) {
  const params: Params = { ...sp, tab: "users" };
  const q = (sp.q ?? "").trim().toLocaleLowerCase();
  const filtered = users.filter((u) => {
    if (q && !`${u.display_name ?? ""} ${u.email ?? ""}`.toLocaleLowerCase().includes(q)) return false;
    if (sp.role && u.role !== sp.role) return false;
    return true;
  });

  const sort = sp.sort ?? "name";
  const dir = sp.dir === "desc" ? "desc" : "asc";
  const nameOf = (u: UserRow) => u.display_name || u.email || "";
  filtered.sort((a, b) => {
    const byName = compareText(nameOf(a), nameOf(b));
    const c =
      sort === "role"
        ? compareWith(ROLES.indexOf(a.role), ROLES.indexOf(b.role), dir, (x, y) => x - y)
        : sort === "joined"
          ? compareWith(a.created_at, b.created_at, dir, (x, y) => (x < y ? -1 : x > y ? 1 : 0))
          : compareWith(nameOf(a) || null, nameOf(b) || null, dir, compareText);
    return c || byName;
  });
  const { page, pages, rows, from, to } = paginate(filtered, sp.page);
  const hasFilter = Boolean(sp.q || sp.role);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <form method="get" action="/admin" className="flex flex-col gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-sky/40 sm:p-4">
          <input type="hidden" name="tab" value="users" />
          <input type="search" name="q" defaultValue={sp.q ?? ""} placeholder={t.tableSearch} aria-label={t.tableSearch} className={field} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <label className={label}>
              {t.role}
              <select name="role" defaultValue={sp.role ?? ""} className={field}>
                <option value="">{t.filterAll}</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              {t.sortBy}
              <select name="sort" defaultValue={sort} className={field}>
                <option value="name">{t.colUser}</option>
                <option value="role">{t.role}</option>
                <option value="joined">{t.sortJoined}</option>
              </select>
            </label>
            <label className={label}>
              &nbsp;
              <select name="dir" defaultValue={dir} aria-label={t.sortBy} className={field}>
                <option value="asc">{t.orderAsc}</option>
                <option value="desc">{t.orderDesc}</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button className="min-h-11 rounded-lg bg-ink px-5 font-medium text-white hover:bg-ink/90">{t.applyFilters}</button>
            {hasFilter && (
              <Link href={hrefWith({ tab: "users" }, {})} className="min-h-11 content-center rounded-lg px-3 font-medium text-ink underline">
                {t.clearFilters}
              </Link>
            )}
          </div>
        </form>

        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-sky/40">
          <table className="block w-full sm:table">
            <caption className="sr-only">{t.users}</caption>
            <thead className="hidden bg-mist/30 sm:table-header-group">
              <tr>
                <SortHeader label={t.colUser} field="name" params={params} defaultSort="name" />
                <SortHeader label={t.role} field="role" params={params} defaultSort="name" />
                <th scope="col" className="px-3 py-2.5 text-left text-sm font-semibold text-ink/80">
                  {t.linkPerson}
                </th>
              </tr>
            </thead>
            <tbody className="block divide-y divide-sky/25 sm:table-row-group">
              {rows.length === 0 && (
                <tr className="block sm:table-row">
                  <td colSpan={3} className="block px-4 py-10 text-center text-ink/70 sm:table-cell">
                    {t.noRows}
                  </td>
                </tr>
              )}
              {rows.map((u) => {
                const self = u.user_id === viewerId;
                return (
                  <tr key={u.user_id} className="block px-1 py-1 sm:table-row sm:p-0">
                    <td className="block break-words px-3 py-2 sm:table-cell sm:align-middle">
                      <p className="font-semibold text-ink">{u.display_name}</p>
                      <p className="text-sm text-ink/70">{u.email}</p>
                    </td>
                    <td className="block px-3 py-1.5 sm:table-cell sm:align-middle">
                      <form action={setUserRole.bind(null, u.user_id)} className="flex gap-2">
                        <select name="role" defaultValue={u.role} disabled={self} aria-label={t.role} className={field}>
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                        <button disabled={self} className={saveBtn}>
                          {t.save}
                        </button>
                      </form>
                    </td>
                    <td className="block px-3 py-1.5 pb-3 sm:table-cell sm:py-2 sm:align-middle">
                      <form action={setUserPerson.bind(null, u.user_id)} className="flex gap-2">
                        <select name="person" defaultValue={u.person_id ?? ""} aria-label={t.linkPerson} className={field}>
                          <option value="">{t.linkPerson}</option>
                          {tree.persons.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nickname} {p.firstName ?? ""}
                            </option>
                          ))}
                        </select>
                        <button className={saveBtn}>{t.save}</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Pager
          page={page}
          pages={pages}
          from={from}
          to={to}
          total={filtered.length}
          hrefFor={(n) => hrefWith(params, { page: n > 1 ? String(n) : undefined })}
          t={t}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t.invites}</h2>
        <InviteForm labels={{ create: t.createInvite, created: t.inviteCreated, role: t.role, note: "Note" }} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t.allowedEmails}</h2>
        <ul className="flex flex-wrap gap-2">
          {allowed.map((a) => (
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
          <input type="email" name="email" required placeholder="name@gmail.com" className={`${field} sm:w-64`} />
          <select name="role" className={`${field} sm:w-40`}>
            <option value="member">member</option>
            <option value="editor">editor</option>
          </select>
          <button className="min-h-11 rounded-lg bg-ink px-4 font-medium text-white">{t.add}</button>
        </form>
      </section>
    </div>
  );
}
