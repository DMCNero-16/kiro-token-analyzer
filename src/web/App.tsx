import { useWebSocket } from "./hooks/useWebSocket.js";
import { StatusBar } from "./components/StatusBar.js";
import { LivePanel } from "./components/LivePanel.js";
import { Chart } from "./components/Chart.js";
import { RoundsTable } from "./components/RoundsTable.js";
import { Summary } from "./components/Summary.js";

export default function App() {
  const { connected, session, setLabel, newSession } = useWebSocket();

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <StatusBar connected={connected} session={session} setLabel={setLabel} newSession={newSession} />
      {session && session.rounds.length > 0 ? (
        <>
          <LivePanel rounds={session.rounds} />
          <Chart rounds={session.rounds} />
          <Summary summary={session.summary} />
          <RoundsTable rounds={session.rounds} />
        </>
      ) : (
        <div className="text-center py-20 text-gray-500">
          <p className="text-xl">Waiting for Kiro CLI requests...</p>
          <p className="mt-2 text-sm font-mono">
            HTTPS_PROXY=http://127.0.0.1:8088 NODE_TLS_REJECT_UNAUTHORIZED=0 kiro-cli
          </p>
        </div>
      )}
    </div>
  );
}
