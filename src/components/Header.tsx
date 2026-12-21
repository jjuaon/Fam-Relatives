import Link from "next/link";
import { FaTree, FaRightFromBracket, FaRightToBracket, FaGear } from "react-icons/fa6";
import { getViewer } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { roleAtLeast } from "@/lib/types";
import { setLang, signOut } from "@/app/auth/actions";

export default async function Header() {
  const [viewer, { t, lang }] = await Promise.all([getViewer(), getDict()]);
  const navLink =
    "rounded-lg px-3 py-2 font-medium text-stone-700 hover:bg-amber-100 hover:text-stone-900";

  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link href="/" className="mr-3 flex items-center gap-2 text-lg font-bold text-emerald-800">
          <FaTree aria-hidden /> {t.appName}
        </Link>
        <nav className="flex flex-wrap items-center gap-1">
          <Link href="/" className={navLink}>
            {t.navFocus}
          </Link>
          <Link href="/tree" className={navLink}>
            {t.navTree}
          </Link>
          {roleAtLeast(viewer.role, "editor") && (
            <Link href="/admin/people" className={`${navLink} flex items-center gap-1`}>
              <FaGear aria-hidden /> {t.navAdmin}
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <form action={setLang}>
            <input type="hidden" name="lang" value={lang === "th" ? "en" : "th"} />
            <button
              type="submit"
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold hover:bg-stone-100"
            >
              {t.language}
            </button>
          </form>
          {viewer.userId ? (
            <form action={signOut}>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-lg bg-stone-800 px-3 py-2 font-medium text-white hover:bg-stone-700"
                title={viewer.email ?? undefined}
              >
                <FaRightFromBracket aria-hidden /> {t.logout}
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
            >
              <FaRightToBracket aria-hidden /> {t.login}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
