const NASA_ORIGIN = 'https://technology.nasa.gov';
const ALLOWED_NASA_HOST = 'technology.nasa.gov';

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '—',
  ndash: '–',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  deg: '°',
  micro: 'µ',
  plusmn: '±',
  times: '×',
};

function safeFromCodePoint(code: number, fallback: string): string {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return fallback;
  try {
    return String.fromCodePoint(code);
  } catch {
    return fallback;
  }
}

export function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  let current = input;
  for (let pass = 0; pass < 3; pass++) {
    const next = current
      .replace(/&([a-zA-Z]+);/g, (match, name) => NAMED_ENTITIES[name.toLowerCase()] ?? match)
      .replace(/&#x([0-9a-fA-F]+);?/g, (match, hex) => safeFromCodePoint(parseInt(hex, 16), match))
      .replace(/&#(\d+);?/g, (match, dec) => safeFromCodePoint(parseInt(dec, 10), match));
    if (next === current) break;
    current = next;
  }
  return current;
}

export function cleanText(input: string): string {
  if (!input) return '';
  return decodeHtmlEntities(input.replace(/<[^>]+>/g, ' '))
    .replace(/\\n/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const BULLET_LEAD_INS: RegExp[] = [
  /^this technology has several potential applications including:\s*/i,
  /^potential applications include:\s*/i,
  /^applications include:\s*/i,
  /^key applications include:\s*/i,
  /^this innovation offers several benefits including:\s*/i,
  /^key benefits include:\s*/i,
  /^benefits include:\s*/i,
  /^advantages include:\s*/i,
];

export function cleanBulletItem(input: string): string {
  let cleaned = cleanText(input);
  for (const pattern of BULLET_LEAD_INS) {
    cleaned = cleaned.replace(pattern, '');
  }
  return cleaned.replace(/^[-•▪■→]\s*/, '').trim();
}

export function makeExcerpt(input: string, maxLen = 180): string {
  const plain = cleanText(input);
  if (plain.length <= maxLen) return plain;
  const sliced = plain.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[.,;:\s]+$/, '')}…`;
}

export function normalizeNasaImageUrl(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = decodeHtmlEntities(raw).trim();
  if (!trimmed) return undefined;

  let candidate: string;
  if (/^https?:\/\//i.test(trimmed)) {
    candidate = trimmed.replace(/^http:\/\//i, 'https://');
  } else if (trimmed.startsWith('//')) {
    candidate = `https:${trimmed}`;
  } else if (trimmed.startsWith('/')) {
    candidate = `${NASA_ORIGIN}${trimmed}`;
  } else {
    candidate = `${NASA_ORIGIN}/${trimmed}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== ALLOWED_NASA_HOST) {
      return undefined;
    }
    parsed.pathname = parsed.pathname
      .split('/')
      .map((seg) => {
        if (!seg) return '';
        try {
          return encodeURIComponent(decodeURIComponent(seg));
        } catch {
          return encodeURIComponent(seg);
        }
      })
      .join('/');
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function safeDecodeURIComponent(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return Math.min(Math.max(0, Math.floor(index)), length - 1);
}
