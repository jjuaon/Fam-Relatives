import type { ReactNode } from "react";
import {
  FaCodeCompare,
  FaGithub,
  FaLanguage,
  FaLock,
  FaMobileScreenButton,
  FaSitemap,
} from "react-icons/fa6";
import { getDict } from "@/lib/i18n";
import { GITHUB_URL } from "@/lib/site";

const split = (value: string) => value.split("|");
const pair = (line: string) => {
  const [title, ...rest] = line.split("::");
  return { title, text: rest.join("::") };
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export default async function AboutPage() {
  const { t } = await getDict();
  const icons = [FaSitemap, FaCodeCompare, FaLanguage, FaMobileScreenButton];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold text-ink">{t.aboutTitle}</h1>
        <p className="text-lg leading-relaxed text-ink/85">{t.aboutLead}</p>
      </header>

      <Section title={t.aboutDoTitle}>
        <ul className="grid gap-3 sm:grid-cols-2">
          {split(t.aboutDo).map(pair).map((item, i) => {
            const Icon = icons[i % icons.length];
            return (
              <li key={item.title} className="flex gap-3 rounded-2xl bg-white/80 p-4 ring-1 ring-sky/40">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-mist/50 text-ink">
                  <Icon aria-hidden />
                </span>
                <div>
                  <h3 className="font-semibold text-ink">{item.title}</h3>
                  <p className="text-sm text-ink/80">{item.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title={t.aboutWhoTitle}>
        <dl className="divide-y divide-sky/30 overflow-hidden rounded-2xl bg-white/80 ring-1 ring-sky/40">
          {split(t.aboutRoles).map(pair).map((r) => (
            <div key={r.title} className="grid gap-1 px-4 py-3 sm:grid-cols-[13rem_1fr] sm:gap-4">
              <dt className="font-semibold text-ink">{r.title}</dt>
              <dd className="text-sm text-ink/80 sm:text-base">{r.text}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title={t.aboutJoinTitle}>
        <ol className="flex flex-col gap-2">
          {split(t.aboutJoin).map((step, i) => (
            <li key={step} className="flex items-start gap-3 rounded-2xl bg-white/80 p-4 ring-1 ring-sky/40">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink font-bold text-white">
                {i + 1}
              </span>
              <span className="pt-0.5 text-ink/90">{step}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title={t.aboutPrivacyTitle}>
        <ul className="flex flex-col gap-2">
          {split(t.aboutPrivacy).map((line) => (
            <li key={line} className="flex items-start gap-3 text-ink/90">
              <FaLock aria-hidden className="mt-1.5 shrink-0 text-sky" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </Section>

      <footer className="flex flex-col gap-3 border-t border-sky/40 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink/70">{t.aboutGithubText}</p>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-sky/60 bg-white/70 px-4 text-sm font-semibold text-ink hover:bg-mist/40"
        >
          <FaGithub aria-hidden className="text-lg" /> {t.aboutGithubButton}
        </a>
      </footer>
    </div>
  );
}
