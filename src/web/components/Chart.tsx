import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface Round {
  round: number; contextPct: number; credits: number;
}

export function Chart({ rounds }: { rounds: Round[] }) {
  let cumCredits = 0;
  const data = rounds.map((r) => {
    cumCredits += r.credits;
    return { round: r.round, contextPct: r.contextPct, cumCredits: Math.round(cumCredits * 100) / 100 };
  });

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h3 className="text-sm text-gray-400 mb-3">Context % & Cumulative Credits</h3>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="round" stroke="#9ca3af" tick={{ fontSize: 12 }} />
          <YAxis yAxisId="left" stroke="#60a5fa" tick={{ fontSize: 12 }} />
          <YAxis yAxisId="right" orientation="right" stroke="#34d399" tick={{ fontSize: 12 }} />
          <Tooltip contentStyle={{ backgroundColor: "#1f2937", border: "1px solid #374151" }} />
          <Line yAxisId="left" type="monotone" dataKey="contextPct" stroke="#60a5fa" dot={false} name="Context %" />
          <Line yAxisId="right" type="monotone" dataKey="cumCredits" stroke="#34d399" dot={false} name="Credits (cum.)" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
