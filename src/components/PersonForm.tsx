import { getDict } from "@/lib/i18n";
import { GENDERS, type PersonNode } from "@/lib/types";

const input = "w-full rounded-lg border border-sky/60 bg-white px-3 py-2";

export default async function PersonForm({
  action,
  person,
  relation,
}: {
  action: (formData: FormData) => void | Promise<void>;
  person?: PersonNode;
  relation?: { rel: "child" | "parent" | "sibling" | "partner"; of: string };
}) {
  const { t } = await getDict();
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {relation && (
        <>
          <input type="hidden" name="rel" value={relation.rel} />
          <input type="hidden" name="of" value={relation.of} />
        </>
      )}
      <label className="flex flex-col gap-1">
        {t.nickname} *
        <input name="nickname" required maxLength={60} defaultValue={person?.nickname} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        {t.gender}
        <select name="gender" defaultValue={person?.gender ?? "unknown"} className={input}>
          {GENDERS.map((g) => (
            <option key={g} value={g}>
              {t[g]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        {t.firstName}
        <input name="first_name" maxLength={80} defaultValue={person?.firstName ?? ""} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        {t.lastName}
        <input name="last_name" maxLength={80} defaultValue={person?.lastName ?? ""} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        {t.birthDate}
        <input type="date" name="birth_date" defaultValue={person?.birthDate ?? ""} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        {t.deathDate}
        <input type="date" name="death_date" defaultValue={person?.deathDate ?? ""} className={input} />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="is_living" defaultChecked={person?.isLiving ?? true} className="size-5" />
        {t.isLiving}
      </label>
      <label className="flex flex-col gap-1">
        {t.photo} (JPG/PNG/WebP ≤ 2 MB)
        <input type="file" name="pfp" accept="image/jpeg,image/png,image/webp" className={input} />
      </label>
      <label className="flex flex-col gap-1 sm:col-span-2">
        {t.notes}
        <textarea name="notes" rows={3} maxLength={2000} defaultValue={person?.notes ?? ""} className={input} />
      </label>
      <div className="sm:col-span-2">
        <button
          type="submit"
          className="rounded-xl bg-ink px-5 py-2 font-semibold text-white hover:bg-ink/90"
        >
          {t.save}
        </button>
      </div>
    </form>
  );
}
