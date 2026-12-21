import Link from "next/link";
import { requireRole } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { roleAtLeast } from "@/lib/types";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireRole("editor");
  const { t } = await getDict();
  const tab = "rounded-lg px-3 py-2 font-medium hover:bg-amber-100";
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6">
      <nav className="flex gap-2 border-b border-stone-200 pb-2">
        <Link href="/admin/people" className={tab}>
          {t.people}
        </Link>
        {roleAtLeast(viewer.role, "admin") && (
          <Link href="/admin/users" className={tab}>
            {t.users}
          </Link>
        )}
      </nav>
      {children}
    </div>
  );
}
