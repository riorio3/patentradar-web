'use client';

import Link from 'next/link';

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="bg-[var(--surface)] border-2 border-[var(--ink)] p-8 sm:p-10 shadow-[6px_6px_0_rgba(17,19,21,0.1)]">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-2">
          System Notice
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-3">
          Something went wrong
        </h1>
        <p className="text-sm text-[var(--muted)] leading-relaxed mb-6">
          An unexpected error occurred while loading this page. Try refreshing or return to the catalog.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="bg-[var(--red)] hover:bg-[var(--red-hover)] text-white px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.06em]"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="border-[1.5px] border-[var(--ink)] bg-[var(--paper)] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.06em]"
          >
            Back to Catalog
          </Link>
        </div>
      </div>
    </div>
  );
}
