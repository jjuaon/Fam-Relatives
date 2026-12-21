"use client";

import { useActionState } from "react";
import { createInvite, type InviteResult } from "@/app/admin/actions";

export default function InviteForm({
  labels,
  roles,
}: {
  labels: { create: string; created: string; role: string; note: string; onlyMember: string };
  /** Roles the viewer may hand out: editors only get "member"; admins and owners also get "editor". */
  roles: ("member" | "editor")[];
}) {
  const [state, action, pending] = useActionState<InviteResult, FormData>(createInvite, null);
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-wrap items-end gap-2">
        {roles.length > 1 ? (
          <label className="flex flex-col gap-1 text-sm">
            {labels.role}
            <select name="role" className="min-h-11 rounded-lg border border-sky/60 bg-white px-2 py-2">
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="flex flex-col gap-1 text-sm">
            {labels.role}
            <input type="hidden" name="role" value={roles[0]} />
            <span title={labels.onlyMember} className="flex min-h-11 items-center rounded-lg bg-mist/40 px-3 font-medium text-ink ring-1 ring-sky/40">
              {roles[0]}
            </span>
          </div>
        )}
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
