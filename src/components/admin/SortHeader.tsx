import Link from "next/link";
import { FaArrowDown, FaArrowUp } from "react-icons/fa6";
import { hrefWith, type Params } from "@/lib/list";

/** A column header that sorts by `field`; clicking again flips the direction. */
export default function SortHeader({
  label,
  field,
  params,
  defaultSort,
  className = "",
}: {
  label: string;
  field: string;
  params: Params;
  defaultSort: string;
  className?: string;
}) {
  const sort = params.sort ?? defaultSort;
  const dir = params.dir === "desc" ? "desc" : "asc";
  const active = sort === field;
  const next = active && dir === "asc" ? "desc" : "asc";
  return (
    <th
      scope="col"
      aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
      className={`px-3 py-2.5 text-left text-sm font-semibold text-ink/80 ${className}`}
    >
      <Link
        href={hrefWith(params, { sort: field, dir: next, page: undefined })}
        className="inline-flex min-h-9 items-center gap-1.5 hover:text-ink"
      >
        {label}
        {active && (dir === "asc" ? <FaArrowUp aria-hidden className="text-xs" /> : <FaArrowDown aria-hidden className="text-xs" />)}
      </Link>
    </th>
  );
}
