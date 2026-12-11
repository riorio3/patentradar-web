'use client';

import { useState, useEffect, useRef } from 'react';
import { usePatentStore } from '@/lib/stores/patents';
import { AI_PROVIDER_PRESETS, getResolvedModel, maskApiKey } from '@/lib/ai/providers';
import { AiKeyForm } from '@/components/ai-key-form';
import { EyeIcon, EyeOffIcon, CloseIcon } from '@/components/icons';

interface ApiKeyPopoverProps {
  open: boolean;
  onClose: () => void;
}

export function ApiKeyPopover({ open, onClose }: ApiKeyPopoverProps) {
  const store = usePatentStore();
  const [showKey, setShowKey] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const aiConfig = store.aiConfig;
  const hasKey = Boolean(aiConfig?.apiKey);
  const activePreset = aiConfig ? AI_PROVIDER_PRESETS[aiConfig.provider] : null;
  const activeModel = aiConfig ? getResolvedModel(aiConfig) : '';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        panelRef.current &&
        target &&
        !panelRef.current.contains(target) &&
        !target.closest('[data-api-key-trigger]')
      ) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleClearData = () => {
    store.clearAllData();
    store.clearAiConfig();
    setShowKey(false);
    setFeedback('Cleared saved patents, history, and session key.');
  };

  const hasLocalData =
    store.savedPatents.length > 0 ||
    store.problemHistory.length > 0 ||
    store.analysisHistory.length > 0 ||
    hasKey;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Optional AI API Key settings"
      className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(360px,calc(100vw-2rem))] bg-[var(--surface)] border-2 border-[var(--ink)] p-4 shadow-[6px_6px_0_rgba(17,19,21,0.14)] text-left"
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <h3 className="font-[family-name:var(--font-display)] text-sm font-bold uppercase tracking-[0.04em] text-[var(--ink)]">
          Optional AI API Key
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close API key menu"
          className="text-[var(--muted)] hover:text-[var(--ink)] p-0.5"
        >
          <CloseIcon size={15} />
        </button>
      </div>

      <p className="text-xs leading-relaxed text-[var(--muted)] mb-3">
        All 600+ NASA patents, filters, and licensing links work free without a key. Connect any provider key (OpenAI, Anthropic, Gemini, OpenRouter, Groq, or custom) for AI briefs and Problem Solver.
      </p>

      {hasKey && aiConfig && activePreset ? (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 bg-[var(--green-bg)] border border-[var(--green-ink)]/35 font-mono text-[10.5px] text-[var(--green-ink)]">
            <span className="font-semibold uppercase">{activePreset.label}</span>
            <span className="truncate max-w-[180px]" title={activeModel}>
              {activeModel}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <code className="flex-1 bg-[var(--paper)] border border-[var(--rule)] px-2.5 py-2 font-mono text-xs text-[var(--ink)] truncate">
              {showKey ? aiConfig.apiKey : maskApiKey(aiConfig.apiKey)}
            </code>
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              aria-label={showKey ? 'Hide API key' : 'Show API key'}
              className="border border-[var(--ink)] bg-[var(--surface)] px-2.5 py-2 text-[var(--ink)] hover:bg-[var(--mat)]"
            >
              {showKey ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              store.clearAiConfig();
              setShowKey(false);
              setFeedback('Session key removed.');
            }}
            className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--red)] hover:underline"
          >
            Remove Session Key
          </button>
        </div>
      ) : (
        <AiKeyForm
          idPrefix="header-popover"
          variant="compact"
          submitLabel="Use Key"
          onFeedback={setFeedback}
        />
      )}

      {feedback && (
        <p className="mt-2.5 font-mono text-[11px] text-[var(--navy)]">{feedback}</p>
      )}

      <div className="mt-3 pt-2.5 border-t border-[var(--rule)] flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--muted)]">
        <span>Memory only (cleared on reload)</span>
        <button
          type="button"
          onClick={handleClearData}
          disabled={!hasLocalData}
          className="text-[var(--red)] underline disabled:opacity-100 disabled:text-[var(--muted)] disabled:no-underline disabled:cursor-not-allowed shrink-0"
        >
          Clear Data
        </button>
      </div>
    </div>
  );
}
