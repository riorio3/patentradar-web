import type { Metadata } from 'next';
import { SolveClient } from '@/components/solve-client';

export const metadata: Metadata = {
  title: 'Problem Solver',
  description:
    'Match engineering and product challenges against 600+ licensable NASA patents using your optional API key from OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, or any OpenAI-compatible provider.',
  alternates: { canonical: '/solve' },
};

export default function ProblemSolverPage() {
  return <SolveClient />;
}
