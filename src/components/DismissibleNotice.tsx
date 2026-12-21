"use client";

import { useState } from "react";
import { FaXmark } from "react-icons/fa6";

/** Wraps a server-rendered notice so it can be closed (it overlays the tree canvas on phones). */
export default function DismissibleNotice({
  children,
  closeLabel,
}: {
  children: React.ReactNode;
  closeLabel: string;
}) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="relative pr-10 [&>p]:text-sm [&>p]:shadow [&>p]:backdrop-blur sm:[&>p]:text-base">
      {children}
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label={closeLabel}
        className="absolute right-0 top-0 flex size-10 items-center justify-center rounded-full text-ink/70 hover:bg-mist/40"
      >
        <FaXmark aria-hidden />
      </button>
    </div>
  );
}
