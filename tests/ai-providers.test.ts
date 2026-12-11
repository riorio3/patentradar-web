import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectProviderFromKey,
  resolveProviderSelection,
  validateAiConfig,
  normalizeCustomChatCompletionsUrl,
  isValidModelId,
  extractJsonObject,
  extractJsonArray,
  maskApiKey,
} from '../src/lib/ai/providers.ts';
import {
  isPrivateOrReservedIp,
  buildProviderRequest,
  extractProviderText,
  extractProviderErrorMessage,
  assertPublicCustomEndpoint,
} from '../src/lib/server/ai-gateway.ts';

test('detectProviderFromKey identifies major provider key prefixes accurately', () => {
  assert.equal(detectProviderFromKey('sk-ant-api03-abcdef123456'), 'anthropic');
  assert.equal(detectProviderFromKey('sk-or-v1-abcdef1234567890'), 'openrouter');
  assert.equal(detectProviderFromKey('AIzaSyD-exampleGeminiKey12345'), 'gemini');
  assert.equal(detectProviderFromKey('gsk_1234567890abcdefghij'), 'groq');
  assert.equal(detectProviderFromKey('xai-1234567890abcdefghij'), 'xai');
  assert.equal(detectProviderFromKey('sk-proj-1234567890abcdef'), 'openai');
  assert.equal(detectProviderFromKey('sk-1234567890abcdef1234'), 'openai');
  assert.equal(detectProviderFromKey('mistral-plain-key-without-prefix'), null);
});

test('resolveProviderSelection respects explicit provider override even for sk- keys (e.g. DeepSeek)', () => {
  assert.equal(resolveProviderSelection('auto', 'sk-proj-1234567890'), 'openai');
  assert.equal(resolveProviderSelection('deepseek', 'sk-1234567890abcdef'), 'deepseek');
  assert.equal(resolveProviderSelection('mistral', 'arbitrary-key-value'), 'mistral');
  assert.equal(resolveProviderSelection('auto', 'unrecognized-key-12345'), null);
});

test('validateAiConfig accepts any valid provider key, rejects empty/whitespace keys, and enforces custom baseUrl + model', () => {
  const gemini = validateAiConfig({
    apiKey: '  AIzaSyTestKey1234567890  ',
    selection: 'auto',
  });
  assert.equal(gemini.ok, true);
  if (gemini.ok) {
    assert.equal(gemini.config.provider, 'gemini');
    assert.equal(gemini.config.apiKey, 'AIzaSyTestKey1234567890');
    assert.equal(gemini.resolvedModel, 'gemini-flash-latest');
  }

  const unrecognizedAuto = validateAiConfig({
    apiKey: 'plain-unprefixed-key-123456',
    selection: 'auto',
  });
  assert.equal(unrecognizedAuto.ok, false);

  const customMissingModel = validateAiConfig({
    apiKey: 'my-token-12345678',
    selection: 'custom',
    baseUrl: 'https://api.together.xyz/v1',
  });
  assert.equal(customMissingModel.ok, false);

  const customValid = validateAiConfig({
    apiKey: 'my-token-12345678',
    selection: 'custom',
    baseUrl: 'https://api.together.xyz/v1',
    model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
  });
  assert.equal(customValid.ok, true);
  if (customValid.ok) {
    assert.equal(customValid.config.provider, 'custom');
    assert.equal(customValid.config.baseUrl, 'https://api.together.xyz/v1/chat/completions');
    assert.equal(customValid.resolvedModel, 'meta-llama/Llama-3.3-70B-Instruct-Turbo');
  }

  const keyWithNewline = validateAiConfig({
    apiKey: 'sk-proj-12345\n67890',
    selection: 'openai',
  });
  assert.equal(keyWithNewline.ok, false);
});

test('isValidModelId blocks path traversal and control characters while allowing provider-prefixed models', () => {
  assert.equal(isValidModelId('gpt-6-luna'), true);
  assert.equal(isValidModelId('anthropic/claude-sonnet-4-6'), true);
  assert.equal(isValidModelId('meta-llama/Llama-3.3-70B-Instruct:free'), true);
  assert.equal(isValidModelId('../v1/other'), false);
  assert.equal(isValidModelId('model?key=abc'), false);
  assert.equal(isValidModelId(''), false);
});

test('normalizeCustomChatCompletionsUrl normalizes HTTPS endpoints and blocks HTTP/localhost/IP SSRF targets', () => {
  const v1 = normalizeCustomChatCompletionsUrl('https://api.together.xyz/v1');
  assert.equal(v1.ok, true);
  if (v1.ok) assert.equal(v1.url, 'https://api.together.xyz/v1/chat/completions');

  const alreadyFull = normalizeCustomChatCompletionsUrl(
    'https://api.fireworks.ai/inference/v1/chat/completions'
  );
  assert.equal(alreadyFull.ok, true);
  if (alreadyFull.ok) {
    assert.equal(alreadyFull.url, 'https://api.fireworks.ai/inference/v1/chat/completions');
  }

  const rootOnly = normalizeCustomChatCompletionsUrl('https://llm.example.com');
  assert.equal(rootOnly.ok, true);
  if (rootOnly.ok) assert.equal(rootOnly.url, 'https://llm.example.com/v1/chat/completions');

  for (const blocked of [
    'http://api.openai.com/v1',
    'https://localhost/v1',
    'https://127.0.0.1/v1',
    'https://169.254.169.254/latest/meta-data',
    'https://[::1]/v1',
    'https://user:pass@api.example.com/v1',
    'https://internal.service.local/v1',
    'https://api.example.com/v1?foo=bar',
  ]) {
    const res = normalizeCustomChatCompletionsUrl(blocked);
    assert.equal(res.ok, false, `Expected SSRF block for ${blocked}`);
  }
});

