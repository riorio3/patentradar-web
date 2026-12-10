// Patent (base record — kept compatible with persisted Zustand bookmarks)
export interface Patent {
  id: string;
  title: string;
  description: string;
  category: string;
  caseNumber: string;
  patentNumber?: string;
  patentNumbers?: string[];
  imageURL?: string;
  center?: string;
  trl?: string;
  categoryKey?: string;
  centerLabel?: string;
  isNasaCenter?: boolean;
  excerpt?: string;
  trlNumeric?: number | null;
}

// Normalized catalog entry returned by the server-side NASA catalog
export interface CatalogPatent extends Patent {
  categoryKey: string;
  categoryLabel: string;
  center: string;
  centerLabel: string;
  isNasaCenter: boolean;
  excerpt: string;
  trlNumeric: number | null;
}

export type CatalogSort = 'relevance' | 'case' | 'trl' | 'title';

export interface CatalogQueryParams {
  q?: string;
  category?: string;
  center?: string;
  sort?: CatalogSort;
  page?: number;
  pageSize?: number;
}

export interface CenterFacet {
  code: string;
  label: string;
  isNasaCenter: boolean;
  count: number;
}

export interface CatalogQueryResult {
  items: CatalogPatent[];
  total: number;
  catalogTotal: number;
  nasaCenterCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categoryCounts: Record<string, number>;
  centers: CenterFacet[];
}

// Patent Detail (scraped from NASA T2 HTML)
export interface PatentDetail {
  id: string;
  caseNumber: string;
  title: string;
  fullDescription: string;
  benefits: string[];
  applications: string[];
  images: string[];
  videos: string[];
  patentNumbers: string[];
  relatedTechnologies: string[];
}

// Patent Detail merged with normalized catalog metadata
export interface EnrichedPatentDetail extends PatentDetail {
  categoryKey: string;
  categoryLabel: string;
  center: string;
  centerLabel: string;
  isNasaCenter: boolean;
  trl?: string;
  excerpt: string;
}

// Business Analysis (BYOK Claude)
export interface BusinessAnalysis {
  id: string;
  patentId: string;
  businessIdeas: BusinessIdea[];
  targetMarkets: string[];
  competition: CompetitorInfo[];
  revenueModels: string[];
  roadmap: RoadmapStep[];
  costEstimates: CostEstimate;
  generatedAt: string;
}

export interface BusinessIdea {
  name: string;
  description: string;
  potentialScale: string;
}

export interface CompetitorInfo {
  name: string;
  description: string;
  gap: string;
}

export interface RoadmapStep {
  step: number;
  title: string;
  description: string;
}

export interface CostEstimate {
  prototyping: string;
  manufacturing: string;
  marketing: string;
  total: string;
}

// Problem Solver (BYOK Claude)
export interface ProblemSolution {
  problem: string;
  summary: string;
  matches: PatentMatch[];
  additionalSuggestions: string;
}

export interface PatentMatch {
  patentIndex: number;
  relevanceScore: number;
  explanation: string;
  applicationIdea: string;
}

export interface ProblemHistoryEntry {
  id: string;
  problem: string;
  solution: ProblemSolution;
  matchedPatents: Patent[];
  date: string;
}

export interface BusinessAnalysisHistoryEntry {
  id: string;
  patent: Patent;
  analysis: BusinessAnalysis;
  date: string;
}

// Unified Category Definition
export interface CategoryDefinition {
  key: string;
  label: string;
  apiSlug: string | null;
  aliases: string[];
}

// Legacy ElasticSearch API response (browse)
export interface ElasticSearchResult {
  _id: string;
  _source: {
    title?: string;
    abstract?: string;
    tech_desc?: string;
    category?: string;
    client_record_id?: string;
    center?: string;
    patent_number?: string;
    trl?: string;
    img1?: string;
  };
}

// Legacy NASA Search API response
export interface NASASearchResponse {
  results: (string | number | null)[][];
  count: number;
  total: number;
  perpage: number;
  page: number;
}
