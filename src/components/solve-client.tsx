'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { extractSearchTerms, findPatentsForProblem } from '@/lib/api/anthropic';
import { searchCatalogForSolver } from '@/lib/api/nasa';
import { interleavePatentBatches } from '@/lib/server/catalog-query';
import { normalizeNasaImageUrl } from '@/lib/utils/text';
import { usePatentStore } from '@/lib/stores/patents';
import { useIsHydrated } from '@/lib/hooks/use-hydrated';
import type { Patent, ProblemSolution, PatentMatch } from '@/types';
import { ClockIcon, HourglassIcon, KeyIcon } from '@/components/icons';

const EXAMPLE_PROMPTS = [
  'I need to cool high-density electronics without mechanical fans',
  'Lightweight, optically clear thermal insulation for extreme heat barriers',
  'Real-time 3D terrain hazard mapping for autonomous drone landings in dust or darkness',
  'Fast-charging solid-state energy storage without flammable liquid electrolytes',
  'Detect structural cracks or composite fatigue automatically without disassembly',
  'Purify water in remote off-grid environments without chemical additives',
];

function MatchRow({ patent, match }: { patent: Patent; match: PatentMatch }) {
  const [imgError, setImgError] = useState(false);
  const safeImageUrl = normalizeNasaImageUrl(patent.imageURL);
  const scoreClass =
    match.relevanceScore >= 85
      ? 'bg-[var(--green-bg)] text-[var(--green-ink)] border-[var(--green-ink)]/30'
      : match.relevanceScore >= 70
        ? 'bg-[var(--amber-bg)] text-[var(--amber-ink)] border-[var(--amber-border)]/40'
        : 'bg-[var(--mat)] text-[var(--ink)] border-[var(--rule)]';

  return (
    <article className="bg-[var(--surface)] border border-[var(--rule)] hover:border-[var(--ink)] transition-colors p-4 flex flex-col sm:flex-row gap-4 items-start">
      <Link
        href={`/patent/${encodeURIComponent(patent.caseNumber)}`}
        tabIndex={-1}
        aria-hidden="true"
        className="relative w-full sm:w-28 aspect-[16/10] sm:aspect-auto sm:h-20 bg-[var(--mat)] border border-[var(--rule)] overflow-hidden shrink-0"
      >
        {safeImageUrl && !imgError ? (
          <Image
            src={safeImageUrl}
            alt={patent.title}
            fill
            sizes="(max-width: 640px) 100vw, 112px"
            className="object-cover"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <span className="w-full h-full grid place-items-center font-mono text-[10px] text-[var(--muted)]">
            {patent.caseNumber}
          </span>
        )}
      </Link>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <span className="font-mono text-[11px] font-semibold text-[var(--red)]">
            {patent.caseNumber}
            {patent.center ? ` · ${patent.center}` : ''}
          </span>
          <span
            className={`font-mono text-[10.5px] font-semibold px-2 py-0.5 border ${scoreClass}`}
          >
            {match.relevanceScore}% MATCH
          </span>
        </div>

        <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--ink)] leading-snug mb-1.5">
          <Link
            href={`/patent/${encodeURIComponent(patent.caseNumber)}`}
            className="hover:text-[var(--red)] transition-colors"
          >
            {patent.title}
          </Link>
        </h3>

        <p className="text-sm text-[var(--ink-soft)] leading-relaxed mb-2">
          {match.explanation}
        </p>

        <p className="text-xs text-[var(--muted)] bg-[var(--paper)] border border-[var(--rule)] px-3 py-2">
          <strong className="font-mono uppercase text-[10px] text-[var(--navy)] mr-1.5">
            Application Idea:
          </strong>
          {match.applicationIdea}
        </p>
      </div>
    </article>
  );
}

