import Banner from "@/components/Banner";
import DismissibleNotice from "@/components/DismissibleNotice";
import FullTree from "@/components/FullTree";
import { getTree, getViewer } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { roleAtLeast } from "@/lib/types";

// The family tree is the main page; the hourglass lives at /focus.
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const [{ denied }, viewer, { t, lang }] = await Promise.all([
    searchParams,
    getViewer(),
    getDict(),
  ]);
  const tree = await getTree(viewer);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="relative h-[calc(100dvh-var(--header-h))] min-h-[360px] w-full">
      <div className="pointer-events-none absolute inset-x-0 top-16 z-10 mx-auto flex w-[min(94%,48rem)] flex-col gap-2">
        {denied && (
          <div className="pointer-events-auto">
            <DismissibleNotice closeLabel={t.close}>
              <p className="rounded-xl bg-red-100 px-4 py-3 text-red-900">{t.forbidden}</p>
            </DismissibleNotice>
          </div>
        )}
        <div className="pointer-events-auto">
          <Banner viewer={viewer} />
        </div>
      </div>

      {tree.persons.length ? (
        <FullTree
          tree={tree}
          highlightId={viewer.personId}
          hint={t.treeHint}
          t={t}
          lang={lang}
          canEdit={roleAtLeast(viewer.role, "editor")}
          canDelete={roleAtLeast(viewer.role, "admin")}
          today={today}
        />
      ) : (
        <p className="flex h-full items-center justify-center text-ink/75">{t.emptyTree}</p>
      )}
    </div>
  );
}
