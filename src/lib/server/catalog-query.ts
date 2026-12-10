import type {
  CatalogPatent,
  CatalogQueryParams,
  CatalogQueryResult,
  CatalogSort,
  CenterFacet,
  ElasticSearchResult,
  EnrichedPatentDetail,
  PatentDetail,
} from '../../types/index.ts';
import { CATEGORIES, resolveCategory, resolveCenter } from '../utils/categories.ts';
import { cleanText, makeExcerpt, normalizeNasaImageUrl } from '../utils/text.ts';

function parseTrlNumeric(trl: string | undefined): number | null {
  if (!trl) return null;
  const match = trl.match(/\d+/);
  if (!match) return null;
  const n = Number(match[0]);
  return Number.isFinite(n) && n >= 1 && n <= 9 ? n : null;
}

export function parsePatentNumbers(raw: string | undefined): string[] {
  if (!raw) return [];
  const cleaned = cleanText(raw);
  if (!cleaned) return [];
  const parts = cleaned
    .split(/[;\n/|]+/)
    .map((part) => part.replace(/^us\s*/i, '').replace(/,/g, '').trim())
    .filter((part) => /^[A-Z]?\d{6,}[A-Z0-9]*$/i.test(part));
  return [...new Set(parts)];
}

export function normalizeElasticResult(raw: ElasticSearchResult): CatalogPatent | null {
  const src = raw._source;
  if (!src?.title) return null;

  const title = cleanText(String(src.title));
  if (!title) return null;

  const caseNumber = cleanText(String(src.client_record_id ?? raw._id ?? '')).trim();
  if (!caseNumber) return null;

  const abstractClean = cleanText(String(src.abstract ?? ''));
  const techDescClean = cleanText(String(src.tech_desc ?? ''));
  let description = abstractClean;
  if (techDescClean && !abstractClean.includes(techDescClean.slice(0, 50))) {
    description = description ? `${description}\n\n${techDescClean}` : techDescClean;
  }

  const { key: categoryKey, label: categoryLabel } = resolveCategory(src.category);
  const { code: center, label: centerLabel, isNasaCenter } = resolveCenter(src.center);
  const trlRaw = src.trl ? cleanText(String(src.trl)) : undefined;
  const trlNumeric = parseTrlNumeric(trlRaw);
  const trl = trlNumeric ? `TRL ${trlNumeric}` : trlRaw || undefined;
  const patentNumbers = parsePatentNumbers(src.patent_number);
  const patentNumber = patentNumbers[0];
  const imageURL = normalizeNasaImageUrl(src.img1);

  return {
    id: raw._id || caseNumber,
    caseNumber,
    title,
    description,
    excerpt: makeExcerpt(description || title, 180),
    category: categoryLabel,
    categoryKey,
    categoryLabel,
    center,
    centerLabel,
    isNasaCenter,
    patentNumber,
    patentNumbers,
    trl,
    trlNumeric,
    imageURL,
  };
}

function extractPatentQueryDigits(query: string): string | null {
  // Matches "US 10,325,724", "US10325724", "10,325,724", "10325724", "D812345"
  const m = query.trim().match(/^(?:us\s*)?([d]?\d[\d,]{4,})$/i);
  if (!m) return null;
  return m[1].replace(/,/g, '').toLowerCase();
}

function scorePatent(patent: CatalogPatent, query: string, tokens: string[]): number {
  const caseLower = patent.caseNumber.toLowerCase();
  const allPatentNums = (
    patent.patentNumbers && patent.patentNumbers.length > 0
      ? patent.patentNumbers
      : patent.patentNumber
        ? [patent.patentNumber]
        : []
  ).map((n) => n.toLowerCase());
  const patentNumJoined = allPatentNums.join(' ');
  const titleLower = patent.title.toLowerCase();
  const catLower = patent.categoryLabel.toLowerCase();
  const centerLower = `${patent.center.toLowerCase()} ${patent.centerLabel.toLowerCase()}`;
  const descLower = patent.description.toLowerCase();

  // Direct formatted US patent lookup ("US 10325724", "US10325724", "10,325,724")
  const patentDigits = extractPatentQueryDigits(query);
  if (patentDigits && allPatentNums.length > 0) {
    if (allPatentNums.some((n) => n === patentDigits)) return 1100;
    if (allPatentNums.some((n) => n.includes(patentDigits))) return 500;
  }

  const usPrefixed = allPatentNums.map((n) => `us${n}`).join(' ');
  const haystack = `${caseLower} ${patentNumJoined} ${usPrefixed} ${titleLower} ${catLower} ${centerLower} ${descLower}`;

  for (const rawToken of tokens) {
    const cleanToken = rawToken.replace(/,/g, '');
    if (!haystack.includes(rawToken) && !(cleanToken && haystack.includes(cleanToken))) {
      return 0;
    }
  }

  let score = 0;
  if (caseLower === query) score += 1000;
  else if (caseLower.startsWith(query)) score += 600;
  else if (caseLower.includes(query)) score += 400;

  if (patentDigits && allPatentNums.some((n) => n.includes(patentDigits))) score += 320;
  if (titleLower.includes(query)) score += 240;
  if (catLower.includes(query) || centerLower.includes(query)) score += 110;
  if (descLower.includes(query)) score += 45;

  for (const rawToken of tokens) {
    const cleanToken = rawToken.replace(/,/g, '');
    if (caseLower.includes(rawToken)) score += 120;
    if (cleanToken.length >= 4 && allPatentNums.some((n) => n.includes(cleanToken))) {
      score += 110;
    }
    if (titleLower.includes(rawToken)) score += 70;
    if (catLower.includes(rawToken) || centerLower.includes(rawToken)) score += 30;
    if (descLower.includes(rawToken)) score += 10;
  }

  return score;
}