export function SolveClient() {
  const store = usePatentStore();
  const mounted = useIsHydrated();
  const hasKey = mounted && Boolean(store.apiKey);
  const history = mounted ? store.problemHistory : [];

  const [inlineKey, setInlineKey] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);
  const [problemInput, setProblemInput] = useState('');
  const [submittedProblem, setSubmittedProblem] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [phase, setPhase] = useState('');
  const [solution, setSolution] = useState<ProblemSolution | null>(null);
  const [matchedPatents, setMatchedPatents] = useState<Patent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const connectInlineKey = () => {
    const trimmed = inlineKey.trim();
    if (!trimmed.startsWith('sk-ant-')) {
      setKeyError('Anthropic API keys start with sk-ant-');
      return;
    }
    store.setApiKey(trimmed);
    setInlineKey('');
    setKeyError(null);
    setError(null);
  };

  const runSearch = async () => {
    const problem = problemInput.trim();
    if (!problem || isSearching) return;
    if (!store.apiKey) {
      setKeyError('Connect a Claude API key in the banner above to run Problem Solver.');
      return;
    }

    setIsSearching(true);
    setError(null);
    setKeyError(null);
    setSolution(null);
    setMatchedPatents([]);
    setShowHistory(false);
    setSubmittedProblem(problem);

    try {
      setPhase('Extracting technical search keywords…');
      const keywords = await extractSearchTerms(problem, store.apiKey);

      setPhase('Searching 600+ NASA patents…');
      const batches = await Promise.all(
        keywords.slice(0, 4).map((kw) => searchCatalogForSolver(kw, 12).catch(() => []))
      );
      const candidates = interleavePatentBatches(batches, 15);
      setMatchedPatents(candidates);

      if (candidates.length === 0) {
        setSolution({
          problem,
          summary: 'No matching NASA patents were found for those technical terms.',
          matches: [],
          additionalSuggestions:
            'Try describing the physical mechanism, material, or sensor constraint directly, or browse the full Catalog.',
        });
        setIsSearching(false);
        return;
      }

      setPhase('Ranking top patent matches…');
      const result = await findPatentsForProblem(problem, candidates, store.apiKey);
      setSolution(result);
      store.addProblemEntry({ problem, solution: result, matchedPatents: candidates });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsSearching(false);
    }
  };

  const reset = () => {
    setProblemInput('');
    setSubmittedProblem('');
    setSolution(null);
    setMatchedPatents([]);
    setError(null);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b-[1.5px] border-[var(--ink)] mb-6">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-2">
            Optional Power-User Tool · Bring Your Own Claude Key
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)] leading-none">
            Engineering Problem Solver
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="inline-flex items-center gap-1.5 border border-[var(--ink)] bg-[var(--surface)] hover:bg-[var(--mat)] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase"
            >
              <ClockIcon size={13} />
              <span>History ({history.length})</span>
            </button>
          )}
          {(solution || error) && (
            <button
              type="button"
              onClick={reset}
              className="border border-[var(--rule)] bg-[var(--surface)] hover:border-[var(--ink)] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-[var(--muted)] hover:text-[var(--ink)]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Upfront Honest BYOK Status Banner (zero surprise dead-end error walls!) */}
      <section
        className={`border-[1.5px] p-4 sm:p-5 mb-6 ${
          hasKey
            ? 'bg-[var(--green-bg)] border-[var(--green-ink)]'
            : 'bg-[var(--amber-bg)] border-[var(--amber-border)]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--ink)] flex items-center gap-2">
              <KeyIcon size={15} />
              {hasKey
                ? 'Claude API Key active for this session'
                : 'Optional feature — add your own Claude API key to run AI matching'}
            </p>
            <p className="text-xs sm:text-[13px] text-[var(--ink-soft)] leading-relaxed">
              {hasKey
                ? 'Your key is held strictly in browser memory (cleared on refresh). Describe your technical challenge below.'
                : 'You can browse and search all 600+ NASA patents free in the Catalog without a key. Paste an Anthropic key right here if you want AI problem matching.'}
            </p>
          </div>

          {hasKey ? (
            <button
              type="button"
              onClick={() => store.clearApiKey()}
              className="font-mono text-[11px] uppercase underline text-[var(--ink)] hover:text-[var(--red)] shrink-0"
            >
              Disconnect Key
            </button>
          ) : (
            <a
              href="https://console.anthropic.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[11px] uppercase underline text-[var(--navy)] shrink-0"
            >
              Get Key at Anthropic ↗
            </a>
          )}
        </div>

        {!hasKey && (
          <div className="mt-3.5 flex flex-col sm:flex-row gap-2">
            <label htmlFor="solver-key-input" className="sr-only">
              Anthropic API Key
            </label>
            <input
              id="solver-key-input"
              type="password"
              value={inlineKey}
              onChange={(e) => {
                setInlineKey(e.target.value);
                if (keyError) setKeyError(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && connectInlineKey()}
              placeholder="sk-ant-api03-..."
              autoComplete="off"
              className="flex-1 border-[1.5px] border-[var(--ink)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
            />
            <button
              type="button"
              onClick={connectInlineKey}
              disabled={!inlineKey.trim()}
              className="bg-[var(--ink)] hover:bg-[#262A30] text-white px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.05em] border-[1.5px] border-[var(--ink)] transition-colors disabled:opacity-100 disabled:bg-[var(--mat)] disabled:text-[var(--muted)] disabled:border-[var(--rule)] disabled:hover:bg-[var(--mat)] disabled:cursor-not-allowed"
            >
              Connect Key
            </button>
          </div>
        )}

        {keyError && (
          <p className="mt-2 font-mono text-xs text-[var(--red)]">{keyError}</p>
        )}
      </section>

      {/* History Drawer */}
      {showHistory && history.length > 0 && (
        <section className="mb-6 bg-[var(--surface)] border-[1.5px] border-[var(--ink)] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.06em]">
              Previous Queries
            </h2>
            <button
              type="button"
              onClick={() => {
                store.clearProblemHistory();
                setShowHistory(false);
              }}
              className="font-mono text-[11px] text-[var(--red)] underline"
            >
              Clear History
            </button>
          </div>
          {history.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => {
                setProblemInput(entry.problem);
                setSubmittedProblem(entry.problem);
                setSolution(entry.solution);
                setMatchedPatents(entry.matchedPatents);
                setShowHistory(false);
              }}
              className="w-full text-left p-3 bg-[var(--paper)] border border-[var(--rule)] hover:border-[var(--ink)] transition-colors"
            >
              <p className="font-[family-name:var(--font-display)] font-semibold text-sm text-[var(--ink)] line-clamp-1">
                {entry.problem}
              </p>
              <div className="mt-1 flex items-center justify-between font-mono text-[10.5px] text-[var(--muted)]">
                <span>{entry.solution.matches.length} matched patents</span>
                <span>{new Date(entry.date).toLocaleDateString()}</span>
              </div>
            </button>
          ))}
        </section>
      )}

      {/* Problem Input Box */}
      <section className="bg-[var(--surface)] border-2 border-[var(--ink)] p-5 mb-6">
        <label
          htmlFor="solver-problem-input"
          className="block font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-2"
        >
          Describe Your Engineering or Product Challenge
        </label>
        <textarea
          id="solver-problem-input"
          value={problemInput}
          onChange={(e) => setProblemInput(e.target.value)}
          placeholder="Example: I need a lightweight, optically clear thermal insulator for skylight glazing or EV battery thermal barriers..."
          rows={3}
          className="w-full border border-[var(--rule)] bg-[var(--paper)] p-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:outline-none focus:border-[var(--ink)] resize-y"
        />

        <div className="mt-3 mb-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--muted)] mb-2">
            Example Prompts
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {EXAMPLE_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setProblemInput(prompt)}
                className="text-left p-2.5 bg-[var(--paper)] border border-[var(--rule)] hover:border-[var(--ink)] hover:bg-[var(--mat)] text-xs text-[var(--ink-soft)] leading-snug transition-colors"
              >
                “{prompt}”
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={runSearch}
          disabled={!problemInput.trim() || isSearching || !hasKey}
          className="w-full bg-[var(--red)] hover:bg-[var(--red-hover)] text-white py-3 px-4 font-mono text-xs font-semibold uppercase tracking-[0.06em] border border-[var(--red)] transition-colors disabled:opacity-100 disabled:bg-[var(--mat)] disabled:text-[var(--muted)] disabled:border-[var(--rule)] disabled:hover:bg-[var(--mat)] disabled:cursor-not-allowed"
        >
          {isSearching
            ? phase
            : hasKey
              ? 'Match NASA Patents →'
              : 'Connect Claude API Key Above to Run'}
        </button>
      </section>

      {/* Searching Indicator */}
      {isSearching && (
        <div className="border border-[var(--ink)] bg-[var(--surface)] p-8 text-center flex flex-col items-center gap-3">
          <span className="animate-spin text-[var(--red)]">
            <HourglassIcon size={22} />
          </span>
          <p className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--ink)]">
            {phase}
          </p>
        </div>
      )}

      {/* Error */}
      {error && !isSearching && (
        <div className="border-2 border-[var(--red)] bg-[var(--surface)] p-5 space-y-2">
          <p className="font-mono text-xs font-semibold uppercase text-[var(--red)]">
            Matching Error
          </p>
          <p className="text-sm text-[var(--ink-soft)]">{error}</p>
        </div>
      )}

      {/* Results */}
      {solution && !isSearching && (
        <section className="space-y-4">
          <div className="bg-[var(--surface)] border-[1.5px] border-[var(--ink)] p-5">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--red)] mb-1.5">
              Analysis for “{submittedProblem}”
            </p>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
              {solution.summary}
            </p>
          </div>

          {solution.matches.length > 0 ? (
            <div className="space-y-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                Matched NASA Patents ({solution.matches.length})
              </p>
              {solution.matches.map((match, idx) => {
                const patent = matchedPatents[match.patentIndex];
                if (!patent) return null;
                return <MatchRow key={`${patent.caseNumber}-${idx}`} patent={patent} match={match} />;
              })}
            </div>
          ) : (
            <div className="border border-dashed border-[var(--ink)] bg-[var(--surface)] p-6 text-center">
              <p className="text-sm text-[var(--muted)] mb-3">
                No high-confidence patent matches were returned for this query.
              </p>
              <Link
                href="/"
                className="inline-block bg-[var(--ink)] text-white px-4 py-2 font-mono text-xs uppercase font-semibold"
              >
                Browse Full Catalog →
              </Link>
            </div>
          )}

          {solution.additionalSuggestions && (
            <div className="bg-[var(--mat)] border border-[var(--rule)] p-4">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--navy)] mb-1">
                Additional Licensing Tip
              </p>
              <p className="text-xs leading-relaxed text-[var(--ink-soft)]">
                {solution.additionalSuggestions}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
