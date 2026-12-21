import Link from "next/link";
import { FaPlus } from "react-icons/fa6";
import { createPerson } from "@/app/admin/actions";
import PeopleTab from "@/components/admin/PeopleTab";
import PersonForm from "@/components/PersonForm";
import UsersTab, { type UserRow } from "@/components/admin/UsersTab";
import { getTree, requireRole } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import type { Params } from "@/lib/list";
import { createClient } from "@/lib/supabase/server";
import { roleAtLeast } from "@/lib/types";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const [viewer, { t }] = await Promise.all([requireRole("editor"), getDict()]);
  const isAdmin = roleAtLeast(viewer.role, "admin");
  const tab = sp.tab === "users" && isAdmin ? "users" : sp.tab === "new" ? "new" : "people";
  const tree = await getTree(viewer);

  let usersView: React.ReactNode = null;
  if (tab === "users") {
    const supabase = await createClient();
    const { data: users } = await supabase
      .from("profiles")
      .select("user_id, email, display_name, role, person_id, created_at");
    usersView = (
      <UsersTab
        users={(users ?? []) as UserRow[]}
        tree={tree}
        viewerId={viewer.userId}
        viewerRole={viewer.role}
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
      <nav aria-label={t.adminTitle} className="flex flex-wrap gap-2">
        <Link href="/admin?tab=people" aria-current={tab === "people" ? "page" : undefined} className={tabClass(tab === "people")}>
          {t.tabFamily} ({tree.persons.length})
        </Link>
        <Link href="/admin?tab=new" aria-current={tab === "new" ? "page" : undefined} className={`${tabClass(tab === "new")} gap-2`}>
          <FaPlus aria-hidden className="size-3.5" /> {t.tabNew}
        </Link>
        {isAdmin && (
          <Link href="/admin?tab=users" aria-current={tab === "users" ? "page" : undefined} className={tabClass(tab === "users")}>
            {t.tabAccounts}
          </Link>
        )}
      </nav>
      {tab === "users" ? (
        usersView
      ) : tab === "new" ? (
        <section className="flex w-full flex-col gap-4">
          <p className="text-ink/75">{t.newPersonLead}</p>
          <PersonForm action={createPerson} submitLabel={t.createPerson} />
        </section>
      ) : (
        <PeopleTab tree={tree} sp={sp} t={t} today={today} />
      )}
    </div>
  );
}
