import Link from "next/link";
import {
  FaAddressBook,
  FaDiagramProject,
  FaGear,
  FaRightFromBracket,
  FaRightToBracket,
  FaSitemap,
} from "react-icons/fa6";
import { getViewer } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { roleAtLeast } from "@/lib/types";
import { setLang, signOut } from "@/app/auth/actions";

// Always one row (height = --header-h) so the tree page can size itself exactly.
// On phones the links collapse to icons; the text stays for screen readers.
export default async function Header() {
  const [viewer, { t, lang }] = await Promise.all([getViewer(), getDict()]);
  const navLink =
    "flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-2.5 font-medium text-ink/80 hover:bg-mist/40 hover:text-ink sm:px-3";
  const label = "sr-only sm:not-sr-only";

  return (
    <header className="sticky top-0 z-20 h-[var(--header-h)] border-b border-sky/30 bg-cream/70 backdrop-blur-md">
      <div className="mx-auto flex h-full w-full max-w-6xl items-center gap-1 px-2 sm:gap-2 sm:px-4">
        <Link
          href="/"
          className="mr-1 flex h-11 items-center gap-2 rounded-xl px-1.5 text-lg font-bold text-ink sm:mr-3"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-ink text-cream shadow-sm">
            <FaAddressBook aria-hidden className="text-lg" />
          </span>
          <span className="sr-only md:not-sr-only">{t.appName}</span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-1">
          <Link href="/" className={navLink} title={t.navTree}>
            <FaSitemap aria-hidden className="sm:hidden" />
            <span className={label}>{t.navTree}</span>
          </Link>
          <Link href="/focus" className={navLink} title={t.navFocus}>
            <FaDiagramProject aria-hidden className="sm:hidden" />
            <span className={label}>{t.navFocus}</span>
          </Link>
          {roleAtLeast(viewer.role, "editor") && (
            <Link href="/admin/people" className={navLink} title={t.navAdmin}>
              <FaGear aria-hidden />
              <span className={label}>{t.navAdmin}</span>
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <form action={setLang}>
            <input type="hidden" name="lang" value={lang === "th" ? "en" : "th"} />
            <button
              type="submit"
              className="h-11 min-w-11 rounded-xl border border-sky/60 px-2.5 text-sm font-semibold hover:bg-mist/30"
            >
              {t.language}
            </button>
          </form>
          {viewer.userId ? (
            <form action={signOut}>
              <button
                type="submit"
                className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-ink px-3 font-medium text-white hover:bg-ink/90"
                title={viewer.email ?? t.logout}
              >
                <FaRightFromBracket aria-hidden />
                <span className={label}>{t.logout}</span>
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-ink px-3 font-semibold text-white hover:bg-ink/90"
              title={t.login}
            >
              <FaRightToBracket aria-hidden />
              <span className={label}>{t.login}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
