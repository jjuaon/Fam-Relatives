import Link from "next/link";
import { FaMars, FaVenus, FaGenderless, FaCircleQuestion, FaUser } from "react-icons/fa6";
import type { Gender, PersonNode } from "@/lib/types";

export function GenderIcon({ gender, className }: { gender: Gender; className?: string }) {
  const props = { className, "aria-hidden": true } as const;
  if (gender === "male") return <FaMars {...props} />;
  if (gender === "female") return <FaVenus {...props} />;
  if (gender === "other") return <FaGenderless {...props} />;
  return <FaCircleQuestion {...props} />;
}

// Gender is carried by the icon; tones stay inside the palette.
export const genderTone: Record<Gender, string> = {
  male: "bg-mist/60 text-ink ring-ink/40",
  female: "bg-white text-ink ring-sky",
  other: "bg-cream text-ink ring-sky/70",
  unknown: "bg-cream text-ink/70 ring-sky/50",
};

export function Avatar({ person, size = 56 }: { person: PersonNode; size?: number }) {
  const tone = genderTone[person.gender];
  if (person.pfpUrl) {
    // Private signed URLs: deliberately a plain <img>, not routed through the image optimizer.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={person.pfpUrl}
        alt=""
        width={size}
        height={size}
        className="rounded-full object-cover ring-2 ring-white"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className={`flex items-center justify-center rounded-full ring-2 ${tone}`}
      style={{ width: size, height: size }}
    >
      <FaUser aria-hidden style={{ width: size * 0.45, height: size * 0.45 }} />
    </span>
  );
}

export default function PersonCard({
  person,
  badge,
  active,
}: {
  person: PersonNode;
  badge?: string;
  active?: boolean;
}) {
  return (
    <Link
      href={`/focus?p=${person.id}`}
      className={`flex min-w-36 flex-col items-center gap-2 rounded-2xl bg-white px-4 py-3 text-center shadow-sm ring-1 transition hover:-translate-y-0.5 hover:shadow-md ${
        active ? "ring-2 ring-ink" : "ring-sky/40"
      }`}
    >
      <Avatar person={person} />
      <span className="flex flex-col leading-tight">
        <span className="text-lg font-semibold text-ink">{person.nickname}</span>
        {!person.masked && (person.lastName ?? person.firstName) && (
          <span className="text-sm text-ink/65">{person.lastName ?? person.firstName}</span>
        )}
      </span>
      {badge && <span className="rounded-full bg-mist/50 px-2 py-0.5 text-xs text-ink">{badge}</span>}
    </Link>
  );
}
