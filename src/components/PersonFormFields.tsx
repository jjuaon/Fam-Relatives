"use client";

import { useEffect, useRef, useState } from "react";
import { FaCamera, FaUser } from "react-icons/fa6";
import { input } from "@/components/formStyles";

/** Photo picker with a live round preview (shows the stored photo first when editing). */
export function PhotoField({
  current,
  choose,
  change,
  hint,
}: {
  current?: string | null;
  choose: string;
  change: string;
  hint: string;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const url = preview ?? current ?? null;

  // Free the temporary object URL when it is replaced or the form goes away.
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label={url ? change : choose}
        className="group relative size-24 shrink-0 overflow-hidden rounded-full bg-mist/40 ring-4 ring-white shadow-md"
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="size-full object-cover" />
        ) : (
          <FaUser aria-hidden className="mx-auto size-10 text-sky" />
        )}
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-ink/70 py-1 text-white">
          <FaCamera aria-hidden className="size-3.5" />
        </span>
      </button>
      <div className="flex min-w-0 flex-col items-start gap-1">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="min-h-11 rounded-lg bg-mist/50 px-4 font-medium text-ink hover:bg-mist/80"
        >
          {url ? change : choose}
        </button>
        <span className="text-xs text-ink/60">{hint}</span>
        <input
          ref={inputRef}
          type="file"
          name="pfp"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const f = e.target.files?.[0];
            setPreview(f ? URL.createObjectURL(f) : null);
          }}
        />
      </div>
    </div>
  );
}

/** "Still living" switch; the death date only appears when it is turned off. */
export function LifeFields({
  living,
  deathDate,
  labels,
}: {
  living: boolean;
  deathDate: string;
  labels: { isLiving: string; deathDate: string };
}) {
  const [alive, setAlive] = useState(living);
  return (
    <>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-white px-3 ring-1 ring-sky/50 sm:col-span-2">
        <input
          type="checkbox"
          name="is_living"
          checked={alive}
          onChange={(e) => setAlive(e.target.checked)}
          className="size-5 accent-[#355872]"
        />
        <span className="font-medium text-ink">{labels.isLiving}</span>
      </label>
      {!alive && (
        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink/80 sm:col-span-2">
          {labels.deathDate}
          <input type="date" name="death_date" defaultValue={deathDate} className={input} />
        </label>
      )}
    </>
  );
}
