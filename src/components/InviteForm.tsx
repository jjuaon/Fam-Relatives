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
          <select name="role" className="min-h-11 rounded-lg border border-sky/60 bg-white px-2 py-2">
            <option value="member">member</option>
            <option value="editor">editor</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {labels.note}
          <input name="note" maxLength={80} className="min-h-11 rounded-lg border border-sky/60 bg-white px-2 py-2" />
        </label>
        <input type="hidden" name="max_uses" value="1" />
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-lg bg-ink px-4 py-2 font-semibold text-white hover:bg-ink/90 disabled:opacity-60"
        >
          {labels.create}
        </button>
      </form>
      {state?.link && (
        <div className="rounded-xl bg-mist/30 p-3 ring-1 ring-sky/50">
          <p className="mb-1 text-sm">{labels.created}</p>
          <input readOnly value={state.link} onFocus={(e) => e.currentTarget.select()} className="w-full rounded-lg border border-sky/60 bg-white px-2 py-2 font-mono text-sm" />
        </div>
      )}
      {state?.error && <p className="text-red-700">{state.error}</p>}
    </div>
  );
}
