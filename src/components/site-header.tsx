'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { usePatentStore } from '@/lib/stores/patents';
import { AI_PROVIDER_PRESETS } from '@/lib/ai/providers';
import { useIsHydrated } from '@/lib/hooks/use-hydrated';
import { ApiKeyPopover } from '@/components/api-key-popover';
import {
  ReticleLogoIcon,
  GridIcon,
  BookmarkIcon,
  LightbulbIcon,
  KeyIcon,
} from '@/components/icons';

export function SiteHeader() {
  const pathname = usePathname();
  const savedCount = usePatentStore((s) => s.savedPatents.length);
  const aiConfig = usePatentStore((s) => s.aiConfig);
  const [keyOpen, setKeyOpen] = useState(false);
  const mounted = useIsHydrated();

  useEffect(() => {
    const openHandler = () => setKeyOpen(true);
    window.addEventListener('open-api-key-popover', openHandler);
    return () => window.removeEventListener('open-api-key-popover', openHandler);
  }, []);

  const isCatalog = pathname === '/' || pathname.startsWith('/patent');
  const isSaved = pathname.startsWith('/saved');
  const isSolver = pathname.startsWith('/solve');
  const displaySavedCount = mounted ? savedCount : 0;
  const displayHasKey = mounted ? Boolean(aiConfig?.apiKey) : false;
  const activeProviderShort =
    mounted && aiConfig ? AI_PROVIDER_PRESETS[aiConfig.provider].shortLabel : 'AI Key';

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--paper)] border-b-2 border-[var(--ink)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-7 h-14 md:h-16 flex items-center justify-between gap-4">
          {/* Brand (always visible on mobile & desktop) */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group shrink-0"
            aria-label="PatentRadar Home"
          >
            <span className="w-7 h-7 md:w-8 md:h-8 bg-[var(--red)] text-white rounded-[5px] overflow-hidden grid place-items-center shrink-0 transition-transform group-hover:scale-[1.03]">
              <ReticleLogoIcon size={32} className="w-full h-full" />
            </span>
            <span className="font-[family-name:var(--font-display)] font-bold text-[15px] md:text-[17px] tracking-[0.04em] uppercase text-[var(--ink)]">
              PatentRadar
            </span>
            <span className="hidden lg:inline-block font-mono text-[10px] tracking-[0.06em] uppercase text-[var(--muted)] border-l border-[var(--rule)] pl-2.5">
              NASA T2 ARCHIVE
            </span>
          </Link>

          {/* Desktop Navigation + BYOK Key Popover */}
          <div className="flex items-center gap-3 md:gap-6">
            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
              <Link
                href="/"
                className={`font-[family-name:var(--font-display)] text-sm font-semibold py-1.5 border-b-2 transition-colors ${
                  isCatalog
                    ? 'text-[var(--ink)] border-[var(--red)]'
                    : 'text-[var(--muted)] border-transparent hover:text-[var(--ink)] hover:border-[var(--red)]'
                }`}
              >
                Catalog
              </Link>
              <Link
                href="/saved"
                className={`font-[family-name:var(--font-display)] text-sm font-semibold py-1.5 border-b-2 inline-flex items-center gap-1.5 transition-colors ${
                  isSaved
                    ? 'text-[var(--ink)] border-[var(--red)]'
                    : 'text-[var(--muted)] border-transparent hover:text-[var(--ink)] hover:border-[var(--red)]'
                }`}
              >
                <span>Saved</span>
                <span
                  className={`font-mono text-[10.5px] px-1.5 py-0.5 border ${
                    isSaved
                      ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                      : 'bg-[var(--mat)] text-[var(--ink)] border-[var(--rule)]'
                  }`}
                >
                  {displaySavedCount}
                </span>
              </Link>
              <Link
                href="/solve"
                className={`font-[family-name:var(--font-display)] text-sm font-semibold py-1.5 border-b-2 transition-colors ${
                  isSolver
                    ? 'text-[var(--ink)] border-[var(--red)]'
                    : 'text-[var(--muted)] border-transparent hover:text-[var(--ink)] hover:border-[var(--red)]'
                }`}
              >
                Problem Solver
              </Link>
            </nav>

            {/* Option 3: Tucked-away BYOK Key trigger (desktop & mobile) */}
            <div className="relative">
              <button
                type="button"
                data-api-key-trigger
                onClick={() => setKeyOpen((v) => !v)}
                aria-expanded={keyOpen}
                aria-haspopup="dialog"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border-[1.5px] font-mono text-[11px] font-medium transition-colors ${
                  displayHasKey
                    ? 'border-[var(--green-ink)] bg-[var(--green-bg)] text-[var(--green-ink)]'
                    : 'border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-white'
                }`}
              >
                <KeyIcon size={13} />
                <span className="hidden sm:inline">
                  {displayHasKey ? `${activeProviderShort} · Active` : 'AI Key · Optional'}
                </span>
                <span className="sm:hidden">{displayHasKey ? 'Key On' : 'Key'}</span>
              </button>
              <ApiKeyPopover open={keyOpen} onClose={() => setKeyOpen(false)} />
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar — 100% OPAQUE #F5F2EA (zero scrolling bleed-through) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F5F2EA] border-t-2 border-[var(--ink)] safe-area-bottom"
      >
        <div className="grid grid-cols-3 h-14">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center gap-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] transition-colors ${
              isCatalog
                ? 'text-[var(--red)] bg-[var(--mat)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <GridIcon size={16} />
            <span>Catalog</span>
          </Link>
          <Link
            href="/saved"
            className={`flex flex-col items-center justify-center gap-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] transition-colors border-x border-[var(--rule)] ${
              isSaved
                ? 'text-[var(--red)] bg-[var(--mat)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <BookmarkIcon size={16} />
            <span>Saved ({displaySavedCount})</span>
          </Link>
          <Link
            href="/solve"
            className={`flex flex-col items-center justify-center gap-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] transition-colors ${
              isSolver
                ? 'text-[var(--red)] bg-[var(--mat)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <LightbulbIcon size={16} />
            <span>Solver</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
