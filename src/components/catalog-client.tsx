'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import type {
  CatalogPatent,
  CatalogQueryParams,
  CatalogQueryResult,
  CatalogSort,
} from '@/types';
import { CATEGORIES } from '@/lib/utils/categories';
import { fetchCatalog } from '@/lib/api/nasa';
import { usePatentStore } from '@/lib/stores/patents';
import { useIsHydrated } from '@/lib/hooks/use-hydrated';
import { PatentCard } from '@/components/patent-card';
import { CloseIcon, GridIcon, ListIcon } from '@/components/icons';

interface CatalogClientProps {
  initialResult: CatalogQueryResult;
  initialParams: Required<Pick<CatalogQueryParams, 'q' | 'category' | 'center' | 'sort' | 'page'>>;
  initialView: 'cards' | 'table';
}

function buildQueryString(
  params: { q: string; category: string; center: string; sort: CatalogSort; page: number },
  view: 'cards' | 'table'
): string {
  const qs = new URLSearchParams();
  if (params.q.trim()) qs.set('q', params.q.trim());
  if (params.category && params.category !== 'all') qs.set('category', params.category);
  if (params.center && params.center !== 'all') qs.set('center', params.center);
  if (params.sort && params.sort !== 'relevance') qs.set('sort', params.sort);
  if (params.page > 1) qs.set('page', String(params.page));
  if (view === 'table') qs.set('view', 'table');
  return qs.toString();
}

