"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FaMagnifyingGlass } from "react-icons/fa6";

export interface SearchablePerson {
  id: string;
  nickname: string;
  firstName?: string | null;
  lastName?: string | null;
}

const norm = (s: string) => s.normalize("NFC").toLocaleLowerCase();

/**
 * Type-to-search combobox. Suggestions show the nickname in bold, followed by the
 * name and surname faded. Either navigates (`hrefBase`) or calls `onPick`.
 */
export default function PersonSearch({
  people,
  placeholder,
  noResults,
  hrefBase,
  onPick,
  autoFocus,
  className = "",
}: {
  people: SearchablePerson[];
  placeholder: string;
  noResults: string;
  hrefBase?: string;
  onPick?: (id: string) => void;
  autoFocus?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return [];
    const scored: { p: SearchablePerson; score: number }[] = [];
    for (const p of people) {
      const nick = norm(p.nickname);
      const full = norm(`${p.firstName ?? ""} ${p.lastName ?? ""}`);
      let score = -1;
      if (nick.startsWith(q)) score = 0;
      else if (nick.includes(q)) score = 1;
      else if (full.split(" ").some((w) => w.startsWith(q))) score = 2;
      else if (full.includes(q)) score = 3;
      if (score >= 0) scored.push({ p, score });
    }
    scored.sort((a, b) => a.score - b.score || a.p.nickname.localeCompare(b.p.nickname, "th"));
    return scored.slice(0, 8).map((s) => s.p);
  }, [people, query]);

  function pick(p: SearchablePerson) {
    setQuery("");
    setOpen(false);
    if (onPick) onPick(p.id);
    else if (hrefBase) router.push(`${hrefBase}?p=${p.id}`);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (open && results[active]) {
        e.preventDefault();
        pick(results[active]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showList = open && query.trim() !== "";

  return (
    <div className={`relative ${className}`}>
      <FaMagnifyingGlass
        aria-hidden
        className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-ink/55"
      />
      <input
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
        aria-label={placeholder}
        placeholder={placeholder}
        value={query}
        autoComplete="off"
        autoFocus={autoFocus}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className="w-full rounded-full border border-sky/60 bg-cream/85 py-2.5 pl-10 pr-4 text-ink shadow-sm backdrop-blur placeholder:text-ink/50"
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-auto rounded-2xl border border-sky/40 bg-white/95 p-1 shadow-lg backdrop-blur"
        >
          {results.length === 0 && <li className="px-3 py-2 text-ink/70">{noResults}</li>}
          {results.map((p, i) => (
            <li
              key={p.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // onMouseDown fires before the input's blur, so the pick is not lost.
              onMouseDown={(e) => {
                e.preventDefault();
                pick(p);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-baseline gap-2 rounded-xl px-3 py-2 ${
                i === active ? "bg-mist/40" : ""
              }`}
            >
              <span className="font-semibold text-ink">{p.nickname}</span>
              <span className="truncate text-sm text-ink/45">
                {[p.firstName, p.lastName].filter(Boolean).join(" ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
