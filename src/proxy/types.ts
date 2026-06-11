export interface RoundData {
  round: number;
  timestamp: string;
  model: string;
  contextPct: number;
  credits: number;
  totalTokens: number;
  outputTokens: number;
  inputTokens: number;
  cacheRead: number;
  cacheWrite: number;
}

export interface SessionSummary {
  totalRounds: number;
  totalInput: number;
  totalOutput: number;
  totalCacheRead: number;
  totalCacheWrite: number;
  totalCredits: number;
  apiCost: number;
  creditCost: number;
  ratio: number;
}

export interface SessionData {
  id: string;
  startTime: string;
  label: string;
  rounds: RoundData[];
  summary: SessionSummary;
}
