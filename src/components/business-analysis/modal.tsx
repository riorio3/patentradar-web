'use client';

import { useState, useEffect } from 'react';
import type { BusinessAnalysis, Patent } from '@/types';
import {
  LightbulbIcon,
  ChartIcon,
  UsersIcon,
  MapIcon,
  DollarIcon,
  TargetIcon,
  HammerIcon,
  FactoryIcon,
  MegaphoneIcon,
  StarIcon,
  CloseIcon,
} from '@/components/icons';

const TABS = [
  { key: 'ideas', label: 'Ideas', icon: <LightbulbIcon size={14} /> },
  { key: 'markets', label: 'Markets', icon: <ChartIcon size={14} /> },
  { key: 'competition', label: 'Competition', icon: <UsersIcon size={14} /> },
  { key: 'roadmap', label: 'Roadmap', icon: <MapIcon size={14} /> },
  { key: 'costs', label: 'Costs', icon: <DollarIcon size={14} /> },
];

export function BusinessAnalysisModal({
  analysis,
  patent,
  onClose,
}: {
  analysis: BusinessAnalysis;
  patent: Patent;
  onClose: () => void;
}) {
  const [tab, setTab] = useState('ideas');

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`AI Commercial Brief for ${patent.caseNumber}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-[var(--paper)] w-full max-w-2xl max-h-[86vh] overflow-hidden flex flex-col border-2 border-[var(--ink)] shadow-[10px_10px_0_rgba(0,0,0,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b-2 border-[var(--ink)] bg-[var(--surface)]">
          <div>
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--red)]">
              AI Commercial Brief · {patent.caseNumber}
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-bold text-lg text-[var(--ink)] leading-snug">
              {patent.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close commercial brief"
            className="border border-[var(--ink)] bg-[var(--paper)] p-1.5 text-[var(--ink)] hover:bg-[var(--mat)]"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 px-5 py-3 overflow-x-auto border-b border-[var(--rule)] bg-[var(--mat)] scrollbar-none">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 border font-mono text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap transition-colors ${
                tab === t.key
                  ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                  : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--rule)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {tab === 'ideas' && (
            <>
              <SectionHeader
                title="Business Ideas"
                subtitle="Potential commercial products and services based on this patent"
              />
              {analysis.businessIdeas.map((idea, i) => (
                <div
                  key={i}
                  className="p-4 bg-[var(--surface)] border border-[var(--rule)]"
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <h3 className="font-[family-name:var(--font-display)] font-bold text-[15px] text-[var(--ink)]">
                      {idea.name}
                    </h3>
                    <span
                      className={`font-mono text-[10px] font-semibold uppercase px-2 py-0.5 shrink-0 ${
                        idea.potentialScale.toLowerCase() === 'large'
                          ? 'bg-[var(--green-bg)] text-[var(--green-ink)]'
                          : idea.potentialScale.toLowerCase() === 'medium'
                            ? 'bg-[var(--amber-bg)] text-[var(--amber-ink)]'
                            : 'bg-[var(--mat)] text-[var(--navy)]'
                      }`}
                    >
                      {idea.potentialScale}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
                    {idea.description}
                  </p>
                </div>
              ))}
            </>
          )}

          {tab === 'markets' && (
            <>
              <SectionHeader
                title="Target Markets"
                subtitle="Industries and early-adopter customer segments"
              />
              {analysis.targetMarkets.map((m, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3.5 bg-[var(--surface)] border border-[var(--rule)]"
                >
                  <span className="text-[var(--navy)] shrink-0">
                    <TargetIcon size={15} />
                  </span>
                  <span className="text-sm text-[var(--ink)]">{m}</span>
                </div>
              ))}
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)] pt-3">
                Revenue Models
              </p>
              {analysis.revenueModels.map((m, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3.5 bg-[var(--green-bg)] border border-[var(--green-ink)]/25"
                >
                  <span className="text-[var(--green-ink)] shrink-0">
                    <DollarIcon size={15} />
                  </span>
                  <span className="text-sm text-[var(--ink)]">{m}</span>
                </div>
              ))}
            </>
          )}

          {tab === 'competition' && (
            <>
              <SectionHeader
                title="Competition Analysis"
                subtitle="Existing alternatives and where NASA IP creates leverage"
              />
              {analysis.competition.map((c, i) => (
                <div
                  key={i}
                  className="p-4 bg-[var(--surface)] border border-[var(--rule)] space-y-2"
                >
                  <h3 className="font-[family-name:var(--font-display)] font-bold text-sm text-[var(--ink)]">
                    {c.name}
                  </h3>
                  <p className="text-sm text-[var(--muted)]">{c.description}</p>
                  <div className="pt-2 border-t border-[var(--rule)] text-sm text-[var(--green-ink)]">
                    <span className="font-mono text-[11px] font-semibold uppercase mr-1.5">
                      Advantage:
                    </span>
                    <span>{c.gap}</span>
                  </div>
                </div>
              ))}
            </>
          )}

          {tab === 'roadmap' && (
            <>
              <SectionHeader
                title="Implementation Roadmap"
                subtitle="Practical commercialization steps from license to pilot"
              />
              {analysis.roadmap.map((step) => (
                <div
                  key={step.step}
                  className="flex gap-3.5 p-4 bg-[var(--surface)] border border-[var(--rule)]"
                >
                  <div className="w-7 h-7 bg-[var(--ink)] text-white font-mono text-xs font-bold grid place-items-center shrink-0">
                    {step.step}
                  </div>
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] font-bold text-sm text-[var(--ink)]">
                      {step.title}
                    </h3>
                    <p className="text-sm text-[var(--muted)] mt-1 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </>
          )}

          {tab === 'costs' && (
            <>
              <SectionHeader
                title="Cost Estimates"
                subtitle="Rough early-stage budget ranges for commercialization"
              />
              <CostRow
                icon={<HammerIcon size={15} />}
                label="Prototyping"
                value={analysis.costEstimates.prototyping}
              />
              <CostRow
                icon={<FactoryIcon size={15} />}
                label="Manufacturing"
                value={analysis.costEstimates.manufacturing}
              />
              <CostRow
                icon={<MegaphoneIcon size={15} />}
                label="Marketing"
                value={analysis.costEstimates.marketing}
              />
              <div className="flex items-center justify-between p-4 bg-[var(--surface)] border-2 border-[var(--ink)]">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.05em]">
                  Estimated Total
                </span>
                <span className="font-mono text-base font-bold text-[var(--red)]">
                  {analysis.costEstimates.total}
                </span>
              </div>
              <div className="p-4 bg-[var(--green-bg)] border border-[var(--green-ink)]/30">
                <p className="font-[family-name:var(--font-display)] font-bold text-sm flex items-center gap-1.5 text-[var(--green-ink)] mb-1">
                  <StarIcon size={14} /> Startup NASA Program
                </p>
                <p className="text-xs text-[var(--ink-soft)] mb-2 leading-relaxed">
                  Qualifying early-stage US startups can license NASA-owned patents with zero upfront fees for up to 3 years.
                </p>
                <a
                  href="https://technology.nasa.gov/license"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-[var(--navy)] underline font-semibold"
                >
                  Learn More on NASA T2 ↗
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-1">
      <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--ink)]">
        {title}
      </h3>
      <p className="text-xs text-[var(--muted)]">{subtitle}</p>
    </div>
  );
}

function CostRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between p-3.5 bg-[var(--surface)] border border-[var(--rule)]">
      <span className="flex items-center gap-2 text-sm text-[var(--ink)]">
        <span className="text-[var(--muted)]">{icon}</span>
        <span>{label}</span>
      </span>
      <span className="font-mono font-semibold text-sm text-[var(--ink)]">{value}</span>
    </div>
  );
}
