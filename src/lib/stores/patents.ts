'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Patent,
  BusinessAnalysis,
  ProblemHistoryEntry,
  BusinessAnalysisHistoryEntry,
} from '@/types';
import type { AiSessionConfig } from '@/lib/ai/providers';

interface PatentStore {
  savedPatents: Patent[];
  savePatent: (patent: Patent) => void;
  removePatent: (patent: Patent) => void;
  clearSavedPatents: () => void;
  isSaved: (patent: Patent) => boolean;

  aiConfig: AiSessionConfig | null;
  setAiConfig: (config: AiSessionConfig) => void;
  clearAiConfig: () => void;

  problemHistory: ProblemHistoryEntry[];
  addProblemEntry: (entry: Omit<ProblemHistoryEntry, 'id' | 'date'>) => void;
  deleteProblemEntry: (id: string) => void;
  clearProblemHistory: () => void;

  analysisHistory: BusinessAnalysisHistoryEntry[];
  addAnalysisEntry: (patent: Patent, analysis: BusinessAnalysis) => void;
  deleteAnalysisEntry: (id: string) => void;
  clearAnalysisHistory: () => void;

  clearAllData: () => void;
}

export const usePatentStore = create<PatentStore>()(
  persist(
    (set, get) => ({
      savedPatents: [],
      savePatent: (patent) =>
        set((s) => {
          if (s.savedPatents.some((p) => p.caseNumber === patent.caseNumber)) return s;
          return { savedPatents: [patent, ...s.savedPatents] };
        }),
      removePatent: (patent) =>
        set((s) => ({
          savedPatents: s.savedPatents.filter((p) => p.caseNumber !== patent.caseNumber),
        })),
      clearSavedPatents: () => set({ savedPatents: [] }),
      isSaved: (patent) => get().savedPatents.some((p) => p.caseNumber === patent.caseNumber),

      aiConfig: null,
      setAiConfig: (config) => set({ aiConfig: config }),
      clearAiConfig: () => set({ aiConfig: null }),

      problemHistory: [],
      addProblemEntry: (entry) =>
        set((s) => ({
          problemHistory: [
            { ...entry, id: crypto.randomUUID(), date: new Date().toISOString() },
            ...s.problemHistory,
          ].slice(0, 20),
        })),
      deleteProblemEntry: (id) =>
        set((s) => ({
          problemHistory: s.problemHistory.filter((e) => e.id !== id),
        })),
      clearProblemHistory: () => set({ problemHistory: [] }),

      analysisHistory: [],
      addAnalysisEntry: (patent, analysis) =>
        set((s) => ({
          analysisHistory: [
            { id: crypto.randomUUID(), patent, analysis, date: new Date().toISOString() },
            ...s.analysisHistory,
          ].slice(0, 50),
        })),
      deleteAnalysisEntry: (id) =>
        set((s) => ({
          analysisHistory: s.analysisHistory.filter((e) => e.id !== id),
        })),
      clearAnalysisHistory: () => set({ analysisHistory: [] }),

      clearAllData: () =>
        set({
          savedPatents: [],
          problemHistory: [],
          analysisHistory: [],
        }),
    }),
    {
      name: 'patent-radar-store',
      partialize: (state) => {
        const { aiConfig: _sessionOnlyAiConfig, ...rest } = state;
        void _sessionOnlyAiConfig;
        return rest;
      },
    }
  )
);
