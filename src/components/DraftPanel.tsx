"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FaXmark } from "react-icons/fa6";
import { addRelative, type AddResult } from "@/app/admin/actions";
import { Avatar } from "@/components/PersonCard";
import { panelClass } from "@/components/PersonPanel";
import type { Dict } from "@/lib/i18n";
import { GENDERS, type Gender, type PartnerKind, type PersonNode } from "@/lib/types";

export type { RelKind } from "@/lib/relations";
import type { RelKind } from "@/lib/relations";

/** The person being added. Fields that change the card in the tree are kept in state. */
export interface Draft {
  rel: RelKind;
  anchorId: string;
  nickname: string;
  lastName: string;
  gender: Gender;
  otherParentId: string;
  /** For partners: spouse, or girlfriend when the person already has a spouse. */
  kind: PartnerKind;
  note?: "girlfriend";
}

const input = "min-h-11 w-full rounded-lg border border-sky/60 bg-white px-3 py-2 text-base";

/**
 * Edit form for the dashed "new card" shown in the tree. The card updates live as
 * you type; Save creates the person and links them to the tapped card.
 */
export default function DraftPanel({
  draft,
  anchor,
  partners,
  t,
  onChange,
  onCancel,
  onSaved,
}: {
  draft: Draft;
  anchor: PersonNode;
  partners: { id: string; nickname: string }[];
  t: Dict;
  onChange: (patch: Partial<Draft>) => void;
  onCancel: () => void;
  onSaved: (newId: string) => void;
}) {
  const [state, action, pending] = useActionState<AddResult, FormData>(
    async (prev, formData) => {
      const result = await addRelative(draft.rel, draft.anchorId, prev, formData);
      if (result?.ok && result.id) onSaved(result.id);
      return result;
    },
    null,
  );

  const title =
    draft.rel === "child"
      ? t.addChildOf
      : draft.rel === "parent"
        ? t.addParentOf
        : draft.rel === "sibling"
          ? t.addSiblingOf
          : t.addPartnerOf;

  const preview: PersonNode = {
    id: "draft",
    nickname: draft.nickname || t.newPerson,
    gender: draft.gender,
    masked: false,
  };

  return (
    <aside aria-label={`${title} ${anchor.nickname}`} className={panelClass}>
      <div className="flex items-start gap-3">
        <span className="rounded-full ring-2 ring-dashed ring-ink/60 ring-offset-2 ring-offset-cream">
          <Avatar person={preview} size={56} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink/75">
            {title} <span className="font-semibold text-ink">{anchor.nickname}</span>
          </p>
          <h2 className={`truncate text-xl font-bold ${draft.nickname ? "text-ink" : "text-ink/45"}`}>
            {preview.nickname}
          </h2>
          {draft.lastName && <p className="truncate text-ink/75">{draft.lastName}</p>}
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label={t.cancel}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink/70 hover:bg-mist/40"
        >
          <FaXmark aria-hidden />
        </button>
      </div>

      {draft.note === "girlfriend" ? (
        <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
          {t.noteGirlfriend}
        </p>
      ) : (
        <p role="status" className="rounded-lg bg-mist/30 px-3 py-2 text-sm text-ink ring-1 ring-sky/40">
          ✓ {t.canAddOk}
        </p>
      )}
      <p className="text-xs text-ink/65">{t.newCardHint}</p>

      <form action={action} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          {t.nickname} *
          <input
            name="nickname"
            required
            maxLength={60}
            autoFocus
            value={draft.nickname}
            onChange={(e) => onChange({ nickname: e.target.value })}
            className={input}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-sm">
            {t.firstName}
            <input name="first_name" maxLength={80} className={input} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            {t.lastName}
            <input
              name="last_name"
              maxLength={80}
              value={draft.lastName}
              onChange={(e) => onChange({ lastName: e.target.value })}
              className={input}
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-sm">
            {t.gender}
            <select
              name="gender"
              value={draft.gender}
              onChange={(e) => onChange({ gender: e.target.value as Gender })}
              className={input}
            >
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {t[g]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            {t.birthDate}
            <input type="date" name="birth_date" className={input} />
          </label>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="is_living" defaultChecked className="size-5" />
          {t.isLiving}
        </label>

        {draft.rel === "child" && partners.length > 0 && (
          <label className="flex flex-col gap-1 text-sm">
            {t.otherParent}
            <select
              name="other_parent"
              value={draft.otherParentId}
              onChange={(e) => onChange({ otherParentId: e.target.value })}
              className={input}
            >
              <option value="">{t.noneOption}</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nickname}
                </option>
              ))}
            </select>
          </label>
        )}

        {state?.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {state.error}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 flex-1 rounded-xl bg-ink px-3 py-2 font-semibold text-white hover:bg-ink/90 disabled:opacity-60"
          >
            {t.save}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-xl px-3 py-2 font-semibold text-ink ring-1 ring-sky/60 hover:bg-mist/30"
          >
            {t.cancel}
          </button>
        </div>
        <Link
          href={`/admin/people/new?rel=${draft.rel}&of=${draft.anchorId}`}
          className="text-center text-sm text-ink/75 underline"
        >
          {t.moreDetails}
        </Link>
      </form>
    </aside>
  );
}