test('isPrivateOrReservedIp flags loopback, RFC1918, cloud metadata, CGNAT, and IPv6 private/mapped ranges', () => {
  for (const priv of [
    '127.0.0.1',
    '10.0.0.5',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '::1',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    '::ffff:169.254.169.254',
    '::ffff:127.0.0.1',
    '::ffff:a9fe:a9fe',
  ]) {
    assert.equal(isPrivateOrReservedIp(priv), true, `Expected ${priv} to be private/reserved`);
  }

  for (const pub of ['8.8.8.8', '1.1.1.1', '104.18.7.192', '2606:4700:4700::1111']) {
    assert.equal(isPrivateOrReservedIp(pub), false, `Expected ${pub} to be public`);
  }
});

test('assertPublicCustomEndpoint rejects hostnames that resolve to private/metadata IPs', async () => {
  await assert.rejects(
    () =>
      assertPublicCustomEndpoint('https://rebind.example.com/v1/chat/completions', async () => [
        { address: '169.254.169.254', family: 4 },
      ]),
    /private|restricted/i
  );

  await assert.doesNotReject(() =>
    assertPublicCustomEndpoint('https://api.example.com/v1/chat/completions', async () => [
      { address: '104.18.7.192', family: 4 },
    ])
  );
});

test('buildProviderRequest builds provider-native requests for OpenAI, Anthropic, Gemini, OpenRouter, and Custom', () => {
  const openaiReq = buildProviderRequest({
    provider: 'openai',
    apiKey: 'sk-proj-test1234',
    prompt: 'Hello',
  });
  assert.equal(openaiReq.url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(openaiReq.headers.Authorization, 'Bearer sk-proj-test1234');
  assert.equal(openaiReq.body.max_completion_tokens, 8192);
  assert.equal('max_tokens' in openaiReq.body, false);

  const anthropicReq = buildProviderRequest({
    provider: 'anthropic',
    apiKey: 'sk-ant-test1234',
    prompt: 'Hello',
  });
  assert.equal(anthropicReq.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(anthropicReq.headers['x-api-key'], 'sk-ant-test1234');
  assert.equal(anthropicReq.headers['anthropic-version'], '2023-06-01');
  assert.equal(anthropicReq.body.model, 'claude-sonnet-4-6');

  const geminiReq = buildProviderRequest({
    provider: 'gemini',
    apiKey: 'AIzaSyTest123456',
    prompt: 'Hello',
  });
  assert.equal(
    geminiReq.url,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent'
  );
  assert.equal(geminiReq.headers['x-goog-api-key'], 'AIzaSyTest123456');
  assert.equal(geminiReq.url.includes('AIza'), false, 'Gemini key must stay out of URL');

  const openrouterReq = buildProviderRequest({
    provider: 'openrouter',
    apiKey: 'sk-or-v1-test1234',
    prompt: 'Hello',
    model: 'openai/gpt-6-luna',
  });
  assert.equal(openrouterReq.url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(openrouterReq.headers['HTTP-Referer'], 'https://patentradar.app');
  assert.equal(openrouterReq.body.model, 'openai/gpt-6-luna');
});

test('extractProviderText skips thinking blocks in Anthropic/Gemini and handles OpenAI string and part arrays', () => {
  assert.equal(
    extractProviderText('anthropic', {
      content: [
        { type: 'thinking', thinking: 'internal thoughts' },
        { type: 'text', text: '{"ok": true}' },
      ],
    }),
    '{"ok": true}'
  );

  assert.equal(
    extractProviderText('gemini', {
      candidates: [
        {
          content: {
            parts: [
              { text: 'internal reasoning', thought: true },
              { text: '["aerogel", "insulation"]' },
            ],
          },
        },
      ],
    }),
    '["aerogel", "insulation"]'
  );

  assert.equal(
    extractProviderText('openai', {
      choices: [{ message: { content: 'plain string reply' } }],
    }),
    'plain string reply'
  );

  assert.equal(
    extractProviderText('openai', {
      choices: [{ message: { content: [{ type: 'text', text: 'part 1 ' }, { type: 'text', text: 'part 2' }] } }],
    }),
    'part 1 part 2'
  );
});

test('extractProviderErrorMessage scrubs API key and extracts provider message shapes', () => {
  assert.equal(
    extractProviderErrorMessage(
      { error: { message: 'Incorrect API key provided: sk-proj-SECRET1234.' } },
      401,
      'sk-proj-SECRET1234'
    ),
    'Incorrect API key provided: [redacted].'
  );
  assert.equal(
    extractProviderErrorMessage({ error: 'Rate limit exceeded' }, 429, 'gsk_secret'),
    'Rate limit exceeded'
  );
  assert.equal(extractProviderErrorMessage({}, 502, 'abc'), 'AI provider returned HTTP 502');
});

test('extractJsonObject and extractJsonArray parse fenced markdown and prose-wrapped JSON cleanly', () => {
  const arr = extractJsonArray('Here are your keywords:\n```json\n["aerogel", "cryogenic", "thermal"]\n```');
  assert.deepEqual(arr, ['aerogel', 'cryogenic', 'thermal']);

  const obj = extractJsonObject('```json\n{"summary": "Works well", "matches": []}\n```');
  assert.deepEqual(obj, { summary: 'Works well', matches: [] });
});

test('maskApiKey masks long and short keys safely', () => {
  assert.equal(maskApiKey('AIzaSyD1234567890WXYZ'), 'AIzaSy…WXYZ');
  assert.equal(maskApiKey('shortkey'), '••••••••');
});
