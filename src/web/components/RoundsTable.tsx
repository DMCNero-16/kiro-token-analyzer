interface Round {
  round: number; timestamp: string; model: string; contextPct: number;
  credits: number; totalTokens: number; outputTokens: number;
  inputTokens: number; cacheRead: number; cacheWrite: number;
}

export function RoundsTable({ rounds }: { rounds: Round[] }) {
  return (
    <div className="bg-gray-800 rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-400 text-xs uppercase border-b border-gray-700">
              <th className="px-3 py-2 text-left">#</th>
              <th className="px-3 py-2 text-left">Model</th>
              <th className="px-3 py-2 text-right">Ctx%</th>
              <th className="px-3 py-2 text-right">Credits</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2 text-right">Output</th>
              <th className="px-3 py-2 text-right">Input</th>
              <th className="px-3 py-2 text-right">Cache R</th>
              <th className="px-3 py-2 text-right">Cache W</th>
            </tr>
          </thead>
          <tbody>
            {rounds.map((r, i) => (
              <tr key={r.round} className={`border-b border-gray-700/50 ${i === rounds.length - 1 ? "bg-gray-700/30" : ""}`}>
                <td className="px-3 py-1.5 text-gray-400">{r.round}</td>
                <td className="px-3 py-1.5 font-mono text-xs">{r.model || "—"}</td>
                <td className="px-3 py-1.5 text-right text-blue-400">{r.contextPct.toFixed(2)}%</td>
                <td className="px-3 py-1.5 text-right text-green-400">{r.credits.toFixed(4)}</td>
                <td className="px-3 py-1.5 text-right font-mono">{r.totalTokens.toLocaleString()}</td>
                <td className="px-3 py-1.5 text-right font-mono">{r.outputTokens.toLocaleString()}</td>
                <td className="px-3 py-1.5 text-right font-mono">{r.inputTokens.toLocaleString()}</td>
                <td className="px-3 py-1.5 text-right font-mono text-gray-400">{r.cacheRead.toLocaleString()}</td>
                <td className="px-3 py-1.5 text-right font-mono text-gray-400">{r.cacheWrite.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
