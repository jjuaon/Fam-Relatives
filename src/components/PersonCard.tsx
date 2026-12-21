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

export const genderTone: Record<Gender, string> = {
  male: "bg-sky-100 text-sky-800 ring-sky-300",
  female: "bg-rose-100 text-rose-800 ring-rose-300",
  other: "bg-violet-100 text-violet-800 ring-violet-300",
  unknown: "bg-stone-100 text-stone-700 ring-stone-300",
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
      href={`/?p=${person.id}`}
      className={`flex min-w-36 flex-col items-center gap-2 rounded-2xl bg-white px-4 py-3 text-center shadow-sm ring-1 transition hover:-translate-y-0.5 hover:shadow-md ${
        active ? "ring-2 ring-amber-600" : "ring-stone-200"
      }`}
    >
      <Avatar person={person} />
      <span className="flex items-center gap-1 text-lg font-semibold">
        <GenderIcon gender={person.gender} className="text-sm opacity-70" />
        {person.nickname}
      </span>
      {badge && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">{badge}</span>}
    </Link>
  );
}
