'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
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
import { normalizeNasaImageUrl } from '@/lib/utils/text';
import {
  buildCenterSelectOptions,
  parseCatalogSearchParams,
} from '@/lib/server/catalog-query';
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
  const searchParams = useSearchParams();
  const savedPatents = usePatentStore((s) => s.savedPatents);
  const savePatent = usePatentStore((s) => s.savePatent);
  const removePatent = usePatentStore((s) => s.removePatent);

  const mounted = useIsHydrated();
  const activePillRef = useRef<HTMLButtonElement | null>(null);

  // Derive active filter/sort/page/view directly from live URL searchParams so logo clicks,
  // Catalog nav links, and browser Back/Forward always stay 100% synced without stale state.
  const searchParamsKey = searchParams.toString();
  const urlState = useMemo(() => {
    if (!mounted && !searchParamsKey) {
      return { ...initialParams, view: initialView };
    }
    return parseCatalogSearchParams(new URLSearchParams(searchParamsKey));
  }, [mounted, searchParamsKey, initialParams, initialView]);

  // Controlled search box state tracked against URL `q` without setState-in-effect
  const [draftState, setDraftState] = useState<{ baseQ: string; value: string }>({
    baseQ: initialParams.q,
    value: initialParams.q,
  });
  const searchInput =
    draftState.baseQ === urlState.q ? draftState.value : urlState.q;

  const setSearchInput = (value: string) => {
    setDraftState({ baseQ: urlState.q, value });
  };

  // Update browser URL via replaceState (Next.js 16 automatically syncs useSearchParams without a duplicate RSC fetch)
  const replaceUrl = useCallback(
    (
      next: { q: string; category: string; center: string; sort: CatalogSort; page: number },
      nextView: 'cards' | 'table'
    ) => {
      const qs = buildQueryString(next, nextView);
      window.history.replaceState(null, '', qs ? `/?${qs}` : '/');
    },
    []
  );

  // Debounce live search input updates into URL
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlState.q) return;
    const timer = setTimeout(() => {
      replaceUrl(
        {
          q: trimmed,
          category: urlState.category,
          center: urlState.center,
          sort: urlState.sort,
          page: 1,
        },
        urlState.view
      );
    }, 240);
    return () => clearTimeout(timer);
  }, [searchInput, urlState, replaceUrl]);

  // Scroll active category pill horizontally into view when category changes (skip initial 'all')
  useEffect(() => {
    if (urlState.category === 'all') return;
    activePillRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [urlState.category]);

  const isInitialKey =
    urlState.q === initialParams.q &&
    urlState.category === initialParams.category &&
    urlState.center === initialParams.center &&
    urlState.sort === initialParams.sort &&
    urlState.page === initialParams.page;

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: [
      'catalog',
      urlState.q,
      urlState.category,
      urlState.center,
      urlState.sort,
      urlState.page,
    ],
    queryFn: () =>
      fetchCatalog({
        q: urlState.q,
        category: urlState.category,
        center: urlState.center,
        sort: urlState.sort,
        page: urlState.page,
        pageSize: 24,
      }),
    initialData: isInitialKey ? initialResult : undefined,
    placeholderData: keepPreviousData,
  });

  const result = data ?? initialResult;
  const centerOptions = useMemo(
    () => buildCenterSelectOptions(result.centers, urlState.center),
    [result.centers, urlState.center]
  );

  const returnQuery = useMemo(
    () => buildQueryString(urlState, urlState.view),
    [urlState]
  );

  const updateParams = (
    patch: Partial<{ q: string; category: string; center: string; sort: CatalogSort; page: number }>
  ) => {
    replaceUrl(
      {
        q: patch.q ?? urlState.q,
        category: patch.category ?? urlState.category,
        center: patch.center ?? urlState.center,
        sort: patch.sort ?? urlState.sort,
        page: patch.page ?? urlState.page,
      },
      urlState.view
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    updateParams({ q: trimmed, page: 1 });
  };

  const clearSearch = () => {
    setDraftState({ baseQ: '', value: '' });
    updateParams({ q: '', page: 1 });
  };

  const resetAll = () => {
    setDraftState({ baseQ: '', value: '' });
    replaceUrl(
      { q: '', category: 'all', center: 'all', sort: 'relevance', page: 1 },
      urlState.view
    );
  };

  const switchView = (mode: 'cards' | 'table') => {
    replaceUrl(urlState, mode);
  };

  const goToPage = (p: number) => {
    updateParams({ page: p });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeCategoryLabel =
    CATEGORIES.find((c) => c.key === urlState.category)?.label ?? 'All Patents';
  const startIdx = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const endIdx = Math.min(result.page * result.pageSize, result.total);
  const hasActiveFilters =
    Boolean(urlState.q) ||
    urlState.category !== 'all' ||
    urlState.center !== 'all';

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
              placeholder="Search patents, US #, or case ID…"
              className="flex-1 min-w-0 bg-transparent px-3 sm:px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:outline-none"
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
              className="bg-[var(--red)] hover:bg-[var(--red-hover)] text-white px-4 sm:px-5 self-stretch font-mono text-xs font-semibold uppercase tracking-[0.06em] transition-colors shrink-0"
            >
              Search
            </button>
          </div>

          <div className="grid grid-cols-1 sm:flex gap-2.5 min-w-0">
            <label htmlFor="center-select" className="sr-only">
              Filter by NASA research center
            </label>
            <div className="relative min-w-0 w-full sm:w-auto">
              <select
                id="center-select"
                value={urlState.center}
                onChange={(e) => updateParams({ center: e.target.value, page: 1 })}
                className="appearance-none min-w-0 w-full sm:w-auto sm:max-w-[280px] border-2 border-[var(--ink)] bg-[var(--surface)] pl-3 pr-9 h-11 font-mono text-xs text-[var(--ink)] focus:outline-none truncate cursor-pointer"
              >
                <option value="all">
                  {result.centers.length > result.nasaCenterCount
                    ? `All Centers & Partners (${result.centers.length})`
                    : `Center: All (${result.centers.length})`}
                </option>
                {centerOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.label} ({c.count})
                  </option>
                ))}
              </select>
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                width={12}
                height={12}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="square"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink)]"
              >
                <path d="M2.5 4.5 6 8l3.5-3.5" />
              </svg>
            </div>

            <label htmlFor="sort-select" className="sr-only">
              Sort patents
            </label>
            <div className="relative min-w-0 w-full sm:w-auto">
              <select
                id="sort-select"
                value={urlState.sort}
                onChange={(e) => updateParams({ sort: e.target.value as CatalogSort, page: 1 })}
                className="appearance-none min-w-0 w-full sm:w-auto border-2 border-[var(--ink)] bg-[var(--surface)] pl-3 pr-9 h-11 font-mono text-xs text-[var(--ink)] focus:outline-none cursor-pointer"
              >
                <option value="relevance">Sort: Relevance</option>
                <option value="trl">Sort: Highest TRL</option>
                <option value="case">Sort: Case ID</option>
                <option value="title">Sort: Title A–Z</option>
              </select>
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                width={12}
                height={12}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="square"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink)]"
              >
                <path d="M2.5 4.5 6 8l3.5-3.5" />
              </svg>
            </div>
          </div>
        </form>

        {/* Category Pills: edge-to-edge horizontal scroll with fade cue on mobile; wrapped on md+ */}
        <div className="relative -mx-4 sm:-mx-7 md:mx-0">
          <div
            role="region"
            aria-label="Filter by technology category"
            className="flex md:flex-wrap gap-1.5 overflow-x-auto md:overflow-visible px-4 pr-10 sm:px-7 sm:pr-12 md:px-0 pb-1 md:pb-0 scrollbar-none"
          >
            {CATEGORIES.map((cat) => {
              const count = result.categoryCounts[cat.key] ?? 0;
              const isActive = urlState.category === cat.key;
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
          <div
            aria-hidden="true"
            className="md:hidden pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[var(--paper)] via-[var(--paper)]/80 to-transparent"
          />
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
            aria-pressed={urlState.view === 'cards'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] transition-colors ${
              urlState.view === 'cards'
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
            aria-pressed={urlState.view === 'table'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] transition-colors border-l border-[var(--ink)] ${
              urlState.view === 'table'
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
            {urlState.q
              ? `Nothing matched "${urlState.q}" with your current category and center filters.`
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
      {!isError && result.items.length > 0 && urlState.view === 'cards' && (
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
      {!isError && result.items.length > 0 && urlState.view === 'table' && (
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
                const safeImage = normalizeNasaImageUrl(patent.imageURL);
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
                        {safeImage ? (
                          <Image
                            src={safeImage}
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
                        aria-pressed={isSaved}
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
