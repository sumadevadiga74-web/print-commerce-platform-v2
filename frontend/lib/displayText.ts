const WINDOWS_1252_BYTES = new Map<number, number>([
  [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84],
  [0x2026, 0x85], [0x2020, 0x86], [0x2021, 0x87], [0x02c6, 0x88],
  [0x2030, 0x89], [0x0160, 0x8a], [0x2039, 0x8b], [0x0152, 0x8c],
  [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92], [0x201c, 0x93],
  [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97],
  [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b],
  [0x0153, 0x9c], [0x017e, 0x9e], [0x0178, 0x9f],
]);

function decodeOneMojibakeLayer(value: string): string | null {
  const bytes: number[] = [];

  for (const character of value) {
    const codePoint = character.codePointAt(0)!;

    if (codePoint <= 0x9f || (codePoint >= 0xa0 && codePoint <= 0xff)) {
      bytes.push(codePoint);
      continue;
    }

    const mappedByte = WINDOWS_1252_BYTES.get(codePoint);
    if (mappedByte === undefined) return null;
    bytes.push(mappedByte);
  }

  try {
    return new TextDecoder("utf-8", { fatal: true })
      .decode(new Uint8Array(bytes))
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, "");
  } catch {
    return null;
  }
}

/**
 * Repairs common UTF-8 text that was incorrectly decoded as Windows-1252.
 * If a value is valid Unicode or cannot be safely repaired, it is returned unchanged.
 */
export function cleanDisplayText(value: unknown): string {
  if (typeof value !== "string") return "";

  let cleaned = value;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (!/[ÃÂâðï]/.test(cleaned)) break;

    const repaired = decodeOneMojibakeLayer(cleaned);
    if (!repaired || repaired === cleaned) break;
    cleaned = repaired;
  }

  return cleaned;
}
