export type AiProviderId =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'openrouter'
  | 'groq'
  | 'xai'
  | 'deepseek'
  | 'mistral'
  | 'custom';

export type AiProviderSelection = 'auto' | AiProviderId;

export type AiWireFormat = 'openai' | 'anthropic' | 'gemini';

export interface AiProviderPreset {
  id: AiProviderId;
  label: string;
  shortLabel: string;
  wireFormat: AiWireFormat;
  endpoint?: string;
  defaultModel: string;
  keyPlaceholder: string;
  keyHint: string;
  consoleUrl?: string;
  consoleLabel?: string;
}

export interface AiSessionConfig {
  apiKey: string;
  provider: AiProviderId;
  model?: string;
  baseUrl?: string;
}

export const AI_PROVIDER_PRESETS: Record<AiProviderId, AiProviderPreset> = {
  openai: {
    id: 'openai',
    label: 'OpenAI',
    shortLabel: 'OpenAI',
    wireFormat: 'openai',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-6-luna',
    keyPlaceholder: 'sk-proj-...',
    keyHint: 'Auto-detected from sk- or sk-proj-',
    consoleUrl: 'https://platform.openai.com/api-keys',
    consoleLabel: 'OpenAI Keys',
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    shortLabel: 'Claude',
    wireFormat: 'anthropic',
    endpoint: 'https://api.anthropic.com/v1/messages',
    defaultModel: 'claude-sonnet-4-6',
    keyPlaceholder: 'sk-ant-api03-...',
    keyHint: 'Auto-detected from sk-ant-',
    consoleUrl: 'https://console.anthropic.com/settings/keys',
    consoleLabel: 'Anthropic Console',
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    shortLabel: 'Gemini',
    wireFormat: 'gemini',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
    defaultModel: 'gemini-flash-latest',
    keyPlaceholder: 'AIza...',
    keyHint: 'Auto-detected from AIza',
    consoleUrl: 'https://aistudio.google.com/apikey',
    consoleLabel: 'Google AI Studio',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    shortLabel: 'OpenRouter',
    wireFormat: 'openai',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'openrouter/auto',
    keyPlaceholder: 'sk-or-v1-...',
    keyHint: 'Auto-detected from sk-or- (routes 300+ models)',
    consoleUrl: 'https://openrouter.ai/keys',
    consoleLabel: 'OpenRouter Keys',
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    shortLabel: 'Groq',
    wireFormat: 'openai',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b-versatile',
    keyPlaceholder: 'gsk_...',
    keyHint: 'Auto-detected from gsk_',
    consoleUrl: 'https://console.groq.com/keys',
    consoleLabel: 'Groq Console',
  },
  xai: {
    id: 'xai',
    label: 'xAI (Grok)',
    shortLabel: 'Grok',
    wireFormat: 'openai',
    endpoint: 'https://api.x.ai/v1/chat/completions',
    defaultModel: 'grok-4.7',
    keyPlaceholder: 'xai-...',
    keyHint: 'Auto-detected from xai-',
    consoleUrl: 'https://console.x.ai/',
    consoleLabel: 'xAI Console',
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    shortLabel: 'DeepSeek',
    wireFormat: 'openai',
    endpoint: 'https://api.deepseek.com/chat/completions',
    defaultModel: 'deepseek-flash',
    keyPlaceholder: 'sk-...',
    keyHint: 'Select DeepSeek explicitly (shares sk- prefix with OpenAI)',
    consoleUrl: 'https://platform.deepseek.com/api_keys',
    consoleLabel: 'DeepSeek Platform',
  },
  mistral: {
    id: 'mistral',
    label: 'Mistral AI',
    shortLabel: 'Mistral',
    wireFormat: 'openai',
    endpoint: 'https://api.mistral.ai/v1/chat/completions',
    defaultModel: 'mistral-small-latest',
    keyPlaceholder: 'Paste Mistral API key...',
    keyHint: 'Select Mistral explicitly',
    consoleUrl: 'https://console.mistral.ai/api-keys',
    consoleLabel: 'Mistral Console',
  },
  custom: {
    id: 'custom',
    label: 'Custom (OpenAI API)',
    shortLabel: 'Custom AI',
    wireFormat: 'openai',
    defaultModel: '',
    keyPlaceholder: 'Paste API key or bearer token...',
    keyHint: 'Works with Together, Fireworks, Perplexity, or any OpenAI-compatible HTTPS API',
  },
};

export const AI_PROVIDER_LIST: AiProviderPreset[] = [
  AI_PROVIDER_PRESETS.openai,
  AI_PROVIDER_PRESETS.anthropic,
  AI_PROVIDER_PRESETS.gemini,
  AI_PROVIDER_PRESETS.openrouter,
  AI_PROVIDER_PRESETS.groq,
  AI_PROVIDER_PRESETS.xai,
  AI_PROVIDER_PRESETS.deepseek,
  AI_PROVIDER_PRESETS.mistral,
  AI_PROVIDER_PRESETS.custom,
];

export function isAiProviderId(value: unknown): value is AiProviderId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(AI_PROVIDER_PRESETS, value);
}

export function detectProviderFromKey(rawKey: string): AiProviderId | null {
  const key = rawKey.trim();
  if (!key) return null;
  if (key.startsWith('sk-ant-')) return 'anthropic';
  if (key.startsWith('sk-or-')) return 'openrouter';
  if (key.startsWith('AIza')) return 'gemini';
  if (key.startsWith('gsk_')) return 'groq';
  if (key.startsWith('xai-')) return 'xai';
  if (key.startsWith('sk-')) return 'openai';
  return null;
}

