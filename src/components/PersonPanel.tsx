"use client";

import Link from "next/link";
import {
  FaCakeCandles,
  FaCross,
  FaDiagramProject,
  FaPen,
  FaPlus,
  FaTrash,
  FaXmark,
} from "react-icons/fa6";
import { deletePerson } from "@/app/admin/actions";
import { Avatar } from "@/components/PersonCard";
import { formatDate, type Lang } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import type { PersonStats } from "@/lib/stats";
import type { PersonNode } from "@/lib/types";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-white/70 px-3 py-2 ring-1 ring-sky/30">
      <div className="text-2xl font-bold leading-none text-ink">{value}</div>
      <div className="mt-1 text-xs text-ink/70">{label}</div>
    </div>
  );
}

const btn =
  "flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition";

export default function PersonPanel({
  person,
  stats,
  t,
  lang,
  canEdit,
  canDelete,
  onClose,
}: {
  person: PersonNode;
  stats: PersonStats;
  t: Dict;
  lang: Lang;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
}) {
  const fullName = [person.firstName, person.lastName].filter(Boolean).join(" ");
  const genderLabel = person.masked ? "" : t[person.gender];

  return (
    <aside
      aria-label={person.nickname}
      className="absolute inset-x-2 bottom-2 z-20 flex h-[50%] flex-col gap-4 overflow-y-auto rounded-3xl border border-sky/40 bg-cream/90 p-4 shadow-[0_20px_50px_-20px_rgba(53,88,114,0.6)] backdrop-blur-md md:inset-x-auto md:bottom-3 md:right-3 md:top-3 md:h-auto md:w-[22rem]"
    >
      <div className="flex items-start gap-3">
        <Avatar person={person} size={64} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-bold text-ink">{person.nickname}</h2>
          {fullName && <p className="truncate text-ink/80">{fullName}</p>}
          {genderLabel && (
            <span className="mt-1 inline-block rounded-full bg-mist/50 px-2 py-0.5 text-xs text-ink">
              {genderLabel}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="rounded-full p-2 text-ink/70 hover:bg-mist/40"
        >
          <FaXmark aria-hidden />
        </button>
      </div>

      {!person.masked && (person.birthDate || person.deathDate || person.notes) && (
        <div className="flex flex-col gap-1 text-sm text-ink/85">
          {person.birthDate && (
            <p className="flex items-center gap-2">
              <FaCakeCandles aria-hidden /> {t.born} {formatDate(person.birthDate, lang)}
            </p>
          )}
          {person.deathDate && (
            <p className="flex items-center gap-2">
              <FaCross aria-hidden /> {t.died} {formatDate(person.deathDate, lang)}
            </p>
          )}
          {person.notes && <p className="whitespace-pre-line text-ink/75">{person.notes}</p>}
        </div>
      )}

      <section>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink/70">{t.stats}</h3>
        <div className="grid grid-cols-3 gap-2">
          <Stat label={t.statParents} value={stats.parents} />
          <Stat label={t.statSiblings} value={stats.siblings} />
          <Stat label={t.statPartners} value={stats.partners} />
          <Stat label={t.statChildren} value={stats.children} />
          <Stat label={t.statGrandchildren} value={stats.grandchildren} />
          {stats.ageYears !== null ? (
            <Stat label={t.statAge} value={`${stats.ageYears} ${t.yearsUnit}`} />
          ) : (
            <Stat label={t.statSpan} value={stats.generationsUp + stats.generationsDown + 1} />
          )}
          <Stat label={t.statAncestors} value={stats.ancestors} />
          <Stat label={t.statDescendants} value={stats.descendants} />
          {stats.ageYears !== null && (
            <Stat label={t.statSpan} value={stats.generationsUp + stats.generationsDown + 1} />
          )}
        </div>
      </section>

      <p className="text-xs text-ink/65">{t.scopeNote}</p>

      <div className="mt-auto flex flex-col gap-2">
        <Link href={`/focus?p=${person.id}`} className={`${btn} bg-ink text-white hover:bg-ink/90`}>
          <FaDiagramProject aria-hidden /> {t.openFocus}
        </Link>

        {person.masked && <p className="text-sm text-ink/75">{t.loginForMore}</p>}

        {canEdit && (
          <>
            <Link
              href={`/admin/people/${person.id}`}
              className={`${btn} bg-white text-ink ring-1 ring-sky/60 hover:bg-mist/30`}
            >
              <FaPen aria-hidden /> {t.editPerson}
            </Link>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["child", t.addChild],
                  ["parent", t.addParent],
                  ["partner", t.addPartner],
                ] as const
              ).map(([rel, label]) => (
                <Link
                  key={rel}
                  href={`/admin/people?rel=${rel}&of=${person.id}`}
                  className={`${btn} flex-col bg-mist/40 px-1 text-center text-xs text-ink hover:bg-mist/70`}
                >
                  <FaPlus aria-hidden /> {label}
                </Link>
              ))}
            </div>
          </>
        )}

        {canDelete && (
          <form
            action={deletePerson.bind(null, person.id)}
            onSubmit={(e) => {
              if (!window.confirm(t.confirmDelete)) e.preventDefault();
            }}
          >
            <button
              type="submit"
              className={`${btn} w-full bg-red-50 text-red-800 ring-1 ring-red-200 hover:bg-red-100`}
            >
              <FaTrash aria-hidden /> {t.delete}
            </button>
          </form>
        )}
      </div>
    </aside>
  );
}
