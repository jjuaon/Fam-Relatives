"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FaArrowRightArrowLeft, FaPen, FaXmark } from "react-icons/fa6";
import PersonSearch, { type SearchablePerson } from "@/components/PersonSearch";
import type { Dict } from "@/lib/i18n";

function Slot({
  label,
  person,
  people,
  t,
  onPick,
}: {
  label: string;
  person: SearchablePerson | null;
  people: SearchablePerson[];
  t: Dict;
  onPick: (id: string) => void;
}) {
  const [changing, setChanging] = useState(false);
  const showSearch = !person || changing;
  const surname = person && [person.firstName, person.lastName].filter(Boolean).join(" ");

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink/75">{label}</span>
      {showSearch ? (
        <div className="flex items-center gap-2">
          <PersonSearch
            people={people}
            placeholder={t.searchPlaceholder}
            noResults={t.noResults}
            autoFocus={changing}
            className="min-w-0 flex-1"
            onPick={(id) => {
              setChanging(false);
              onPick(id);
            }}
          />
          {person && (
            <button
              type="button"
              onClick={() => setChanging(false)}
              aria-label={t.cancel}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-ink ring-1 ring-sky/50 hover:bg-mist/40"
            >
              <FaXmark aria-hidden />
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setChanging(true)}
          className="flex min-h-12 w-full items-center gap-3 rounded-2xl bg-white px-4 py-2 text-left ring-2 ring-ink/70 hover:bg-mist/30"
        >
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-lg font-bold text-ink">{person.nickname}</span>
            {surname && <span className="truncate text-sm text-ink/60">{surname}</span>}
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-sm text-ink/70">
            <FaPen aria-hidden /> {t.compareChange}
          </span>
        </button>
      )}
    </div>
  );
}

/** Two person slots. Picking one keeps the other in the URL: /focus?a=…&b=… */
export default function ComparePicker({
  people,
  a,
  b,
  t,
}: {
  people: SearchablePerson[];
  a: string | null;
  b: string | null;
  t: Dict;
}) {
  const router = useRouter();
  const byId = (id: string | null) => people.find((p) => p.id === id) ?? null;
  const go = (na: string | null, nb: string | null) => {
    const q = new URLSearchParams();
    if (na) q.set("a", na);
    if (nb) q.set("b", nb);
    const qs = q.toString();
    router.push(qs ? `/focus?${qs}` : "/focus");
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <Slot label={t.comparePersonA} person={byId(a)} people={people} t={t} onPick={(id) => go(id, b)} />
      <button
        type="button"
        disabled={!a || !b}
        onClick={() => go(b, a)}
        aria-label={t.compareSwap}
        title={t.compareSwap}
        className="flex size-11 shrink-0 items-center justify-center self-center rounded-full bg-white text-ink ring-1 ring-sky/50 hover:bg-mist/40 disabled:opacity-40 sm:mb-0.5 sm:self-end"
      >
        <FaArrowRightArrowLeft aria-hidden className="rotate-90 sm:rotate-0" />
      </button>
      <Slot label={t.comparePersonB} person={byId(b)} people={people} t={t} onPick={(id) => go(a, id)} />
    </div>
  );
}
