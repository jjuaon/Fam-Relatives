/** Small helpers for the admin tables: URL params, paging and Thai-aware ordering. */
export const PAGE_SIZE = 10;

export type Params = Record<string, string | undefined>;

/** Builds `/admin?…` from the current params with some changed; empty values are dropped. */
export function hrefWith(current: Params, changes: Params): string {
  const merged = { ...current, ...changes };
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/admin?${s}` : "/admin";
}

export function paginate<T>(items: T[], rawPage: string | undefined) {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1), pages);
  const from = (page - 1) * PAGE_SIZE;
  return { page, pages, rows: items.slice(from, from + PAGE_SIZE), from: from + 1, to: Math.min(from + PAGE_SIZE, items.length) };
}

/** Thai alphabetical order (ก–ฮ), then Latin. */
export const compareText = new Intl.Collator(["th", "en"], { sensitivity: "base" }).compare;

/** Compares two optional values; missing values always go last whatever the direction. */
export function compareWith<T>(a: T | null, b: T | null, dir: "asc" | "desc", cmp: (x: T, y: T) => number): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return dir === "asc" ? cmp(a, b) : cmp(b, a);
}

export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
