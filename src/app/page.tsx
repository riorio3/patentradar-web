import { Suspense } from 'react';
import { queryCachedCatalog } from '@/lib/server/nasa-catalog';
import { parseCatalogSearchParams } from '@/lib/server/catalog-query';
import { CatalogClient } from '@/components/catalog-client';
import type { CatalogQueryResult } from '@/types';

interface HomeSearchParams {
  [key: string]: string | string[] | undefined;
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
  const parsed = parseCatalogSearchParams(sp);

  let initialResult = EMPTY_FALLBACK;
  try {
    initialResult = await queryCachedCatalog({
      q: parsed.q,
      category: parsed.category,
      center: parsed.center,
      sort: parsed.sort,
      page: parsed.page,
      pageSize: 24,
    });
  } catch (err) {
    console.error('SSR catalog preload failed:', err);
  }

  return (
    <Suspense fallback={null}>
      <CatalogClient
        initialResult={initialResult}
        initialParams={{
          q: parsed.q,
          category: parsed.category,
          center: parsed.center,
          sort: parsed.sort,
          page: initialResult.page,
        }}
        initialView={parsed.view}
      />
    </Suspense>
  );
}
