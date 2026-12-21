import Banner from "@/components/Banner";
import FullTree from "@/components/FullTree";
import { getTree, getViewer } from "@/lib/data";
import { getDict } from "@/lib/i18n";

export default async function TreePage() {
  const [viewer, { t }] = await Promise.all([getViewer(), getDict()]);
  const tree = await getTree(viewer);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6">
      <Banner viewer={viewer} />
      {tree.persons.length ? (
        <FullTree tree={tree} />
      ) : (
        <p className="py-16 text-center text-stone-500">{t.emptyTree}</p>
      )}
    </div>
  );
}
