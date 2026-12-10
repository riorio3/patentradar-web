# PatentRadar Mission Spec Revamp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Revamp `patentradar.app` (`riorio3/patentradar-web`) into the **Mission Spec** (1975 NASA Graphics Standards Manual) design system backed by a cached, normalized server-side NASA catalog layer, fixing every audited UX, photo, search, mobile, accessibility, and SEO defect, and deploying cleanly to production on Vercel.

**Architecture:** Replace the dark sidebar and 16-tile homepage gate with a sticky Mission Spec top bar, SSR-hydrated catalog (`/`), two-column SSR patent dossier (`/patent/[caseNumber]`), CSV-exportable Saved shortlist (`/saved`), upfront-BYOK Problem Solver (`/solve`), and tucked-away session-only API key popover. All 15 NASA category browse feeds are aggregated and normalized server-side via Next.js `unstable_cache` (1-hour revalidation, `$0/mo`, zero DB), powering combined keyword + exact case-ID search, cross-faceted category/center counts, 24/page pagination, catalog-photo detail fallback, real HTTP 404s, dynamic SEO metadata, and a 600+ patent `patentradar.app` sitemap.

**Tech Stack:** Next.js 16.1.6 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS v4, Zustand 5, TanStack Query 5, Node 24 native test runner (`node --test`), Vercel.

**Spec:** `docs/superpowers/specs/2026-12-10-mission-spec-revamp-design.md`

## Global Constraints

- Hosting budget `$0/mo` on existing Vercel project (`patentradar`), zero external databases, zero required Vercel env vars.
- Palette tokens strictly Mission Spec: paper `#F5F2EA`, surface `#FFFFFF`, specimen mat `#ECE7DC`, ink `#111315`, soft ink `#2A2D31`, muted `#5C584F`, hairline rule `#D4CEC0`, NASA vermilion `#E03E1A`, blueprint navy `#1B3B63`, startup emerald `#14532D` on `#E5F3E9`.
- Typography strictly `Space Grotesk` (display/UI), `Inter` (long-form prose), and `IBM Plex Mono` (case IDs, US patents, center codes, TRL, counts) via `next/font/google`.
- `apiKey` MUST stay session-only in memory (`partialize` in `src/lib/stores/patents.ts` strips `apiKey` from `localStorage`), and UI copy MUST state this accurately.
- `STARTUP NASA` badge / free 3-year status appears ONLY on NASA-center records (`isNasaCenter === true`); partner-agency records (e.g., `FAA`) display `Partner Agency (FAA)`.
- All NASA image URLs encode spaces safely (`%20` without double-encoding `%2520`) and every `next/image` specifies explicit responsive `sizes`.
- Every route has a single semantic `<h1>`, concise `aria-label`s (never dumping multi-paragraph text into an `<a>` accessible name), Escape-key modal dismissal, and `prefers-reduced-motion` support.
- All production URLs in `sitemap.ts`, `robots.ts`, and `metadataBase` MUST use `https://patentradar.app` (never `patentradar.vercel.app`).

## Review Focus

1. **Malformed NASA HTML entities & concatenated bullet intros** (e.g., `NASA&#39s`, `&#8212;`, `"This technology has several potential applications including: Semiconductor manufacturing"`) — must decode cleanly without leaving raw entities or lead-in sentences in bullets (pinned in Task 1 tests).
2. **Double-encoded or unencoded whitespace in NASA URLs & API slugs** (e.g., `LAR 18573_front.jpg`, `materials and coatings`) — must encode once so `next/image` and NASA API fetches never receive `%2520` or raw spaces (pinned in Task 1 tests).
3. **Partner-agency (`FAA`) records mixed into NASA browse feeds** (e.g., `US8604965B2`, `center: "faa"`, `/t2media/faa_tops/img/...`) — must set `isNasaCenter: false`, preserve their photos, and never label them `STARTUP NASA` (pinned in Task 1 & Task 2 tests).
4. **Detail pages missing `images` or metadata when the catalog record has them** (e.g., `MFS-TOPS-75`) AND invalid case numbers (e.g., `INVALID-TEST-999`) — must merge catalog `imageURL`/`center`/`category`/`trl` onto detail and return `null` (HTTP 404) when neither detail nor catalog matches (pinned in Task 2 tests).
5. **Cross-faceted zero-count filters & out-of-range pagination params** (e.g., `?q=lidar&center=MSFC&page=99`) — must clamp `page` within `1..totalPages`, compute category counts scoped to `q` + `center` and center counts scoped to `q` + `category`, and never crash on empty pages (pinned in Task 2 tests).

---

## File Structure

