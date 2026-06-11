import { useState, useEffect, useRef, useCallback } from "react";

interface RoundData {
  round: number; timestamp: string; model: string; contextPct: number;
  credits: number; totalTokens: number; outputTokens: number;
  inputTokens: number; cacheRead: number; cacheWrite: number;
}
interface SessionSummary {
  totalRounds: number; totalInput: number; totalOutput: number;
  totalCacheRead: number; totalCacheWrite: number; totalCredits: number;
  apiCost: number; creditCost: number; ratio: number;
}
interface SessionData {
  id: string; startTime: string; label: string;
  rounds: RoundData[]; summary: SessionSummary;
}

export function useWebSocket() {
  const [connected, setConnected] = useState(false);
  const [session, setSession] = useState<SessionData | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    function connect() {
      const protocol = location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${protocol}//${location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        setTimeout(connect, 2000);
      };
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === "session") setSession(msg.data);
      };
    }
    connect();
    return () => { wsRef.current?.close(); };
  }, []);

  const setLabel = useCallback((label: string) => {
    fetch("/api/sessions/current/label", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label }),
    });
  }, []);

  const newSession = useCallback(() => {
    fetch("/api/sessions/new", { method: "POST" }).then((r) => r.json()).then(setSession);
  }, []);

  return { connected, session, setLabel, newSession };
}
