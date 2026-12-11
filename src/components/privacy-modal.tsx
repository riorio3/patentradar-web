'use client';

import { useEffect } from 'react';
import { CloseIcon } from '@/components/icons';

interface PrivacyModalProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyModal({ open, onClose }: PrivacyModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[var(--paper)] border-2 border-[var(--ink)] p-6 shadow-[10px_10px_0_rgba(0,0,0,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-1">
              Privacy &amp; Attribution
            </p>
            <h2
              id="privacy-modal-title"
              className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--ink)]"
            >
              Privacy Policy
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy policy"
            className="border border-[var(--ink)] bg-[var(--surface)] p-1.5 text-[var(--ink)] hover:bg-[var(--mat)]"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="space-y-3 text-sm leading-relaxed text-[var(--ink-soft)]">
          <p>
            PatentRadar is an independent search interface for NASA&apos;s public Technology Transfer catalog (
            <a
              href="https://technology.nasa.gov/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--navy)] underline"
            >
              technology.nasa.gov
            </a>
            ) and is not affiliated with, endorsed by, or sponsored by NASA.
          </p>
          <p>
            <strong>Local-only bookmarks:</strong> Saved patents and analysis history stay strictly in your browser&apos;s local storage. PatentRadar does not require accounts, does not collect personal profiles, and does not sell data.
          </p>
          <p>
            <strong>Optional AI API key (BYOK):</strong> If you choose to enter your own API key (OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, xAI, DeepSeek, Mistral, or a custom OpenAI-compatible endpoint), it is held in browser memory for your current session only (never persisted to local storage) and forwarded solely to your chosen AI provider to fulfill the request you trigger.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full bg-[var(--ink)] text-white py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.06em] hover:bg-[#262A30]"
        >
          Close
        </button>
      </div>
    </div>
  );
}
