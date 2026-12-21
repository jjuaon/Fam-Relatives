import type { Lang } from "@/lib/format";
import type { BloodRel, Relation } from "@/lib/kinship";
import type { Gender, PersonNode } from "@/lib/types";

export interface Described {
  /** One sentence: what they are to each other. */
  headline: string;
  /** Second sentence, e.g. "both are great-grandchildren of Pa and Ya". */
  detail?: string;
  /** Label of the top row of the table (the shared ancestor). */
  ancestorLabel: string;
  /** Label for table row k (1-based): what that generation is to the shared ancestor. */
  rowLabel: (k: number) => string;
}

type Persons = Map<string, PersonNode>;

const th = (lang: Lang) => lang === "th";

/** child, grandchild, great-grandchild ... relative to an ancestor. */
export function descendantTerm(n: number, lang: Lang): string {
  if (th(lang)) return ["", "ลูก", "หลาน", "เหลน", "โหลน"][n] ?? `ลูกหลานรุ่นที่ ${n}`;
  if (n <= 1) return "child";
  return `${"great-".repeat(n - 2)}grandchild`;
}

/** parent, grandparent ... ; `side` is the gender of the parent the line runs through (for ปู่/ตา). */
function ancestorTerm(n: number, gender: Gender, side: Gender, lang: Lang): string {
  if (th(lang)) {
    if (n === 1) return gender === "male" ? "พ่อ" : gender === "female" ? "แม่" : "พ่อหรือแม่";
    if (n === 2) {
      if (gender === "male" && side === "male") return "ปู่";
      if (gender === "female" && side === "male") return "ย่า";
      if (gender === "male" && side === "female") return "ตา";
      if (gender === "female" && side === "female") return "ยาย";
      return "ปู่ ย่า ตา หรือยาย";
    }
    if (n === 3) return "ทวด";
    if (n === 4) return "ชวด";
    return `บรรพบุรุษ (ห่างขึ้นไป ${n} รุ่น)`;
  }
  const base = n === 1 ? ["father", "mother", "parent"] : ["grandfather", "grandmother", "grandparent"];
  const word = gender === "male" ? base[0] : gender === "female" ? base[1] : base[2];
  return n <= 2 ? word : `${"great-".repeat(n - 2)}${word}`;
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

export function describeRelation(
  relation: Relation,
  a: string,
  b: string,
  persons: Persons,
  lang: Lang,
): Described {
  const nick = (id: string) => persons.get(id)?.nickname ?? "?";
  const list = (ids: string[]) => ids.map(nick).join(th(lang) ? " และ " : " & ");
  const gender = (id: string): Gender => persons.get(id)?.gender ?? "unknown";
  const born = (id: string) => persons.get(id)?.birthDate ?? null;
  const T = th(lang);
  const nothing = (headline: string): Described => ({
    headline,
    ancestorLabel: T ? "บรรพบุรุษร่วม" : "Shared ancestor",
    rowLabel: (k) => descendantTerm(k, lang),
  });

  if (relation.type === "same") return nothing(T ? "นี่คือคนเดียวกัน" : "This is the same person");
  if (relation.type === "none") {
    return nothing(T ? "ยังไม่พบความเกี่ยวข้องกันในข้อมูลที่มี" : "No connection found in the family data yet");
  }
  if (relation.type === "partner") {
    const word = relation.kind === "girlfriend" ? (T ? "แฟน" : "girlfriend") : T ? "คู่สมรส" : "spouse";
    return nothing(T ? `${nick(a)} เป็น${word}ของ ${nick(b)}` : `${nick(a)} is the ${word} of ${nick(b)}`);
  }

  const rel: BloodRel = relation.rel;
  const base = describeBlood(rel, { nick, list, gender, born, lang });
  if (relation.type === "blood") return base;

  const other = relation.viaOf === "b" ? b : a;
  const word = relation.kind === "girlfriend" ? (T ? "แฟน" : "girlfriend") : T ? "คู่สมรส" : "spouse";
  return {
    ...base,
    headline: T
      ? `ไม่ได้เป็นญาติสายเลือดกัน แต่เกี่ยวข้องกันผ่าน${word}`
      : `Not blood relatives, but connected through a ${word}`,
    detail: T
      ? `${nick(relation.via)} เป็น${word}ของ ${nick(other)} · ${base.headline}`
      : `${nick(relation.via)} is the ${word} of ${nick(other)} · ${base.headline}`,
  };
}

function describeBlood(
  rel: BloodRel,
  h: {
    nick: (id: string) => string;
    list: (ids: string[]) => string;
    gender: (id: string) => Gender;
    born: (id: string) => string | null;
    lang: Lang;
  },
): Described {
  const { nick, list, gender, born, lang } = h;
  const T = th(lang);
  const { x, y, depthX, depthY, ancestors } = rel;
  const anc = list(ancestors);

  const out = (headline: string, detail?: string): Described => ({
    headline,
    detail,
    ancestorLabel: T ? "บรรพบุรุษร่วม" : "Shared ancestor",
    rowLabel: (k) => descendantTerm(k, lang),
  });

  // Direct line: one is the other's ancestor.
  if (depthX === 0 || depthY === 0) {
    const [top, bottom, n, line] = depthX === 0 ? [x, y, depthY, rel.lineY] : [y, x, depthX, rel.lineX];
    const side = n === 2 ? gender(line[0]) : "unknown";
    const up = ancestorTerm(n, gender(top), side, lang);
    const down = descendantTerm(n, lang);
    return {
      ...out(
        T
          ? `${nick(top)} เป็น${up}ของ ${nick(bottom)} (${nick(bottom)} เป็น${down}ของ ${nick(top)})`
          : `${nick(top)} is the ${up} of ${nick(bottom)} (${nick(bottom)} is the ${down} of ${nick(top)})`,
      ),
      ancestorLabel: T ? "บรรพบุรุษ" : "Ancestor",
    };
  }

  const plural = (term: string) => term.replace(/child$/, "children");
  const same = (r: string) => (T ? `ทั้งคู่เป็น${r}ของ ${anc}` : `Both are ${plural(r)} of ${anc}`);
  const split = T
    ? `${nick(x)} เป็น${descendantTerm(depthX, lang)}ของ ${anc} ส่วน ${nick(y)} เป็น${descendantTerm(depthY, lang)}ของ ${anc}`
    : `${nick(x)} is a ${descendantTerm(depthX, lang)} of ${anc}; ${nick(y)} is a ${descendantTerm(depthY, lang)} of ${anc}`;
  const detail = depthX === depthY ? same(descendantTerm(depthX, lang)) : split;

  // Siblings
  if (depthX === 1 && depthY === 1) {
    const bx = born(x);
    const by = born(y);
    const half = !rel.full;
    if (T) {
      if (half) return out(`${nick(x)} และ ${nick(y)} เป็นพี่น้องต่างพ่อหรือต่างแม่ (มีพ่อ/แม่ร่วมกัน)`, detail);
      if (bx && by && bx !== by) {
        const [older, younger] = bx < by ? [x, y] : [y, x];
        const word = gender(older) === "male" ? "พี่ชาย" : gender(older) === "female" ? "พี่สาว" : "พี่";
        return out(`${nick(older)} เป็น${word}ของ ${nick(younger)}`, detail);
      }
      return out(`${nick(x)} และ ${nick(y)} เป็นพี่น้องกัน`, detail);
    }
    if (half) return out(`${nick(x)} and ${nick(y)} are half-siblings (one parent in common)`, detail);
    return out(`${nick(x)} and ${nick(y)} are siblings`, detail);
  }

  // Uncle / aunt and niece / nephew: one is a child of the shared ancestor, the other is further down.
  if (depthX === 1 || depthY === 1) {
    const [elder, junior, n, line] = depthX === 1 ? [x, y, depthY, rel.lineY] : [y, x, depthX, rel.lineX];
    const g = gender(elder);
    if (n === 2) {
      const parent = line[0]; // the junior's parent, who is the elder's sibling
      const pg = gender(parent);
      const be = born(elder);
      const bp = born(parent);
      let word: string;
      if (T) {
        const older = be && bp && be !== bp ? be < bp : null;
        if (older === true) word = g === "male" ? "ลุง" : g === "female" ? "ป้า" : "ลุงหรือป้า";
        else if (older === false) {
          word = pg === "female" ? "น้า" : pg === "male" ? "อา" : "อาหรือน้า";
        } else {
          const first = g === "male" ? "ลุง" : g === "female" ? "ป้า" : "ลุงหรือป้า";
          const second = pg === "female" ? "น้า" : pg === "male" ? "อา" : "อาหรือน้า";
          word = `${first}หรือ${second}`;
        }
        return out(
          `${nick(elder)} เป็น${word}ของ ${nick(junior)} (เป็นพี่น้องของ ${nick(parent)})`,
          `${nick(junior)} เป็นหลานของ ${nick(elder)}`,
        );
      }
      word = g === "male" ? "uncle" : g === "female" ? "aunt" : "aunt or uncle";
      const nibling = gender(junior) === "male" ? "nephew" : gender(junior) === "female" ? "niece" : "niece or nephew";
      return out(`${nick(elder)} is the ${word} of ${nick(junior)}`, `${nick(junior)} is the ${nibling} of ${nick(elder)}`);
    }
    return out(
      T
        ? `${nick(elder)} เป็นพี่น้องของ${descendantTermToAncestor(n - 1, lang)}ของ ${nick(junior)}`
        : `${nick(elder)} is a sibling of ${nick(junior)}'s ${descendantTermToAncestor(n - 1, lang)}`,
      split,
    );
  }

  // Cousins
  const degree = Math.min(depthX, depthY) - 1;
  const removed = Math.abs(depthX - depthY);
  if (T) {
    const kind = degree === 1 ? "ลูกพี่ลูกน้อง" : `ลูกพี่ลูกน้องชั้นที่ ${degree} `;
    const gap = removed ? ` (ห่างกัน ${removed} รุ่น)` : "";
    return out(`${nick(x)} และ ${nick(y)} เป็น${kind}กัน${gap}`, detail);
  }
  const kind = degree === 1 ? "1st cousins" : `${ordinal(degree)} cousins`;
  const gap = removed === 0 ? "" : removed === 1 ? ", once removed" : removed === 2 ? ", twice removed" : `, ${removed} times removed`;
  return out(`${nick(x)} and ${nick(y)} are ${kind}${gap}`, detail);
}

/** Generic ancestor word for "sibling of the …": uses the gender-neutral term. */
function descendantTermToAncestor(n: number, lang: Lang): string {
  return ancestorTerm(n, "unknown", "unknown", lang);
}
