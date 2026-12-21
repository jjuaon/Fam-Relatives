import { FaFloppyDisk } from "react-icons/fa6";
import { input } from "@/components/formStyles";
import { LifeFields, PhotoField } from "@/components/PersonFormFields";
import { getDict } from "@/lib/i18n";
import { GENDERS, type PersonNode } from "@/lib/types";

const label = "flex flex-col gap-1.5 text-sm font-medium text-ink/80";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="grid gap-4 rounded-2xl bg-white/80 p-4 ring-1 ring-sky/40 sm:grid-cols-2 sm:p-5">
      <legend className="float-left col-span-full mb-1 w-full text-base font-bold text-ink sm:-mb-1">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

/** Add / edit a person. Used by the "add new person" tab, the add-relative page and the edit page. */
export default async function PersonForm({
  action,
  person,
  relation,
  submitLabel,
}: {
  action: (formData: FormData) => void | Promise<void>;
  person?: PersonNode;
  relation?: { rel: "child" | "parent" | "sibling" | "partner"; of: string };
  submitLabel?: string;
}) {
  const { t } = await getDict();
  const gender = person?.gender ?? "unknown";
  return (
    <form action={action} className="grid items-start gap-4 lg:grid-cols-2">
      {relation && (
        <>
          <input type="hidden" name="rel" value={relation.rel} />
          <input type="hidden" name="of" value={relation.of} />
        </>
      )}

      <div className="flex flex-col gap-4">
        <Section title={t.sectionPhoto}>
          <div className="sm:col-span-2">
            <PhotoField
              current={person?.pfpUrl}
              choose={t.choosePhoto}
              change={t.changePhoto}
              hint={t.photoHint}
            />
          </div>
        </Section>

        <Section title={t.sectionBasic}>
          <label className={`${label} sm:col-span-2`}>
            <span>
              {t.nickname} <span className="text-red-600">*</span>
            </span>
            <input
              name="nickname"
              required
              maxLength={60}
              defaultValue={person?.nickname}
              placeholder={t.nicknameHint}
              className={input}
            />
          </label>
          <label className={label}>
            {t.firstName}
            <input
              name="first_name"
              maxLength={80}
              defaultValue={person?.firstName ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            {t.lastName}
            <input
              name="last_name"
              maxLength={80}
              defaultValue={person?.lastName ?? ""}
              className={input}
            />
          </label>
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm font-medium text-ink/80">
              {t.gender}
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {GENDERS.map((g) => (
                <label key={g} className="cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value={g}
                    defaultChecked={g === gender}
                    className="peer sr-only"
                  />
                  <span className="flex min-h-11 items-center justify-center rounded-xl bg-white px-3 text-center font-medium text-ink ring-1 ring-sky/50 hover:bg-mist/30 peer-checked:bg-ink peer-checked:text-white peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2">
                    {t[g]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </Section>
      </div>

      <div className="flex flex-col gap-4">
        <Section title={t.sectionDates}>
          <label className={`${label} sm:col-span-2`}>
            {t.birthDate}
            <input
              type="date"
              name="birth_date"
              defaultValue={person?.birthDate ?? ""}
              className={`${input} sm:max-w-xs`}
            />
          </label>
          <LifeFields
            living={person?.isLiving ?? true}
            deathDate={person?.deathDate ?? ""}
            labels={{ isLiving: t.isLiving, deathDate: t.deathDate }}
          />
        </Section>

        <Section title={t.sectionNotes}>
          <label className={`${label} sm:col-span-2`}>
            {t.notes}
            <textarea
              name="notes"
              rows={3}
              maxLength={2000}
              defaultValue={person?.notes ?? ""}
              className={input}
            />
          </label>
        </Section>
      </div>

      <div className="sticky bottom-3 z-10 flex justify-end lg:col-span-2">
        <button
          type="submit"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink px-6 font-semibold text-white shadow-lg hover:bg-ink/90 sm:w-auto"
        >
          <FaFloppyDisk aria-hidden /> {submitLabel ?? t.save}
        </button>
      </div>
    </form>
  );
}
