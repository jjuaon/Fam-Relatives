import Link from "next/link";
import PersonForm from "@/components/PersonForm";
import { Avatar } from "@/components/PersonCard";
import { getTree, getViewer } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { createPerson } from "@/app/admin/actions";

const RELS = ["child", "parent", "sibling", "partner"] as const;

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ rel?: string; of?: string }>;
}) {
  const sp = await searchParams;
  const [viewer, { t }] = await Promise.all([getViewer(), getDict()]);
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
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="mb-3 text-xl font-bold">
          {relation && anchor ? `${relTitle} ${anchor.nickname}` : t.addPerson}
        </h1>
        <PersonForm action={createPerson} relation={relation} />
      </section>
      <section>
        <h2 className="mb-3 text-xl font-bold">
          {t.people} ({tree.persons.length})
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {tree.persons.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/people/${p.id}`}
                className="flex items-center gap-3 rounded-xl bg-white p-2 ring-1 ring-sky/40 hover:ring-sky"
              >
                <Avatar person={p} size={40} />
                <span className="font-medium">{p.nickname}</span>
                <span className="text-ink/75">
                  {[p.firstName, p.lastName].filter(Boolean).join(" ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
