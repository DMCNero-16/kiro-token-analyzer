import { startProxy } from "./proxy/index.js";
import { createWebServer } from "./server/index.js";
import { Store } from "./server/store.js";

const PROXY_PORT = 8088;
const WEB_PORT = 3456;

const store = new Store();
store.newSession();

const { broadcast } = createWebServer(store, WEB_PORT);

const proxy = startProxy(PROXY_PORT, (data) => {
  const round = store.addRound(data.contextPct, data.credits, data.model);
  broadcast({ type: "new_round", data: round });
  broadcast({ type: "session", data: store.getCurrent() });
  console.log(
    `  [Round ${round.round}] ctx=${data.contextPct.toFixed(2)}% credits=${data.credits.toFixed(4)} model=${data.model}`
  );
});

console.log("\n  ╔══════════════════════════════════════════╗");
console.log("  ║     Kiro Token Analyzer Running          ║");
console.log("  ╚══════════════════════════════════════════╝\n");
console.log(`  Start Kiro CLI with proxy:\n`);
console.log(`    HTTPS_PROXY=http://127.0.0.1:${PROXY_PORT} NODE_TLS_REJECT_UNAUTHORIZED=0 kiro-cli\n`);

process.on("SIGINT", () => {
  console.log("\n  Shutting down...");
  proxy.kill();
  process.exit(0);
});
