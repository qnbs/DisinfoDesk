import type { MadeBy } from './models';

// --- API Interactions ---

export interface AppError {
  message: string;
  code?: string;
  stack?: string;
}

export interface AIAnalysisResponse {
  fullDescription?: string;
  originStory?: string;
  debunking?: string;
  scientificConsensus?: string;
  sources?: string[];
}

// Interfaces for Raw JSON from AI
export interface RawMediaAnalysisJSON {
  plotSummary?: string;
  hiddenSymbolism?: string;
  predictiveProgramming?: string;
  realWorldParallels?: string;
}

export interface MediaAnalysisResponse {
  madeBy?: MadeBy;
  plotSummary?: string;
  hiddenSymbolism?: string;
  predictiveProgramming?: string;
  realWorldParallels?: string;
}

export interface SatireResponse {
  title: string;
  content: string;
  madeBy?: MadeBy;
}

export interface SatireOptions {
  topic?: string;
  paranoiaLevel?: number;
  archetype?: string;
}

export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}
