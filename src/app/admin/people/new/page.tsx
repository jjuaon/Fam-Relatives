import Link from "next/link";
import PersonForm from "@/components/PersonForm";
import { getTree, requireRole } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { createPerson } from "@/app/admin/actions";

const RELS = ["child", "parent", "sibling", "partner"] as const;

export default async function NewPersonPage({
  searchParams,
}: {
  searchParams: Promise<{ rel?: string; of?: string }>;
}) {
  const sp = await searchParams;
  const [viewer, { t }] = await Promise.all([requireRole("editor"), getDict()]);
  const tree = await getTree(viewer);
  const rel = RELS.find((r) => r === sp.rel);
  const anchor = rel ? tree.persons.find((p) => p.id === sp.of) : undefined;
  const relation = rel && anchor ? { rel, of: anchor.id } : undefined;
  const relTitle =
    rel === "child"
      ? t.addChildOf
      : rel === "parent"
        ? t.addParentOf
        : rel === "sibling"
          ? t.addSiblingOf
          : t.addPartnerOf;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin" className="flex min-h-11 w-fit items-center font-medium text-ink underline">
        ← {t.backToSettings}
      </Link>
      <section>
        <h1 className="mb-3 text-xl font-bold">
          {relation && anchor ? `${relTitle} ${anchor.nickname}` : t.addPerson}
        </h1>
        <PersonForm action={createPerson} relation={relation} />
      </section>
    </div>
  );
}
