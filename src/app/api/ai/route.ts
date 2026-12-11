import { NextRequest, NextResponse } from 'next/server';
import { isAiProviderId, validateAiConfig } from '@/lib/ai/providers';
import {
  assertPublicCustomEndpoint,
  buildProviderRequest,
  extractProviderErrorMessage,
  extractProviderText,
} from '@/lib/server/ai-gateway';

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json().catch(() => null);
    if (!payload || typeof payload !== 'object') {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const { prompt, apiKey, provider, model, baseUrl } = payload as Record<string, unknown>;

    if (!prompt || typeof prompt !== 'string' || prompt.length > 50000) {
      return NextResponse.json({ error: 'Invalid prompt' }, { status: 400 });
    }

    if (provider !== undefined && provider !== 'auto' && !isAiProviderId(provider)) {
      return NextResponse.json({ error: 'Unsupported AI provider' }, { status: 400 });
    }

    const validated = validateAiConfig({
      apiKey: typeof apiKey === 'string' ? apiKey : '',
      selection: provider === 'auto' || provider === undefined ? 'auto' : provider,
      model: typeof model === 'string' ? model : undefined,
      baseUrl: typeof baseUrl === 'string' ? baseUrl : undefined,
    });

    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const { config, resolvedModel } = validated;
    const reqSpec = buildProviderRequest({
      provider: config.provider,
      apiKey: config.apiKey,
      prompt,
      model: resolvedModel,
      baseUrl: config.baseUrl,
    });

    if (config.provider === 'custom') {
      try {
        await assertPublicCustomEndpoint(reqSpec.url);
      } catch (ssrfErr) {
        return NextResponse.json(
          {
            error:
              ssrfErr instanceof Error
                ? ssrfErr.message
                : 'Custom API endpoint failed security validation.',
          },
          { status: 400 }
        );
      }
    }

    const upstream = await fetch(reqSpec.url, {
      method: 'POST',
      headers: reqSpec.headers,
      body: JSON.stringify(reqSpec.body),
      redirect: 'error',
      signal: AbortSignal.timeout(45_000),
    });

    if (!upstream.ok) {
      const errData = await upstream.json().catch(() => ({}));
      const msg = extractProviderErrorMessage(errData, upstream.status, config.apiKey);
      const status =
        upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502;
      return NextResponse.json({ error: msg }, { status });
    }

    const data = await upstream.json().catch(() => null);
    const text = extractProviderText(reqSpec.wireFormat, data).trim();

    if (!text) {
      return NextResponse.json(
        {
          error:
            'The AI provider returned an empty response. Try again or pick another model in your AI Key settings.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      text,
      provider: config.provider,
      model: reqSpec.resolvedModel,
    });
  } catch (e) {
    const isTimeout = e instanceof Error && e.name === 'TimeoutError';
    console.error('AI gateway error:', e instanceof Error ? e.message : 'Unknown error');
    return NextResponse.json(
      {
        error: isTimeout
          ? 'The AI provider timed out. Try again or use a faster model.'
          : 'Could not reach the selected AI provider. Check your key, model, and endpoint.',
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
