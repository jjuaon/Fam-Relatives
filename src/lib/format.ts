export type Lang = "th" | "en";

/** Date-only strings (YYYY-MM-DD). Thai UI shows the Buddhist Era (พ.ศ.). */
export function formatDate(value: string | null | undefined, lang: Lang): string {
  if (!value) return "";
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "th" ? "th-TH-u-ca-buddhist" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}
