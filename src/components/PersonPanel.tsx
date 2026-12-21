"use client";

import Link from "next/link";
import { useState } from "react";
import {
  FaCakeCandles,
  FaArrowDown,
  FaArrowUp,
  FaArrowsLeftRight,
  FaCircleExclamation,
  FaCross,
  FaDiagramProject,
  FaHeart,
  FaPen,
  FaTrash,
  FaXmark,
} from "react-icons/fa6";
import { deletePerson } from "@/app/admin/actions";
import { Avatar } from "@/components/PersonCard";
import type { AddCheck, RelKind } from "@/lib/relations";
import { formatDate, type Lang } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { lifeInfo, type PersonStats } from "@/lib/stats";
import type { PersonNode } from "@/lib/types";

function Stat({ label, value, small }: { label: string; value: string | number; small?: boolean }) {
  return (
    <div className="rounded-xl bg-white/70 px-2.5 py-1.5 ring-1 ring-sky/30">
      <div className={`${small ? "text-base" : "text-xl sm:text-2xl"} font-bold leading-none text-ink`}>{value}</div>
      <div className="mt-1 text-xs text-ink/70">{label}</div>
    </div>
  );
}

export const panelClass =
  "absolute bottom-2 right-2 top-2 z-20 flex w-[min(22rem,60vw)] flex-col gap-4 overflow-y-auto overscroll-contain rounded-3xl border border-sky/40 scroll-shadows p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_20px_50px_-20px_rgba(53,88,114,0.6)] backdrop-blur-md max-md:portrait:left-2 max-md:portrait:top-auto max-md:portrait:h-[52%] max-md:portrait:w-auto";

const btn =
  "flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition";

export default function PersonPanel({
  person,
  stats,
  today,
  t,
  lang,
  canEdit,
  canDelete,
  onStartDraft,
  check,
  onClose,
}: {
  person: PersonNode;
  stats: PersonStats;
  today: string;
  t: Dict;
  lang: Lang;
  canEdit: boolean;
  canDelete: boolean;
  onStartDraft: (rel: RelKind) => AddCheck;
  check: (rel: RelKind) => AddCheck;
  onClose: () => void;
}) {
  const fullName = [person.firstName, person.lastName].filter(Boolean).join(" ");
  const genderLabel = person.masked ? "" : t[person.gender];
  const life = lifeInfo(person, today, lang, t.yearsUnit);
  // The edit actions live behind one pencil button so the card stays short on phones.
  const [editing, setEditing] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  return (
    <aside
      aria-label={person.nickname}
      className={panelClass}>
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
        {canEdit && (
          <button
            type="button"
            onClick={() => {
              setEditing((v) => !v);
              setAddError(null);
            }}
            aria-label={t.editPerson}
            aria-pressed={editing}
            title={t.editPerson}
            className={`flex size-11 shrink-0 items-center justify-center rounded-full transition ${
              editing ? "bg-ink text-white" : "bg-mist/40 text-ink hover:bg-mist/70"
            }`}
          >
            <FaPen aria-hidden />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink/70 hover:bg-mist/40"
        >
          <FaXmark aria-hidden />
        </button>
      </div>

      {editing && canEdit ? (
        <div className="flex flex-col gap-2">
            <Link
              href={`/admin/people/${person.id}`}
              className={`${btn} bg-white text-ink ring-1 ring-sky/60 hover:bg-mist/30`}
            >
              <FaPen aria-hidden /> {t.editPerson}
            </Link>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["parent", t.addParent, FaArrowUp],
                  ["child", t.addChild, FaArrowDown],
                  ["sibling", t.addSibling, FaArrowsLeftRight],
                  ["partner", t.addPartner, FaHeart],
                ] as const
              ).map(([rel, label, Icon]) => {
                const blocked = !check(rel).ok;
                return (
                  <button
                    key={rel}
                    type="button"
                    aria-disabled={blocked}
                    onClick={() => {
                      const result = onStartDraft(rel);
                      setAddError(
                        result.ok ? null : result.reason === "parentsFull" ? t.errParentsFull : t.errNeedParent,
                      );
                    }}
                    className={`${btn} bg-mist/40 text-xs text-ink hover:bg-mist/70 ${blocked ? "opacity-60" : ""}`}
                  >
                    <Icon aria-hidden /> {label}
                  </button>
                );
              })}
            </div>
            {addError && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-800 ring-1 ring-red-200"
              >
                <FaCircleExclamation aria-hidden className="mt-0.5 shrink-0" /> {addError}
              </p>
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
      ) : (
        <>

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
          {life && (
            <Stat
              label={life.ageAtDeath ? `${t.statAge} ${life.ageAtDeath}` : t.statAge}
              value={life.value}
              small={Boolean(life.ageAtDeath)}
            />
          )}
          <Stat label={t.statChildren} value={stats.children} />
          <Stat label={t.statSiblings} value={stats.siblings} />
          <Stat label={t.statGeneration} value={stats.generation} />
          <Stat label={t.statDescendants} value={stats.descendants} />
        </div>
      </section>

      <p className="text-xs text-ink/65">{t.scopeNote}</p>

          <Link href={`/focus?p=${person.id}`} className={`${btn} bg-ink text-white hover:bg-ink/90`}>
            <FaDiagramProject aria-hidden /> {t.openFocus}
          </Link>
          {person.masked && <p className="text-sm text-ink/75">{t.loginForMore}</p>}

        </>
      )}
    </aside>
  );
}
