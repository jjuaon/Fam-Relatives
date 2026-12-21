import Banner from "@/components/Banner";
import { FactsTable, LineageTable } from "@/components/CompareTable";
import ComparePicker from "@/components/ComparePicker";
import { getTree, getViewer } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { relate } from "@/lib/kinship";
import { describeRelation } from "@/lib/kinshipText";
import { girlfriendIds } from "@/lib/relations";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string; p?: string; denied?: string }>;
}) {
  const [sp, viewer, { t, lang }] = await Promise.all([searchParams, getViewer(), getDict()]);
  const tree = await getTree(viewer);
  const byId = new Map(tree.persons.map((p) => [p.id, p]));
  const valid = (id?: string | null) => (id && byId.has(id) ? id : null);

  // `p` is the old focus-view parameter: old links still land on person 1.
  const aId = valid(sp.a) ?? valid(sp.p) ?? valid(viewer.personId);
  const bId = valid(sp.b);
  const a = aId ? byId.get(aId)! : null;
  const b = bId ? byId.get(bId)! : null;

  const today = new Date().toISOString().slice(0, 10);
  const relation = a && b ? relate(tree, a.id, b.id) : null;
  const described = a && b && relation ? describeRelation(relation, a.id, b.id, byId, lang) : null;
  const gfTagged = girlfriendIds(tree);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      {sp.denied && <p className="rounded-xl bg-red-100 px-4 py-3 text-red-900">{t.forbidden}</p>}
      <Banner viewer={viewer} />

      {tree.persons.length === 0 ? (
        <p className="py-16 text-center text-ink/75">{t.emptyTree}</p>
      ) : (
        <>
          <header className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-ink">{t.compareTitle}</h1>
            <p className="text-ink/75">{t.compareIntro}</p>
          </header>

          <ComparePicker
            people={tree.persons.map((x) => ({
              id: x.id,
              nickname: x.nickname,
              firstName: x.firstName,
              lastName: x.lastName,
            }))}
            a={aId}
            b={bId}
            t={t}
          />

          {!a || !b || !relation || !described ? (
            <p className="rounded-2xl bg-white/70 px-4 py-6 text-center text-ink/75 ring-1 ring-sky/40">
              {a ? t.compareHintOne : t.compareHintNone}
            </p>
          ) : (
            <>
              <section
                aria-live="polite"
                className="rounded-2xl bg-ink px-5 py-4 text-white shadow-sm"
              >
                <p className="text-lg font-bold leading-snug sm:text-xl">{described.headline}</p>
                {described.detail && <p className="mt-1.5 text-white/85">{described.detail}</p>}
              </section>

              {(relation.type === "blood" || relation.type === "inlaw" || relation.type === "coinlaw") && (
                <LineageTable
                  rel={relation.rel}
                  tree={tree}
                  described={described}
                  gfTagged={gfTagged}
                  girlfriendLabel={t.girlfriend}
                  t={t}
                />
              )}

              <FactsTable a={a} b={b} tree={tree} t={t} lang={lang} today={today} />
            </>
          )}
        </>
      )}
    </div>
  );
}
