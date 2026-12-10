import { queryCachedCatalog } from '@/lib/server/nasa-catalog';
import { CatalogClient } from '@/components/catalog-client';
import type { CatalogQueryResult, CatalogSort } from '@/types';

interface HomeSearchParams {
  q?: string | string[];
  category?: string | string[];
  center?: string | string[];
  sort?: string | string[];
  page?: string | string[];
  view?: string | string[];
}

function firstParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

const EMPTY_FALLBACK: CatalogQueryResult = {
  items: [],
  total: 0,
  catalogTotal: 0,
  nasaCenterCount: 10,
  page: 1,
  pageSize: 24,
  totalPages: 1,
  categoryCounts: { all: 0 },
  centers: [],
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}) {
  const sp = await searchParams;
  const q = firstParam(sp.q).trim();
  const category = firstParam(sp.category).trim().toLowerCase() || 'all';
  const center = firstParam(sp.center).trim() || 'all';
  const sortRaw = firstParam(sp.sort).trim();
  const sort: CatalogSort =
    sortRaw === 'case' || sortRaw === 'trl' || sortRaw === 'title' ? sortRaw : 'relevance';
  const page = Math.max(1, Number(firstParam(sp.page)) || 1);
  const view: 'cards' | 'table' = firstParam(sp.view) === 'table' ? 'table' : 'cards';

  let initialResult = EMPTY_FALLBACK;
  try {
    initialResult = await queryCachedCatalog({
      q,
      category,
      center,
      sort,
      page,
      pageSize: 24,
    });
  } catch (err) {
    console.error('SSR catalog preload failed:', err);
  }

  return (
    <CatalogClient
      initialResult={initialResult}
      initialParams={{
        q,
        category,
        center,
        sort,
        page: initialResult.page,
      }}
      initialView={view}
    />
  );
}
