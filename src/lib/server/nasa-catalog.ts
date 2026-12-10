import { unstable_cache } from 'next/cache';
import type {
  CatalogPatent,
  CatalogQueryParams,
  CatalogQueryResult,
  ElasticSearchResult,
  EnrichedPatentDetail,
  PatentDetail,
} from '@/types';
import { NASA_BROWSE_SLUGS } from '@/lib/utils/categories';
import { parsePatentDetail, isSoftNotFoundDetail } from '@/lib/utils/html-parser';
import {
  ensureNonEmptyCatalog,
  mergePatentDetail,
  normalizeElasticResult,
  queryCatalog,
} from '@/lib/server/catalog-query';

const NASA_BASE = 'https://technology.nasa.gov';
const UPSTREAM_TIMEOUT_MS = 8000;

async function fetchRawCatalog(): Promise<CatalogPatent[]> {
  const results = await Promise.allSettled(
    NASA_BROWSE_SLUGS.map(async (slug) => {
      const url = `${NASA_BASE}/searchosapicat/multi/aw/patent/${encodeURIComponent(slug)}/1/200/`;
      const res = await fetch(url, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
      if (!res.ok) return [] as ElasticSearchResult[];
      const json = await res.json();
      return Array.isArray(json) ? (json as ElasticSearchResult[]) : [];
    })
  );

  const seen = new Set<string>();
  const normalized: CatalogPatent[] = [];

  for (const outcome of results) {
    if (outcome.status !== 'fulfilled') continue;
    for (const raw of outcome.value) {
      const patent = normalizeElasticResult(raw);
      if (!patent) continue;
      const dedupeKey = patent.caseNumber.toUpperCase();
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      normalized.push(patent);
    }
  }

  return ensureNonEmptyCatalog(normalized).sort((a, b) => a.title.localeCompare(b.title));
}

export const getCatalog = unstable_cache(fetchRawCatalog, ['nasa-catalog-v1'], {
  revalidate: 3600,
  tags: ['nasa-catalog'],
});

export async function queryCachedCatalog(
  params: CatalogQueryParams = {}
): Promise<CatalogQueryResult> {
  const catalog = await getCatalog();
  return queryCatalog(catalog, params);
}

async function fetchScrapedDetail(caseNumber: string): Promise<PatentDetail | null> {
  try {
    const url = `${NASA_BASE}/patent/${encodeURIComponent(caseNumber)}`;
    const res = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const html = await res.text();
    if (!html) return null;
    const parsed = parsePatentDetail(html, caseNumber);
    if (isSoftNotFoundDetail(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getEnrichedPatentDetail(
  caseNumber: string
): Promise<EnrichedPatentDetail | null> {
  const trimmed = caseNumber.trim();
  if (!trimmed) return null;

  const [scraped, catalog] = await Promise.all([
    fetchScrapedDetail(trimmed),
    getCatalog().catch(() => [] as CatalogPatent[]),
  ]);

  const targetUpper = trimmed.toUpperCase();
  const catalogMatch =
    catalog.find(
      (p) =>
        p.caseNumber.toUpperCase() === targetUpper ||
        p.id.toUpperCase() === targetUpper
    ) ?? null;

  return mergePatentDetail(trimmed, scraped, catalogMatch);
}
