import { useState } from "react";

interface Props {
  connected: boolean;
  session: { id: string; label: string; rounds: { round: number }[] } | null;
  setLabel: (l: string) => void;
  newSession: () => void;
}

export function StatusBar({ connected, session, setLabel, newSession }: Props) {
  const [label, setLocal] = useState(session?.label || "");

  return (
    <div className="flex items-center justify-between bg-gray-800 rounded-lg px-4 py-3">
      <div className="flex items-center gap-3">
        <span className={`w-2.5 h-2.5 rounded-full ${connected ? "bg-green-400" : "bg-red-400"}`} />
        <span className="text-sm text-gray-400">{connected ? "Connected" : "Disconnected"}</span>
        {session && (
          <span className="text-sm text-gray-500">
            Session: {session.id} · {session.rounds.length} rounds
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          className="bg-gray-700 text-sm px-3 py-1.5 rounded border border-gray-600 focus:border-blue-500 outline-none w-40"
          placeholder="Task label..."
          value={label}
          onChange={(e) => setLocal(e.target.value)}
          onBlur={() => setLabel(label)}
          onKeyDown={(e) => e.key === "Enter" && setLabel(label)}
        />
        <button
          onClick={newSession}
          className="text-sm px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded"
        >
          New Session
        </button>
      </div>
    </div>
  );
}