| File | Responsibility |
| :--- | :--- |
| `src/types/index.ts` | Shared types (`CatalogPatent`, `CatalogQueryParams`, `CatalogQueryResult`, `EnrichedPatentDetail`, `CategoryDefinition`, preserved AI/store types) |
| `src/lib/utils/text.ts` | HTML tag stripping, full entity decoding (incl. unterminated `&#39`), bullet cleanup, excerpt generation, NASA URL normalization |
| `src/lib/utils/categories.ts` | Canonical 15 NASA categories + `all`, single-encoded `apiSlug`, upstream alias mapping, NASA center label/eligibility map |
| `src/lib/utils/html-parser.ts` | Detail HTML scraper supporting absolute + relative `/t2media/` (`tops` & `faa_tops`), entity decoding, cleaned bullets, videos, patents, related IDs |
| `src/lib/server/catalog-query.ts` | Pure search scoring (exact case ID #1), combined filtering, cross-faceted count aggregation, sorting, pagination clamping, and detail-merge logic |
| `src/lib/server/nasa-catalog.ts` | Server-only `unstable_cache` loader (`getCatalog`), `queryCachedCatalog`, and `getEnrichedPatentDetail` |
| `src/app/api/nasa/route.ts` | `/api/nasa` supporting `action=catalog`, `action=detail` (404 on miss), and backwards-compatible `browse`/`search` |
| `src/app/api/anthropic/route.ts` | Updated BYOK error copy referencing the `AI Key` menu |
| `src/lib/api/nasa.ts` | Client fetch helpers for `fetchCatalog`, `fetchPatentDetail`, and Problem Solver catalog search |
| `src/lib/utils/csv.ts` | Pure RFC-4180 CSV export formatter (`exportSavedPatentsCsv`) for Saved shortlist downloads |
| `src/lib/stores/patents.ts` | Preserved Zustand store (`apiKey` excluded from `localStorage` via `partialize`) |
| `src/app/globals.css` | Mission Spec CSS tokens, typography helpers, light archival scrollbars, skeleton shimmer, `prefers-reduced-motion` |
| `src/app/layout.tsx` | `Space_Grotesk`, `Inter`, `IBM_Plex_Mono` fonts, `metadataBase: https://patentradar.app`, top header + main + global footer shell |
| `src/components/providers.tsx` | TanStack Query provider with non-retry on 404/4xx errors |
| `src/components/icons.tsx` | Clean geometric SVG icons (reticle logo mark, search, bookmark, key, external arrow, close, grid/list, chevron, etc.) |
| `src/components/api-key-popover.tsx` | Header `AI Key · Optional` popover (session-only key input, masked view, remove, Clear All App Data) |
| `src/components/privacy-modal.tsx` | Clean Escape-dismissible Privacy Policy & NASA non-affiliation modal |
| `src/components/site-header.tsx` | Sticky desktop top bar + mobile top brand bar + 100% opaque `#F5F2EA` 3-tab mobile bottom bar |
| `src/components/site-footer.tsx` | Global Mission Spec footer (NASA T2 attribution, non-affiliation, Startup NASA link, Privacy Policy modal, API Key trigger) |
| `src/components/patent-card.tsx` | Reusable Specimen Mat card (framed photo or compact schematic fallback, `FIG · CENTER`, `TRL`, inline Save, honest `STARTUP NASA` / `PARTNER AGENCY` pill) |
| `src/components/catalog-client.tsx` | Interactive catalog bar (clearable search, Center/Sort selects, wrapped cross-faceted category pills, Cards/Index Table toggle, pagination, URL sync) |
| `src/app/page.tsx` | SSR Discover Catalog reading `searchParams` and pre-hydrating `CatalogClient` |
| `src/components/image-lightbox.tsx` | Full-screen zoom lightbox with loading spinner, Escape/backdrop close, multi-image next/prev |
| `src/components/patent-detail-client.tsx` | Two-column technical dossier (Exhibit Plate + Blueprint Spec Card fallback, YouTube embeds, Dossier Rail, Licensing strip, inline BYOK AI Brief trigger) |
| `src/app/patent/[caseNumber]/page.tsx` | SSR Patent Detail with `generateMetadata` and real `notFound()` 404 |
| `src/components/business-analysis/modal.tsx` | Mission Spec restyled 5-tab Business Analysis modal |
| `src/app/saved/page.tsx` | Mission Spec Saved shortlist with Specimen Cards, CSV export, Clear Shortlist, and empty state |
| `src/app/solve/page.tsx` | Mission Spec Problem Solver with upfront BYOK banner + inline key connect, history, and Specimen thumbnail match cards |
| `src/app/settings/page.tsx` | Legacy fallback route restyled in Mission Spec (not in primary nav) |
| `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx` | Mission Spec recovery views with `Back to Catalog` / `Try Again` actions |
| `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/manifest.ts`, `src/app/opengraph-image.tsx`, `src/app/apple-icon.tsx` | Full `https://patentradar.app` SEO, 600+ patent sitemap, PWA manifest, and generated OG/Apple touch icons |

---

### Task 1: Text Normalization, Unified Categories & Improved HTML Detail Parser

**Files:**
- Modify: `src/types/index.ts`
- Create: `src/lib/utils/text.ts`
- Create: `src/lib/utils/categories.ts` (replaces `src/lib/utils/categories.tsx`, delete old `.tsx` once callers migrate in Task 4)
- Modify: `src/lib/utils/html-parser.ts`
- Test: `tests/text-and-parser.test.ts`

**Interfaces:**
- Produces in `src/types/index.ts`:
  - `Patent` (backwards-compatible with existing store: adds optional `categoryKey`, `centerLabel`, `isNasaCenter`, `excerpt`, `trlNumeric`)
  - `CatalogPatent` (extends `Patent` with required `categoryKey: string`, `categoryLabel: string`, `center: string`, `centerLabel: string`, `isNasaCenter: boolean`, `excerpt: string`, `trlNumeric: number | null`)
  - `EnrichedPatentDetail` (extends `PatentDetail` with `categoryKey: string`, `categoryLabel: string`, `center: string`, `centerLabel: string`, `isNasaCenter: boolean`, `trl?: string`, `excerpt: string`)
  - `CategoryDefinition` (`key`, `label`, `apiSlug: string | null`, `aliases: string[]`)
- Produces in `src/lib/utils/text.ts`:
  - `decodeHtmlEntities(input: string): string`
  - `cleanText(input: string): string`
  - `cleanBulletItem(input: string): string`
  - `makeExcerpt(input: string, maxLen?: number): string`
  - `normalizeNasaImageUrl(raw: string | undefined | null): string | undefined`
- Produces in `src/lib/utils/categories.ts`:
  - `CATEGORIES: readonly CategoryDefinition[]`
  - `NASA_BROWSE_SLUGS: readonly string[]`
  - `resolveCategory(raw: string | undefined | null): { key: string; label: string }`
  - `resolveCenter(raw: string | undefined | null): { code: string; label: string; isNasaCenter: boolean }`
- Produces in `src/lib/utils/html-parser.ts`:
  - `parsePatentDetail(html: string, caseNumber: string): PatentDetail`

- [ ] **Step 1: Write failing unit tests in `tests/text-and-parser.test.ts`**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeHtmlEntities, cleanBulletItem, makeExcerpt, normalizeNasaImageUrl } from '../src/lib/utils/text.ts';
import { resolveCategory, resolveCenter, CATEGORIES } from '../src/lib/utils/categories.ts';
import { parsePatentDetail } from '../src/lib/utils/html-parser.ts';

