'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Patent } from '@/types';
import { usePatentStore } from '@/lib/stores/patents';
import { useIsHydrated } from '@/lib/hooks/use-hydrated';
import { resolveCategory, resolveCenter } from '@/lib/utils/categories';
import { makeExcerpt, normalizeNasaImageUrl } from '@/lib/utils/text';

interface PatentCardProps {
  patent: Patent;
  returnQuery?: string;
  onRemove?: (patent: Patent) => void;
}

export function PatentCard({ patent, returnQuery, onRemove }: PatentCardProps) {
  const savedPatents = usePatentStore((s) => s.savedPatents);
  const savePatent = usePatentStore((s) => s.savePatent);
  const removePatent = usePatentStore((s) => s.removePatent);
  const mounted = useIsHydrated();
  const [imgError, setImgError] = useState(false);

  const isSaved = mounted && savedPatents.some((p) => p.caseNumber === patent.caseNumber);
  const centerInfo = patent.centerLabel
    ? {
        code: patent.center || 'NASA',
        label: patent.centerLabel,
        isNasaCenter: patent.isNasaCenter ?? true,
      }
    : resolveCenter(patent.center);
  const categoryLabel =
    ('categoryLabel' in patent && typeof patent.categoryLabel === 'string' && patent.categoryLabel) ||
    resolveCategory(patent.category).label;
  const excerpt = patent.excerpt || makeExcerpt(patent.description || patent.title, 165);
  const safeImageUrl = normalizeNasaImageUrl(patent.imageURL);

  const encodedCase = encodeURIComponent(patent.caseNumber);
  const href = returnQuery
    ? `/patent/${encodedCase}?from=${encodeURIComponent(returnQuery)}`
    : `/patent/${encodedCase}`;

  const handleToggleSave = () => {
    if (onRemove) {
      onRemove(patent);
      return;
    }
    if (isSaved) {
      removePatent(patent);
    } else {
      savePatent(patent);
    }
  };

  return (
    <article className="bg-[var(--surface)] border border-[var(--rule)] flex flex-col transition-all duration-150 hover:border-[var(--ink)] hover:-translate-y-0.5 hover:shadow-[5px_5px_0_rgba(17,19,21,0.06)]">
      {/* Top mono strip */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-[var(--rule)] font-mono text-[11px]">
        <span className="text-[var(--red)] font-semibold truncate">{patent.caseNumber}</span>
        <div className="flex items-center gap-2 shrink-0 text-[var(--muted)]">
          <span>{centerInfo.code}</span>
          <button
            type="button"
            onClick={handleToggleSave}
            aria-pressed={isSaved}
            aria-label={onRemove ? `Remove ${patent.caseNumber} from saved` : isSaved ? `Remove ${patent.caseNumber} from saved` : `Save ${patent.caseNumber}`}
            className={`px-1.5 py-0.5 border text-[10px] font-semibold uppercase tracking-[0.04em] transition-colors ${
              onRemove
                ? 'border-[var(--rule)] text-[var(--muted)] hover:border-[var(--red)] hover:text-[var(--red)]'
                : isSaved
                  ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                  : 'border-transparent text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
            }`}
          >
            {onRemove ? '✕ Remove' : isSaved ? '★ Saved' : '☆ Save'}
          </button>
        </div>
      </div>

      {/* Specimen Mat Photo Frame */}
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className="block p-2.5 bg-[var(--mat)] border-b border-[var(--rule)] group"
      >
        <div className="relative aspect-[16/10] overflow-hidden border border-[#111315]/15 bg-[#1B1E23]">
          {safeImageUrl && !imgError ? (
            <Image
              src={safeImageUrl}
              alt={patent.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              loading="lazy"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full blueprint-grid flex flex-col justify-between p-3 text-left">
              <div className="flex items-center justify-between font-mono text-[9.5px] text-[var(--navy)]">
                <span>NASA T2 RECORD</span>
                <span>{centerInfo.code}</span>
              </div>
              <div>
                <p className="font-mono text-[10px] font-semibold text-[var(--red)]">
                  {patent.caseNumber}
                </p>
                <p className="font-mono text-[10px] text-[var(--muted)] mt-0.5">
                  No specimen photo published
                </p>
              </div>
            </div>
          )}

          {safeImageUrl && !imgError && (
            <span className="absolute bottom-0 left-0 bg-[#F5F2EA]/95 border-t border-r border-[#111315]/15 px-2 py-0.5 font-mono text-[9.5px] font-medium text-[var(--ink)]">
              FIG · {centerInfo.code}
            </span>
          )}
          {patent.trl && (
            <span className="absolute top-1.5 right-1.5 bg-[#111315]/85 text-[#F5F2EA] px-1.5 py-0.5 font-mono text-[9.5px]">
              {patent.trl}
            </span>
          )}
        </div>
      </Link>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--navy)] mb-1.5">
          {categoryLabel}
        </p>
        <h3 className="font-[family-name:var(--font-display)] text-[17.5px] font-bold leading-[1.2] tracking-[-0.02em] text-[var(--ink)] mb-2">
          <Link href={href} className="hover:text-[var(--red)] transition-colors">
            {patent.title}
          </Link>
        </h3>
        <p className="text-[13px] leading-[1.52] text-[var(--muted)] line-clamp-3 mb-4 flex-1">
          {excerpt}
        </p>

        {/* Footer strip */}
        <div className="pt-2.5 border-t border-[#ECE8DE] flex items-center justify-between gap-2 font-mono text-[10.5px] text-[var(--muted)]">
          <span className="truncate">
            {patent.patentNumber ? `US ${patent.patentNumber}` : 'NASA T2 RECORD'}
          </span>
          {centerInfo.isNasaCenter ? (
            <span className="bg-[var(--green-bg)] text-[var(--green-ink)] px-1.5 py-0.5 font-semibold shrink-0">
              STARTUP NASA
            </span>
          ) : (
            <span className="bg-[var(--mat)] text-[var(--muted)] px-1.5 py-0.5 font-semibold shrink-0">
              PARTNER AGENCY
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
