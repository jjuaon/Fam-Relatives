import { Avatar } from "@/components/PersonCard";
import type { Described } from "@/lib/kinshipText";
import type { BloodRel } from "@/lib/kinship";
import { formatDate, type Dict, type Lang } from "@/lib/i18n";
import { computeStats, lifeInfo } from "@/lib/stats";
import type { PersonNode, TreeData } from "@/lib/types";

function PersonCell({
  person,
  tag,
  strong,
}: {
  person: PersonNode;
  tag?: string | null;
  strong?: boolean;
}) {
  const surname = person.masked ? null : (person.lastName ?? person.firstName);
  return (
    <div
      className={`mx-auto flex w-full max-w-52 items-center gap-2 rounded-xl bg-white px-2.5 py-2 ${
        strong ? "ring-2 ring-ink" : "ring-1 ring-sky/40"
      }`}
    >
      <span className="shrink-0">
        <Avatar person={person} size={36} />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className={`truncate text-ink ${strong ? "font-bold" : "font-semibold"}`}>{person.nickname}</span>
          {tag && (
            <span className="shrink-0 rounded-full bg-mist/60 px-1.5 py-px text-[10px] font-medium leading-4 text-ink">
              {tag}
            </span>
          )}
        </span>
        {surname && <span className="truncate text-xs text-ink/65">{surname}</span>}
      </span>
    </div>
  );
}

const th = "px-2 py-2 text-left text-xs font-semibold text-ink/75 sm:px-3 sm:text-sm";

/** Two columns, one per person, rows running down from the shared ancestor: who sits in the same generation. */
export function LineageTable({
  rel,
  tree,
  described,
  gfTagged,
  girlfriendLabel,
  t,
}: {
  rel: BloodRel;
  tree: TreeData;
  described: Described;
  gfTagged: Set<string>;
  girlfriendLabel: string;
  t: Dict;
}) {
  const byId = new Map(tree.persons.map((p) => [p.id, p]));
  const rows = Math.max(rel.lineX.length, rel.lineY.length);
  const tagOf = (id: string) => (gfTagged.has(id) ? girlfriendLabel : null);
  const cell = (id: string | undefined, last: boolean) => {
    const person = id ? byId.get(id) : undefined;
    return person ? (
      <PersonCell person={person} strong={last} tag={tagOf(person.id)} />
    ) : (
      <span aria-label={t.compareNoLine} className="block text-center text-ink/30">
        —
      </span>
    );
  };

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-base font-bold text-ink">{t.compareLine}</h2>
      <div className="overflow-hidden rounded-2xl bg-white/70 ring-1 ring-sky/40">
        <table className="w-full table-fixed border-collapse">
          <caption className="sr-only">{t.compareLine}</caption>
          <colgroup>
            <col className="w-[4.5rem] sm:w-32" />
            <col />
            <col />
          </colgroup>
          <thead className="bg-mist/30">
            <tr>
              <td />
              <th scope="col" className={th}>
                {byId.get(rel.x)?.nickname}
                {described.viaLabels?.[rel.x] && (
                  <span className="block text-[11px] font-normal text-ink/60">{described.viaLabels[rel.x]}</span>
                )}
              </th>
              <th scope="col" className={th}>
                {byId.get(rel.y)?.nickname}
                {described.viaLabels?.[rel.y] && (
                  <span className="block text-[11px] font-normal text-ink/60">{described.viaLabels[rel.y]}</span>
                )}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-sky/30 bg-cream/60">
              <th scope="row" className={th}>
                {described.ancestorLabel}
              </th>
              <td colSpan={2} className="px-2 py-2.5 sm:px-3">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {rel.ancestors.map((id) => {
                    const person = byId.get(id);
                    return person ? (
                      <div key={id} className="w-full max-w-52 flex-1 basis-40">
                        <PersonCell person={person} tag={tagOf(id)} strong={id === rel.x || id === rel.y} />
                      </div>
                    ) : null;
                  })}
                </div>
              </td>
            </tr>
            {Array.from({ length: rows }, (_, i) => (
              <tr key={i} className="border-t border-sky/30">
                <th scope="row" className={th}>
                  {described.rowLabel(i + 1)}
                </th>
                <td className="px-1.5 py-2 sm:px-3">{cell(rel.lineX[i], i === rel.lineX.length - 1)}</td>
                <td className="px-1.5 py-2 sm:px-3">{cell(rel.lineY[i], i === rel.lineY.length - 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Born / age / generation / children side by side. Masked people only have "—". */
export function FactsTable({
  a,
  b,
  tree,
  t,
  lang,
  today,
}: {
  a: PersonNode;
  b: PersonNode;
  tree: TreeData;
  t: Dict;
  lang: Lang;
  today: string;
}) {
  const dash = "—";
  const col = (p: PersonNode) => {
    const stats = computeStats(tree, p.id);
    return {
      [t.statBorn]: p.birthDate && !p.masked ? formatDate(p.birthDate, lang) : dash,
      [t.statAge]: lifeInfo(p, today, lang, t.yearsUnit)?.value ?? dash,
      [t.statGeneration]: stats ? String(stats.generation) : dash,
      [t.statSiblings]: stats ? String(stats.siblings) : dash,
      [t.statChildren]: stats ? String(stats.children) : dash,
    } as Record<string, string>;
  };
  const ca = col(a);
  const cb = col(b);

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-base font-bold text-ink">{t.compareFacts}</h2>
      <div className="overflow-hidden rounded-2xl bg-white/70 ring-1 ring-sky/40">
        <table className="w-full table-fixed border-collapse text-sm sm:text-base">
          <colgroup>
            <col className="w-[4.5rem] sm:w-32" />
            <col />
            <col />
          </colgroup>
          <thead className="bg-mist/30">
            <tr>
              <td />
              <th scope="col" className={th}>
                {a.nickname}
              </th>
              <th scope="col" className={th}>
                {b.nickname}
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.keys(ca).map((label) => (
              <tr key={label} className="border-t border-sky/30">
                <th scope="row" className={th}>
                  {label}
                </th>
                <td className="px-2 py-2 text-ink sm:px-3">{ca[label]}</td>
                <td className="px-2 py-2 text-ink sm:px-3">{cb[label]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
