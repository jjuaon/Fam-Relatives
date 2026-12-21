import Link from "next/link";
import DismissibleNotice from "@/components/DismissibleNotice";
import { getDict } from "@/lib/i18n";
import type { Viewer } from "@/lib/types";

/** Explains the viewer's current state: setup missing, pending approval, or masked. */
export default async function Banner({ viewer }: { viewer: Viewer }) {
  const { t } = await getDict();
  const wrap = (node: React.ReactNode) => (
    <DismissibleNotice closeLabel={t.close}>{node}</DismissibleNotice>
  );
  if (!viewer.configured) {
    return wrap(<p className="rounded-xl bg-red-100 px-4 py-3 text-red-900">{t.notConfigured}</p>);
  }
  if (viewer.role === "pending") {
    return wrap(<p className="rounded-xl bg-mist/40 px-4 py-3 text-ink ring-1 ring-sky/40">{t.pendingBanner}</p>);
  }
  if (!viewer.userId) {
    return wrap(
      <p className="rounded-xl bg-mist/40 px-4 py-3 text-ink ring-1 ring-sky/40">
        {t.maskedBanner}{" "}
        <Link href="/login" className="font-semibold underline">
          {t.login}
        </Link>
      </p>,
    );
  }
  return null;
}
