import type { RoundData, SessionSummary } from "../proxy/types.js";

const CONTEXT_WINDOW = 1_000_000;
const PRICES = { input: 5.0, output: 25.0, cacheRead: 0.5, cacheWrite: 6.25 };
const CREDIT_PRICE = 0.04;
const USER_MSG_OVERHEAD = 100;

export function calculateRound(
  contextPct: number,
  credits: number,
  model: string,
  prevTotal: number,
  prevInput: number,
  roundNum: number
): RoundData {
  const totalTokens = Math.round(CONTEXT_WINDOW * contextPct / 100);

  let outputTokens: number;
  if (roundNum === 1) {
    // First round: most tokens are system prompt + user message (input)
    // Output is typically small (model's first reply)
    // Estimate output as ~5% of total for first round
    outputTokens = Math.round(totalTokens * 0.05);
  } else {
    const delta = totalTokens - prevTotal;
    outputTokens = Math.max(0, delta - USER_MSG_OVERHEAD);
  }

  const inputTokens = Math.max(0, totalTokens - outputTokens);
  const cacheRead = roundNum > 1 ? prevInput : 0;
  const cacheWrite = Math.max(0, inputTokens - cacheRead);

  return {
    round: roundNum,
    timestamp: new Date().toISOString(),
    model,
    contextPct,
    credits,
    totalTokens,
    outputTokens,
    inputTokens,
    cacheRead,
    cacheWrite,
  };
}

export function calculateSummary(rounds: RoundData[]): SessionSummary {
  const totals = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, credits: 0 };

  for (const r of rounds) {
    totals.input += r.inputTokens;
    totals.output += r.outputTokens;
    totals.cacheRead += r.cacheRead;
    totals.cacheWrite += r.cacheWrite;
    totals.credits += r.credits;
  }

  const apiCost =
    (totals.input * PRICES.input +
      totals.output * PRICES.output +
      totals.cacheRead * PRICES.cacheRead +
      totals.cacheWrite * PRICES.cacheWrite) / 1_000_000;

  const creditCost = totals.credits * CREDIT_PRICE;
  const ratio = creditCost > 0 ? apiCost / creditCost : 0;

  return {
    totalRounds: rounds.length,
    totalInput: totals.input,
    totalOutput: totals.output,
    totalCacheRead: totals.cacheRead,
    totalCacheWrite: totals.cacheWrite,
    totalCredits: Math.round(totals.credits * 10000) / 10000,
    apiCost: Math.round(apiCost * 10000) / 10000,
    creditCost: Math.round(creditCost * 10000) / 10000,
    ratio: Math.round(ratio * 10) / 10,
  };
}
