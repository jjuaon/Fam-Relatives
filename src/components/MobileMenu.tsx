"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FaBars, FaXmark } from "react-icons/fa6";

/**
 * Phone navigation: one hamburger button that opens a full-screen drawer sliding down from the top.
 * The brand and the items are server-rendered and passed in, so links and the sign-out / language
 * forms keep working. Tapping a link or button inside closes the drawer unless it has data-keep-open.
 */
export default function MobileMenu({
  label,
  closeLabel,
  brand,
  children,
}: {
  label: string;
  closeLabel: string;
  brand: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const openBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  // Focus goes back to the hamburger only when the drawer is dismissed in place (X or Esc), not after following a link.
  const returnFocus = useRef(false);

  // Esc closes, the page behind stops scrolling, and focus moves into / back out of the drawer.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        returnFocus.current = true;
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const opener = openBtn.current;
    closeBtn.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      if (returnFocus.current) opener?.focus();
      returnFocus.current = false;
    };
  }, [open]);

  return (
    <div className="ml-auto sm:hidden">
      <button
        ref={openBtn}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={label}
        onClick={() => setOpen(true)}
        className="flex size-11 items-center justify-center rounded-xl text-xl text-ink hover:bg-mist/40"
      >
        <FaBars aria-hidden />
      </button>

      <div
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        inert={!open}
        onClick={(e) => {
          // Links and buttons close the drawer, except ones marked data-keep-open (e.g. change language).
          const el = (e.target as HTMLElement).closest("a, button");
          if (el && !el.hasAttribute("data-keep-open")) {
            returnFocus.current = el === closeBtn.current;
            setOpen(false);
          }
        }}
        className={`fixed inset-0 z-50 flex h-dvh flex-col bg-cream transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none ${
          open ? "visible translate-y-0" : "invisible -translate-y-full"
        }`}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-transparent to-mist/50" />
        <div className="flex h-[var(--header-h)] shrink-0 items-center gap-1 border-b border-sky/30 px-3">
          {brand}
          <button
            ref={closeBtn}
            type="button"
            aria-label={closeLabel}
            className="ml-auto flex size-11 items-center justify-center rounded-xl text-xl text-ink hover:bg-mist/40"
          >
            <FaXmark aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">{children}</div>
      </div>
    </div>
  );
}
