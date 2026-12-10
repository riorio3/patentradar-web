'use client';

import { useState, lazy, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { EnrichedPatentDetail, Patent, BusinessAnalysis } from '@/types';
import { analyzePatent } from '@/lib/api/anthropic';
import { usePatentStore } from '@/lib/stores/patents';
import { useIsHydrated } from '@/lib/hooks/use-hydrated';
import { clampIndex } from '@/lib/utils/text';
import { ImageLightbox } from '@/components/image-lightbox';
import { KeyIcon, ShareIcon, HourglassIcon } from '@/components/icons';

const BusinessAnalysisModal = lazy(() =>
  import('@/components/business-analysis/modal').then((m) => ({
    default: m.BusinessAnalysisModal,
  }))
);

interface PatentDetailClientProps {
  detail: EnrichedPatentDetail;
  returnQuery?: string;
}

function YouTubeCard({ url, title }: { url: string; title: string }) {
  const videoId = url.match(/[?&]v=([^&]+)/)?.[1] ?? '';
  if (!videoId) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="block bg-[var(--mat)] border-[1.5px] border-[var(--ink)] p-2.5 group"
    >
      <div className="relative aspect-video bg-[#181B20] overflow-hidden border border-[#111315]/20">
        <Image
          src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
          alt={`NASA demonstration video for ${title}`}
          fill
          sizes="(max-width: 920px) 100vw, 760px"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/35 group-hover:bg-black/45 transition-colors flex items-center justify-center">
          <span className="w-14 h-14 bg-[var(--red)] text-white flex items-center justify-center text-xl shadow-lg">
            ▶
          </span>
        </div>
      </div>
      <div className="pt-2 flex items-center justify-between font-mono text-[10.5px] text-[var(--muted)]">
        <span>NASA DEMONSTRATION VIDEO</span>
        <span className="text-[var(--ink)] font-semibold">WATCH ON YOUTUBE ↗</span>
      </div>
    </a>
  );
}

