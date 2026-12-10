import type {
  CatalogPatent,
  CatalogQueryParams,
  CatalogQueryResult,
  EnrichedPatentDetail,
} from '@/types';

const BASE_URL = '/api/nasa';

export class HttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export async function fetchCatalog(params: CatalogQueryParams = {}): Promise<CatalogQueryResult> {
  const qs = new URLSearchParams({ action: 'catalog' });
  if (params.q) qs.set('q', params.q);
  if (params.category && params.category !== 'all') qs.set('category', params.category);
  if (params.center && params.center !== 'all') qs.set('center', params.center);
  if (params.sort && params.sort !== 'relevance') qs.set('sort', params.sort);
  if (params.page && params.page > 1) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));

  const res = await fetch(`${BASE_URL}?${qs.toString()}`);
  if (!res.ok) throw new HttpError('Failed to fetch patent catalog', res.status);
  return res.json();
}

export async function getPatentDetail(caseNumber: string): Promise<EnrichedPatentDetail> {
  const res = await fetch(
    `${BASE_URL}?action=detail&caseNumber=${encodeURIComponent(caseNumber)}`
  );
  if (!res.ok) throw new HttpError('Failed to fetch patent detail', res.status);
  return res.json();
}

export async function searchCatalogForSolver(
  query: string,
  limit = 15
): Promise<CatalogPatent[]> {
  const result = await fetchCatalog({ q: query, page: 1, pageSize: limit });
  return result.items;
}
