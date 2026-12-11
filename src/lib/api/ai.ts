import type { Patent, BusinessAnalysis, ProblemSolution } from '@/types';
import {
  type AiSessionConfig,
  extractJsonArray,
  extractJsonObject,
} from '@/lib/ai/providers';

const API_URL = '/api/ai';

async function sendRequest(prompt: string, config: AiSessionConfig): Promise<string> {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      apiKey: config.apiKey,
      provider: config.provider,
      model: config.model,
      baseUrl: config.baseUrl,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || `AI API error: ${res.status}`);
  }

  const data = await res.json();
  return typeof data.text === 'string' ? data.text : '';
}

export async function analyzePatent(
  patent: Patent,
  config: AiSessionConfig
): Promise<BusinessAnalysis> {
  const prompt = `You are a business strategist analyzing NASA technology for commercialization potential.

PATENT INFORMATION:
Title: ${patent.title}
Description: ${patent.description}
Category: ${patent.category}
NASA Case Number: ${patent.caseNumber}
Technology Readiness Level: ${patent.trl ?? 'Unknown'}

Analyze this NASA patent and provide a comprehensive business analysis. Return your response in the following JSON format exactly:

{
    "businessIdeas": [
        {"name": "Idea Name", "description": "What the business would do", "potentialScale": "Small/Medium/Large"}
    ],
    "targetMarkets": ["Market 1", "Market 2", "Market 3"],
    "competition": [
        {"name": "Competitor Name", "description": "What they do", "gap": "What this NASA tech offers that they don't"}
    ],
    "revenueModels": ["Revenue model 1", "Revenue model 2"],
    "roadmap": [
        {"step": 1, "title": "Step Title", "description": "What to do"}
    ],
    "costEstimates": {
        "prototyping": "$X - $Y",
        "manufacturing": "$X - $Y",
        "marketing": "$X - $Y",
        "total": "$X - $Y"
    }
}

Provide 3-5 business ideas, 3-5 target markets, 2-4 competitors, 2-4 revenue models, and 5-7 roadmap steps.
Be specific, realistic, and actionable. Focus on practical opportunities for startups and small businesses.
Return ONLY the JSON, no additional text.`;

  const response = await sendRequest(prompt, config);
  const parsed = extractJsonObject(response);

  const businessIdeas = Array.isArray(parsed.businessIdeas)
    ? parsed.businessIdeas.map((idea) => {
        const item = (idea ?? {}) as Record<string, unknown>;
        return {
          name: String(item.name ?? 'Commercial Application'),
          description: String(item.description ?? ''),
          potentialScale: String(item.potentialScale ?? 'Medium'),
        };
      })
    : [];

  const targetMarkets = Array.isArray(parsed.targetMarkets)
    ? parsed.targetMarkets.map((m) => String(m))
    : [];

  const competition = Array.isArray(parsed.competition)
    ? parsed.competition.map((comp) => {
        const item = (comp ?? {}) as Record<string, unknown>;
        return {
          name: String(item.name ?? 'Existing Alternative'),
          description: String(item.description ?? ''),
          gap: String(item.gap ?? ''),
        };
      })
    : [];

  const revenueModels = Array.isArray(parsed.revenueModels)
    ? parsed.revenueModels.map((m) => String(m))
    : [];

  const roadmap = Array.isArray(parsed.roadmap)
    ? parsed.roadmap.map((s, i) => {
        const item = (s ?? {}) as Record<string, unknown>;
        return {
          step: i + 1,
          title: String(item.title ?? `Step ${i + 1}`),
          description: String(item.description ?? ''),
        };
      })
    : [];

  const costs = (parsed.costEstimates ?? {}) as Record<string, unknown>;

  return {
    id: crypto.randomUUID(),
    patentId: patent.id,
    businessIdeas,
    targetMarkets,
    competition,
    revenueModels,
    roadmap,
    costEstimates: {
      prototyping: String(costs.prototyping ?? 'Varies'),
      manufacturing: String(costs.manufacturing ?? 'Varies'),
      marketing: String(costs.marketing ?? 'Varies'),
      total: String(costs.total ?? 'Varies'),
    },
    generatedAt: new Date().toISOString(),
  };
}

export async function extractSearchTerms(
  problem: string,
  config: AiSessionConfig
): Promise<string[]> {
  const prompt = `Extract 3-5 search keywords from this problem description that would help find relevant NASA patents.
Focus on technical terms, materials, processes, or phenomena.

Problem: ${problem}

Return ONLY a JSON array of strings, nothing else:
["keyword1", "keyword2", "keyword3"]`;

  const response = await sendRequest(prompt, config);
  try {
    const arr = extractJsonArray(response);
    const terms = arr
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
    if (terms.length > 0) return terms;
  } catch {
    // Fall back to simple keyword extraction if the model returned non-JSON text
  }
  return problem
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9-]/g, ''))
    .filter((w) => w.length > 4)
    .slice(0, 4);
}

export async function findPatentsForProblem(
  problem: string,
  patents: Patent[],
  config: AiSessionConfig
): Promise<ProblemSolution> {
  const patentList = patents
    .slice(0, 15)
    .map(
      (p, i) => `[${i + 1}] ${p.title}
Case: ${p.caseNumber}
Category: ${p.category}
Description: ${p.description.substring(0, 300)}...`
    )
    .join('\n\n');

  const prompt = `You are a NASA technology transfer specialist helping entrepreneurs find NASA patents to solve real-world problems.

USER'S PROBLEM:
${problem}

AVAILABLE NASA PATENTS:
${patentList}

Analyze which patents could help solve this problem. Return your response in this exact JSON format:

{
    "summary": "Brief explanation of how NASA technology can help with this problem",
    "matches": [
        {
            "patentIndex": 1,
            "relevanceScore": 85,
            "explanation": "How this specific patent addresses the user's problem",
            "applicationIdea": "Concrete way to apply this technology to their situation"
        }
    ],
    "additionalSuggestions": "Any other advice or alternative approaches"
}

Rules:
- Only include patents with relevanceScore >= 60
- Sort by relevanceScore descending
- Maximum 5 matches
- Be specific about how each technology applies
- If no patents are relevant, return empty matches array with helpful summary
- Return ONLY the JSON, no additional text`;

  const response = await sendRequest(prompt, config);
  const parsed = extractJsonObject(response);

  const rawMatches = Array.isArray(parsed.matches) ? parsed.matches : [];
  const matches = rawMatches
    .map((m) => {
      const item = (m ?? {}) as Record<string, unknown>;
      const oneBasedIdx = Number(item.patentIndex);
      const score = Number(item.relevanceScore);
      return {
        patentIndex: Number.isFinite(oneBasedIdx) ? Math.round(oneBasedIdx) - 1 : -1,
        relevanceScore: Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : 0,
        explanation: String(item.explanation ?? ''),
        applicationIdea: String(item.applicationIdea ?? ''),
      };
    })
    .filter((m) => m.patentIndex >= 0 && m.patentIndex < patents.length);

  return {
    problem,
    summary: String(parsed.summary ?? 'Analysis complete.'),
    matches,
    additionalSuggestions: String(parsed.additionalSuggestions ?? ''),
  };
}
