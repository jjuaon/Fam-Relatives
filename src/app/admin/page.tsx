import Link from "next/link";
import PeopleTab from "@/components/admin/PeopleTab";
import UsersTab, { type UserRow } from "@/components/admin/UsersTab";
import { getTree, getViewer } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import type { Params } from "@/lib/list";
import { createClient } from "@/lib/supabase/server";
import { roleAtLeast } from "@/lib/types";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const [viewer, { t }] = await Promise.all([getViewer(), getDict()]);
  const isAdmin = roleAtLeast(viewer.role, "admin");
  const tab = sp.tab === "users" && isAdmin ? "users" : "people";
  const tree = await getTree(viewer);

  let usersView: React.ReactNode = null;
  if (tab === "users") {
    const supabase = await createClient();
    const [{ data: users }, { data: allowed }] = await Promise.all([
      supabase.from("profiles").select("user_id, email, display_name, role, person_id, created_at"),
      supabase.from("allowed_emails").select("email, role").order("email"),
    ]);
    usersView = (
      <UsersTab
        users={(users ?? []) as UserRow[]}
        allowed={allowed ?? []}
        tree={tree}
        viewerId={viewer.userId}
        sp={sp}
        t={t}
      />
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const tabClass = (active: boolean) =>
    `flex min-h-11 items-center rounded-xl px-4 font-semibold ${
      active ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-sky/50 hover:bg-mist/40"
    }`;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold text-ink">{t.adminTitle}</h1>
      <nav aria-label={t.adminTitle} className="flex gap-2">
        <Link href="/admin?tab=people" aria-current={tab === "people" ? "page" : undefined} className={tabClass(tab === "people")}>
          {t.people} ({tree.persons.length})
        </Link>
        {isAdmin && (
          <Link href="/admin?tab=users" aria-current={tab === "users" ? "page" : undefined} className={tabClass(tab === "users")}>
            {t.users}
          </Link>
        )}
      </nav>
      {tab === "users" ? usersView : <PeopleTab tree={tree} sp={sp} t={t} today={today} />}
    </div>
  );
}
