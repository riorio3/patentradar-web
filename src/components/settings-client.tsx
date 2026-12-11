'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePatentStore } from '@/lib/stores/patents';
import { AI_PROVIDER_PRESETS, getResolvedModel, maskApiKey } from '@/lib/ai/providers';
import { useIsHydrated } from '@/lib/hooks/use-hydrated';
import { AiKeyForm } from '@/components/ai-key-form';
import { EyeIcon, EyeOffIcon, KeyIcon } from '@/components/icons';

export function SettingsClient() {
  const store = usePatentStore();
  const mounted = useIsHydrated();
  const [showKey, setShowKey] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const aiConfig = mounted ? store.aiConfig : null;
  const hasKey = Boolean(aiConfig?.apiKey);
  const activePreset = aiConfig ? AI_PROVIDER_PRESETS[aiConfig.provider] : null;
  const activeModel = aiConfig ? getResolvedModel(aiConfig) : '';

  const hasLocalData =
    mounted &&
    (store.savedPatents.length > 0 ||
      store.problemHistory.length > 0 ||
      store.analysisHistory.length > 0 ||
      hasKey);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 pb-16 space-y-5">
      <div className="pb-4 border-b-[1.5px] border-[var(--ink)]">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-1.5">
          Optional Power-User Settings
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-[-0.03em] text-[var(--ink)]">
          API Key &amp; Preferences
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1.5">
          You can also access this anytime from the <strong>AI Key</strong> menu in the top bar.
        </p>
      </div>

      {/* Session API Key (Provider-Agnostic) */}
      <section className="bg-[var(--surface)] border-[1.5px] border-[var(--ink)] p-5 space-y-3">
        <h2 className="font-[family-name:var(--font-display)] font-bold text-base flex items-center gap-2">
          <KeyIcon size={16} />
          <span>Optional AI API Key (Any Provider)</span>
        </h2>
        <p className="text-xs leading-relaxed text-[var(--muted)]">
          Bring your own key from OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, xAI, DeepSeek, Mistral, or any OpenAI-compatible HTTPS API. Held strictly in browser memory for this session only (never saved to local storage) and cleared automatically on page reload.
        </p>

        {hasKey && aiConfig && activePreset ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[var(--green-bg)] border border-[var(--green-ink)]/35 font-mono text-xs text-[var(--green-ink)]">
              <span className="font-semibold uppercase">{activePreset.label}</span>
              <span className="truncate" title={activeModel}>
                Model: {activeModel}
              </span>
            </div>

            {aiConfig.baseUrl && (
              <p className="font-mono text-[11px] text-[var(--muted)] truncate" title={aiConfig.baseUrl}>
                Endpoint: {aiConfig.baseUrl}
              </p>
            )}

            <div className="flex items-center gap-2">
              <code className="flex-1 bg-[var(--paper)] border border-[var(--rule)] px-3 py-2 font-mono text-xs text-[var(--ink)] truncate">
                {showKey ? aiConfig.apiKey : maskApiKey(aiConfig.apiKey)}
              </code>
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="border border-[var(--ink)] bg-[var(--surface)] px-3 py-2 hover:bg-[var(--mat)]"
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
              className="font-mono text-xs uppercase text-[var(--red)] underline"
            >
              Remove Session Key
            </button>
          </div>
        ) : (
          <AiKeyForm
            idPrefix="settings-page"
            variant="full"
            submitLabel="Use Key"
            onFeedback={setFeedback}
          />
        )}

        {feedback && <p className="font-mono text-xs text-[var(--navy)]">{feedback}</p>}
      </section>

      {/* NASA Resources */}
      <section className="bg-[var(--surface)] border border-[var(--rule)] p-5 space-y-2.5 text-sm">
        <h2 className="font-[family-name:var(--font-display)] font-bold text-base">
          NASA Technology Transfer Resources
        </h2>
        <div className="flex items-center justify-between py-1.5 border-b border-[var(--rule)]">
          <span className="text-[var(--muted)]">Official Portal</span>
          <a
            href="https://technology.nasa.gov/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs text-[var(--navy)] underline"
          >
            technology.nasa.gov ↗
          </a>
        </div>
        <div className="flex items-center justify-between py-1.5">
          <span className="text-[var(--muted)]">Startup NASA &amp; Commercial Licensing</span>
          <a
            href="https://technology.nasa.gov/license"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs text-[var(--navy)] underline"
          >
            technology.nasa.gov/license ↗
          </a>
        </div>
      </section>

      {/* Data Management */}
      <section className="bg-[var(--surface)] border border-[var(--rule)] p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] font-bold text-base">
            Local Browser Data
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Clears your saved patents, AI history, and active session key.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            store.clearAllData();
            store.clearAiConfig();
            setFeedback('Cleared all local data.');
          }}
          disabled={!hasLocalData}
          className="border-[1.5px] border-[var(--red)] text-[var(--red)] hover:bg-[var(--red)] hover:text-white px-3.5 py-2 font-mono text-xs font-semibold uppercase disabled:opacity-100 disabled:border-[var(--rule)] disabled:text-[var(--muted)] disabled:hover:bg-transparent disabled:hover:text-[var(--muted)] disabled:cursor-not-allowed transition-colors shrink-0"
        >
          Clear All Data
        </button>
      </section>

      <div className="pt-2">
        <Link href="/" className="font-mono text-xs uppercase text-[var(--ink)] underline">
          ← Back to Catalog
        </Link>
      </div>
    </div>
  );
}
