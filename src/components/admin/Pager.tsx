import Link from "next/link";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa6";
import type { Dict } from "@/lib/i18n";
import { fill } from "@/lib/list";

/** Previous / "page X of Y" / next. Plain links, so it works without JavaScript. */
export default function Pager({
  page,
  pages,
  from,
  to,
  total,
  hrefFor,
  t,
}: {
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  hrefFor: (page: number) => string;
  t: Dict;
}) {
  const btn =
    "flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 font-medium text-ink ring-1 ring-sky/50 hover:bg-mist/40";
  const off = "pointer-events-none opacity-40";
  return (
    <nav aria-label={t.pageOf.replace("{page}", String(page)).replace("{pages}", String(pages))} className="flex flex-col items-center gap-2">
      <p className="text-sm text-ink/70">{total ? fill(t.pageRange, { from, to, total }) : ""}</p>
      <div className="flex items-center gap-3">
        <Link href={hrefFor(page - 1)} aria-disabled={page <= 1} tabIndex={page <= 1 ? -1 : undefined} className={`${btn} ${page <= 1 ? off : ""}`}>
          <FaChevronLeft aria-hidden /> {t.pagePrev}
        </Link>
        <span className="min-w-24 text-center font-semibold text-ink">{fill(t.pageOf, { page, pages })}</span>
        <Link href={hrefFor(page + 1)} aria-disabled={page >= pages} tabIndex={page >= pages ? -1 : undefined} className={`${btn} ${page >= pages ? off : ""}`}>
          {t.pageNext} <FaChevronRight aria-hidden />
        </Link>
      </div>
    </nav>
  );
}
