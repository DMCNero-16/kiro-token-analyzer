interface Round {
  contextPct: number; credits: number; outputTokens: number; model: string;
}

export function LivePanel({ rounds }: { rounds: Round[] }) {
  const last = rounds[rounds.length - 1]!;
  const cards = [
    { label: "Context %", value: `${last.contextPct.toFixed(2)}%`, color: "text-blue-400" },
    { label: "Credits (this round)", value: last.credits.toFixed(4), color: "text-green-400" },
    { label: "Output Tokens", value: last.outputTokens.toLocaleString(), color: "text-purple-400" },
    { label: "Model", value: last.model || "—", color: "text-yellow-400" },
  ];

  return (
    <div className="grid grid-cols-4 gap-4">
      {cards.map((c) => (
        <div key={c.label} className="bg-gray-800 rounded-lg p-4">
          <div className="text-xs text-gray-500 uppercase">{c.label}</div>
          <div className={`text-2xl font-mono font-bold mt-1 ${c.color}`}>{c.value}</div>
        </div>
      ))}
    </div>
  );
}
