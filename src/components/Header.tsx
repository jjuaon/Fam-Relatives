import Link from "next/link";
import { FaAddressBook, FaChevronRight, FaRightFromBracket, FaRightToBracket } from "react-icons/fa6";
import MobileMenu from "@/components/MobileMenu";
import { getViewer } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { roleAtLeast } from "@/lib/types";
import { setLang, signOut } from "@/app/auth/actions";

// Always one row (height = --header-h) so the tree page can size itself exactly.
// From the sm breakpoint up: links in the bar. On phones: one hamburger that slides a menu down.
export default async function Header() {
  const [viewer, { t, lang }] = await Promise.all([getViewer(), getDict()]);
  const links = [
    { href: "/", label: t.navTree },
    { href: "/focus", label: t.navFocus },
    ...(roleAtLeast(viewer.role, "editor") ? [{ href: "/admin", label: t.navAdmin }] : []),
  ];
  const nextLang = lang === "th" ? "en" : "th";

  const brand = (
    <Link
      href="/"
      className="mr-1 flex h-11 items-center gap-2 rounded-xl px-1.5 text-lg font-bold text-ink sm:mr-3"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-ink text-cream shadow-sm">
        <FaAddressBook aria-hidden className="text-lg" />
      </span>
      <span className="sm:sr-only md:not-sr-only">{t.appName}</span>
    </Link>
  );

  const barLink = "flex h-11 items-center rounded-xl px-3 font-medium text-ink/80 hover:bg-mist/40 hover:text-ink";

  return (
    <header className="sticky top-0 z-20 h-[var(--header-h)]">
      {/* Blur lives on its own layer: a backdrop-filter on <header> would trap the fixed full-screen drawer inside it. */}
      <div aria-hidden className="absolute inset-0 -z-10 border-b border-sky/30 bg-cream/70 backdrop-blur-md" />
      <div className="mx-auto flex h-full w-full max-w-6xl items-center gap-1 px-3 sm:gap-2 sm:px-4">
        {brand}

        {/* Tablet and desktop */}
        <nav className="hidden items-center gap-1 sm:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={barLink}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 sm:flex">
          <form action={setLang}>
            <input type="hidden" name="lang" value={nextLang} />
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
                className="flex h-11 items-center gap-2 rounded-xl bg-ink px-3 font-medium text-white hover:bg-ink/90"
                title={viewer.email ?? t.logout}
              >
                <FaRightFromBracket aria-hidden /> {t.logout}
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              className="flex h-11 items-center gap-2 rounded-xl bg-ink px-3 font-semibold text-white hover:bg-ink/90"
            >
              <FaRightToBracket aria-hidden /> {t.login}
            </Link>
          )}
        </div>

        {/* Phones: full-screen drawer */}
        <MobileMenu label={t.menu} closeLabel={t.closeMenu} brand={brand}>
          <div className="flex min-h-full flex-col px-5 pb-6 pt-2">
            <nav className="flex flex-col">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="flex min-h-16 items-center justify-between border-b border-sky/25 text-2xl font-semibold text-ink active:bg-mist/30"
                >
                  {l.label}
                  <FaChevronRight aria-hidden className="text-base text-ink/40" />
                </Link>
              ))}
            </nav>

            <div className="mt-auto flex flex-col gap-3 pt-8">
              {viewer.userId && viewer.email && <p className="truncate text-center text-sm text-ink/60">{viewer.email}</p>}
              <form action={setLang}>
                <input type="hidden" name="lang" value={nextLang} />
                <button
                  type="submit"
                  className="min-h-14 w-full rounded-2xl border border-sky/60 bg-white/70 text-lg font-semibold text-ink hover:bg-mist/30"
                >
                  {lang === "th" ? "English" : "ภาษาไทย"}
                </button>
              </form>
              {viewer.userId ? (
                <form action={signOut}>
                  <button
                    type="submit"
                    className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-lg font-semibold text-white hover:bg-ink/90"
                  >
                    <FaRightFromBracket aria-hidden /> {t.logout}
                  </button>
                </form>
              ) : (
                <Link
                  href="/login"
                  className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-lg font-semibold text-white hover:bg-ink/90"
                >
                  <FaRightToBracket aria-hidden /> {t.login}
                </Link>
              )}
            </div>
          </div>
        </MobileMenu>
      </div>
    </header>
  );
}