test('decodeHtmlEntities handles unterminated apostrophes, numeric dashes, hex, and named entities', () => {
  assert.equal(decodeHtmlEntities('NASA&#39s Langley Research Center &#8212; &quot;SiGe&quot; &amp; &#x27;test&#x27;'), `NASA's Langley Research Center — "SiGe" & 'test'`);
});

test('cleanBulletItem strips concatenated NASA lead-in prose prefixes', () => {
  assert.equal(
    cleanBulletItem('This technology has several potential applications including: Semiconductor manufacturing'),
    'Semiconductor manufacturing'
  );
  assert.equal(cleanBulletItem('Benefits include: Faster throughput'), 'Faster throughput');
});

test('makeExcerpt produces concise plain text within limit without cutting mid-entity', () => {
  const excerpt = makeExcerpt('<p>NASA&#39s team built a ' + 'very '.repeat(60) + 'fast device.</p>', 160);
  assert.ok(excerpt.startsWith("NASA's team built"));
  assert.ok(excerpt.length <= 165);
  assert.ok(excerpt.endsWith('…'));
});

test('normalizeNasaImageUrl encodes spaces once and resolves relative t2media URLs', () => {
  assert.equal(
    normalizeNasaImageUrl('https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR 18573_front.jpg'),
    'https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR%2018573_front.jpg'
  );
  assert.equal(
    normalizeNasaImageUrl('https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR%2018573_front.jpg'),
    'https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR%2018573_front.jpg'
  );
  assert.equal(
    normalizeNasaImageUrl('/t2media/faa_tops/img/US8604965B2/img1.jpg'),
    'https://technology.nasa.gov/t2media/faa_tops/img/US8604965B2/img1.jpg'
  );
});

test('resolveCategory unifies NASA aliases and keeps apiSlugs unencoded', () => {
  assert.deepEqual(resolveCategory('AEROSPACE'), { key: 'aeronautics', label: 'Aeronautics' });
  assert.deepEqual(resolveCategory('HEALTH MEDICINE AND BIOTECHNOLOGY'), { key: 'health', label: 'Health & Biotech' });
  assert.deepEqual(resolveCategory('Materials and Coatings'), { key: 'materials', label: 'Materials & Coatings' });
  for (const cat of CATEGORIES) {
    if (cat.apiSlug) assert.ok(!cat.apiSlug.includes('%20'), `apiSlug ${cat.apiSlug} must not be pre-encoded`);
  }
});

test('resolveCenter flags NASA centers vs FAA partner agency accurately', () => {
  assert.deepEqual(resolveCenter('LARC'), { code: 'LaRC', label: 'Langley Research Center', isNasaCenter: true });
  assert.deepEqual(resolveCenter('MSFC'), { code: 'MSFC', label: 'Marshall Space Flight Center', isNasaCenter: true });
  assert.deepEqual(resolveCenter('faa'), { code: 'FAA', label: 'FAA (Partner Agency)', isNasaCenter: false });
});

