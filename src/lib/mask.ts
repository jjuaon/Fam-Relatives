// Masks a nickname for anonymous visitors. Thai-aware:
//  - splits by grapheme (tone marks / vowels are not separate letters)
//  - Thai leading vowels (เ แ โ ใ ไ) are written before the consonant, so they
//    are kept together with the next grapheme as one visible "first letter".
// If revealing the first letter would reveal the whole nickname (very common for
// short Thai nicknames) nothing is revealed at all.

const LEADING_VOWELS = new Set(["เ", "แ", "โ", "ใ", "ไ"]);
const DOTS = "•••";

export function maskNickname(nickname: string): string {
  const text = nickname.normalize("NFC").trim();
  if (!text) return DOTS;

  const segmenter = new Intl.Segmenter("th", { granularity: "grapheme" });
  const graphemes = Array.from(segmenter.segment(text), (s) => s.segment);

  let reveal = 1;
  if (LEADING_VOWELS.has(graphemes[0]) && graphemes.length > 1) reveal = 2;

  if (graphemes.length <= reveal) return DOTS;
  return graphemes.slice(0, reveal).join("") + DOTS;
}
