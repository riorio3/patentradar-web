# PatentRadar — Mission Spec Complete Revamp Design

**Date:** 2026-12-10  
**Repository:** `github.com/riorio3/patentradar-web` (`main`)  
**Production URL:** `https://patentradar.app`  
**Stack:** Next.js 16.1.6 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Zustand, TanStack Query, Vercel (`$0/mo`, zero external DB)

---

## 1. Intent & Why

PatentRadar indexes 615+ real, licensable NASA inventions (including NASA's free 3-year **Startup NASA** program), but the current site looks and feels like a dated, generic dark-navy "AI slop" starter template ported from a mobile app:

- Two of the four main nav items (`Problem Solver` and `Settings`) and the primary blue `Analyze with AI` CTA on every patent detail page fail with dead-end errors unless visitors paste their own paid Anthropic API key.
- The homepage hides all 615 patents behind a `241px` left sidebar and 16 abbreviated dark icon tiles (`Aero`, `Comms`, `Enviro`, `Instrum`, `Mfg`, `Mech`) above a huge empty void.
- Multiple functional, mobile, data-hygiene, and SEO bugs erode trust: raw HTML entities (`NASA&#39s`, `&#8212;`), detail pages dropping catalog photos (`MFS-TOPS-75`) in favor of a giant `380px` placeholder box, broken URL state on Discover, case-number search returning 0 results, 615 cards dumped into the DOM at once, zero mobile branding, translucent bottom-nav text bleed-through, and `/sitemap.xml` pointing to `patentradar.vercel.app`.

**Purpose of this revamp:** Give PatentRadar an unmistakable, high-craft visual identity (**Mission Spec** — inspired by the 1975 NASA Graphics Standards Manual), make 100% of the NASA patent discovery and licensing experience immediate and effortless without an API key, tuck optional BYOK Claude AI features cleanly out of the way, fix every audited bug, and ship straight to production on `https://patentradar.app`.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Unmistakable Mission Spec Identity:** Warm archival paper (`#F5F2EA`), crisp white technical plates (`#FFFFFF`), archival specimen mat (`#ECE7DC`), carbon ink (`#111315`), NASA Vermilion (`#E03E1A`), Blueprint Navy (`#1B3B63`), and Startup Emerald (`#14532D` on `#E5F3E9`), paired with `Space Grotesk`, `Inter`, and `IBM Plex Mono`.
2. **Instant Patent Discovery on `/`:** Replace the sidebar and 16-tile gate with a sticky top bar and an immediately browsable, SSR-hydrated 615-patent archive featuring Specimen Cards and a Compact Index Table toggle.
3. **Cohesive Real NASA Photography:** Frame mixed NASA lab shots, renders, and diagrams inside Specimen Mat plates on cards and an Exhibit Plate with click-to-zoom lightbox on detail pages. Always fall back from detail images to catalog `img1` before showing a compact Blueprint Spec Card for truly photo-less records.
4. **Rock-Solid Search, Filters, URL State & Pagination:** Search by keywords **or** exact NASA case numbers (`MFS-TOPS-75`), filter simultaneously by Category (full human-readable names + counts), NASA Center, and Sort (Relevance, Case ID, Highest TRL), sync all query state in URL search params, and paginate at 24 items/page.
5. **Option 3 BYOK Integration:** Remove `/settings` from primary navigation and replace it with a subtle header `AI Key · Optional` popover (preserving in-memory session-only API key security + Clear Local Data). Keep `/solve` and Patent Detail AI Business Analysis functional when a user connects a key, with honest upfront status and inline key entry rather than surprise red error walls.
6. **Complete Bug, Mobile, Accessibility & SEO Repair:** Fix HTML entity decoding, bullet cleanup, relative/space-encoded image URLs, double-encoded API slugs, real HTTP 404 on invalid patents, dynamic per-patent metadata/OG tags, `https://patentradar.app` sitemap indexing all 600+ patents, opaque mobile navigation with visible brand mark, and full-width mobile detail exhibits.

### Non-Goals
- No user accounts, login system, or server-side database.
- No server-funded/hosted Anthropic API key (strictly BYOK per Option 3).
- No scraping or hosting full USPTO claim PDFs (continue linking cleanly to Google Patents and NASA T2).

### Anti-Goals (Failure Modes to Avoid)
- Do **not** slip back into generic dark-navy gradients, neon blue buttons, sparkle-icon empty states, or heavy sidebar chrome.
- Do **not** persist the user's Claude API key into `localStorage` (must remain session-only in memory as in existing `src/lib/stores/patents.ts`, and UI copy must state this truthfully).
- Do **not** drop existing working capabilities (YouTube patent videos, related technologies links, 5-tab BusinessAnalysisModal, Problem Solver history, Saved bookmarks).
- Do **not** dump 615 cards into the DOM at once or leave `/sitemap.xml` pointing to `patentradar.vercel.app`.

---

## 3. Constraints

- **Hosting & Budget:** Must run on existing Vercel Next.js 16 project (`patentradar`) at `$0/mo` with zero required Vercel environment variables.
- **Upstream Source:** NASA Technology Transfer Portal (`https://technology.nasa.gov`) public browse/search/detail endpoints can be slow or occasionally fail on single category fetches; server caching must use `Promise.allSettled`, graceful fallback, and ISR/cache headers (`revalidate: 3600`).
- **Next.js Image Optimization:** All `technology.nasa.gov` and `img.youtube.com` images must use proper URL encoding (handling spaces like `LAR 18573_front.jpg`) and explicit responsive `sizes` so tiny thumbnails never request 4K (`w=3840`) payloads.
- **Browser Compatibility & Accessibility:** Full keyboard navigation, Escape-key modal close, semantic single `<h1>` per page, concise `aria-label`s on card/image links (never dumping 400-word descriptions into an `<a>` accessible name), and `prefers-reduced-motion` support.

---

## 4. Approaches Considered

1. **Approach 1 — Full In-Place Revamp + Cached Server-Side NASA Catalog (Picked by User):**
   - Revamp `riorio3/patentradar-web` directly with the Mission Spec UI and add a cached, normalized server-side NASA catalog module (`src/lib/server/nasa-catalog.ts`) backed by Next.js `unstable_cache` / `fetch` revalidation (`$0/mo`, no DB).
   - *Why chosen:* Fixes every audited visual, search (case-ID + combined filters), photo-fallback, pagination, HTML-entity, and 600-patent SEO/sitemap issue at the root without adding hosting cost or infrastructure.
2. **Approach 2 — UI-Only Reskin Over Existing `/api/nasa` Endpoints (Rejected):**
   - Lower backend touch, but upstream NASA search still misses exact case numbers (`MFS-TOPS-75`) and cannot combine search with category/center filters cleanly, while detail-photo fallback and full-catalog sitemap generation remain fragile.
3. **Approach 3 — External Database + Scheduled Sync Cron (Rejected):**
   - Adds Postgres/Supabase setup, secrets, and maintenance overhead that are unnecessary for a 615-record public catalog (~180 KB normalized).

---

## 5. Architecture & Technical Design

### 5.1 Unified Category Taxonomy & HTML Sanitizer (`src/lib/utils/categories.ts`, `src/lib/utils/text.ts`)
- **Single source of truth** for the 15 NASA categories + `all`, storing:
  - `key` (URL-safe slug: `aeronautics`, `materials`, `power`, `health`, etc.)
  - `label` (consistent full human-readable name used everywhere: `Aeronautics`, `Materials & Coatings`, `Power & Storage`, `Health & Biotech`, `Software & IT`, `Manufacturing`, `Optics`, `Sensors`, `Robotics`, `Propulsion`, `Mechanical & Fluid`, `Electronics`, `Communications`, `Environment`, `Instrumentation` — no cryptic `Aero`/`Instrum`/`Mfg` mismatches)
  - `apiSlug` (raw unencoded NASA path segment, e.g., `'materials and coatings'`, encoded **once** via `encodeURIComponent` when constructing upstream NASA URLs — eliminating `%2520` double encoding)
  - `aliases` (maps upstream NASA raw strings like `AEROSPACE`, `HEALTH MEDICINE AND BIOTECHNOLOGY`, `MATERIALS AND COATINGS` cleanly back to the canonical `key` & `label`).
- **General HTML Entity Decoder & Text Cleaner (`src/lib/utils/text.ts`):**
  - Strips HTML tags cleanly.
  - Decodes decimal numeric entities **with or without trailing semicolon** (`&#39`, `&#39;`, `&#039;`, `&#8212;`, `&#8217;`), hex entities (`&#x27;`), and named entities (`&amp;`, `&quot;`, `&apos;`, `&nbsp;`, `&mdash;`, `&ndash;`, `&rsquo;`, `&lsquo;`, `&ldquo;`, `&rdquo;`).
  - Cleans NASA list items by stripping redundant lead-in prose prefixes (e.g., `"This technology has several potential applications including:"` or `"Benefits include:"`) when concatenated into bullet 1.
  - Normalizes NASA image URLs: prepends `https://technology.nasa.gov` for relative paths and encodes whitespace (`encodeURI` on path segments without double-encoding `%20`).
  - Produces a clean plain-text `excerpt` (~180 chars) for cards so DOM & screen readers never receive 400-word unabridged text inside `<a>` links.

### 5.2 Cached Server-Side NASA Catalog & Detail Loader (`src/lib/server/nasa-catalog.ts`)
- **`getCatalog(): Promise<CatalogPayload>`** (cached via Next.js `unstable_cache` with `revalidate: 3600`, tag `'nasa-catalog'`):
  - Fetches all 15 NASA category browse endpoints in parallel via `Promise.allSettled`, deduplicating by `caseNumber` (fallback `_id`).
  - Normalizes every record into `CatalogPatent`: `id`, `caseNumber`, `title`, `excerpt`, `description`, `categoryKey`, `categoryLabel`, `center`, `centerLabel`, `isNasaCenter` (`true` for NASA centers, `false` for partner agencies like `FAA`), `trl`, `trlNumeric`, `patentNumber`, `imageURL`.
  - Computes global baseline totals (`totalPatents`, `centerCount`) plus normalized records cached for 1 hour.
  - Maps standard NASA center codes (`ARC`, `AFRC`/`DRC`, `GRC`, `GSFC`, `JPL`, `JSC`, `KSC`, `LARC`/`LaRC`, `MSFC`, `SSC`, `HQ`) to clean display labels, and marks `FAA` explicitly as `FAA (Partner Agency)` (`isNasaCenter: false`).
- **`queryCatalog(params)` (pure server/shared filter function):**
  - Inputs: `q`, `category`, `center`, `sort` (`relevance` | `case` | `trl` | `title`), `page` (1-indexed), `pageSize` (default `24`).
  - Search `q` matches across `caseNumber` (exact match boosts score highest so `MFS-TOPS-75` always ranks #1!), `patentNumber`, `title`, `categoryLabel`, `center`/`centerLabel`, and `description`.
  - Applies `category` and `center` filters simultaneously with `q` (searching never wipes out category/center filters!).
  - **Cross-faceted live counts (Agent Call):** Computes `categoryCounts` scoped to active `q` + `center` (ignoring `category`) and `centers` counts scoped to active `q` + `category` (ignoring `center`), so users never click a non-zero filter pill expecting matches only to hit 0 results. When no query/filter is active, these equal the global catalog totals. Category pills remain in a fixed, non-jumping order with `0`-count pills subtly dimmed.
  - **Startup NASA badge accuracy (Agent Call):** Specimen Cards display the `STARTUP NASA` pill and the Patent Dossier Rail shows `Startup NASA · FREE up to 3 yrs` only on NASA-center records (`isNasaCenter === true`). Partner-agency records (e.g., `FAA`) omit the Startup NASA pill and label licensing truthfully as `Partner Agency (FAA) — See Portal`.
  - Returns `{ items, total, catalogTotal, page, pageSize, totalPages, categoryCounts, centers }`.
- **`getEnrichedPatentDetail(caseNumber: string): Promise<EnrichedPatentDetail | null>`**:
  - Fetches NASA detail page (`https://technology.nasa.gov/patent/${encodeURIComponent(caseNumber)}`, `revalidate: 3600`) AND looks up `caseNumber` (case-insensitive) in `getCatalog()` in parallel.
  - Parses detail HTML with the improved parser (matching both absolute `https://technology.nasa.gov/t2media/...` and relative `/t2media/...` images across `tops` and `faa_tops`, decoding all entities, cleaning bullets, extracting YouTube videos, US patent numbers, and related case numbers).
  - **Merges catalog metadata:** restores `categoryKey`, `categoryLabel`, `center`, `centerLabel`, `trl`, merges `patentNumbers` (deduplicated), and **appends/falls back to catalog `imageURL` when detail `images` is empty** (directly fixing `MFS-TOPS-75`).
  - If NASA detail returns non-200 **and** the case number is absent from the catalog, returns `null` so `/patent/[caseNumber]` invokes Next.js `notFound()` (real HTTP 404).
- **`/api/nasa/route.ts`:**
  - Adds `action=catalog` supporting `q`, `category`, `center`, `sort`, `page`, `pageSize` backed by `queryCatalog` (used by client filters and Problem Solver).
  - Keeps `action=detail` backed by `getEnrichedPatentDetail` (returns `404` cleanly when null; TanStack Query configured with `retry: false` on 404s so invalid IDs never fire 4 duplicate requests).
  - Retains backwards-compatible `action=browse` and `action=search` backed by the normalized catalog/upstream so nothing breaks.

### 5.3 Routes, Layout & Component Structure

- **Global Shell (`src/app/layout.tsx`, `src/components/site-header.tsx`, `src/components/site-footer.tsx`):**
  - Loads Google Fonts via `next/font/google`: `Space_Grotesk`, `Inter`, `IBM_Plex_Mono`.
  - Sets `metadataBase: new URL('https://patentradar.app')`, `themeColor: '#F5F2EA'`, canonical URLs, and OpenGraph/Twitter defaults using a generated/static OG image.
  - **Sticky Top Header (`64px` desktop, `56px` mobile):**
    - Left: Custom geometric orbital-reticle SVG inside NASA Vermilion badge + `PATENTRADAR` wordmark + `NASA T2 · 615 PATENTS` divider tag (brand visible on **both** desktop and mobile).
    - Desktop Nav: `Catalog` (`/`), `Saved` (`/saved` with live client-hydrated mono count pill), `Problem Solver` (`/solve`), and right-aligned **`AI Key · Optional`** popover button (turns emerald `● AI Key · Active` when a session key is entered).
    - Mobile (`< md`): Top bar shows `PATENTRADAR` + `⚷ Key` button; bottom bar is a **100% opaque** `#F5F2EA` 3-tab bar (`Catalog`, `Saved`, `Solver`) with `2px solid #111315` top border and safe-area padding — zero transparency bleed-through.
  - **BYOK Popover (`src/components/api-key-popover.tsx`):**
    - Replaces `/settings` in main nav. Explains upfront that all 615 patents work without a key; accepts `sk-ant-...` key into in-memory Zustand state (explicitly stating *"Stored in browser memory for this session only — cleared on refresh for security"*), links to `console.anthropic.com`, displays masked active key with show/hide/remove, and includes `Clear Saved & History`.
  - **Global Footer (`src/components/site-footer.tsx`):**
    - NASA T2 attribution (`technology.nasa.gov`), independent non-affiliation notice, `Startup NASA Program ↗`, `Privacy Policy` modal trigger, and `API Key Settings` trigger.

- **Discover Catalog (`/` — Server Component + `src/components/catalog-client.tsx`):**
  - Server Component reads URL `searchParams` (`q`, `category`, `center`, `sort`, `page`, `view`), runs `queryCatalog()`, and renders initial SSR HTML immediately — zero blank landing void and zero initial loading flash.
  - Masthead: `NASA's open patent archive, ready to license.` + 3 live stat callouts (`615` Licensable Patents, `10+` NASA Centers, `$0 / 3 YR` Startup NASA Tier).
  - Search & Filter Bar: Search input with instant `×` clear button + `Search` submit (supports keywords & exact case IDs), NASA Center `<select>`, Sort `<select>`, and **wrapped** full-label Category pills with exact live counts (nothing clipped offscreen on desktop; active pill auto-scrolls into view on mobile).
  - URL sync: Every search/filter/sort/page/view change updates URL query params via `router.replace` so browser Back, refresh, and link sharing work seamlessly.
  - View Switcher: **Specimen Cards** (3-col desktop, 2-col tablet, 1-col mobile — Specimen Mat framed photo, corner `FIG · <CENTER>` tag, optional `TRL` badge, inline `☆ SAVE` / `★ SAVED` button, clean excerpt, US patent # + `STARTUP NASA` pill) **or** **Compact Index Table** (58px thumbnail, Case ID, Title, Category, Center, TRL, Save).
  - Pagination Bar: 24 patents/page with Previous/Next and page buttons.
  - Empty state includes one-click `Reset All Filters` button.

- **Patent Detail (`/patent/[caseNumber]` — Server Component + `src/components/patent-detail-client.tsx`):**
  - Server Component calls `getEnrichedPatentDetail(caseNumber)`; if `null`, invokes `notFound()` (real HTTP 404 with Mission Spec `Back to Catalog` CTA).
  - `generateMetadata` outputs `<title>{patent.title} ({patent.caseNumber}) | PatentRadar</title>`, clean description, canonical URL, and `openGraph.images` using the patent's photo when available.
  - **Two-column desktop layout (`1.48fr / 0.82fr`), single-column stacked on mobile:**
    - Breadcrumb: `← Back to Catalog / {Category} / {CaseNumber}` (preserves return query string when coming from filtered catalog).
    - Main column: Kicker (`{CENTER} · TRL {N} · US PATENT {NUM}`), `<h1>` title, framed **Exhibit Plate** with responsive `next/image` (`sizes="(max-width: 920px) 100vw, 760px"`) and click-to-zoom **Lightbox** (with loading indicator, Escape/backdrop close, and multi-image gallery thumbnails if `images.length > 1`), optional YouTube video embeds, or compact **Blueprint Spec Card** when truly photo-less (never a 380px empty rectangle). Followed by `01 / Technical Overview`, `02 / Key Advantages`, `03 / Commercial Applications`, and `04 / Related NASA Technologies` (when present).
    - Sticky Right **Patent Dossier Rail**: Case ID, NASA Center, Category, Readiness (`TRL`), US Patent link(s) truthfully labeled `Google Patents ↗`, Startup NASA status, primary NASA Vermilion `Start Licensing Application ↗` (`https://technology.nasa.gov/license`), `Save` + `Copy Link` buttons, compact `View on NASA T2 Portal ↗`, non-clickable informational **NASA Licensing Options** strip (`Startup NASA FREE 3 YRS`, `Evaluation License`, `Commercial License`), and Option 3's quiet dashed-border **`⚷ Optional: Run AI Commercial Brief (BYOK)`** button (clicking without a key opens an inline quick-key input right there instead of sending users to `/settings`; clicking with a key calls `/api/anthropic` and opens the restyled Mission Spec **BusinessAnalysisModal**).

- **Saved Patents (`/saved`):**
  - Same Mission Spec container & header alignment as Catalog, displaying bookmarked patents in Specimen Cards with quick remove, **Export CSV** download (case number, title, category, center, US patent, NASA URL), Clear Shortlist, and a crisp empty state CTA back to Catalog.

- **Problem Solver (`/solve`):**
  - Mission Spec layout with upfront honest **BYOK Status Banner** (amber with inline key input when disconnected; emerald when active — zero dead-end red error wall on first click).
  - Preserves rotating example prompts, submitted prompt display, Problem History drawer/toggle, and AI matching against the improved catalog search — rendering matched patents with Specimen thumbnails, match score badges, explanations, and application ideas.

- **Legacy `/settings` Route:**
  - Kept as a clean Mission Spec fallback page (not shown in primary nav) containing the same session API key controls, Clear App Data, NASA links, and Privacy Policy so any old bookmarks or links never 404.

- **SEO & Metadata Files:**
  - `src/app/sitemap.ts`: Dynamic async sitemap using `https://patentradar.app` including `/`, `/solve`, `/saved`, and all 600+ `/patent/[caseNumber]` routes from `getCatalog()`.
  - `src/app/robots.ts`: Points to `https://patentradar.app/sitemap.xml`, disallows `/api/`.
  - `src/app/manifest.ts`: Native Next.js Web App Manifest (eliminating the `/manifest.json` 404).
  - `src/app/opengraph-image.tsx` + `src/app/apple-icon.tsx`: Crisp Mission Spec generated OG card (`1200×630`) and Apple Touch Icon (`180×180`).
  - `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`: Restyled in Mission Spec with clear `Back to Catalog` / `Retry` actions.

---

## 6. Calls Made vs. Left to the Builder

### Locked by User
- Visual direction: **Mission Spec** (1975 NASA Graphics Manual — warm archival paper `#F5F2EA`, carbon rules, NASA Vermilion `#E03E1A`, `Space Grotesk` + `Inter` + `IBM Plex Mono`).
- Photography: Real NASA T2 photos prominently framed across Catalog (Specimen Mat) and Patent Detail (Exhibit Plate + zoom lightbox), with catalog-photo fallback + compact Blueprint Spec Card when photo-less.
- BYOK AI scope: **Option 3** (tucked into optional header key popover + upfront inline key setup on `/solve` and detail rail; `/settings` removed from primary nav).
- Implementation approach: **Approach 1** (full in-place revamp of `riorio3/patentradar-web` + cached server-side NASA catalog layer) and deploy to production.

### Agent Calls Settled During Review (Check / Override Anytime)
- **Session-only API key security preserved:** The existing repo intentionally excludes `apiKey` from `localStorage` (`partialize` in `src/lib/stores/patents.ts`). We preserve this and label it honestly in the BYOK popover ("Stored in browser memory for this session only — cleared on refresh for security").
- **Startup NASA badge scoped to NASA centers only:** Since NASA's feed includes a handful of partner-agency records (e.g., `FAA`), the `STARTUP NASA` badge appears only on NASA-center records (`isNasaCenter: true`); partner records display an honest `Partner Agency (FAA)` label instead.
- **Cross-faceted live filter counts:** Category pill counts dynamically reflect active search + center filters (and center dropdown counts reflect active search + category filters), keeping all pills in a stable order with `0`-count pills dimmed.
- **Legacy `/settings` fallback retained:** Removed from primary nav (replaced by the header `AI Key · Optional` popover), while keeping `/settings` styled in Mission Spec so old bookmarks/links don't 404.

### Left to the Builder
- Exact CSS utility classes / Tailwind v4 `@theme` token naming and component file decomposition under `src/components/`.
- Exact search scoring weights inside `queryCatalog` (so long as exact `caseNumber` match ranks #1, followed by title, category/center, and description matches).
- Unit test setup (e.g., Vitest or Node test runner) for pure utilities (`text.ts`, `html-parser.ts`, `categories.ts`, `queryCatalog`).
- Exact git commit granularity and Vercel production verification checks before reporting completion.