export function resolveProviderSelection(
  selection: AiProviderSelection,
  apiKey: string
): AiProviderId | null {
  if (selection !== 'auto') return selection;
  return detectProviderFromKey(apiKey);
}

export function isValidModelId(model: string): boolean {
  const trimmed = model.trim();
  if (!trimmed || trimmed.length > 128) return false;
  if (trimmed.includes('..')) return false;
  return /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/.test(trimmed);
}

const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const BLOCKED_HOST_SUFFIXES = ['.localhost', '.local', '.internal', '.home.arpa', '.localdomain'];

export function normalizeCustomChatCompletionsUrl(
  rawBaseUrl: string
): { ok: true; url: string; hostname: string } | { ok: false; error: string } {
  const trimmed = rawBaseUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter an HTTPS base URL for your OpenAI-compatible API.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Enter a valid HTTPS URL (for example, https://api.together.xyz/v1).' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Custom API endpoints must use HTTPS.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Custom API endpoints cannot include embedded credentials.' };
  }

  if (parsed.search || parsed.hash) {
    return { ok: false, error: 'Remove query strings or fragments from the base URL.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.includes(':') ||
    IPV4_PATTERN.test(host) ||
    !host.includes('.') ||
    BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
  ) {
    return { ok: false, error: 'Custom API endpoints must use a public HTTPS domain name.' };
  }

  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  let targetPath: string;
  if (!cleanPath) {
    targetPath = '/v1/chat/completions';
  } else if (cleanPath.endsWith('/chat/completions')) {
    targetPath = cleanPath;
  } else {
    targetPath = `${cleanPath}/chat/completions`;
  }

  const normalized = `${parsed.origin}${targetPath}`;
  return { ok: true, url: normalized, hostname: host };
}

export function validateAiConfig(input: {
  apiKey: string;
  selection?: AiProviderSelection;
  provider?: AiProviderId;
  model?: string;
  baseUrl?: string;
}):
  | { ok: true; config: AiSessionConfig; resolvedModel: string }
  | { ok: false; error: string } {
  const apiKey = typeof input.apiKey === 'string' ? input.apiKey.trim() : '';
  if (!apiKey || apiKey.length < 8) {
    return { ok: false, error: 'Paste a valid API key to connect.' };
  }
  if (/[\s\r\n\u0000-\u001F\u007F]/.test(apiKey) || apiKey.length > 512) {
    return { ok: false, error: 'API key contains invalid whitespace or characters.' };
  }

  const selection: AiProviderSelection =
    input.provider ?? input.selection ?? 'auto';
  const resolvedProvider = resolveProviderSelection(selection, apiKey);

  if (!resolvedProvider) {
    return {
      ok: false,
      error:
        'Could not auto-detect provider from this key prefix. Choose a provider above (or Custom OpenAI-compatible).',
    };
  }

  const preset = AI_PROVIDER_PRESETS[resolvedProvider];
  const customModel = typeof input.model === 'string' ? input.model.trim() : '';

  let normalizedBaseUrl: string | undefined;
  if (resolvedProvider === 'custom') {
    const urlCheck = normalizeCustomChatCompletionsUrl(input.baseUrl ?? '');
    if (!urlCheck.ok) {
      return { ok: false, error: urlCheck.error };
    }
    normalizedBaseUrl = urlCheck.url;
    if (!customModel) {
      return { ok: false, error: 'Enter a model ID for your custom OpenAI-compatible endpoint.' };
    }
  }

  const resolvedModel = customModel || preset.defaultModel;
  if (!isValidModelId(resolvedModel)) {
    return {
      ok: false,
      error: 'Model ID contains invalid characters. Use letters, numbers, ".", "_", "-", ":", or "/".',
    };
  }

  return {
    ok: true,
    config: {
      apiKey,
      provider: resolvedProvider,
      ...(customModel ? { model: customModel } : {}),
      ...(normalizedBaseUrl ? { baseUrl: normalizedBaseUrl } : {}),
    },
    resolvedModel,
  };
}

export function getResolvedModel(config: Pick<AiSessionConfig, 'provider' | 'model'>): string {
  const trimmed = config.model?.trim();
  return trimmed || AI_PROVIDER_PRESETS[config.provider].defaultModel;
}

export function maskApiKey(apiKey: string): string {
  if (!apiKey) return '';
  if (apiKey.length <= 12) return '•'.repeat(apiKey.length);
  return `${apiKey.slice(0, 6)}…${apiKey.slice(-4)}`;
}

function stripMarkdownFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?\s*```$/i);
  if (fenced) return fenced[1].trim();
  const inlineFence = trimmed.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/i);
  if (inlineFence) return inlineFence[1].trim();
  return trimmed;
}

export function extractJsonObject(text: string): Record<string, unknown> {
  const cleaned = stripMarkdownFences(text);
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  const slice = start !== -1 && end > start ? cleaned.slice(start, end + 1) : cleaned;
  const parsed: unknown = JSON.parse(slice);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('AI response did not contain a valid JSON object.');
  }
  return parsed as Record<string, unknown>;
}

export function extractJsonArray(text: string): unknown[] {
  const cleaned = stripMarkdownFences(text);
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  const slice = start !== -1 && end > start ? cleaned.slice(start, end + 1) : cleaned;
  const parsed: unknown = JSON.parse(slice);
  if (!Array.isArray(parsed)) {
    throw new Error('AI response did not contain a valid JSON array.');
  }
  return parsed;
}
