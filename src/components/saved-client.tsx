'use client';

import Link from 'next/link';
import { usePatentStore } from '@/lib/stores/patents';
import { useIsHydrated } from '@/lib/hooks/use-hydrated';
import { exportSavedPatentsCsv } from '@/lib/utils/csv';
import { PatentCard } from '@/components/patent-card';
import { DownloadIcon } from '@/components/icons';

export function SavedClient() {
  const savedPatents = usePatentStore((s) => s.savedPatents);
  const removePatent = usePatentStore((s) => s.removePatent);
  const clearSavedPatents = usePatentStore((s) => s.clearSavedPatents);
  const mounted = useIsHydrated();

  const items = mounted ? savedPatents : [];

  const handleExportCsv = () => {
    if (items.length === 0) return;
    const csv = exportSavedPatentsCsv(items);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'patentradar-shortlist.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-7">
      <div className="py-8 border-b-[1.5px] border-[var(--ink)] mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-2">
            Local Shortlist · Stored in Your Browser
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)] leading-none">
            Saved Patents
          </h1>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 border-[1.5px] border-[var(--ink)] bg-[var(--surface)] hover:bg-[var(--mat)] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--ink)] transition-colors"
            >
              <DownloadIcon size={13} />
              <span>Export CSV ({items.length})</span>
            </button>
            <button
              type="button"
              onClick={clearSavedPatents}
              className="border-[1.5px] border-[var(--rule)] bg-[var(--surface)] hover:border-[var(--red)] hover:text-[var(--red)] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)] transition-colors"
            >
              Clear Shortlist
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="my-12 mb-16 border-[1.5px] border-dashed border-[var(--ink)] bg-[var(--surface)] px-6 py-14 text-center max-w-xl mx-auto">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-2">
            Shortlist Empty
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--ink)] mb-2">
            No saved patents yet
          </h2>
          <p className="text-sm text-[var(--muted)] leading-relaxed mb-6">
            Bookmark NASA technologies while browsing the archive to compare specs, export a CSV shortlist, or share candidates with your team.
          </p>
          <Link
            href="/"
            className="inline-block bg-[var(--ink)] hover:bg-[#262A30] text-white px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.06em] transition-colors"
          >
            Explore NASA Patents →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pb-14">
          {items.map((patent) => (
            <PatentCard
              key={patent.caseNumber}
              patent={patent}
              onRemove={removePatent}
            />
          ))}
        </div>
      )}
    </div>
  );
}
