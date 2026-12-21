import { FaCakeCandles, FaCross } from "react-icons/fa6";
import Banner from "@/components/Banner";
import PersonCard, { Avatar, GenderIcon } from "@/components/PersonCard";
import { getTree, getViewer } from "@/lib/data";
import { buildHourglass, pickDefaultFocus } from "@/lib/hourglass";
import { formatDate, getDict } from "@/lib/i18n";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string; denied?: string }>;
}) {
  const [{ p, denied }, viewer, { t, lang }] = await Promise.all([
    searchParams,
    getViewer(),
    getDict(),
  ]);
  const tree = await getTree(viewer);
  const focusId = pickDefaultFocus(tree, p ?? viewer.personId);
  const rows = focusId ? buildHourglass(tree, focusId) : [];
  const focus = tree.persons.find((x) => x.id === focusId);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">
      {denied && <p className="rounded-xl bg-red-100 px-4 py-3 text-red-900">{t.forbidden}</p>}
      <Banner viewer={viewer} />

      {!focus ? (
        <p className="py-16 text-center text-stone-500">{t.emptyTree}</p>
      ) : (
        <>
          <form method="get" className="flex flex-wrap items-center gap-2">
            <label htmlFor="p" className="font-medium">
              {t.pickPerson}
            </label>
            <select
              id="p"
              name="p"
              defaultValue={focus.id}
              className="min-w-48 rounded-xl border border-stone-300 bg-white px-3 py-2"
            >
              {tree.persons.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.nickname}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
            >
              {t.viewDetail}
            </button>
          </form>

          {!focus.masked && (
            <section className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
              <Avatar person={focus} size={80} />
              <div className="flex flex-col gap-1">
                <h1 className="flex items-center gap-2 text-2xl font-bold">
                  <GenderIcon gender={focus.gender} className="text-lg opacity-70" />
                  {focus.nickname}
                </h1>
                {(focus.firstName || focus.lastName) && (
                  <p className="text-stone-700">
                    {[focus.firstName, focus.lastName].filter(Boolean).join(" ")}
                  </p>
                )}
                {focus.birthDate && (
                  <p className="flex items-center gap-2 text-stone-600">
                    <FaCakeCandles aria-hidden /> {t.born} {formatDate(focus.birthDate, lang)}
                  </p>
                )}
                {focus.deathDate && (
                  <p className="flex items-center gap-2 text-stone-600">
                    <FaCross aria-hidden /> {t.died} {formatDate(focus.deathDate, lang)}
                  </p>
                )}
                {focus.notes && <p className="whitespace-pre-line text-stone-600">{focus.notes}</p>}
              </div>
            </section>
          )}

          <div className="flex flex-col items-stretch gap-5">
            {rows.map((row) => (
              <section key={row.key} aria-label={t[`gen_${row.key === "self" ? "self" : row.key}` as keyof typeof t]}>
                <h2 className="mb-2 text-center text-sm font-semibold uppercase tracking-wide text-stone-500">
                  {t[`gen_${row.key}` as keyof typeof t]}
                </h2>
                <div className="flex flex-wrap items-start justify-center gap-3">
                  {row.people.map(({ person, tag }) => (
                    <PersonCard
                      key={person.id}
                      person={person}
                      active={person.id === focus.id}
                      badge={tag && tag !== "self" ? t[tag] : undefined}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
