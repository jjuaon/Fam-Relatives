import { FaGoogle, FaLine } from "react-icons/fa6";
import { getDict } from "@/lib/i18n";
import { signInWithGoogle, signInWithLine } from "@/app/auth/actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string; error?: string }>;
}) {
  const { t } = await getDict();
  const sp = await searchParams;
  const lineEnabled = Boolean(process.env.NEXT_PUBLIC_LINE_PROVIDER_ID);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 py-12">
      <h1 className="text-2xl font-bold">{t.loginTitle}</h1>
      <p className="text-ink/70">{t.loginHint}</p>
      {sp.invite && (
        <p className="rounded-xl bg-mist/40 px-4 py-3 text-ink ring-1 ring-sky/40">{t.inviteBanner}</p>
      )}
      {sp.error && (
        <p className="rounded-xl bg-red-100 px-4 py-3 text-red-800" role="alert">
          Login failed. Please try again.
        </p>
      )}

      <form action={signInWithGoogle}>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-5 py-4 text-lg font-semibold shadow ring-1 ring-sky/60 hover:bg-white"
        >
          <FaGoogle aria-hidden /> {t.loginGoogle}
        </button>
      </form>

      {lineEnabled && (
        <form action={signInWithLine}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#06C755] px-5 py-4 text-lg font-semibold text-white shadow hover:brightness-95"
          >
            <FaLine aria-hidden /> {t.loginLine}
          </button>
        </form>
      )}
    </div>
  );
}
