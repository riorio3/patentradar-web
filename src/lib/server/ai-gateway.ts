import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import {
  AI_PROVIDER_PRESETS,
  type AiProviderId,
  type AiWireFormat,
  isValidModelId,
  normalizeCustomChatCompletionsUrl,
} from '../ai/providers.ts';

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function decodeIpv4MappedIpv6(lower: string): string | null {
  const dottedMatch = lower.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (dottedMatch) return dottedMatch[1];

  const hexMatch = lower.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hexMatch) {
    const hi = parseInt(hexMatch[1], 16);
    const lo = parseInt(hexMatch[2], 16);
    return `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
  }
  return null;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const cleaned = ip.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = isIP(cleaned);
  if (version === 4) {
    return isPrivateIpv4(cleaned);
  }
  if (version === 6) {
    if (cleaned === '::' || cleaned === '::1') return true;
    const mappedV4 = decodeIpv4MappedIpv6(cleaned);
    if (mappedV4) return isPrivateIpv4(mappedV4);

    const firstGroup = cleaned.split(':')[0] || '0';
    const firstWord = parseInt(firstGroup, 16);
    if (Number.isNaN(firstWord)) return true;

    // fc00::/7 (Unique Local Address)
    if ((firstWord & 0xfe00) === 0xfc00) return true;
    // fe80::/10 (Link-local) and fec0::/10 (Site-local)
    if ((firstWord & 0xffc0) === 0xfe80 || (firstWord & 0xffc0) === 0xfec0) return true;
    // ff00::/8 (Multicast)
    if ((firstWord & 0xff00) === 0xff00) return true;
    // 64:ff9b::/96 (NAT64)
    if (cleaned.startsWith('64:ff9b:')) return true;
    // 2001:db8::/32 (Documentation)
    if (cleaned.startsWith('2001:db8:') || cleaned.startsWith('2001:0db8:')) return true;
    // 100::/64 (Discard)
    if (cleaned.startsWith('100:')) return true;

    return false;
  }
  return true;
}

export type DnsLookupFn = (hostname: string) => Promise<Array<{ address: string; family: number }>>;

export async function assertPublicCustomEndpoint(
  endpointUrl: string,
  lookupFn: DnsLookupFn = (host) => lookup(host, { all: true })
): Promise<void> {
  const checked = normalizeCustomChatCompletionsUrl(endpointUrl);
  if (!checked.ok) {
    throw new Error(checked.error);
  }

  let records: Array<{ address: string; family: number }>;
  try {
    records = await lookupFn(checked.hostname);
  } catch {
    throw new Error(`Could not resolve custom API host "${checked.hostname}".`);
  }

  if (!records || records.length === 0) {
    throw new Error(`Custom API host "${checked.hostname}" did not resolve to an address.`);
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Custom API host resolves to a private or restricted network address.');
    }
  }
}

export interface BuiltProviderRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
  wireFormat: AiWireFormat;
  resolvedModel: string;
}

export function buildProviderRequest(params: {
  provider: AiProviderId;
  apiKey: string;
  prompt: string;
  model?: string;
  baseUrl?: string;
}): BuiltProviderRequest {
  const preset = AI_PROVIDER_PRESETS[params.provider];
  const resolvedModel = (params.model?.trim() || preset.defaultModel).trim();
  if (!isValidModelId(resolvedModel)) {
    throw new Error('Invalid model ID.');
  }

  if (params.provider === 'anthropic') {
    return {
      url: preset.endpoint!,
      wireFormat: 'anthropic',
      resolvedModel,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': params.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: {
        model: resolvedModel,
        max_tokens: 4096,
        messages: [{ role: 'user', content: params.prompt }],
      },
    };
  }

  if (params.provider === 'gemini') {
    const modelPath = resolvedModel.startsWith('models/')
      ? resolvedModel.slice('models/'.length)
      : resolvedModel;
    return {
      url: `${preset.endpoint}/${encodeURIComponent(modelPath)}:generateContent`,
      wireFormat: 'gemini',
      resolvedModel,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': params.apiKey,
      },
      body: {
        contents: [
          {
            role: 'user',
            parts: [{ text: params.prompt }],
          },
        ],
        generationConfig: {
          maxOutputTokens: 8192,
        },
      },
    };
  }

  let url: string;
  if (params.provider === 'custom') {
    const checked = normalizeCustomChatCompletionsUrl(params.baseUrl ?? '');
    if (!checked.ok) {
      throw new Error(checked.error);
    }
    url = checked.url;
  } else {
    url = preset.endpoint!;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${params.apiKey}`,
  };

  if (params.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://patentradar.app';
    headers['X-Title'] = 'PatentRadar';
  }

  const body: Record<string, unknown> =
    params.provider === 'openai'
      ? {
          model: resolvedModel,
          max_completion_tokens: 8192,
          messages: [{ role: 'user', content: params.prompt }],
        }
      : {
          model: resolvedModel,
          max_tokens: 4096,
          messages: [{ role: 'user', content: params.prompt }],
        };

  return {
    url,
    wireFormat: 'openai',
    resolvedModel,
    headers,
    body,
  };
}

export function extractProviderText(wireFormat: AiWireFormat, data: unknown): string {
  if (!data || typeof data !== 'object') return '';
  const obj = data as Record<string, unknown>;

  if (wireFormat === 'anthropic') {
    const content = obj.content;
    if (!Array.isArray(content)) return '';
    return content
      .filter(
        (block): block is { type?: string; text: string } =>
          Boolean(block) &&
          typeof block === 'object' &&
          (block as { type?: string }).type === 'text' &&
          typeof (block as { text?: unknown }).text === 'string'
      )
      .map((block) => block.text)
      .join('');
  }

  if (wireFormat === 'gemini') {
    const candidates = obj.candidates;
    if (!Array.isArray(candidates) || candidates.length === 0) return '';
    const first = candidates[0] as { content?: { parts?: unknown[] } } | undefined;
    const parts = first?.content?.parts;
    if (!Array.isArray(parts)) return '';
    return parts
      .filter(
        (part): part is { text: string; thought?: boolean } =>
          Boolean(part) &&
          typeof part === 'object' &&
          typeof (part as { text?: unknown }).text === 'string' &&
          (part as { thought?: unknown }).thought !== true
      )
      .map((part) => part.text)
      .join('');
  }

  // OpenAI-compatible
  const choices = obj.choices;
  if (!Array.isArray(choices) || choices.length === 0) return '';
  const message = (choices[0] as { message?: { content?: unknown } } | undefined)?.message;
  const content = message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .filter(
        (part): part is { type?: string; text: string } =>
          Boolean(part) &&
          typeof part === 'object' &&
          typeof (part as { text?: unknown }).text === 'string'
      )
      .map((part) => part.text)
      .join('');
  }
  return '';
}

export function extractProviderErrorMessage(data: unknown, status: number, apiKey: string): string {
  let raw = '';
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.error === 'string') {
      raw = obj.error;
    } else if (obj.error && typeof obj.error === 'object') {
      const nested = obj.error as Record<string, unknown>;
      if (typeof nested.message === 'string') raw = nested.message;
    } else if (typeof obj.message === 'string') {
      raw = obj.message;
    } else if (typeof obj.detail === 'string') {
      raw = obj.detail;
    }
  }

  const msg = raw.trim() || `AI provider returned HTTP ${status}`;
  if (apiKey && msg.includes(apiKey)) {
    return msg.split(apiKey).join('[redacted]');
  }
  return msg;
}
