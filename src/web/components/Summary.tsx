interface SessionSummary {
  totalRounds: number; totalInput: number; totalOutput: number;
  totalCacheRead: number; totalCacheWrite: number; totalCredits: number;
  apiCost: number; creditCost: number; ratio: number;
}

export function Summary({ summary }: { summary: SessionSummary }) {
  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h3 className="text-sm text-gray-400 mb-3">Session Summary</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Total Credits" value={summary.totalCredits.toFixed(2)} />
        <Stat label="Credit Cost" value={`$${summary.creditCost.toFixed(4)}`} />
        <Stat label="Equiv. API Cost" value={`$${summary.apiCost.toFixed(4)}`} sub="(if calling API directly)" />
        <Stat label="Discount Ratio" value={`${summary.ratio}x`} highlight />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 pt-3 border-t border-gray-700">
        <Stat label="Total Input" value={summary.totalInput.toLocaleString()} small />
        <Stat label="Total Output" value={summary.totalOutput.toLocaleString()} small />
        <Stat label="Cache Read" value={summary.totalCacheRead.toLocaleString()} small />
        <Stat label="Cache Write" value={summary.totalCacheWrite.toLocaleString()} small />
      </div>
    </div>
  );
}

function Stat({ label, value, sub, highlight, small }: {
  label: string; value: string; sub?: string; highlight?: boolean; small?: boolean;
}) {
  return (
    <div>
      <div className="text-xs text-gray-500 uppercase">{label}</div>
      <div className={`font-mono font-bold mt-0.5 ${highlight ? "text-3xl text-amber-400" : small ? "text-base text-gray-300" : "text-xl text-white"}`}>
        {value}
      </div>
      {sub && <div className="text-xs text-gray-600 mt-0.5">{sub}</div>}
    </div>
  );
}
