'use client';

import { useState } from 'react';
import {
  AI_PROVIDER_LIST,
  AI_PROVIDER_PRESETS,
  type AiProviderSelection,
  type AiSessionConfig,
  detectProviderFromKey,
  validateAiConfig,
} from '@/lib/ai/providers';
import { usePatentStore } from '@/lib/stores/patents';

interface AiKeyFormProps {
  idPrefix: string;
  variant: 'compact' | 'banner' | 'full';
  submitLabel?: string;
  onConnected?: (config: AiSessionConfig) => void;
  onFeedback?: (message: string) => void;
  disabled?: boolean;
}

export function AiKeyForm({
  idPrefix,
  variant,
  submitLabel = 'Connect Key',
  onConnected,
  onFeedback,
  disabled = false,
}: AiKeyFormProps) {
  const setAiConfig = usePatentStore((s) => s.setAiConfig);

  const [selection, setSelection] = useState<AiProviderSelection>('auto');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [modelInput, setModelInput] = useState('');
  const [baseUrlInput, setBaseUrlInput] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedKey = apiKeyInput.trim();
  const detectedProvider = selection === 'auto' ? detectProviderFromKey(trimmedKey) : null;
  const effectiveProvider = selection === 'auto' ? detectedProvider : selection;
  const activePreset = effectiveProvider ? AI_PROVIDER_PRESETS[effectiveProvider] : null;
  const isCustom = selection === 'custom';

  const inputBg = variant === 'banner' ? 'bg-[var(--surface)]' : 'bg-[var(--paper)]';
  const isCompact = variant === 'compact';

  const keyPlaceholder = activePreset
    ? activePreset.keyPlaceholder
    : 'sk-..., AIza..., sk-ant-...';

  const handleSubmit = () => {
    const result = validateAiConfig({
      apiKey: apiKeyInput,
      selection,
      model: modelInput,
      baseUrl: baseUrlInput,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setAiConfig(result.config);
    setApiKeyInput('');
    setModelInput('');
    setBaseUrlInput('');
    setError(null);
    const preset = AI_PROVIDER_PRESETS[result.config.provider];
    onFeedback?.(`${preset.label} (${result.resolvedModel}) active for this session.`);
    onConnected?.(result.config);
  };

  const canSubmit =
    !disabled &&
    Boolean(trimmedKey) &&
    (!isCustom || (Boolean(baseUrlInput.trim()) && Boolean(modelInput.trim())));

  const statusHint = (() => {
    if (isCustom) {
      return 'Any OpenAI-compatible HTTPS endpoint (Together, Fireworks, Perplexity, LiteLLM, etc.)';
    }
    if (selection === 'auto') {
      if (detectedProvider && activePreset) {
        const deepseekNote =
          detectedProvider === 'openai' && !trimmedKey.startsWith('sk-proj-')
            ? ' · DeepSeek? Select above'
            : '';
        return `Detected: ${activePreset.label} · Model: ${modelInput.trim() || activePreset.defaultModel}${deepseekNote}`;
      }
      if (trimmedKey.length >= 4) {
        return 'Prefix not auto-recognized — pick a provider above (or Custom)';
      }
      return 'Supports OpenAI, Anthropic, Gemini, OpenRouter, Groq, xAI, DeepSeek, Mistral, or Custom';
    }
    if (activePreset) {
      return `Model: ${modelInput.trim() || activePreset.defaultModel}`;
    }
    return '';
  })();

  return (
    <div className={isCompact ? 'space-y-2' : 'space-y-2.5'}>
      <div
        className={
          isCompact
            ? 'space-y-2'
            : 'grid grid-cols-1 sm:grid-cols-[224px_1fr_auto] gap-2 items-stretch'
        }
      >
        {/* Provider Selector */}
        <div className="relative min-w-0">
          <label htmlFor={`${idPrefix}-provider`} className="sr-only">
            AI Provider
          </label>
          <select
            id={`${idPrefix}-provider`}
            value={selection}
            onChange={(e) => {
              const next = e.target.value as AiProviderSelection;
              setSelection(next);
              if (error) setError(null);
            }}
            className={`appearance-none w-full border-[1.5px] border-[var(--ink)] ${inputBg} pl-2.5 pr-8 ${
              isCompact ? 'py-2 text-xs' : 'h-10 text-xs'
            } font-mono text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--red)]/25 cursor-pointer`}
          >
            <option value="auto">Provider: Auto-detect</option>
            {AI_PROVIDER_LIST.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            width={11}
            height={11}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="square"
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink)]"
          >
            <path d="M2.5 4.5 6 8l3.5-3.5" />
          </svg>
        </div>

        {/* API Key Input */}
        <div className="min-w-0">
          <label htmlFor={`${idPrefix}-api-key`} className="sr-only">
            AI Provider API Key
          </label>
          <input
            id={`${idPrefix}-api-key`}
            type="password"
            value={apiKeyInput}
            onChange={(e) => {
              setApiKeyInput(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && canSubmit && handleSubmit()}
            placeholder={keyPlaceholder}
            autoComplete="off"
            spellCheck={false}
            className={`w-full border-[1.5px] border-[var(--ink)] ${inputBg} px-3 ${
              isCompact ? 'py-2 text-xs' : 'h-10 text-xs'
            } font-mono text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--red)]/25`}
          />
        </div>

        {/* Non-compact Submit Button */}
        {!isCompact && (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="h-10 bg-[var(--ink)] hover:bg-[#262A30] text-white px-4 font-mono text-xs font-semibold uppercase tracking-[0.05em] border-[1.5px] border-[var(--ink)] transition-colors whitespace-nowrap disabled:opacity-100 disabled:bg-[var(--mat)] disabled:text-[var(--muted)] disabled:border-[var(--rule)] disabled:hover:bg-[var(--mat)] disabled:cursor-not-allowed"
          >
            {submitLabel}
          </button>
        )}
      </div>

      {/* Custom Endpoint & Model Fields OR Optional Preset Model Override */}
      {(isCustom || showAdvanced) && (
        <div
          className={
            isCompact || !isCustom
              ? 'space-y-2 pt-0.5'
              : 'grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5'
          }
        >
          {isCustom && (
            <div className="min-w-0">
              <label
                htmlFor={`${idPrefix}-base-url`}
                className="block font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1"
              >
                Base URL (HTTPS)
              </label>
              <input
                id={`${idPrefix}-base-url`}
                type="url"
                value={baseUrlInput}
                onChange={(e) => {
                  setBaseUrlInput(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && canSubmit && handleSubmit()}
                placeholder="https://api.together.xyz/v1"
                autoComplete="off"
                spellCheck={false}
                className={`w-full border border-[var(--ink)] ${inputBg} px-2.5 py-1.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--muted)]/65 focus:outline-none focus:ring-2 focus:ring-[var(--red)]/25`}
              />
            </div>
          )}

          <div className="min-w-0">
            <label
              htmlFor={`${idPrefix}-model`}
              className="block font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1"
            >
              {isCustom ? 'Model ID (Required)' : 'Custom Model ID (Optional)'}
            </label>
            <input
              id={`${idPrefix}-model`}
              type="text"
              value={modelInput}
              onChange={(e) => {
                setModelInput(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && canSubmit && handleSubmit()}
              placeholder={
                isCustom
                  ? 'e.g. llama-3.3-70b-instruct'
                  : `Default: ${activePreset?.defaultModel || 'auto'}`
              }
              autoComplete="off"
              spellCheck={false}
              className={`w-full border border-[var(--ink)] ${inputBg} px-2.5 py-1.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--muted)]/65 focus:outline-none focus:ring-2 focus:ring-[var(--red)]/25`}
            />
          </div>
        </div>
      )}

      {/* Compact Submit + Contextual Console Link */}
      {isCompact && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="flex-1 bg-[var(--ink)] hover:bg-[#262A30] text-white py-2 px-3 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] border-[1.5px] border-[var(--ink)] transition-colors disabled:opacity-100 disabled:bg-[var(--mat)] disabled:text-[var(--muted)] disabled:border-[var(--rule)] disabled:hover:bg-[var(--mat)] disabled:cursor-not-allowed"
          >
            {submitLabel}
          </button>
          {activePreset?.consoleUrl && (
            <a
              href={activePreset.consoleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="border-[1.5px] border-[var(--ink)] bg-[var(--surface)] py-2 px-2.5 font-mono text-[11px] text-[var(--ink)] hover:bg-[var(--mat)] whitespace-nowrap"
            >
              Get Key ↗
            </a>
          )}
        </div>
      )}

      {/* Subtle Meta Row: Live Detection Status + Model Override Toggle + Provider Key Link */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[10.5px] text-[var(--muted)] leading-snug">
        <span
          className={
            detectedProvider
              ? 'text-[var(--green-ink)] font-semibold'
              : selection === 'auto' && trimmedKey.length >= 4 && !detectedProvider
                ? 'text-[var(--amber-ink)] font-semibold'
                : ''
          }
        >
          {statusHint}
        </span>

        <div className="flex items-center gap-3 shrink-0">
          {!isCustom && (
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-[var(--ink)] underline hover:text-[var(--red)]"
            >
              {showAdvanced ? 'Hide model ▴' : 'Custom model ▾'}
            </button>
          )}
          {!isCompact && activePreset?.consoleUrl && (
            <a
              href={activePreset.consoleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--navy)] underline hover:text-[var(--red)]"
            >
              Get {activePreset.shortLabel} Key ↗
            </a>
          )}
        </div>
      </div>

      {error && <p className="font-mono text-[11px] text-[var(--red)] leading-snug">{error}</p>}
    </div>
  );
}
