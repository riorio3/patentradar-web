'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { CloseIcon } from '@/components/icons';

interface ImageLightboxProps {
  images: string[];
  activeIndex: number;
  title: string;
  caseNumber: string;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

export function ImageLightbox({
  images,
  activeIndex,
  title,
  caseNumber,
  onClose,
  onSelectIndex,
}: ImageLightboxProps) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const safeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, images.length - 1));
  const currentUrl = images[safeIndex] ?? images[0];
  const isLoaded = loadedSrc === currentUrl;
  const hasError = errorSrc === currentUrl;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (images.length > 1 && e.key === 'ArrowRight') {
        onSelectIndex((activeIndex + 1) % images.length);
      }
      if (images.length > 1 && e.key === 'ArrowLeft') {
        onSelectIndex((activeIndex - 1 + images.length) % images.length);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, images.length, onClose, onSelectIndex]);

  if (!currentUrl) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Full resolution photograph for ${caseNumber}`}
      className="fixed inset-0 z-50 bg-[#111315]/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-2.5">
          <span className="font-mono text-xs text-[#F5F2EA]/80 truncate">
            {caseNumber} {images.length > 1 ? `· FIG ${safeIndex + 1} / ${images.length}` : ''}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image viewer"
            className="inline-flex items-center gap-1.5 bg-[var(--paper)] text-[var(--ink)] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.05em] hover:bg-white"
          >
            <CloseIcon size={13} />
            <span>Close</span>
          </button>
        </div>

        <div className="relative w-full h-[68vh] sm:h-[74vh] bg-[#181B20] border-2 border-[var(--paper)] overflow-hidden">
          {!isLoaded && !hasError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 font-mono text-xs text-[#F5F2EA]/70">
              <span className="w-6 h-6 border-2 border-[#F5F2EA]/30 border-t-[var(--red)] rounded-full animate-spin" />
              <span>Loading NASA specimen image…</span>
            </div>
          )}
          {hasError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center font-mono text-xs text-[#F5F2EA]/80">
              <p>Could not load full-resolution image from NASA T2.</p>
              <a
                href={`https://technology.nasa.gov/patent/${encodeURIComponent(caseNumber)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[var(--paper)] text-[var(--ink)] px-3 py-1.5 font-semibold uppercase"
              >
                Open on NASA T2 Portal ↗
              </a>
            </div>
          ) : (
            <Image
              key={currentUrl}
              src={currentUrl}
              alt={`${title} (${caseNumber})`}
              fill
              sizes="95vw"
              className={`object-contain transition-opacity duration-200 ${
                isLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              onLoad={() => setLoadedSrc(currentUrl)}
              onError={() => setErrorSrc(currentUrl)}
              priority
            />
          )}

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onSelectIndex((activeIndex - 1 + images.length) % images.length)}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-[var(--paper)]/90 text-[var(--ink)] border border-[var(--ink)] px-3 py-2 font-mono text-sm font-bold hover:bg-white"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => onSelectIndex((activeIndex + 1) % images.length)}
                aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-[var(--paper)]/90 text-[var(--ink)] border border-[var(--ink)] px-3 py-2 font-mono text-sm font-bold hover:bg-white"
              >
                →
              </button>
            </>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#F5F2EA]/75">
          <span className="truncate">{title}</span>
          <span>NASA TECHNOLOGY TRANSFER MEDIA</span>
        </div>
      </div>
    </div>
  );
}
