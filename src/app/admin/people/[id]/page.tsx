import Link from "next/link";
import { notFound } from "next/navigation";
import { FaXmark } from "react-icons/fa6";
import PersonForm from "@/components/PersonForm";
import { getTree, requireRole } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { roleAtLeast, type PersonNode } from "@/lib/types";
import {
  addChild,
  addParent,
  addPartner,
  deletePerson,
  removeParentChild,
  removePartnership,
  updatePerson,
} from "@/app/admin/actions";
import { createClient } from "@/lib/supabase/server";

function PersonSelect({ name, people, label }: { name: string; people: PersonNode[]; label: string }) {
  return (
    <select name={name} required aria-label={label} className="min-h-11 min-w-0 flex-1 rounded-lg border border-sky/60 bg-white px-2 py-2">
      <option value="">—</option>
      {people.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nickname} {p.firstName ?? ""}
        </option>
      ))}
    </select>
  );
}

export default async function EditPersonPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, viewer, { t }] = await Promise.all([params, requireRole("editor"), getDict()]);
  const tree = await getTree(viewer);
  const person = tree.persons.find((p) => p.id === id);
  if (!person) notFound();

  const byId = new Map(tree.persons.map((p) => [p.id, p]));
  const others = tree.persons.filter((p) => p.id !== id);
  const parents = tree.parentChild.filter((r) => r.childId === id);
  const children = tree.parentChild.filter((r) => r.parentId === id);

  // Partnerships need their row id to delete, so fetch them with ids here.
  const supabase = await createClient();
  const partnerFilter = `person_a.eq.${id},person_b.eq.${id}`;
  const withKind = await supabase.from("partnerships").select("id, person_a, person_b, kind").or(partnerFilter);
  // Before migration 0002 the kind column does not exist: fall back to the old shape.
  const partnerRows = (
    withKind.error
      ? (await supabase.from("partnerships").select("id, person_a, person_b").or(partnerFilter)).data
      : withKind.data
  ) as { id: string; person_a: string; person_b: string; kind?: string }[] | null;

  const chip = "flex items-center gap-2 rounded-full bg-white py-1 pl-3 pr-1 ring-1 ring-sky/60";
  const xBtn = "flex size-10 items-center justify-center rounded-full text-ink/75 hover:bg-red-100 hover:text-red-700";
  const addBtn = "min-h-11 rounded-lg bg-ink px-4 py-2 font-medium text-white hover:bg-ink/90";

  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin" className="-mb-4 flex min-h-11 w-fit items-center font-medium text-ink underline">
        ← {t.backToSettings}
      </Link>
      <section>
        <h1 className="mb-3 text-xl font-bold">
          {t.edit}: {person.nickname}
        </h1>
        <PersonForm action={updatePerson.bind(null, id)} person={person} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t.parents}</h2>
        <ul className="flex flex-wrap gap-2">
          {parents.map((r) => (
            <li key={r.parentId} className={chip}>
              {byId.get(r.parentId)?.nickname}
              <form action={removeParentChild.bind(null, r.parentId, id)}>
                <button className={xBtn} aria-label={t.remove}>
                  <FaXmark aria-hidden />
                </button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addParent.bind(null, id)} className="flex flex-wrap gap-2">
          <PersonSelect name="other" people={others} label={t.parents} />
          <button className={addBtn}>{t.add}</button>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t.partners}</h2>
        <ul className="flex flex-wrap gap-2">
          {(partnerRows ?? []).map((r) => {
            const otherId = r.person_a === id ? r.person_b : r.person_a;
            return (
              <li key={r.id} className={chip}>
                {byId.get(otherId)?.nickname}
                {r.kind === "girlfriend" && <span className="text-xs text-ink/70">({t.girlfriend})</span>}
                <form action={removePartnership.bind(null, r.id)}>
                  <button className={xBtn} aria-label={t.remove}>
                    <FaXmark aria-hidden />
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
        <form action={addPartner.bind(null, id)} className="flex flex-wrap gap-2">
          <PersonSelect name="other" people={others} label={t.partners} />
          <button className={addBtn}>{t.add}</button>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t.children}</h2>
        <ul className="flex flex-wrap gap-2">
          {children.map((r) => (
            <li key={r.childId} className={chip}>
              {byId.get(r.childId)?.nickname}
              <form action={removeParentChild.bind(null, id, r.childId)}>
                <button className={xBtn} aria-label={t.remove}>
                  <FaXmark aria-hidden />
                </button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addChild.bind(null, id)} className="flex flex-wrap gap-2">
          <PersonSelect name="other" people={others} label={t.children} />
          <button className={addBtn}>{t.add}</button>
        </form>
      </section>

      {roleAtLeast(viewer.role, "admin") && (
        <form action={deletePerson.bind(null, id)}>
          <button className="rounded-xl bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800">
            {t.delete}
          </button>
        </form>
      )}
    </div>
  );
}
