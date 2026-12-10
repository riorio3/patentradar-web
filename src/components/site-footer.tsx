'use client';

import { useState } from 'react';
import { PrivacyModal } from '@/components/privacy-modal';

export function SiteFooter() {
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const openKeyPopover = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.dispatchEvent(new Event('open-api-key-popover'));
  };

  return (
    <>
      <footer className="border-t-2 border-[var(--ink)] bg-[var(--paper)] mt-auto pb-20 md:pb-0">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-7 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono text-[11px] text-[var(--muted)]">
          <p className="leading-relaxed">
            DATA SOURCE: NASA TECHNOLOGY TRANSFER PORTAL · INDEPENDENT TOOL NOT AFFILIATED WITH NASA
          </p>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <a
              href="https://technology.nasa.gov/license"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--ink)] underline hover:text-[var(--red)]"
            >
              Startup NASA Program ↗
            </a>
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="text-[var(--ink)] underline hover:text-[var(--red)]"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              data-api-key-trigger
              onClick={openKeyPopover}
              className="text-[var(--ink)] underline hover:text-[var(--red)]"
            >
              API Key Settings
            </button>
          </div>
        </div>
      </footer>

      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </>
  );
}