function pageWindow(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function CatalogClient({
  initialResult,
  initialParams,
  initialView,
}: CatalogClientProps) {
  const router = useRouter();
  const savedPatents = usePatentStore((s) => s.savedPatents);
  const savePatent = usePatentStore((s) => s.savePatent);
  const removePatent = usePatentStore((s) => s.removePatent);

  const mounted = useIsHydrated();
  const [searchInput, setSearchInput] = useState(initialParams.q);
  const [queryParams, setQueryParams] = useState(initialParams);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>(initialView);
  const activePillRef = useRef<HTMLButtonElement | null>(null);

  // Scroll active category pill into view on mobile
  useEffect(() => {
    activePillRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [queryParams.category]);

  const syncUrl = useCallback(
    (next: typeof queryParams, nextView: 'cards' | 'table') => {
      const qs = buildQueryString(next, nextView);
      router.replace(qs ? `/?${qs}` : '/', { scroll: false });
    },
    [router]
  );

  // Debounce live search input so typing filters smoothly without per-keystroke thrashing
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === queryParams.q) return;
    const timer = setTimeout(() => {
      const next = { ...queryParams, q: trimmed, page: 1 };
      setQueryParams(next);
      syncUrl(next, viewMode);
    }, 240);
    return () => clearTimeout(timer);
  }, [searchInput, queryParams, viewMode, syncUrl]);

  const isInitialKey =
    queryParams.q === initialParams.q &&
    queryParams.category === initialParams.category &&
    queryParams.center === initialParams.center &&
    queryParams.sort === initialParams.sort &&
    queryParams.page === initialParams.page;

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: [
      'catalog',
      queryParams.q,
      queryParams.category,
      queryParams.center,
      queryParams.sort,
      queryParams.page,
    ],
    queryFn: () =>
      fetchCatalog({
        q: queryParams.q,
        category: queryParams.category,
        center: queryParams.center,
        sort: queryParams.sort,
        page: queryParams.page,
        pageSize: 24,
      }),
    initialData: isInitialKey ? initialResult : undefined,
    placeholderData: keepPreviousData,
  });

  const result = data ?? initialResult;
  const returnQuery = useMemo(
    () => buildQueryString(queryParams, viewMode),
    [queryParams, viewMode]
  );

  const updateParams = (patch: Partial<typeof queryParams>) => {
    const next = { ...queryParams, ...patch };
    setQueryParams(next);
    syncUrl(next, viewMode);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    updateParams({ q: trimmed, page: 1 });
  };

  const clearSearch = () => {
    setSearchInput('');
    updateParams({ q: '', page: 1 });
  };

  const resetAll = () => {
    setSearchInput('');
    const next = {
      q: '',
      category: 'all',
      center: 'all',
      sort: 'relevance' as CatalogSort,
      page: 1,
    };
    setQueryParams(next);
    syncUrl(next, viewMode);
  };

  const switchView = (mode: 'cards' | 'table') => {
    setViewMode(mode);
    syncUrl(queryParams, mode);
  };

  const goToPage = (p: number) => {
    updateParams({ page: p });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeCategoryLabel =
    CATEGORIES.find((c) => c.key === queryParams.category)?.label ?? 'All Patents';
  const startIdx = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const endIdx = Math.min(result.page * result.pageSize, result.total);
  const hasActiveFilters =
    Boolean(queryParams.q) ||
    queryParams.category !== 'all' ||
    queryParams.center !== 'all';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-7">
      {/* Editorial Mission Spec Masthead */}
      <section className="py-7 sm:py-9 border-b border-[var(--rule)] grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6 lg:gap-10 items-end">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-2.5">
            NASA Technology Transfer · Public Patent Archive
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-[32px] sm:text-[42px] lg:text-[48px] font-bold leading-[1.03] tracking-[-0.035em] text-[var(--ink)]">
            NASA&apos;s open patent archive, ready to license.
          </h1>
        </div>

        <div>
          <p className="text-[14.5px] leading-[1.58] text-[var(--muted)] mb-4">
            Search and filter {result.catalogTotal || 615} real inventions from NASA&apos;s research centers available for commercial licensing — including zero upfront fees for 3 years through the Startup NASA program.
          </p>
          <div className="grid grid-cols-3 gap-4 border-t-[1.5px] border-[var(--ink)] pt-3">
            <div>
              <div className="font-mono text-lg sm:text-xl font-semibold text-[var(--ink)]">
                {result.catalogTotal || 615}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--muted)]">
                Active Patents
              </div>
            </div>
            <div>
              <div className="font-mono text-lg sm:text-xl font-semibold text-[var(--ink)]">
                {result.nasaCenterCount || 10}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--muted)]">
                NASA Centers
              </div>
            </div>
            <div>
              <div className="font-mono text-lg sm:text-xl font-semibold text-[var(--ink)]">
                $0 / 3 YR
              </div>
              <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--muted)]">
                Startup Tier
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search, Center, Sort & Wrapped Category Strip */}
      <section className="py-5 border-b border-[var(--rule)] space-y-3.5">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1 flex items-center border-2 border-[var(--ink)] bg-[var(--surface)] focus-within:shadow-[4px_4px_0_rgba(224,62,26,0.18)]">
            <label htmlFor="catalog-search" className="sr-only">
              Search NASA patents by keyword or case number
            </label>
            <input
              id="catalog-search"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search technologies, applications, or case ID (e.g. MFS-TOPS-75, lidar)..."
              className="flex-1 min-w-0 bg-transparent px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="px-2.5 text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <CloseIcon size={15} />
              </button>
            )}
            <button
              type="submit"
              className="bg-[var(--red)] hover:bg-[var(--red-hover)] text-white px-5 self-stretch font-mono text-xs font-semibold uppercase tracking-[0.06em] transition-colors shrink-0"
            >
              Search
            </button>
          </div>

          <div className="flex gap-2.5">
            <label htmlFor="center-select" className="sr-only">
              Filter by NASA research center
            </label>
            <select
              id="center-select"
              value={queryParams.center}
              onChange={(e) => updateParams({ center: e.target.value, page: 1 })}
              className="flex-1 sm:flex-none border-2 border-[var(--ink)] bg-[var(--surface)] px-3 h-11 font-mono text-xs text-[var(--ink)] focus:outline-none"
            >
              <option value="all">Center: All ({result.centers.length})</option>
              {result.centers.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.label} ({c.count})
                </option>
              ))}
            </select>

            <label htmlFor="sort-select" className="sr-only">
              Sort patents
            </label>
            <select
              id="sort-select"
              value={queryParams.sort}
              onChange={(e) => updateParams({ sort: e.target.value as CatalogSort, page: 1 })}
              className="flex-1 sm:flex-none border-2 border-[var(--ink)] bg-[var(--surface)] px-3 h-11 font-mono text-xs text-[var(--ink)] focus:outline-none"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="trl">Sort: Highest TRL</option>
              <option value="case">Sort: Case ID</option>
              <option value="title">Sort: Title A–Z</option>
            </select>
          </div>
        </form>

        {/* Category Pills: horizontal scroll on mobile with active-pill auto-scroll; wrapped on md+ (zero clipped pills!) */}
        <div
          role="region"
          aria-label="Filter by technology category"
          className="flex md:flex-wrap gap-1.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0 scrollbar-none"
        >
          {CATEGORIES.map((cat) => {
            const count = result.categoryCounts[cat.key] ?? 0;
            const isActive = queryParams.category === cat.key;
            const isDimmed = !isActive && count === 0;
            return (
              <button
                key={cat.key}
                ref={isActive ? activePillRef : undefined}
                type="button"
                onClick={() => updateParams({ category: cat.key, page: 1 })}
                className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 border font-[family-name:var(--font-display)] text-[12.5px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                    : isDimmed
                      ? 'bg-[var(--surface)] text-[var(--muted)] border-[var(--rule)] opacity-45 hover:opacity-80'
                      : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--rule)] hover:border-[var(--ink)]'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`font-mono text-[10.5px] ${
                    isActive ? 'text-[#D4CEC0]' : 'text-[var(--muted)]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Results Meta + View Toggle */}
      <div className="py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11.5px] text-[var(--muted)]">
          <span>
            {result.total === 0
              ? '0 PATENTS MATCHED'
              : `SHOWING ${startIdx}–${endIdx} OF ${result.total} PATENTS · ${activeCategoryLabel.toUpperCase()}`}
          </span>
          {isFetching && (
            <span className="text-[var(--red)] font-semibold">UPDATING…</span>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="text-[var(--red)] underline hover:text-[var(--ink)]"
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="inline-flex border-[1.5px] border-[var(--ink)] bg-[var(--surface)]" role="group" aria-label="View mode">
          <button
            type="button"
            onClick={() => switchView('cards')}
            aria-pressed={viewMode === 'cards'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] transition-colors ${
              viewMode === 'cards'
                ? 'bg-[var(--ink)] text-white'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <GridIcon size={13} />
            <span>Cards</span>
          </button>
          <button
            type="button"
            onClick={() => switchView('table')}
            aria-pressed={viewMode === 'table'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] transition-colors border-l border-[var(--ink)] ${
              viewMode === 'table'
                ? 'bg-[var(--ink)] text-white'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <ListIcon size={13} />
            <span>Index</span>
          </button>
        </div>
      </div>

      {/* Error State */}
      {isError && (
        <div className="my-8 border-2 border-[var(--red)] bg-[var(--surface)] p-8 text-center">
          <p className="font-mono text-xs uppercase text-[var(--red)] font-semibold mb-2">
            Upstream Feed Interrupted
          </p>
          <p className="text-sm text-[var(--muted)] mb-4">
            Could not refresh the NASA catalog right now.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="bg-[var(--ink)] text-white px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.05em]"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isError && result.items.length === 0 && (
        <div className="my-10 border-[1.5px] border-dashed border-[var(--ink)] bg-[var(--surface)] px-6 py-14 text-center max-w-xl mx-auto">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-2">
            0 Matches
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--ink)] mb-2">
            No NASA patents matched your filter
          </h2>
          <p className="text-sm text-[var(--muted)] mb-5">
            {queryParams.q
              ? `Nothing matched "${queryParams.q}" with your current category and center filters.`
              : 'Try clearing your active category or NASA research center filter.'}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="bg-[var(--ink)] text-white px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.06em] hover:bg-[#262A30]"
          >
            Reset All Filters
          </button>
        </div>
      )}

      {/* Specimen Cards View */}
      {!isError && result.items.length > 0 && viewMode === 'cards' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {result.items.map((patent) => (
            <PatentCard
              key={patent.caseNumber}
              patent={patent}
              returnQuery={returnQuery}
            />
          ))}
        </div>
      )}

      {/* Compact Index Table View */}
      {!isError && result.items.length > 0 && viewMode === 'table' && (
        <div className="border-[1.5px] border-[var(--ink)] bg-[var(--surface)] overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[var(--mat)] border-b-[1.5px] border-[var(--ink)] font-mono text-[10.5px] uppercase tracking-[0.05em] text-[var(--ink)]">
                <th className="text-left py-3 px-3.5">Exhibit</th>
                <th className="text-left py-3 px-3.5">Case ID</th>
                <th className="text-left py-3 px-3.5">Patent Title</th>
                <th className="text-left py-3 px-3.5">Category</th>
                <th className="text-left py-3 px-3.5">Center</th>
                <th className="text-left py-3 px-3.5">TRL</th>
                <th className="text-right py-3 px-3.5">Save</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((patent: CatalogPatent) => {
                const isSaved =
                  mounted &&
                  savedPatents.some((s) => s.caseNumber === patent.caseNumber);
                const href = returnQuery
                  ? `/patent/${encodeURIComponent(patent.caseNumber)}?from=${encodeURIComponent(returnQuery)}`
                  : `/patent/${encodeURIComponent(patent.caseNumber)}`;
                return (
                  <tr
                    key={patent.caseNumber}
                    className="border-b border-[var(--rule)] hover:bg-[#FAF8F3] transition-colors"
                  >
                    <td className="py-2.5 px-3.5 w-20">
                      <Link href={href} tabIndex={-1} aria-hidden="true" className="block relative w-[58px] h-[38px] border border-[var(--rule)] bg-[var(--mat)] overflow-hidden">
                        {patent.imageURL ? (
                          <Image
                            src={patent.imageURL}
                            alt=""
                            fill
                            sizes="58px"
                            className="object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <span className="w-full h-full grid place-items-center font-mono text-[9px] text-[var(--muted)]">
                            T2
                          </span>
                        )}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-xs font-semibold text-[var(--red)] whitespace-nowrap">
                      <Link href={href} className="hover:underline">
                        {patent.caseNumber}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3.5 font-[family-name:var(--font-display)] font-semibold text-[var(--ink)] max-w-md">
                      <Link href={href} className="hover:text-[var(--red)] transition-colors">
                        {patent.title}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3.5 text-xs text-[var(--muted)] whitespace-nowrap">
                      {patent.categoryLabel}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-xs text-[var(--ink)] whitespace-nowrap">
                      {patent.center}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-xs text-[var(--muted)] whitespace-nowrap">
                      {patent.trl ?? '—'}
                    </td>
                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          isSaved ? removePatent(patent) : savePatent(patent)
                        }
                        aria-label={
                          isSaved
                            ? `Remove ${patent.caseNumber} from saved`
                            : `Save ${patent.caseNumber}`
                        }
                        className={`px-2 py-1 border font-mono text-[11px] ${
                          isSaved
                            ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                            : 'border-[var(--rule)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {isSaved ? '★' : '☆'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Bar */}
      {result.totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-7 pt-5 pb-12 border-t border-[var(--rule)] flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-[var(--muted)]"
        >
          <span>
            PAGE {result.page} OF {result.totalPages} · {result.total} PATENTS
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => goToPage(result.page - 1)}
              disabled={result.page <= 1}
              className="border-[1.5px] border-[var(--rule)] bg-[var(--surface)] px-3 py-1.5 font-semibold text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-35"
            >
              ← Prev
            </button>
            {pageWindow(result.page, result.totalPages).map((entry, idx) =>
              entry === 'ellipsis' ? (
                <span key={`e-${idx}`} className="px-1.5">
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  onClick={() => goToPage(entry)}
                  aria-current={entry === result.page ? 'page' : undefined}
                  className={`border-[1.5px] px-3 py-1.5 font-semibold transition-colors ${
                    entry === result.page
                      ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                      : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--rule)] hover:border-[var(--ink)]'
                  }`}
                >
                  {entry}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => goToPage(result.page + 1)}
              disabled={result.page >= result.totalPages}
              className="border-[1.5px] border-[var(--rule)] bg-[var(--surface)] px-3 py-1.5 font-semibold text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-35"
            >
              Next →
            </button>
          </div>
        </nav>
      )}

      {result.totalPages <= 1 && <div className="h-12" />}
    </div>
  );
}
