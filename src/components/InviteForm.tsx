"use client";

import { useActionState } from "react";
import { createInvite, type InviteResult } from "@/app/admin/actions";

export default function InviteForm({
  labels,
}: {
  labels: { create: string; created: string; role: string; note: string };
}) {
  const [state, action, pending] = useActionState<InviteResult, FormData>(createInvite, null);
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm">
          {labels.role}
          <select name="role" className="rounded-lg border border-stone-300 px-2 py-2">
            <option value="member">member</option>
            <option value="editor">editor</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {labels.note}
          <input name="note" maxLength={80} className="rounded-lg border border-stone-300 px-2 py-2" />
        </label>
        <input type="hidden" name="max_uses" value="1" />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {labels.create}
        </button>
      </form>
      {state?.link && (
        <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
          <p className="mb-1 text-sm">{labels.created}</p>
          <input readOnly value={state.link} onFocus={(e) => e.currentTarget.select()} className="w-full rounded-lg border border-stone-300 bg-white px-2 py-2 font-mono text-sm" />
        </div>
      )}
      {state?.error && <p className="text-red-700">{state.error}</p>}
    </div>
  );
}
