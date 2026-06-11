import express from "express";
import { createServer } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { join, dirname } from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Store } from "./store.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export function createWebServer(store: Store, port: number) {
  const app = express();
  app.use(express.json());

  // Serve built frontend
  const staticDir = join(__dirname, "../../dist/web");
  if (existsSync(staticDir)) {
    app.use(express.static(staticDir));
  }

  // API routes
  app.get("/api/sessions", (_req, res) => {
    res.json(store.getSessions().map(({ id, startTime, label, summary }) => ({ id, startTime, label, summary })));
  });

  app.get("/api/sessions/:id", (req, res) => {
    const session = store.getSession(req.params.id);
    if (!session) return res.status(404).json({ error: "not found" });
    res.json(session);
  });

  app.delete("/api/sessions/:id", (req, res) => {
    store.deleteSession(req.params.id);
    res.json({ ok: true });
  });

  app.post("/api/sessions/current/label", (req, res) => {
    store.setLabel(req.body.label || "");
    res.json({ ok: true });
  });

  app.post("/api/sessions/new", (_req, res) => {
    const session = store.newSession();
    res.json(session);
  });

  const httpServer = createServer(app);

  // WebSocket
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  const clients = new Set<WebSocket>();

  wss.on("connection", (ws) => {
    clients.add(ws);
    // Send current state
    const current = store.getCurrent();
    if (current) {
      ws.send(JSON.stringify({ type: "session", data: current }));
    }
    ws.on("close", () => clients.delete(ws));
  });

  function broadcast(msg: object) {
    const payload = JSON.stringify(msg);
    for (const ws of clients) {
      if (ws.readyState === WebSocket.OPEN) ws.send(payload);
    }
  }

  httpServer.listen(port, () => {
    console.log(`  Web UI: http://localhost:${port}`);
  });

  return { httpServer, broadcast };
}
