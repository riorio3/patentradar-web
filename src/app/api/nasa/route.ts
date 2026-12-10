import { NextRequest, NextResponse } from 'next/server';
import {
  getEnrichedPatentDetail,
  queryCachedCatalog,
} from '@/lib/server/nasa-catalog';
import { resolveCategory } from '@/lib/utils/categories';
import { safeDecodeURIComponent } from '@/lib/utils/text';
import type { CatalogSort } from '@/types';

function cachedResponse(data: unknown, maxAge: number) {
  return NextResponse.json(data, {
    headers: {
      'Cache-Control': `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}`,
    },
  });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action');

  if (!action || !['catalog', 'detail', 'browse', 'search'].includes(action)) {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  }

  try {
    if (action === 'catalog') {
      const q = searchParams.get('q') ?? '';
      const category = searchParams.get('category') ?? 'all';
      const center = searchParams.get('center') ?? 'all';
      const sort = (searchParams.get('sort') ?? 'relevance') as CatalogSort;
      const page = Number(searchParams.get('page') ?? '1');
      const pageSize = Number(searchParams.get('pageSize') ?? '24');

      const result = await queryCachedCatalog({
        q,
        category,
        center,
        sort,
        page,
        pageSize,
      });
      return cachedResponse(result, 600);
    }

    if (action === 'detail') {
      const caseNumber = searchParams.get('caseNumber') ?? '';
      const detail = await getEnrichedPatentDetail(caseNumber);
      if (!detail) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
      return cachedResponse(detail, 3600);
    }

    if (action === 'browse') {
      const rawSlug = searchParams.get('slug') ?? '';
      const decodedSlug = safeDecodeURIComponent(rawSlug) ?? rawSlug;
      const isAll = !decodedSlug || decodedSlug.includes(',');
      const category = isAll ? 'all' : resolveCategory(decodedSlug).key;
      const result = await queryCachedCatalog({ category, page: 1, pageSize: 100 });
      return cachedResponse(result.items, 600);
    }

    if (action === 'search') {
      const query = searchParams.get('query') ?? '';
      const page = Number(searchParams.get('page') ?? '1');
      const result = await queryCachedCatalog({ q: query, page, pageSize: 24 });
      return cachedResponse(result, 300);
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (e) {
    console.error('NASA API error:', e);
    return NextResponse.json({ error: 'An internal error occurred' }, { status: 500 });
  }
}