test('parsePatentDetail extracts relative images, faa_tops images, decoded prose, and cleaned bullets', () => {
  const html = `
    <h1>Single Crystal SiGe/Sapphire Epitaxy</h1>
    <div class="abstract body-text">NASA&#39s Langley team&#8212;faster growth.</div>
    <div class="tech_desc body-text">Low thermal load.</div>
    <div class="benefits"><ul><li>Benefits include: Faster throughput</li></ul></div><hr/>
    <div class="applications"><ul><li>This technology has several potential applications including: Semiconductor manufacturing</li></ul></div><hr/>
    <img src="/t2media/tops/img/LAR-TOPS-260/LAR 18573_front.jpg" />
    <img src="https://technology.nasa.gov/t2media/faa_tops/img/US8604965B2/img1.jpg" />
    <a href="https://patents.google.com">10,651,034</a>
  `;
  const detail = parsePatentDetail(html, 'LAR-TOPS-260');
  assert.equal(detail.fullDescription, "NASA's Langley team—faster growth.\n\nLow thermal load.");
  assert.deepEqual(detail.benefits, ['Faster throughput']);
  assert.deepEqual(detail.applications, ['Semiconductor manufacturing']);
  assert.deepEqual(detail.images, [
    'https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR%2018573_front.jpg',
    'https://technology.nasa.gov/t2media/faa_tops/img/US8604965B2/img1.jpg',
  ]);
  assert.deepEqual(detail.patentNumbers, ['10651034']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/text-and-parser.test.ts`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `text.ts` / `categories.ts`).

- [ ] **Step 3: Implement `src/types/index.ts`, `src/lib/utils/text.ts`, `src/lib/utils/categories.ts`, and update `src/lib/utils/html-parser.ts`**

Use relative `.ts` / extensionless imports compatible with both Next.js/TS and Node 24 (`./text` inside `html-parser.ts`, using `src/types/index.ts` as type-only `import type`). In `text.ts`, decode named entities (`&amp;`, `&lt;`, `&gt;`, `&quot;`, `&apos;`, `&nbsp;`, `&mdash;`, `&ndash;`, `&rsquo;`, `&lsquo;`, `&ldquo;`, `&rdquo;`), decimal entities `/&#(\d+);?/g`, and hex entities `/&#x([0-9a-f]+);?/gi` (guarding `String.fromCodePoint` against out-of-range values). In `normalizeNasaImageUrl`, strip whitespace, resolve leading `/` against `https://technology.nasa.gov`, parse via `new URL(...)`, and encode only unencoded spaces/characters per pathname segment (`encodeURIComponent(decodeURIComponent(seg))` with safe fallback). In `html-parser.ts`, capture `src="(https:\/\/technology\.nasa\.gov\/t2media\/[^"]+|\/t2media\/[^"]+)"`, deduplicate normalized URLs, and clean list items with `cleanBulletItem`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/text-and-parser.test.ts`
Expected: PASS (all 6 tests passing).

- [ ] **Step 5: Commit**

```bash
git add src/types/index.ts src/lib/utils/text.ts src/lib/utils/categories.ts src/lib/utils/html-parser.ts tests/text-and-parser.test.ts
git commit -m "feat: add text sanitizer, unified category taxonomy, and improved HTML detail parser"
```

---

### Task 2: Cached Server-Side NASA Catalog, Cross-Faceted Query Engine & API Routes

**Files:**
- Create: `src/lib/server/catalog-query.ts`
- Create: `src/lib/server/nasa-catalog.ts`
- Modify: `src/app/api/nasa/route.ts`
- Modify: `src/app/api/anthropic/route.ts`
- Modify: `src/lib/api/nasa.ts`
- Test: `tests/catalog-query.test.ts`

**Interfaces:**
- Consumes: `CatalogPatent`, `PatentDetail`, `EnrichedPatentDetail`, `CatalogQueryParams`, `CatalogQueryResult` from `src/types/index.ts`; `resolveCategory`, `resolveCenter`, `CATEGORIES`, `NASA_BROWSE_SLUGS` from `src/lib/utils/categories.ts`; `cleanText`, `makeExcerpt`, `normalizeNasaImageUrl` from `src/lib/utils/text.ts`; `parsePatentDetail` from `src/lib/utils/html-parser.ts`.
- Produces in `src/lib/server/catalog-query.ts`:
  - `normalizeElasticResult(raw: ElasticSearchResult): CatalogPatent | null`
  - `queryCatalog(patents: readonly CatalogPatent[], params: CatalogQueryParams): CatalogQueryResult`
  - `mergePatentDetail(caseNumber: string, scraped: PatentDetail | null, catalogMatch: CatalogPatent | null): EnrichedPatentDetail | null`
- Produces in `src/lib/server/nasa-catalog.ts`:
  - `getCatalog(): Promise<CatalogPatent[]>` (cached via `unstable_cache` with `revalidate: 3600`)
  - `queryCachedCatalog(params: CatalogQueryParams): Promise<CatalogQueryResult>`
  - `getEnrichedPatentDetail(caseNumber: string): Promise<EnrichedPatentDetail | null>`
- Produces in `src/lib/api/nasa.ts`:
  - `fetchCatalog(params: CatalogQueryParams): Promise<CatalogQueryResult>`
  - `getPatentDetail(caseNumber: string): Promise<EnrichedPatentDetail>` (throws an Error with `.status = 404` when `res.status === 404` so TanStack Query can skip retries)
  - `searchCatalogForSolver(query: string, limit?: number): Promise<CatalogPatent[]>`

- [ ] **Step 1: Write failing unit tests in `tests/catalog-query.test.ts`**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeElasticResult, queryCatalog, mergePatentDetail } from '../src/lib/server/catalog-query.ts';

const FIXTURES = [
  normalizeElasticResult({
    _id: 'MFS-TOPS-75',
    _source: {
      title: 'Novel, Solid-State Hybrid Ultracapacitor Battery',
      abstract: 'Solid-state ultracapacitor from Marshall.',
      category: 'Power Generation and Storage',
      client_record_id: 'MFS-TOPS-75',
      center: 'MSFC',
      patent_number: '10325724',
      trl: '5',
      img1: 'https://technology.nasa.gov/t2media/tops/img/MFS-TOPS-75/Front_MFS-3115_HybridUltracap_1388x1050.jpg',
    },
  })!,
  normalizeElasticResult({
    _id: 'LAR-TOPS-260',
    _source: {
      title: 'Single Crystal SiGe/Sapphire Epitaxy',
      abstract: 'NASA&#39s Langley wafer growth process.',
      category: 'Materials and Coatings',
      client_record_id: 'LAR-TOPS-260',
      center: 'LARC',
      patent_number: '10651034',
      trl: 'TRL 6',
      img1: 'https://technology.nasa.gov/t2media/tops/img/LAR-TOPS-260/LAR 18573_front.jpg',
    },
  })!,
  normalizeElasticResult({
    _id: 'US8604965B2',
    _source: {
      title: 'Virtual Aircraft Target Generator for ADS-B Testing',
      abstract: 'Developed by the FAA for avionics testing.',
      category: 'AEROSPACE',
      client_record_id: 'US8604965B2',
      center: 'faa',
      patent_number: '8604965',
      img1: '/t2media/faa_tops/img/US8604965B2/img1.jpg',
    },
  })!,
];

test('exact case number search ranks #1 regardless of casing', () => {
  const res = queryCatalog(FIXTURES, { q: 'mfs-tops-75' });
  assert.equal(res.total, 1);
  assert.equal(res.items[0].caseNumber, 'MFS-TOPS-75');
});

test('cross-faceted categoryCounts and centers update cleanly and clamp out-of-range page', () => {
  const res = queryCatalog(FIXTURES, { category: 'materials', page: 99, pageSize: 24 });
  assert.equal(res.page, 1);
  assert.equal(res.totalPages, 1);
  assert.equal(res.total, 1);
  // Category counts ignore active category filter (showing global/q+center counts)
  assert.equal(res.categoryCounts.all, 3);
  assert.equal(res.categoryCounts.materials, 1);
  assert.equal(res.categoryCounts.power, 1);
  // Center counts respect active category=materials
  assert.deepEqual(res.centers.map(c => [c.code, c.count]), [['LaRC', 1]]);
});

test('sort by trl orders highest numeric TRL first and FAA record sets isNasaCenter false', () => {
  const res = queryCatalog(FIXTURES, { sort: 'trl' });
  assert.equal(res.items[0].caseNumber, 'LAR-TOPS-260');
  assert.equal(res.items[1].caseNumber, 'MFS-TOPS-75');
  const faa = FIXTURES.find(p => p.caseNumber === 'US8604965B2')!;
  assert.equal(faa.isNasaCenter, false);
});

test('mergePatentDetail falls back to catalog img1 and metadata when detail lacks images, and returns null when both missing', () => {
  const merged = mergePatentDetail(
    'MFS-TOPS-75',
    {
      id: 'MFS-TOPS-75',
      caseNumber: 'MFS-TOPS-75',
      title: 'Novel, Solid-State Hybrid Ultracapacitor Battery',
      fullDescription: 'Full prose.',
      benefits: ['Safe'],
      applications: ['EVs'],
      images: [],
      videos: [],
      patentNumbers: ['10325724'],
      relatedTechnologies: [],
    },
    FIXTURES[0]
  );
  assert.ok(merged);
  assert.equal(merged.images.length, 1);
  assert.equal(merged.center, 'MSFC');
  assert.equal(merged.categoryKey, 'power');
  assert.equal(merged.isNasaCenter, true);
  assert.equal(mergePatentDetail('INVALID-TEST-999', null, null), null);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/catalog-query.test.ts`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `catalog-query.ts`).

- [ ] **Step 3: Implement `src/lib/server/catalog-query.ts`, `src/lib/server/nasa-catalog.ts`, `src/app/api/nasa/route.ts`, `src/app/api/anthropic/route.ts`, and `src/lib/api/nasa.ts`**

In `catalog-query.ts`:
- `normalizeElasticResult` parses numeric TRL (`/\d+/`), cleans title/description via `cleanText`, generates `excerpt` via `makeExcerpt(..., 180)`, resolves canonical category & center (`isNasaCenter`), and normalizes `imageURL`.
- `queryCatalog` computes: (a) text match score (`caseNumber` exact = 1000, `caseNumber` startsWith/includes = 400, `patentNumber` includes = 300, `title` includes = 200, `categoryLabel`/`centerLabel` includes = 100, `description` includes = 40; multi-word queries match all tokens AND boost full-phrase hits); (b) cross-faceted `categoryCounts` over items matching `q` + `center`; (c) cross-faceted `centers` over items matching `q` + `category`; (d) final filtered list matching `q` + `category` + `center`, sorted by `relevance` / `case` / `trl` / `title`, clamped to `page` in `1..Math.max(1, totalPages)` with `pageSize` defaulting to `24`.
- `mergePatentDetail` merges catalog `imageURL` as fallback/first image if scraped `images` is empty, deduplicates `patentNumbers`, preserves scraped prose/benefits/applications/videos/relatedTechnologies, falls back to catalog record if NASA HTML scrape failed transiently, and returns `null` when both are absent.
In `nasa-catalog.ts`: fetch all 15 `NASA_BROWSE_SLUGS` using `encodeURIComponent(slug)` once inside `unstable_cache(..., ['nasa-catalog-v1'], { revalidate: 3600, tags: ['nasa-catalog'] })`, deduplicating by `caseNumber.toUpperCase()`.
In `src/app/api/nasa/route.ts`: support `action=catalog`, `action=detail` (404 when `getEnrichedPatentDetail` returns `null`), plus backwards-compatible `browse`/`search` using single-encoded slugs.
In `src/app/api/anthropic/route.ts`: update missing-key error string to `'Please add a valid Claude API key in the AI Key menu'`.

- [ ] **Step 4: Run all tests to verify they pass**

Run: `node --test tests/text-and-parser.test.ts tests/catalog-query.test.ts`
Expected: PASS (all tests passing).

- [ ] **Step 5: Commit**

```bash
git add src/lib/server/catalog-query.ts src/lib/server/nasa-catalog.ts src/app/api/nasa/route.ts src/app/api/anthropic/route.ts src/lib/api/nasa.ts tests/catalog-query.test.ts
git commit -m "feat: add cached server-side NASA catalog, cross-faceted search, and detail merger"
```

---

### Task 3: Mission Spec Design System, Global Shell, Header BYOK Popover & Footer

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`
- Modify: `src/components/providers.tsx`
- Modify: `src/components/icons.tsx`
- Modify: `src/lib/stores/patents.ts`
- Create: `src/lib/utils/csv.ts`
- Create: `src/components/api-key-popover.tsx`
- Create: `src/components/privacy-modal.tsx`
- Create: `src/components/site-header.tsx`
- Create: `src/components/site-footer.tsx`
- Delete: `src/components/navigation.tsx`

**Interfaces:**
- Consumes: `usePatentStore` from `src/lib/stores/patents.ts`.
- Produces:
  - `SiteHeader` (accepts optional `totalPatents?: number`, renders sticky desktop header + mobile brand bar + 100% opaque `#F5F2EA` mobile 3-tab bottom bar `Catalog` / `Saved` / `Solver`)
  - `ApiKeyPopover` (accepts `{ open, onClose }`, manages session-only `apiKey` via `usePatentStore`, honestly states *"Stored in browser memory for this session only — cleared on refresh for security"*, links to `console.anthropic.com`, offers `Clear Saved & History`)
  - `SiteFooter` (renders NASA T2 attribution, non-affiliation notice, Startup NASA link, opens `PrivacyModal` and triggers global `open-api-key-popover` custom event)
  - `exportSavedPatentsCsv(patents: Patent[]): string` in `src/lib/utils/csv.ts`

- [ ] **Step 1: Replace dark-navy tokens in `src/app/globals.css` with Mission Spec design tokens and utilities**

Define `:root` CSS variables matching Global Constraints (`--paper: #F5F2EA`, `--surface: #FFFFFF`, `--mat: #ECE7DC`, `--ink: #111315`, `--ink-soft: #2A2D31`, `--muted: #5C584F`, `--rule: #D4CEC0`, `--red: #E03E1A`, `--navy: #1B3B63`, `--green-ink: #14532D`, `--green-bg: #E5F3E9`), Tailwind v4 `@theme inline` font families (`--font-display: var(--font-space-grotesk)`, `--font-sans: var(--font-inter)`, `--font-mono: var(--font-ibm-plex-mono)`), archival warm skeleton shimmer, and `prefers-reduced-motion` guardrails.

- [ ] **Step 2: Update `src/components/providers.tsx`, `src/components/icons.tsx`, and `src/lib/stores/patents.ts`**

Configure TanStack Query `defaultOptions.queries.retry` to return `false` when `(error as { status?: number })?.status === 404` (max 1 retry otherwise). Add clean geometric `ReticleLogoIcon`, `ListIcon`, `GridIcon`, `DownloadIcon`, `ShareIcon`, `CloseIcon`, `KeyIcon`, `BookmarkIcon` to `icons.tsx`. Keep `partialize` stripping `apiKey` in `src/lib/stores/patents.ts`, and add `exportSavedPatentsCsv(patents)` with RFC-4180 CSV escaping.

- [ ] **Step 3: Build `ApiKeyPopover`, `PrivacyModal`, `SiteHeader`, `SiteFooter`, update `src/app/layout.tsx`, and delete `src/components/navigation.tsx`**

Load `Space_Grotesk`, `Inter`, and `IBM_Plex_Mono` in `layout.tsx`. Set `metadataBase: new URL('https://patentradar.app')`, `viewport.themeColor: '#F5F2EA'`, and wrap `{children}` with `<SiteHeader />`, `<main className="flex-1 pb-20 md:pb-0">`, and `<SiteFooter />` (removing `md:pl-16 lg:pl-60` sidebar offset completely). Ensure `SiteHeader` hides the old `/settings` tab from primary nav, shows brand mark on **both** desktop and mobile, and uses `bg-[#F5F2EA]` (100% opaque, `border-t-2 border-[#111315]`) on the mobile 3-tab bottom bar.

- [ ] **Step 4: Verify TypeScript compilation**

Run: `npx tsc --noEmit` (after installing dependencies once if `node_modules` is absent)
Expected: No errors in Task 3 files.

- [ ] **Step 5: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx src/components/providers.tsx src/components/icons.tsx src/lib/stores/patents.ts src/components/api-key-popover.tsx src/components/privacy-modal.tsx src/components/site-header.tsx src/components/site-footer.tsx
git rm src/components/navigation.tsx
git commit -m "feat: implement Mission Spec design tokens, top header, BYOK popover, and global footer"
```

---

### Task 4: SSR Discover Catalog (`/`), Specimen Cards, Compact Index Table & Pagination

**Files:**
- Create: `src/components/patent-card.tsx`
- Create: `src/components/catalog-client.tsx`
- Modify: `src/app/page.tsx`
- Delete: `src/lib/utils/categories.tsx`

**Interfaces:**
- Consumes: `queryCachedCatalog` from `src/lib/server/nasa-catalog.ts`; `fetchCatalog` from `src/lib/api/nasa.ts`; `CATEGORIES` from `src/lib/utils/categories.ts`; `usePatentStore` from `src/lib/stores/patents.ts`.
- Produces:
  - `PatentCard({ patent, returnQuery, onRemove? })` reusable across Catalog (`/`) and Saved (`/saved`)
  - `CatalogClient({ initialResult, initialParams })`

- [ ] **Step 1: Create `src/components/patent-card.tsx`**

Implement Mission Spec Specimen Card:
- Top mono strip: `patent.caseNumber` in vermilion + `patent.center` + interactive `☆ SAVE` / `★ SAVED` button (calling `e.stopPropagation()` cleanly; outside the main `<Link>` so nested interactive elements never violate HTML/a11y rules!).
- Specimen Mat photo frame (`p-2 bg-[#ECE7DC] border-b border-[#D4CEC0]`): responsive `next/image` (`fill`, `sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"`, `alt={patent.title}`) with `FIG · {patent.center}` plate tag and optional `TRL {n}` badge; compact clean Mission Spec typographic blueprint plate fallback when `imageURL` is absent or errors.
- Body: `patent.categoryLabel` eyebrow, `<Link href={...}>` wrapping the title (with concise accessible name — NEVER putting full multi-paragraph text inside `<a>`), 2-line `patent.excerpt`, and footer strip with `US {patentNumber}` (or `NASA T2 RECORD`) + `STARTUP NASA` emerald badge ONLY when `patent.isNasaCenter === true` (otherwise `PARTNER AGENCY`).

- [ ] **Step 2: Create `src/components/catalog-client.tsx` and update `src/app/page.tsx` to SSR**

In `src/app/page.tsx`: read Next.js 16 async `searchParams`, call `queryCachedCatalog({ q, category, center, sort, page, pageSize: 24 })`, and pass `initialResult` and `initialParams` to `<CatalogClient />` (with `revalidate = 3600` or dynamic searchParams rendering so `/` renders real NASA patents immediately in HTML!).
In `src/components/catalog-client.tsx`:
- Render the Mission Spec editorial masthead (`<h1>NASA's open patent archive, ready to license.</h1>` + live stats: `{catalogTotal}` Licensable Patents, NASA Centers count, `$0 / 3 YR` Startup NASA Tier).
- Search bar supporting keyword **and** exact case ID (`MFS-TOPS-75`) with instant `×` clear button, NASA Center `<select>` (with cross-faceted counts), and Sort `<select>` (`Relevance`, `Case ID`, `Highest TRL`, `Title A–Z`).
- Wrapped full-label Category pills (`All Patents`, `Aeronautics`, `Materials & Coatings`, etc.) with cross-faceted counts; `0`-count pills subtly dimmed (`opacity-45`) in stable non-jumping order; active pill scrolled into view on mobile.
- View switcher: **Specimen Cards** (3-col desktop, 2-col tablet, 1-col mobile) vs **Compact Index Table** (58px `next/image` thumbnail with `sizes="58px"`, Case ID, Title, Category, Center, TRL, Save button).
- URL sync: update URL via `router.replace` on every filter/search/sort/page/view change; pass current query string as `?from=...` to patent detail links so Back preserves full catalog state.
- Pagination controls (`Page X of Y`, Previous / numbered pages / Next) and clearable 0-result empty state (`Reset All Filters`).
- Delete obsolete `src/lib/utils/categories.tsx`.

- [ ] **Step 3: Run typecheck and lint**

Run: `npx tsc --noEmit && npm run lint`
Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/patent-card.tsx src/components/catalog-client.tsx src/app/page.tsx
git rm src/lib/utils/categories.tsx
git commit -m "feat: rebuild Discover catalog with SSR hydration, Specimen Cards, Index Table, and pagination"
```

---

### Task 5: SSR Patent Detail (`/patent/[caseNumber]`), Lightbox, Blueprint Fallback & BusinessAnalysisModal

**Files:**
- Create: `src/components/image-lightbox.tsx`
- Create: `src/components/patent-detail-client.tsx`
- Modify: `src/app/patent/[caseNumber]/page.tsx`
- Modify: `src/components/business-analysis/modal.tsx`

**Interfaces:**
- Consumes: `getEnrichedPatentDetail` from `src/lib/server/nasa-catalog.ts`; `analyzePatent` from `src/lib/api/anthropic.ts`; `usePatentStore` from `src/lib/stores/patents.ts`.
- Produces:
  - `ImageLightbox({ images, activeIndex, title, caseNumber, onClose, onSelectIndex })`
  - `PatentDetailClient({ detail, returnQuery? })`
  - `BusinessAnalysisModal({ analysis, patent, onClose })` restyled in Mission Spec

- [ ] **Step 1: Create `src/components/image-lightbox.tsx`**

Implement accessible `role="dialog" aria-modal="true"` zoom viewer using `next/image` (responsive `sizes="95vw"`, avoiding raw unoptimized hotlinks) with a visible loading spinner until `onLoad` fires, Escape/backdrop close, caption bar (`{caseNumber} — {title}`), and Previous/Next arrows when `images.length > 1`.

- [ ] **Step 2: Restyle `src/components/business-analysis/modal.tsx` in Mission Spec**

Keep all 5 tabs (`Ideas`, `Markets`, `Competition`, `Roadmap`, `Costs`), Escape-key close, and data fields; replace dark-navy/blue styles with warm paper `#F5F2EA`, white cards `#FFFFFF`, carbon borders `#111315`, vermilion/emerald/navy accents, and `Space Grotesk` + `IBM Plex Mono` typography.

- [ ] **Step 3: Create `src/components/patent-detail-client.tsx` and rewrite `src/app/patent/[caseNumber]/page.tsx` as an SSR Server Component**

In `src/app/patent/[caseNumber]/page.tsx`:
- `export async function generateMetadata({ params })`: fetch `getEnrichedPatentDetail(caseNumber)`; return unique `<title>` (`{title} ({caseNumber})`), concise description, `alternates.canonical: /patent/${caseNumber}`, and `openGraph.images` using `detail.images[0]` when present.
- Default export calls `getEnrichedPatentDetail(caseNumber)`; if `null`, invokes `notFound()` (real HTTP 404!). Passes `detail` and `returnQuery` from `searchParams.from` to `<PatentDetailClient />`.
In `src/components/patent-detail-client.tsx`:
- Breadcrumb: `← Back to Catalog / {categoryLabel} / {caseNumber}` (returns to `/${returnQuery}` when present).
- Left main column: Kicker (`{centerLabel} · TRL {trl} · US PATENT {num}`), `<h1>{detail.title}</h1>`, framed **Exhibit Plate** (`next/image` with `sizes="(max-width: 920px) 100vw, 760px"` + `EXPAND FULL RESOLUTION ⤢` button opening `ImageLightbox`, plus gallery thumbnails if `images.length > 1`), YouTube video embeds when `videos.length > 0`, or compact **Blueprint Spec Card** when `images.length === 0 && videos.length === 0` (eliminating the 380px empty rectangle forever). Sections: `01 / Technical Overview`, `02 / Key Advantages`, `03 / Commercial Applications`, and `04 / Related NASA Technologies` (clickable links to `/patent/{id}`).
- Sticky Right **Patent Dossier Rail**: Case ID, NASA Center, Category, Readiness (`TRL`), US Patent link(s) truthfully labeled `Google Patents ↗`, Startup NASA tier (`FREE · Up to 3 Yrs` when `isNasaCenter`, else `Partner Agency (FAA)`), primary vermilion `Start Licensing Application ↗` (`https://technology.nasa.gov/license`), `Save` + `Copy Link` (with copied feedback), `View on NASA T2 Portal ↗` (`https://technology.nasa.gov/patent/${caseNumber}`), clean non-clickable informational **NASA Licensing Options** strip, and Option 3's quiet dashed-border **`⚷ Optional: Run AI Commercial Brief (BYOK)`** button. When clicked without a session key, opens an inline key prompt right inside the rail (with `Connect & Analyze` + link to `console.anthropic.com`) instead of erroring to `/settings`.

- [ ] **Step 4: Run typecheck and lint**

Run: `npx tsc --noEmit && npm run lint`
Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/image-lightbox.tsx src/components/patent-detail-client.tsx src/app/patent/\[caseNumber\]/page.tsx src/components/business-analysis/modal.tsx
git commit -m "feat: rebuild SSR Patent Detail dossier, photo lightbox, blueprint fallback, and analysis modal"
```

---

### Task 6: Saved (`/saved`), Problem Solver (`/solve`), Legacy `/settings`, Error Pages, SEO & Production Verification

**Files:**
- Modify: `src/app/saved/page.tsx`
- Modify: `src/app/solve/page.tsx`
- Modify: `src/app/settings/page.tsx`
- Modify: `src/app/not-found.tsx`
- Modify: `src/app/error.tsx`
- Modify: `src/app/global-error.tsx`
- Modify: `src/app/sitemap.ts`
- Modify: `src/app/robots.ts`
- Create: `src/app/manifest.ts`
- Create: `src/app/opengraph-image.tsx`
- Create: `src/app/apple-icon.tsx`

**Interfaces:**
- Consumes: `PatentCard` from `src/components/patent-card.tsx`; `usePatentStore` from `src/lib/stores/patents.ts`; `exportSavedPatentsCsv` from `src/lib/utils/csv.ts`; `searchCatalogForSolver` from `src/lib/api/nasa.ts`; `extractSearchTerms`, `findPatentsForProblem` from `src/lib/api/anthropic.ts`; `getCatalog` from `src/lib/server/nasa-catalog.ts`.

- [ ] **Step 1: Rebuild `src/app/saved/page.tsx`, `src/app/solve/page.tsx`, and `src/app/settings/page.tsx` in Mission Spec**

- `/saved`: Aligned Mission Spec header (`Saved Patents`), `Export CSV ↓` button triggering `patentradar-shortlist.csv` download via `exportSavedPatentsCsv`, `Clear Shortlist`, 3-column `PatentCard` grid, and crisp dashed-border empty state with `Explore 615 NASA Patents →` link.
- `/solve`: Upfront honest BYOK banner (amber with inline `sk-ant-...` input + `Connect Key` when unset; emerald `Claude API Key active for this session` when set — zero surprise dead-end red error wall!), rotating example prompt chips, Problem History drawer/list, improved keyword lookup via `searchCatalogForSolver` (backed by `/api/nasa?action=catalog`), and Mission Spec match cards featuring Specimen thumbnails, relevance score badges, explanations, and application ideas.
- `/settings`: Restyled Mission Spec fallback view (not in primary nav) preserving deep-link compatibility with accurate session-only key notice, Clear All App Data, NASA links (deduplicated!), and Privacy Policy.

- [ ] **Step 2: Restyle `not-found.tsx`, `error.tsx`, `global-error.tsx` and build complete SEO/metadata assets**

- Update `not-found.tsx`, `error.tsx`, and `global-error.tsx` to Mission Spec with `Back to Catalog` / `Try Again` actions.
- `src/app/sitemap.ts`: `export default async function sitemap()` fetching `getCatalog()` and emitting `https://patentradar.app`, `/solve`, `/saved`, plus every `/patent/${encodeURIComponent(p.caseNumber)}` URL (gracefully falling back to core routes if upstream NASA is temporarily unreachable during build).
- `src/app/robots.ts`: include `sitemap: 'https://patentradar.app/sitemap.xml'`.
- `src/app/manifest.ts`: Web App Manifest (`PatentRadar`, `#F5F2EA` background/theme color).
- `src/app/opengraph-image.tsx` & `src/app/apple-icon.tsx`: Next.js `ImageResponse` generating crisp Mission Spec 1200×630 OG card and 180×180 vermilion reticle Apple Touch icon.

- [ ] **Step 3: Run full unit test suite, typecheck, lint, and production build**

Run:
```bash
node --test tests/text-and-parser.test.ts tests/catalog-query.test.ts
npx tsc --noEmit
npm run lint
npm run build
```
Expected: All tests pass, 0 TypeScript errors, 0 ESLint errors, clean Next.js 16 production build.

- [ ] **Step 4: Run local production server and complete `verify-and-visual-critique` QA across desktop (`1440×900`) and mobile (`390×844`)**

Start `npm run start` locally, inspect `/`, `/?q=MFS-TOPS-75`, `/patent/LAR-TOPS-260`, `/patent/MFS-TOPS-75`, `/patent/INVALID-TEST-999` (confirm HTTP 404), `/saved`, `/solve`, `/sitemap.xml`, `/robots.txt`, and `/manifest.webmanifest` via the browser subagent at desktop and mobile viewports; verify screenshots directly with `read_file`, confirm 0 console errors, 0 broken images, visible mobile branding, opaque mobile bottom nav, and fix any visual flaw found.

- [ ] **Step 5: Commit, push to `main`, and verify live production deploy on `https://patentradar.app`**

```bash
git status
git add ...
git commit -m "feat: complete Mission Spec revamp, SEO/sitemap, Saved export, and BYOK Problem Solver"
git push origin main
```
Verify Vercel deployment status reaches `READY` via Vercel MCP and run final live smoke check on `https://patentradar.app`.