function normalizeSort(sort: string | undefined): CatalogSort {
  if (sort === 'case' || sort === 'trl' || sort === 'title' || sort === 'relevance') return sort;
  return 'relevance';
}

export interface ParsedCatalogUrlState {
  q: string;
  category: string;
  center: string;
  sort: CatalogSort;
  page: number;
  view: 'cards' | 'table';
}

export function parseCatalogSearchParams(
  input: URLSearchParams | Record<string, string | string[] | undefined>
): ParsedCatalogUrlState {
  const get = (key: string): string => {
    if (input instanceof URLSearchParams) return input.get(key) ?? '';
    const v = input[key];
    return Array.isArray(v) ? (v[0] ?? '') : (v ?? '');
  };

  const q = get('q').trim();
  const rawCategory = get('category').trim().toLowerCase();
  const validCat = CATEGORIES.some((c) => c.key === rawCategory);
  const category = validCat ? rawCategory : rawCategory ? resolveCategory(rawCategory).key : 'all';

  const rawCenter = get('center').trim();
  const center =
    !rawCenter || rawCenter.toLowerCase() === 'all'
      ? 'all'
      : resolveCenter(rawCenter).code;

  const sort = normalizeSort(get('sort').trim());
  const page = Math.max(1, Math.floor(Number(get('page')) || 1));
  const view: 'cards' | 'table' = get('view').trim() === 'table' ? 'table' : 'cards';

  return { q, category, center, sort, page, view };
}

export function buildCenterSelectOptions(
  centers: readonly CenterFacet[],
  activeCenter: string
): CenterFacet[] {
  if (!activeCenter || activeCenter.toLowerCase() === 'all') return [...centers];
  const canonical = resolveCenter(activeCenter);
  const exists = centers.some(
    (c) => c.code.toLowerCase() === canonical.code.toLowerCase()
  );
  if (exists) return [...centers];
  return [
    {
      code: canonical.code,
      label: canonical.label,
      isNasaCenter: canonical.isNasaCenter,
      count: 0,
    },
    ...centers,
  ];
}

export function ensureNonEmptyCatalog(patents: CatalogPatent[]): CatalogPatent[] {
  if (patents.length === 0) {
    throw new Error('NASA catalog fetch returned 0 patents');
  }
  return patents;
}

