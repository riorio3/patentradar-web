import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="bg-[var(--surface)] border-2 border-[var(--ink)] p-8 sm:p-10 shadow-[6px_6px_0_rgba(17,19,21,0.1)]">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-2">
          HTTP 404 · Record Not Found
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-3">
          Patent or page not found
        </h1>
        <p className="text-sm text-[var(--muted)] leading-relaxed mb-6">
          That NASA case number or route doesn&apos;t exist in the current PatentRadar archive.
        </p>
        <Link
          href="/"
          className="inline-block bg-[var(--ink)] hover:bg-[#262A30] text-white px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.06em] transition-colors"
        >
          ← Back to Catalog
        </Link>
      </div>
    </div>
  );
}
