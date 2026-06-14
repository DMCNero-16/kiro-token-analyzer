interface Round {
  round: number; contextPct: number; credits: number; outputTokens: number;
  inputTokens: number; totalTokens: number; model: string; cacheRead: number;
}

export function LivePanel({ rounds }: { rounds: Round[] }) {
  const last = rounds[rounds.length - 1]!;
  const totalCredits = rounds.reduce((s, r) => s + r.credits, 0);
  const totalTokens = rounds.reduce((s, r) => s + r.totalTokens, 0);

  const cards = [
    { label: "Current Round", value: `#${last.round}`, color: "text-white", sub: last.model || "—" },
    { label: "Context Used", value: `${last.contextPct.toFixed(2)}%`, color: "text-blue-400", sub: `${last.totalTokens.toLocaleString()} tokens` },
    { label: "This Round Credit", value: last.credits.toFixed(4), color: "text-green-400", sub: `$${(last.credits * 0.04).toFixed(4)}` },
    { label: "Session Total", value: `${totalCredits.toFixed(2)} credits`, color: "text-amber-400", sub: `${totalTokens.toLocaleString()} tokens` },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {cards.map((c) => (
        <div key={c.label} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-xs text-gray-500 uppercase">{c.label}</div>
          <div className={`text-2xl font-mono font-bold mt-1 ${c.color}`}>{c.value}</div>
          <div className="text-xs text-gray-500 mt-1">{c.sub}</div>
        </div>
      ))}
    </div>
  );
}
