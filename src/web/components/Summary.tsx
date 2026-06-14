interface SessionSummary {
  totalRounds: number; totalInput: number; totalOutput: number;
  totalCacheRead: number; totalCacheWrite: number; totalCredits: number;
  apiCost: number; creditCost: number; ratio: number;
}

export function Summary({ summary }: { summary: SessionSummary }) {
  const totalTokens = summary.totalInput + summary.totalOutput;
  const tokensPerCredit = summary.totalCredits > 0 ? Math.round(totalTokens / summary.totalCredits) : 0;
  const cacheRatio = summary.totalInput > 0 ? Math.round((summary.totalCacheRead / summary.totalInput) * 100) : 0;
  const savings = summary.apiCost - summary.creditCost;

  return (
    <div className="space-y-4">
      {/* Core insight: credit vs API cost */}
      <div className="bg-gradient-to-r from-gray-800 to-gray-800/80 rounded-lg p-5 border border-gray-700">
        <h3 className="text-sm text-gray-400 mb-4 uppercase tracking-wider">💰 Credit vs API Cost</h3>
        <div className="grid grid-cols-3 gap-6 items-center">
          <div className="text-center">
            <div className="text-xs text-gray-500 mb-1">You Paid (Credits)</div>
            <div className="text-3xl font-bold text-green-400 font-mono">${summary.creditCost.toFixed(4)}</div>
            <div className="text-sm text-gray-500 mt-1">{summary.totalCredits.toFixed(2)} credits × $0.04</div>
          </div>
          <div className="text-center">
            <div className="text-xs text-gray-500 mb-1">Discount</div>
            <div className="text-5xl font-black text-amber-400 font-mono">{summary.ratio}x</div>
            <div className="text-sm text-green-400 mt-1">saved ${savings.toFixed(2)}</div>
          </div>
          <div className="text-center">
            <div className="text-xs text-gray-500 mb-1">API Equivalent</div>
            <div className="text-3xl font-bold text-red-400/80 font-mono line-through decoration-2">${summary.apiCost.toFixed(4)}</div>
            <div className="text-sm text-gray-500 mt-1">if calling Claude API directly</div>
          </div>
        </div>
      </div>

      {/* Credit to Token relationship */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <h3 className="text-sm text-gray-400 mb-3 uppercase tracking-wider">🔢 Token Breakdown</h3>
          <div className="space-y-3">
            <Row label="Total Tokens" value={totalTokens.toLocaleString()} />
            <Row label="Input Tokens" value={summary.totalInput.toLocaleString()} sub={`(${Math.round(summary.totalInput / totalTokens * 100)}%)`} />
            <Row label="Output Tokens" value={summary.totalOutput.toLocaleString()} sub={`(${Math.round(summary.totalOutput / totalTokens * 100)}%)`} />
            <div className="border-t border-gray-700 pt-2">
              <Row label="Tokens per Credit" value={tokensPerCredit.toLocaleString()} highlight />
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <h3 className="text-sm text-gray-400 mb-3 uppercase tracking-wider">⚡ Cache Efficiency</h3>
          <div className="space-y-3">
            <Row label="Cache Read" value={summary.totalCacheRead.toLocaleString()} sub={`(${cacheRatio}% of input)`} />
            <Row label="Cache Write" value={summary.totalCacheWrite.toLocaleString()} />
            <div className="border-t border-gray-700 pt-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-400">Cache Hit Rate</span>
                <span className="text-xl font-bold text-cyan-400 font-mono">{cacheRatio}%</span>
              </div>
              <div className="mt-2 h-2 bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${cacheRatio}%` }} />
              </div>
              <div className="text-xs text-gray-500 mt-1">
                Cache read pays $0.50/M vs $5.00/M for fresh input (10x cheaper)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
        <h3 className="text-sm text-gray-400 mb-2 uppercase tracking-wider">📖 How to Read This</h3>
        <ul className="text-sm text-gray-400 space-y-1">
          <li>• <strong className="text-white">Credits</strong> = what Kiro charges you ($0.04 each, 1000 credits = $40)</li>
          <li>• <strong className="text-white">API Equivalent</strong> = what it would cost to call Claude Opus 4.6 API directly with the same tokens</li>
          <li>• <strong className="text-white">Discount Ratio</strong> = how many times cheaper Kiro is vs raw API (higher = better value)</li>
          <li>• <strong className="text-white">Cache Hit Rate</strong> = % of input tokens served from cache (Kiro's key cost optimization)</li>
        </ul>
      </div>
    </div>
  );
}

function Row({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-sm text-gray-400">{label}</span>
      <div className="text-right">
        <span className={`font-mono font-bold ${highlight ? "text-lg text-blue-400" : "text-white"}`}>{value}</span>
        {sub && <span className="text-xs text-gray-500 ml-1">{sub}</span>}
      </div>
    </div>
  );
}
