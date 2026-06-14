import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from "recharts";

interface Round {
  round: number; contextPct: number; credits: number;
  inputTokens: number; outputTokens: number; cacheRead: number;
}

export function Chart({ rounds }: { rounds: Round[] }) {
  let cumCredits = 0;
  let cumApiCost = 0;
  let cumCreditCost = 0;
  const lineData = rounds.map((r) => {
    cumCredits += r.credits;
    // Simplified per-round API cost estimation
    const roundApiCost = (r.inputTokens * 5 + r.outputTokens * 25 + r.cacheRead * 0.5) / 1_000_000;
    cumApiCost += roundApiCost;
    cumCreditCost += r.credits * 0.04;
    return {
      round: r.round,
      contextPct: r.contextPct,
      cumCredits: Math.round(cumCredits * 100) / 100,
      cumApiCost: Math.round(cumApiCost * 10000) / 10000,
      cumCreditCost: Math.round(cumCreditCost * 10000) / 10000,
    };
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
        <h3 className="text-sm text-gray-400 mb-3">Context Usage & Credits Over Time</h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={lineData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="round" stroke="#9ca3af" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="left" stroke="#60a5fa" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="right" orientation="right" stroke="#34d399" tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", border: "1px solid #374151", fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line yAxisId="left" type="monotone" dataKey="contextPct" stroke="#60a5fa" dot={false} name="Context %" strokeWidth={2} />
            <Line yAxisId="right" type="monotone" dataKey="cumCredits" stroke="#34d399" dot={false} name="Credits (cum.)" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
        <h3 className="text-sm text-gray-400 mb-3">Cost Comparison: Credit vs API Equivalent</h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={lineData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="round" stroke="#9ca3af" tick={{ fontSize: 11 }} />
            <YAxis stroke="#9ca3af" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", border: "1px solid #374151", fontSize: 12 }} formatter={(v: number) => `$${v.toFixed(4)}`} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="cumApiCost" stroke="#f87171" dot={false} name="API Cost (if direct)" strokeWidth={2} strokeDasharray="5 5" />
            <Line type="monotone" dataKey="cumCreditCost" stroke="#34d399" dot={false} name="Credit Cost (actual)" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