export function interleavePatentBatches<T extends { caseNumber: string }>(
  batches: readonly (readonly T[])[],
  maxItems = 15
): T[] {
  const result: T[] = [];
  const seen = new Set<string>();
  const maxLen = Math.max(0, ...batches.map((b) => b.length));

  for (let idx = 0; idx < maxLen && result.length < maxItems; idx++) {
    for (const batch of batches) {
      if (result.length >= maxItems) break;
      const item = batch[idx];
      if (!item) continue;
      const key = item.caseNumber.toUpperCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

export function queryCatalog(
  patents: readonly CatalogPatent[],
  params: CatalogQueryParams = {}
): CatalogQueryResult {
  const q = (params.q ?? '').trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const activeCategory = (params.category ?? 'all').trim().toLowerCase() || 'all';
  const activeCenter = (params.center ?? 'all').trim().toLowerCase() || 'all';
  const sort = normalizeSort(params.sort);
  const pageSize = Math.min(Math.max(1, Number(params.pageSize) || 24), 100);

  const scored: Array<{ patent: CatalogPatent; score: number }> = [];
  for (const patent of patents) {
    if (!q) {
      scored.push({ patent, score: 0 });
    } else {
      const score = scorePatent(patent, q, tokens);
      if (score > 0) scored.push({ patent, score });
    }
  }

  // Cross-faceted category counts (respect active q + center, ignore category)
  const categoryCounts: Record<string, number> = { all: 0 };
  for (const cat of CATEGORIES) {
    if (cat.key !== 'all') categoryCounts[cat.key] = 0;
  }
  for (const { patent } of scored) {
    const matchesCenter =
      activeCenter === 'all' || patent.center.toLowerCase() === activeCenter;
    if (!matchesCenter) continue;
    categoryCounts.all += 1;
    categoryCounts[patent.categoryKey] = (categoryCounts[patent.categoryKey] ?? 0) + 1;
  }

  // Cross-faceted center counts (respect active q + category, ignore center)
  const centerMap = new Map<string, CenterFacet>();
  for (const { patent } of scored) {
    const matchesCategory =
      activeCategory === 'all' || patent.categoryKey === activeCategory;
    if (!matchesCategory) continue;
    const existing = centerMap.get(patent.center);
    if (existing) {
      existing.count += 1;
    } else {
      centerMap.set(patent.center, {
        code: patent.center,
        label: patent.centerLabel,
        isNasaCenter: patent.isNasaCenter,
        count: 1,
      });
    }
  }
  const centers = Array.from(centerMap.values()).sort(
    (a, b) => b.count - a.count || a.code.localeCompare(b.code)
  );

  // Final combined filter (q + category + center)
  const matching = scored.filter(({ patent }) => {
    const matchesCategory =
      activeCategory === 'all' || patent.categoryKey === activeCategory;
    const matchesCenter =
      activeCenter === 'all' || patent.center.toLowerCase() === activeCenter;
    return matchesCategory && matchesCenter;
  });

  // Sort
  matching.sort((a, b) => {
    if (sort === 'case') return a.patent.caseNumber.localeCompare(b.patent.caseNumber);
    if (sort === 'title') return a.patent.title.localeCompare(b.patent.title);
    if (sort === 'trl') {
      const aTrl = a.patent.trlNumeric ?? -1;
      const bTrl = b.patent.trlNumeric ?? -1;
      if (bTrl !== aTrl) return bTrl - aTrl;
      return a.patent.title.localeCompare(b.patent.title);
    }
    if (q && b.score !== a.score) return b.score - a.score;
    const aPhoto = a.patent.imageURL ? 1 : 0;
    const bPhoto = b.patent.imageURL ? 1 : 0;
    if (!q && bPhoto !== aPhoto) return bPhoto - aPhoto;
    return a.patent.title.localeCompare(b.patent.title);
  });

  const total = matching.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const rawPage = Number(params.page) || 1;
  const page = Math.min(Math.max(1, Math.floor(rawPage)), totalPages);
  const start = (page - 1) * pageSize;
  const items = matching.slice(start, start + pageSize).map((m) => m.patent);

  const nasaCenterCodes = new Set(
    patents.filter((p) => p.isNasaCenter).map((p) => p.center)
  );

  return {
    items,
    total,
    catalogTotal: patents.length,
    nasaCenterCount: nasaCenterCodes.size,
    page,
    pageSize,
    totalPages,
    categoryCounts,
    centers,
  };
}

export function mergePatentDetail(
  caseNumber: string,
  scraped: PatentDetail | null,
  catalogMatch: CatalogPatent | null
): EnrichedPatentDetail | null {
  if (!scraped && !catalogMatch) return null;

  const resolvedCase = scraped?.caseNumber || catalogMatch?.caseNumber || caseNumber;
  const title =
    scraped?.title && scraped.title !== caseNumber
      ? scraped.title
      : catalogMatch?.title || scraped?.title || resolvedCase;

  const fullDescription =
    scraped?.fullDescription || catalogMatch?.description || '';

  const images: string[] = [];
  for (const img of scraped?.images ?? []) {
    if (!images.includes(img)) images.push(img);
  }
  if (images.length === 0 && catalogMatch?.imageURL) {
    images.push(catalogMatch.imageURL);
  }

  const patentNumbers: string[] = [];
  const pushNums = (rawList: readonly string[]) => {
    for (const raw of rawList) {
      for (const num of parsePatentNumbers(raw)) {
        if (!patentNumbers.includes(num)) patentNumbers.push(num);
      }
    }
  };
  pushNums(scraped?.patentNumbers ?? []);
  if (catalogMatch?.patentNumbers?.length) {
    pushNums(catalogMatch.patentNumbers);
  } else if (catalogMatch?.patentNumber) {
    pushNums([catalogMatch.patentNumber]);
  }

  const isFaaFromImages =
    !catalogMatch &&
    Boolean(scraped?.images.some((url) => url.toLowerCase().includes('/faa_tops/')));

  const centerInfo = catalogMatch
    ? {
        code: catalogMatch.center,
        label: catalogMatch.centerLabel,
        isNasaCenter: catalogMatch.isNasaCenter,
      }
    : resolveCenter(isFaaFromImages ? 'FAA' : undefined);

  return {
    id: scraped?.id || catalogMatch?.id || resolvedCase,
    caseNumber: resolvedCase,
    title,
    fullDescription,
    excerpt: catalogMatch?.excerpt || makeExcerpt(fullDescription || title, 180),
    benefits: scraped?.benefits ?? [],
    applications: scraped?.applications ?? [],
    images,
    videos: scraped?.videos ?? [],
    patentNumbers,
    relatedTechnologies: scraped?.relatedTechnologies ?? [],
    categoryKey: catalogMatch?.categoryKey ?? 'general',
    categoryLabel: catalogMatch?.categoryLabel ?? 'NASA Technology',
    center: centerInfo.code,
    centerLabel: centerInfo.label,
    isNasaCenter: centerInfo.isNasaCenter,
    trl: catalogMatch?.trl,
  };
}
