import Link from "next/link";
import { FaPlus } from "react-icons/fa6";
import Pager from "@/components/admin/Pager";
import SortHeader from "@/components/admin/SortHeader";
import { Avatar } from "@/components/PersonCard";
import type { Dict } from "@/lib/i18n";
import { compareText, compareWith, hrefWith, paginate, type Params } from "@/lib/list";
import { ageYears, generations } from "@/lib/stats";
import { GENDERS, type TreeData } from "@/lib/types";

const AGE_GROUPS: Record<string, [number, number]> = {
  "0-17": [0, 17],
  "18-39": [18, 39],
  "40-59": [40, 59],
  "60+": [60, 200],
};

export const field = "min-h-11 w-full min-w-0 rounded-lg border border-sky/60 bg-white px-2 py-2 text-ink";
const label = "flex min-w-0 flex-col gap-1 text-sm font-medium text-ink/80";

export default function PeopleTab({
  tree,
  sp,
  t,
  today,
}: {
  tree: TreeData;
  sp: Params;
  t: Dict;
  today: string;
}) {
  const params: Params = { ...sp, tab: "people" };
  const gens = generations(tree);
  const genderLabel: Record<string, string> = {
    male: t.male,
    female: t.female,
    other: t.other,
    unknown: t.unknown,
  };

  const all = tree.persons.map((p) => ({
    p,
    gen: gens.get(p.id) ?? null,
    age: p.birthDate ? ageYears(p.birthDate, p.deathDate ?? today) : null,
    fullName: [p.firstName, p.lastName].filter(Boolean).join(" "),
  }));
  const generationOptions = [...new Set(all.map((r) => r.gen).filter((g): g is number => g !== null))].sort((a, b) => a - b);

  // Filters
  const q = (sp.q ?? "").trim().toLocaleLowerCase();
  const ageRange = sp.age ? AGE_GROUPS[sp.age] : undefined;
  const filtered = all.filter(({ p, gen, age, fullName }) => {
    if (q && !`${p.nickname} ${fullName}`.toLocaleLowerCase().includes(q)) return false;
    if (sp.g && p.gender !== sp.g) return false;
    if (sp.s === "living" && p.deathDate) return false;
    if (sp.s === "deceased" && !p.deathDate) return false;
    if (sp.gen && String(gen) !== sp.gen) return false;
    if (ageRange && (age === null || age < ageRange[0] || age > ageRange[1])) return false;
    return true;
  });

  // Sorting: nickname A–Z by default (Thai alphabet order), blanks always last.
  const sort = sp.sort ?? "nick";
  const dir = sp.dir === "desc" ? "desc" : "asc";
  filtered.sort((a, b) => {
    const byNick = compareText(a.p.nickname, b.p.nickname);
    const c =
      sort === "name"
        ? compareWith(a.fullName || null, b.fullName || null, dir, compareText)
        : sort === "age"
          ? compareWith(a.age, b.age, dir, (x, y) => x - y)
          : sort === "gen"
            ? compareWith(a.gen, b.gen, dir, (x, y) => x - y)
            : compareWith(a.p.nickname, b.p.nickname, dir, compareText);
    return c || byNick;
  });

  const { page, pages, rows, from, to } = paginate(filtered, sp.page);
  const hasFilter = Boolean(sp.q || sp.g || sp.s || sp.gen || sp.age);
  const clearHref = hrefWith({ tab: "people" }, {});

  return (
    <div className="flex flex-col gap-4">
      <form method="get" action="/admin" className="flex flex-col gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-sky/40 sm:p-4">
        <input type="hidden" name="tab" value="people" />
        <input
          type="search"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder={t.tableSearch}
          aria-label={t.tableSearch}
          className={field}
        />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <label className={label}>
            {t.gender}
            <select name="g" defaultValue={sp.g ?? ""} className={field}>
              <option value="">{t.filterAll}</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {genderLabel[g]}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {t.filterAge}
            <select name="age" defaultValue={sp.age ?? ""} className={field}>
              <option value="">{t.filterAll}</option>
              {Object.keys(AGE_GROUPS).map((k) => (
                <option key={k} value={k}>
                  {k.replace("-", "–")} {t.yearsUnit}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {t.statGeneration}
            <select name="gen" defaultValue={sp.gen ?? ""} className={field}>
              <option value="">{t.filterAll}</option>
              {generationOptions.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {t.filterStatus}
            <select name="s" defaultValue={sp.s ?? ""} className={field}>
              <option value="">{t.filterAll}</option>
              <option value="living">{t.statusLiving}</option>
              <option value="deceased">{t.statusDeceased}</option>
            </select>
          </label>
          <label className={label}>
            {t.sortBy}
            <select name="sort" defaultValue={sort} className={field}>
              <option value="nick">{t.sortNickname}</option>
              <option value="name">{t.sortName}</option>
              <option value="age">{t.statAge}</option>
              <option value="gen">{t.statGeneration}</option>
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
            <Link href={clearHref} className="min-h-11 content-center rounded-lg px-3 font-medium text-ink underline">
              {t.clearFilters}
            </Link>
          )}
          <Link
            href="/admin/people/new"
            className="ml-auto flex min-h-11 items-center gap-2 rounded-lg bg-mist/50 px-4 font-medium text-ink hover:bg-mist/80"
          >
            <FaPlus aria-hidden /> {t.add}
          </Link>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-sky/40">
        <table className="block w-full sm:table">
          <caption className="sr-only">{t.people}</caption>
          <thead className="hidden bg-mist/30 sm:table-header-group">
            <tr>
              <SortHeader label={t.nickname} field="nick" params={params} defaultSort="nick" />
              <SortHeader label={t.colName} field="name" params={params} defaultSort="nick" />
              <th scope="col" className="px-3 py-2.5 text-left text-sm font-semibold text-ink/80">
                {t.gender}
              </th>
              <SortHeader label={t.statAge} field="age" params={params} defaultSort="nick" />
              <SortHeader label={t.statGeneration} field="gen" params={params} defaultSort="nick" />
              <td className="w-20" />
            </tr>
          </thead>
          <tbody className="block divide-y divide-sky/25 sm:table-row-group">
            {rows.length === 0 && (
              <tr className="block sm:table-row">
                <td colSpan={6} className="block px-4 py-10 text-center text-ink/70 sm:table-cell">
                  {t.noRows}
                </td>
              </tr>
            )}
            {rows.map(({ p, gen, age, fullName }) => (
              <tr key={p.id} className="block hover:bg-mist/20 sm:table-row">
                <td className="block px-3 py-2 sm:table-cell">
                  <Link href={`/admin/people/${p.id}`} className="flex min-h-11 items-center gap-3">
                    <Avatar person={p} size={40} />
                    <span className="flex min-w-0 flex-col leading-tight">
                      <span className="truncate font-semibold text-ink">{p.nickname}</span>
                      <span className="truncate text-sm text-ink/65 sm:hidden">{fullName || "—"}</span>
                      <span className="text-xs text-ink/60 sm:hidden">
                        {genderLabel[p.gender]}
                        {age !== null && ` · ${age} ${t.yearsUnit}`}
                        {gen !== null && ` · ${t.statGeneration} ${gen}`}
                        {p.deathDate && ` · ${t.died}`}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="hidden px-3 py-2 text-ink/85 sm:table-cell">{fullName || "—"}</td>
                <td className="hidden px-3 py-2 text-ink/85 sm:table-cell">{genderLabel[p.gender]}</td>
                <td className="hidden px-3 py-2 text-ink/85 sm:table-cell">
                  {age !== null ? `${age} ${t.yearsUnit}` : "—"}
                  {p.deathDate && <span className="ml-1.5 rounded-full bg-cream px-1.5 py-px text-[11px] text-ink/70 ring-1 ring-sky/40">{t.died}</span>}
                </td>
                <td className="hidden px-3 py-2 text-ink/85 sm:table-cell">{gen ?? "—"}</td>
                <td className="hidden px-3 py-2 sm:table-cell">
                  <Link href={`/admin/people/${p.id}`} className="font-medium text-ink underline">
                    {t.editPerson}
                  </Link>
                </td>
              </tr>
            ))}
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
    </div>
  );
}
