"use client";

import { useActionState, useId, useState } from "react";
import { FaCheck, FaCircleExclamation, FaTrashCan } from "react-icons/fa6";
import { removeUser, updateAccount, type AccountResult } from "@/app/admin/actions";
import ConfirmButton from "@/components/ConfirmButton";
import { ROLES } from "@/lib/types";

const field = "min-h-11 w-full min-w-0 rounded-lg border border-sky/60 bg-white px-2 py-2 text-ink disabled:bg-cream disabled:text-ink/60";

/** "Saved" or the reason it failed, in one small line under the buttons. */
export function ResultLine({ state, labels }: { state: NonNullable<AccountResult>; labels: { saved: string } }) {
  return (
    <p aria-live="polite" className="text-sm">
      {state.ok && (
        <span className="flex items-center gap-1.5 font-medium text-ink">
          <FaCheck aria-hidden /> {labels.saved}
        </span>
      )}
      {state.error && (
        <span role="alert" className="flex items-start gap-1.5 font-medium text-red-700">
          <FaCircleExclamation aria-hidden className="mt-0.5 shrink-0" /> {state.error}
        </span>
      )}
    </p>
  );
}

/**
 * The editable cells of one account row (role, linked person, one Save button).
 * One <form> serves all three cells through the `form` attribute, so a single "Save" stores
 * whatever changed. Save stays disabled until something differs from what is stored, and the
 * result ("Saved" / the reason it failed) is shown right next to the button.
 */
export default function AccountCells({
  userId,
  role,
  personId,
  isSelf,
  persons,
  labels,
  remove,
}: {
  userId: string;
  role: string;
  personId: string | null;
  isSelf: boolean;
  persons: { id: string; label: string }[];
  labels: { role: string; linkPerson: string; save: string; saving: string; saved: string; noChanges: string };
  /** `hint` explains why the button is off (own account / protected role); empty when removal is allowed. */
  remove: { label: string; confirm: string; hint: string | null };
}) {
  const formId = useId();
  const [state, action, pending] = useActionState<AccountResult, FormData>(updateAccount.bind(null, userId), null);
  const [removeState, removeAction, removing] = useActionState<AccountResult, FormData>(removeUser.bind(null, userId), null);
  const [roleValue, setRoleValue] = useState(role);
  const [personValue, setPersonValue] = useState(personId ?? "");

  // "Dirty" = different from what is stored. After a save the page re-renders with the new stored
  // values, so Save turns off again by itself.
  const dirty = roleValue !== role || personValue !== (personId ?? "");
  const showResult = !dirty && !pending && state ? state : null;

  return (
    <>
      <td className="block px-3 py-1.5 sm:table-cell sm:align-middle">
        <form id={formId} action={action} />
        <input type="hidden" name="role_was" value={role} form={formId} />
        <input type="hidden" name="person_was" value={personId ?? ""} form={formId} />
        <select
          name="role"
          form={formId}
          value={roleValue}
          onChange={(e) => setRoleValue(e.target.value)}
          disabled={isSelf}
          aria-label={labels.role}
          className={field}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </td>
      <td className="block px-3 py-1.5 sm:table-cell sm:py-2 sm:align-middle">
        <select
          name="person"
          form={formId}
          value={personValue}
          onChange={(e) => setPersonValue(e.target.value)}
          aria-label={labels.linkPerson}
          className={field}
        >
          <option value="">{labels.linkPerson}</option>
          {persons.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </td>
      <td className="block px-3 pb-3 sm:table-cell sm:py-2 sm:align-middle">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <button
              type="submit"
              form={formId}
              disabled={!dirty || pending}
              title={dirty ? undefined : labels.noChanges}
              className="min-h-11 min-w-0 flex-1 rounded-lg bg-ink px-4 font-medium text-white hover:bg-ink/90 disabled:cursor-not-allowed disabled:bg-mist/60 disabled:text-ink/45 disabled:hover:bg-mist/60"
            >
              {pending ? labels.saving : labels.save}
            </button>
            <form action={removeAction} className="shrink-0">
              <ConfirmButton
                message={remove.confirm}
                disabled={remove.hint !== null || removing}
                ariaLabel={remove.label}
                title={remove.hint ?? remove.label}
                className="flex size-11 items-center justify-center rounded-lg border border-red-300 text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
              >
                <FaTrashCan aria-hidden />
              </ConfirmButton>
            </form>
          </div>
          {removeState?.error ? (
            <ResultLine state={removeState} labels={labels} />
          ) : (
            showResult && <ResultLine state={showResult} labels={labels} />
          )}
        </div>
      </td>
    </>
  );
}
