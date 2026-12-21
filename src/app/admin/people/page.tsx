import Link from "next/link";
import PersonForm from "@/components/PersonForm";
import { Avatar } from "@/components/PersonCard";
import { getTree, getViewer } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { createPerson } from "@/app/admin/actions";

export default async function PeoplePage() {
  const [viewer, { t }] = await Promise.all([getViewer(), getDict()]);
  const tree = await getTree(viewer);

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="mb-3 text-xl font-bold">{t.addPerson}</h1>
        <PersonForm action={createPerson} />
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
                className="flex items-center gap-3 rounded-xl bg-white p-2 ring-1 ring-stone-200 hover:ring-amber-500"
              >
                <Avatar person={p} size={40} />
                <span className="font-medium">{p.nickname}</span>
                <span className="text-stone-500">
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
