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
