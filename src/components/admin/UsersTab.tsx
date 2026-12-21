import { field } from "@/components/admin/PeopleTab";
import Pager from "@/components/admin/Pager";
import SortHeader from "@/components/admin/SortHeader";
import InviteForm from "@/components/InviteForm";
import type { Dict } from "@/lib/i18n";
import { compareText, compareWith, hrefWith, paginate, type Params } from "@/lib/list";
import { ROLES, roleAtLeast, type Role, type TreeData } from "@/lib/types";
import AccountCells from "@/components/admin/AccountCells";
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

export default function UsersTab({
  users,
  tree,
  viewerId,
  viewerRole,
  sp,
  t,
}: {
  users: UserRow[];
  tree: TreeData;
  viewerId: string | null;
  viewerRole: Role | null;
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
  const canManage = roleAtLeast(viewerRole, "admin");
  const personName = new Map(tree.persons.map((p) => [p.id, `${p.nickname} ${p.firstName ?? ""}`.trim()]));
  const personOptions = tree.persons.map((p) => ({ id: p.id, label: `${p.nickname} ${p.firstName ?? ""}`.trim() }));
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

        {!canManage && (
          <p className="rounded-xl bg-mist/30 px-4 py-3 text-sm text-ink/85 ring-1 ring-sky/40">{t.accountsReadOnly}</p>
        )}
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-sky/40">
          <table className="block w-full sm:table">
            <caption className="sr-only">{t.tabAccounts}</caption>
            <thead className="hidden bg-mist/30 sm:table-header-group">
              <tr>
                <SortHeader label={t.colUser} field="name" params={params} defaultSort="name" />
                <SortHeader label={t.role} field="role" params={params} defaultSort="name" />
                <th scope="col" className="px-3 py-2.5 text-left text-sm font-semibold text-ink/80">
                  {t.linkPerson}
                </th>
                <td className="w-52" />
              </tr>
            </thead>
            <tbody className="block divide-y divide-sky/25 sm:table-row-group">
              {rows.length === 0 && (
                <tr className="block sm:table-row">
                  <td colSpan={4} className="block px-4 py-10 text-center text-ink/70 sm:table-cell">
                    {t.noRows}
                  </td>
                </tr>
              )}
              {rows.map((u) => {
                const self = u.user_id === viewerId;
                // The database enforces the same rule: only an owner can remove an admin or owner.
                const protectedRow = roleAtLeast(u.role, "admin") && !roleAtLeast(viewerRole, "owner");
                return (
                  <tr key={u.user_id} className="block px-1 py-1 sm:table-row sm:p-0">
                    <td className="block break-words px-3 py-2 sm:table-cell sm:align-middle">
                      <p className="font-semibold text-ink">{u.display_name}</p>
                      <p className="text-sm text-ink/70">{u.email}</p>
                    </td>
                    {canManage ? (
                      <AccountCells
                        userId={u.user_id}
                        role={u.role}
                        personId={u.person_id}
                        isSelf={self}
                        persons={personOptions}
                        labels={{
                          role: t.role,
                          linkPerson: t.linkPerson,
                          save: t.save,
                          saving: t.saving,
                          saved: t.saved,
                          noChanges: t.noChanges,
                        }}
                        remove={{
                          label: t.removeAccount,
                          confirm: t.confirmRemoveAccount,
                          hint: self ? t.removeSelfHint : protectedRow ? t.removeProtectedHint : null,
                        }}
                      />
                    ) : (
                      <>
                        <td className="block px-3 py-1.5 sm:table-cell sm:align-middle">
                          <span className="inline-flex min-h-8 items-center rounded-full bg-mist/40 px-3 text-sm font-medium text-ink ring-1 ring-sky/40">
                            {u.role}
                          </span>
                        </td>
                        <td className="block px-3 py-1.5 pb-3 text-ink/80 sm:table-cell sm:py-2 sm:align-middle">
                          {personName.get(u.person_id ?? "") ?? <span className="text-ink/50">—</span>}
                        </td>
                        <td className="hidden sm:table-cell" />
                      </>
                    )}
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
        <InviteForm
          roles={canManage ? ["member", "editor"] : ["member"]}
          labels={{
            create: t.createInvite,
            created: t.inviteCreated,
            role: t.role,
            note: t.inviteNoteLabel,
            onlyMember: t.inviteOnlyMember,
          }}
        />
        <aside aria-label={t.inviteNotesTitle} className="flex flex-col gap-3 rounded-2xl bg-mist/25 p-4 text-sm text-ink/90 ring-1 ring-sky/40">
          <h3 className="text-base font-bold text-ink">{t.inviteNotesTitle}</h3>
          <div>
            <h4 className="mb-1 font-semibold text-ink">{t.inviteDetailsTitle}</h4>
            <ul className="list-disc space-y-1 pl-5">
              {t.inviteDetails.split("|").map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-1 font-semibold text-ink">{t.inviteLimitsTitle}</h4>
            <ul className="list-disc space-y-1 pl-5">
              {t.inviteLimits.split("|").map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </aside>
      </section>
    </div>
  );
}
