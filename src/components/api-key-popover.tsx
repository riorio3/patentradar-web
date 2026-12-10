'use client';

import { useState, useEffect, useRef } from 'react';
import { usePatentStore } from '@/lib/stores/patents';
import { EyeIcon, EyeOffIcon, CloseIcon } from '@/components/icons';

interface ApiKeyPopoverProps {
  open: boolean;
  onClose: () => void;
}

export function ApiKeyPopover({ open, onClose }: ApiKeyPopoverProps) {
  const store = usePatentStore();
  const [input, setInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const hasKey = Boolean(store.apiKey);
  const maskedKey =
    store.apiKey.length > 12
      ? `${store.apiKey.slice(0, 10)}…${store.apiKey.slice(-4)}`
      : '•'.repeat(store.apiKey.length);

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

  const handleSave = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('sk-ant-')) {
      setFeedback('Anthropic keys start with sk-ant-');
      return;
    }
    store.setApiKey(trimmed);
    setInput('');
    setFeedback('Key active for this browser session.');
  };

  const handleClearData = () => {
    store.clearAllData();
    store.clearApiKey();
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
      aria-label="Optional Claude API Key settings"
      className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(340px,calc(100vw-2rem))] bg-[var(--surface)] border-2 border-[var(--ink)] p-4 shadow-[6px_6px_0_rgba(17,19,21,0.14)] text-left"
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <h3 className="font-[family-name:var(--font-display)] text-sm font-bold uppercase tracking-[0.04em] text-[var(--ink)]">
          Optional Claude API Key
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
        All 615 NASA patents, filters, and licensing links work without a key. Add your own Anthropic key only if you want AI commercial briefs or Problem Solver.
      </p>

      {hasKey ? (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5">
            <code className="flex-1 bg-[var(--paper)] border border-[var(--rule)] px-2.5 py-2 font-mono text-xs text-[var(--ink)] truncate">
              {showKey ? store.apiKey : maskedKey}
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
              store.clearApiKey();
              setShowKey(false);
              setFeedback('Session key removed.');
            }}
            className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--red)] hover:underline"
          >
            Remove Session Key
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <label htmlFor="header-api-key-input" className="sr-only">
            Anthropic API Key
          </label>
          <input
            id="header-api-key-input"
            type="password"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (feedback) setFeedback(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            placeholder="sk-ant-api03-..."
            autoComplete="off"
            className="w-full border-[1.5px] border-[var(--ink)] bg-[var(--paper)] px-3 py-2 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--red)]/25"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={!input.trim()}
              className="flex-1 bg-[var(--ink)] text-white py-2 px-3 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] hover:bg-[#262A30] disabled:opacity-40 transition-colors"
            >
              Use Key
            </button>
            <a
              href="https://console.anthropic.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="border-[1.5px] border-[var(--ink)] bg-[var(--surface)] py-2 px-2.5 font-mono text-[11px] text-[var(--ink)] hover:bg-[var(--mat)] whitespace-nowrap"
            >
              Get Key ↗
            </a>
          </div>
        </div>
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
          className="text-[var(--red)] underline disabled:opacity-40 disabled:no-underline shrink-0"
        >
          Clear Data
        </button>
      </div>
    </div>
  );
}