export function PatentDetailClient({ detail, returnQuery }: PatentDetailClientProps) {
  const store = usePatentStore();
  const mounted = useIsHydrated();

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  // Optional BYOK AI state
  const [showKeyInline, setShowKeyInline] = useState(false);
  const [inlineKeyInput, setInlineKeyInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<BusinessAnalysis | null>(null);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);

  const visibleImages = detail.images.filter((url) => !failedImages[url]);
  const safeImageIdx = clampIndex(activeImageIdx, visibleImages.length);
  const primaryImage = visibleImages[safeImageIdx];
  const originDisplay = detail.centerLabel
    .toLowerCase()
    .startsWith(detail.center.toLowerCase())
    ? detail.centerLabel
    : `${detail.centerLabel} (${detail.center})`;
  const photoOrgLabel = detail.isNasaCenter ? 'NASA' : detail.center;

  const backHref = returnQuery ? `/?${returnQuery}` : '/';
  const categoryFilterHref =
    detail.categoryKey && detail.categoryKey !== 'general'
      ? `/?category=${encodeURIComponent(detail.categoryKey)}`
      : '/';

  const patentForStore: Patent = {
    id: detail.id,
    caseNumber: detail.caseNumber,
    title: detail.title,
    description: detail.fullDescription,
    excerpt: detail.excerpt,
    category: detail.categoryLabel,
    categoryKey: detail.categoryKey,
    center: detail.center,
    centerLabel: detail.centerLabel,
    isNasaCenter: detail.isNasaCenter,
    trl: detail.trl,
    patentNumber: detail.patentNumbers[0],
    imageURL: visibleImages[0],
  };

  const isSaved =
    mounted && store.savedPatents.some((p) => p.caseNumber === detail.caseNumber);
  const hasKey = mounted && Boolean(store.apiKey);

  const toggleSave = () => {
    if (isSaved) store.removePatent(patentForStore);
    else store.savePatent(patentForStore);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const runAnalysisWithKey = async (keyToUse: string) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const result = await analyzePatent(patentForStore, keyToUse);
      setAnalysis(result);
      store.addAnalysisEntry(patentForStore, result);
      setShowAnalysisModal(true);
      setShowKeyInline(false);
    } catch (e) {
      setAnalysisError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeClick = () => {
    if (analysis) {
      setShowAnalysisModal(true);
      return;
    }
    if (!store.apiKey) {
      setShowKeyInline((v) => !v);
      setAnalysisError(null);
      return;
    }
    void runAnalysisWithKey(store.apiKey);
  };

  const handleInlineKeySubmit = () => {
    const trimmed = inlineKeyInput.trim();
    if (!trimmed.startsWith('sk-ant-')) {
      setAnalysisError('Anthropic API keys start with sk-ant-');
      return;
    }
    store.setApiKey(trimmed);
    setInlineKeyInput('');
    void runAnalysisWithKey(trimmed);
  };

  const paragraphs = detail.fullDescription
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-7">
      {/* Breadcrumb Bar */}
      <nav
        aria-label="Breadcrumb"
        className="py-4 border-b border-[var(--rule)] flex flex-wrap items-center gap-2 font-mono text-[11.5px] text-[var(--muted)]"
      >
        <Link
          href={backHref}
          className="text-[var(--ink)] font-semibold hover:text-[var(--red)] transition-colors"
        >
          ← Back to Catalog
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={categoryFilterHref} className="hover:text-[var(--ink)] transition-colors">
          {detail.categoryLabel}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--red)] font-semibold">{detail.caseNumber}</span>
      </nav>

      {/* Two-Column Technical Dossier */}
      <div className="py-7 pb-16 grid grid-cols-1 lg:grid-cols-[1.48fr_0.82fr] gap-8 lg:gap-10 items-start">
        {/* Main Reading Column */}
        <article className="min-w-0">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-2">
            {originDisplay.toUpperCase()}
            {detail.trl ? ` · ${detail.trl}` : ''}
            {detail.patentNumbers[0] ? ` · US PATENT ${detail.patentNumbers[0]}` : ''}
          </p>

          <h1 className="font-[family-name:var(--font-display)] text-[28px] sm:text-[36px] lg:text-[40px] font-bold leading-[1.08] tracking-[-0.03em] text-[var(--ink)] mb-5 break-words">
            {detail.title}
          </h1>

          {/* Framed Exhibit Plate (or Compact Blueprint Spec Card if truly photo-less) */}
          {primaryImage ? (
            <div className="mb-7 space-y-2.5">
              <figure className="bg-[var(--mat)] border-[1.5px] border-[var(--ink)] p-2.5 sm:p-3">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`Expand full-resolution specimen photograph for ${detail.title}`}
                  className="block w-full text-left group cursor-zoom-in"
                >
                  <div className="relative aspect-[16/10] sm:aspect-[16/9] overflow-hidden border border-[#111315]/20 bg-[#181B20]">
                    <Image
                      src={primaryImage}
                      alt={`${detail.title} — NASA specimen photograph`}
                      fill
                      sizes="(max-width: 1024px) 100vw, 760px"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                      priority
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [primaryImage]: true }))
                      }
                    />
                  </div>
                </button>
                <figcaption className="pt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-[var(--muted)]">
                  <span>
                    {photoOrgLabel} SPECIMEN PHOTOGRAPH · {detail.caseNumber} ({detail.center})
                  </span>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="text-[var(--ink)] font-semibold hover:text-[var(--red)]"
                  >
                    EXPAND FULL RESOLUTION ⤢
                  </button>
                </figcaption>
              </figure>

              {/* Multi-image gallery selector when NASA provides >1 photo */}
              {visibleImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {visibleImages.map((imgUrl, idx) => (
                    <button
                      key={imgUrl}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`Show specimen photograph ${idx + 1}`}
                      className={`relative w-24 h-16 shrink-0 border-2 overflow-hidden bg-[#181B20] ${
                        idx === safeImageIdx
                          ? 'border-[var(--red)]'
                          : 'border-[var(--rule)] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <Image
                        src={imgUrl}
                        alt=""
                        fill
                        sizes="96px"
                        className="object-cover"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : detail.videos.length === 0 ? (
            <div className="mb-7 blueprint-grid border-[1.5px] border-[var(--ink)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[var(--navy)] mb-1">
                  Technical Record · No NASA Specimen Photo Published
                </p>
                <p className="text-sm text-[var(--muted)] leading-relaxed max-w-xl">
                  NASA Technology Transfer did not attach a photograph to this record. Full patent drawings and claim figures are available via Google Patents and the NASA T2 portal.
                </p>
              </div>
              <span className="font-mono text-[10.5px] font-semibold bg-[var(--mat)] border border-[var(--rule)] px-2.5 py-1 text-[var(--ink)] shrink-0 self-start sm:self-center">
                {detail.caseNumber}
              </span>
            </div>
          ) : null}

          {/* NASA YouTube Videos (when present) */}
          {detail.videos.length > 0 && (
            <div className="mb-7 space-y-3">
              {detail.videos.map((vUrl) => (
                <YouTubeCard key={vUrl} url={vUrl} title={detail.title} />
              ))}
            </div>
          )}

          {/* 01 / Technical Overview */}
          <section className="mb-7">
            <h2 className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)] border-b-[1.5px] border-[var(--ink)] pb-1.5 mb-3.5">
              01 / Technical Overview
            </h2>
            {paragraphs.length > 0 ? (
              <div className="space-y-3.5 text-[15.5px] leading-[1.72] text-[var(--ink-soft)]">
                {paragraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">
                No technical overview provided on the NASA portal.
              </p>
            )}
          </section>

          {/* 02 / Key Advantages */}
          {detail.benefits.length > 0 && (
            <section className="mb-7">
              <h2 className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)] border-b-[1.5px] border-[var(--ink)] pb-1.5 mb-3.5">
                02 / Key Advantages
              </h2>
              <ul className="space-y-2.5 text-[15px] leading-[1.6] text-[var(--ink-soft)]">
                {detail.benefits.map((item, i) => (
                  <li key={i} className="pl-5 relative">
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-[9px] w-2 h-2 bg-[var(--red)]"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 03 / Commercial Applications */}
          {detail.applications.length > 0 && (
            <section className="mb-7">
              <h2 className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)] border-b-[1.5px] border-[var(--ink)] pb-1.5 mb-3.5">
                03 / Commercial Applications
              </h2>
              <ul className="space-y-2.5 text-[15px] leading-[1.6] text-[var(--ink-soft)]">
                {detail.applications.map((item, i) => (
                  <li key={i} className="pl-5 relative">
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-[9px] w-2 h-2 bg-[var(--navy)]"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 04 / Related NASA Technologies */}
          {detail.relatedTechnologies.length > 0 && (
            <section className="mb-4">
              <h2 className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)] border-b-[1.5px] border-[var(--ink)] pb-1.5 mb-3.5">
                04 / Related NASA Technologies
              </h2>
              <div className="flex flex-wrap gap-2">
                {detail.relatedTechnologies.map((relId) => (
                  <Link
                    key={relId}
                    href={`/patent/${encodeURIComponent(relId)}`}
                    className="border border-[var(--rule)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs text-[var(--navy)] hover:border-[var(--ink)] hover:text-[var(--red)] transition-colors"
                  >
                    {relId} →
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Sticky Right Patent Dossier Rail */}
        <aside className="min-w-0 lg:sticky lg:top-20 space-y-4">
          <div className="bg-[var(--surface)] border-[1.5px] border-[var(--ink)] p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-2">
              Patent Dossier
            </p>

            <dl className="divide-y divide-[#EAE5D9] text-xs">
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="font-mono text-[10.5px] uppercase text-[var(--muted)]">Case ID</dt>
                <dd className="font-mono font-semibold text-[var(--ink)] text-right">
                  {detail.caseNumber}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="font-mono text-[10.5px] uppercase text-[var(--muted)]">Origin</dt>
                <dd className="font-mono font-semibold text-[var(--ink)] text-right">
                  {originDisplay}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="font-mono text-[10.5px] uppercase text-[var(--muted)]">Category</dt>
                <dd className="font-mono font-semibold text-[var(--ink)] text-right">
                  {detail.categoryLabel}
                </dd>
              </div>
              {detail.trl && (
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="font-mono text-[10.5px] uppercase text-[var(--muted)]">
                    Readiness
                  </dt>
                  <dd className="font-mono font-semibold text-[var(--ink)] text-right">
                    {detail.trl}
                  </dd>
                </div>
              )}
              {detail.patentNumbers.length > 0 && (
                <div className="py-2 flex items-start justify-between gap-3">
                  <dt className="font-mono text-[10.5px] uppercase text-[var(--muted)] pt-0.5">
                    US Patent{detail.patentNumbers.length > 1 ? 's' : ''}
                  </dt>
                  <dd className="flex flex-col items-end gap-1">
                    {detail.patentNumbers.map((num) => (
                      <a
                        key={num}
                        href={`https://patents.google.com/patent/US${encodeURIComponent(num)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono font-semibold text-[var(--navy)] underline hover:text-[var(--red)] whitespace-nowrap"
                      >
                        US {num} ↗
                      </a>
                    ))}
                    <span className="font-mono text-[9.5px] text-[var(--muted)]">
                      via Google Patents
                    </span>
                  </dd>
                </div>
              )}
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="font-mono text-[10.5px] uppercase text-[var(--muted)]">
                  Startup NASA
                </dt>
                <dd
                  className={`font-mono font-semibold text-right ${
                    detail.isNasaCenter ? 'text-[var(--green-ink)]' : 'text-[var(--muted)]'
                  }`}
                >
                  {detail.isNasaCenter
                    ? 'FREE · Up to 3 Yrs'
                    : `Partner Agency (${detail.center}) — See Portal`}
                </dd>
              </div>
            </dl>

            <a
              href="https://technology.nasa.gov/license"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 block w-full text-center bg-[var(--red)] hover:bg-[var(--red-hover)] text-white py-3 px-4 font-mono text-xs font-semibold uppercase tracking-[0.06em] transition-colors"
            >
              Start Licensing Application ↗
            </a>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={toggleSave}
                className={`py-2 px-3 border-[1.5px] font-mono text-[11px] font-semibold uppercase tracking-[0.04em] transition-colors ${
                  isSaved
                    ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                    : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--ink)] hover:bg-[var(--mat)]'
                }`}
              >
                {isSaved ? '★ Saved' : '☆ Save'}
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="py-2 px-3 border-[1.5px] border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--mat)] font-mono text-[11px] font-semibold uppercase tracking-[0.04em] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <ShareIcon size={12} />
                <span>{copied ? 'Copied' : 'Share'}</span>
              </button>
            </div>

            <a
              href={`https://technology.nasa.gov/patent/${encodeURIComponent(detail.caseNumber)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 block w-full text-center py-2 px-3 border border-[var(--rule)] bg-[var(--paper)] hover:border-[var(--ink)] font-mono text-[11px] text-[var(--ink)] transition-colors"
            >
              View Official NASA T2 Record ↗
            </a>

            {/* Option 3: Quiet, tucked-away optional BYOK AI Brief trigger */}
            <div className="mt-3 pt-3 border-t border-[var(--rule)]">
              <button
                type="button"
                onClick={handleAnalyzeClick}
                disabled={isAnalyzing}
                className="w-full py-2.5 px-3 border border-dashed border-[var(--ink)] bg-[var(--paper)] hover:bg-[var(--mat)] text-[var(--ink)] font-mono text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {isAnalyzing ? (
                  <>
                    <span className="animate-spin">
                      <HourglassIcon size={13} />
                    </span>
                    <span>Generating AI Brief…</span>
                  </>
                ) : analysis ? (
                  <span>View Generated AI Brief →</span>
                ) : hasKey ? (
                  <span>✦ Run AI Commercial Brief</span>
                ) : (
                  <>
                    <KeyIcon size={13} />
                    <span>Optional: AI Commercial Brief (BYOK)</span>
                  </>
                )}
              </button>

              {showKeyInline && !hasKey && (
                <div className="mt-2.5 p-3 bg-[var(--paper)] border border-[var(--rule)] space-y-2">
                  <p className="text-xs text-[var(--muted)] leading-relaxed">
                    Paste your Anthropic API key to generate business ideas, competitors, roadmap, and cost ranges. Held in browser memory for this session only.
                  </p>
                  <input
                    type="password"
                    value={inlineKeyInput}
                    onChange={(e) => {
                      setInlineKeyInput(e.target.value);
                      if (analysisError) setAnalysisError(null);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && handleInlineKeySubmit()}
                    placeholder="sk-ant-api03-..."
                    autoComplete="off"
                    className="w-full border border-[var(--ink)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleInlineKeySubmit}
                      disabled={!inlineKeyInput.trim() || isAnalyzing}
                      className="flex-1 bg-[var(--ink)] text-white py-1.5 px-2.5 font-mono text-[10.5px] font-semibold uppercase disabled:opacity-40"
                    >
                      Connect &amp; Analyze
                    </button>
                    <a
                      href="https://console.anthropic.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[10.5px] text-[var(--navy)] underline shrink-0"
                    >
                      Get Key ↗
                    </a>
                  </div>
                </div>
              )}

              {analysisError && (
                <p className="mt-2 font-mono text-[11px] text-[var(--red)]">{analysisError}</p>
              )}
            </div>
          </div>

          {/* Non-clickable Informational NASA Licensing Paths Strip */}
          <div className="bg-[var(--mat)] border border-[var(--rule)] p-4">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)] mb-2">
              NASA Licensing Pathways
            </p>
            <div className="divide-y divide-[var(--rule)] text-xs">
              <div className="py-2">
                <div className="flex items-center justify-between gap-2 font-[family-name:var(--font-display)] font-bold text-[13px] text-[var(--ink)]">
                  <span>Startup NASA</span>
                  {detail.isNasaCenter && (
                    <span className="font-mono text-[9.5px] bg-[var(--green-bg)] text-[var(--green-ink)] px-1.5 py-0.5">
                      FREE 3 YRS
                    </span>
                  )}
                </div>
                <p className="text-[var(--muted)] mt-0.5 leading-snug">
                  Zero upfront fees for qualifying US startups commercializing NASA-owned IP.
                </p>
              </div>
              <div className="py-2">
                <div className="font-[family-name:var(--font-display)] font-bold text-[13px] text-[var(--ink)]">
                  Evaluation License
                </div>
                <p className="text-[var(--muted)] mt-0.5 leading-snug">
                  12-month testing and prototyping window prior to commercial production.
                </p>
              </div>
              <div className="pt-2">
                <div className="font-[family-name:var(--font-display)] font-bold text-[13px] text-[var(--ink)]">
                  Commercial License
                </div>
                <p className="text-[var(--muted)] mt-0.5 leading-snug">
                  Non-exclusive or exclusive rights for full manufacturing and distribution.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Full-Resolution Image Lightbox */}
      {lightboxOpen && visibleImages.length > 0 && (
        <ImageLightbox
          images={visibleImages}
          activeIndex={safeImageIdx}
          title={detail.title}
          caseNumber={detail.caseNumber}
          onClose={() => setLightboxOpen(false)}
          onSelectIndex={setActiveImageIdx}
        />
      )}

      {/* Optional BYOK Business Analysis Modal */}
      {showAnalysisModal && analysis && (
        <Suspense fallback={null}>
          <BusinessAnalysisModal
            analysis={analysis}
            patent={patentForStore}
            onClose={() => setShowAnalysisModal(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
