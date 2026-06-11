import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { RoundData, SessionData } from "../proxy/types.js";
import { calculateRound, calculateSummary } from "./calculator.js";

const DATA_DIR = join(homedir(), ".kiro-token-analyzer");
const SESSIONS_FILE = join(DATA_DIR, "sessions.json");

export class Store {
  private sessions: SessionData[] = [];
  private currentSession: SessionData | null = null;

  constructor() {
    mkdirSync(DATA_DIR, { recursive: true });
    this.load();
  }

  private load() {
    if (existsSync(SESSIONS_FILE)) {
      try {
        this.sessions = JSON.parse(readFileSync(SESSIONS_FILE, "utf8"));
      } catch {
        this.sessions = [];
      }
    }
  }

  private save() {
    writeFileSync(SESSIONS_FILE, JSON.stringify(this.sessions, null, 2));
  }

  newSession(): SessionData {
    const session: SessionData = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      startTime: new Date().toISOString(),
      label: "",
      rounds: [],
      summary: calculateSummary([]),
    };
    this.sessions.push(session);
    this.currentSession = session;
    this.save();
    return session;
  }

  addRound(contextPct: number, credits: number, model: string): RoundData {
    if (!this.currentSession) this.newSession();
    const s = this.currentSession!;
    const prevRound = s.rounds[s.rounds.length - 1];
    const prevTotal = prevRound ? prevRound.totalTokens : 0;
    const prevInput = prevRound ? prevRound.inputTokens : 0;
    const roundNum = s.rounds.length + 1;

    const round = calculateRound(contextPct, credits, model, prevTotal, prevInput, roundNum);
    s.rounds.push(round);
    s.summary = calculateSummary(s.rounds);
    this.save();
    return round;
  }

  setLabel(label: string) {
    if (this.currentSession) {
      this.currentSession.label = label;
      this.save();
    }
  }

  getCurrent(): SessionData | null {
    return this.currentSession;
  }

  getSessions(): SessionData[] {
    return this.sessions;
  }

  getSession(id: string): SessionData | undefined {
    return this.sessions.find((s) => s.id === id);
  }

  deleteSession(id: string): boolean {
    const idx = this.sessions.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    this.sessions.splice(idx, 1);
    if (this.currentSession?.id === id) this.currentSession = null;
    this.save();
    return true;
  }
}
