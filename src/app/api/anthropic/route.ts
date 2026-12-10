import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { prompt, apiKey } = await req.json();

    if (!apiKey || typeof apiKey !== 'string' || !apiKey.startsWith('sk-ant-')) {
      return NextResponse.json(
        { error: 'Please add a valid Claude API key in the AI Key menu' },
        { status: 400 }
      );
    }

    if (!prompt || typeof prompt !== 'string' || prompt.length > 50000) {
      return NextResponse.json({ error: 'Invalid prompt' }, { status: 400 });
    }

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData?.error?.message || `API error: ${res.status}`;
      return NextResponse.json({ error: msg }, { status: res.status });
    }

    const data = await res.json();
    const text = data.content?.[0]?.text ?? '';
    return NextResponse.json({ text });
  } catch (e) {
    console.error('Anthropic API error:', e);
    return NextResponse.json({ error: 'An internal error occurred' }, { status: 500 });
  }
}
