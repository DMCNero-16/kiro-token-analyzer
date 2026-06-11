# Kiro Token Analyzer

One-click tool to monitor Kiro CLI token consumption, cost analysis, and credit discount ratio in real-time.

![Dashboard](https://img.shields.io/badge/status-beta-blue)

## What it does

- 🔍 **Intercepts** Kiro CLI API requests via a local HTTPS proxy
- 📊 **Parses** AWS EventStream to extract `contextUsagePercentage` and `credits`
- 💰 **Calculates** token breakdown (input/output/cache) and equivalent API cost
- 📈 **Visualizes** everything in a real-time web dashboard

## Quick Start

```bash
# Install
git clone https://github.com/cchaowu/kiro-token-analyzer.git
cd kiro-token-analyzer
npm install

# Build frontend
npm run build

# Start (proxy + web server)
npm start
```

Then in another terminal, start Kiro CLI through the proxy:

```bash
HTTPS_PROXY=http://127.0.0.1:8088 NODE_TLS_REJECT_UNAUTHORIZED=0 kiro-cli
```

Open **http://localhost:3456** to see the dashboard.

## Development

```bash
npm run dev   # proxy + web with hot-reload (frontend on :5173)
```

## How it works

```
Kiro CLI ──HTTPS_PROXY──► Node.js Proxy (:8088) ──► runtime.us-east-1.kiro.dev
                              │
                        Intercept & Parse
                        AWS EventStream
                              │
                              ▼
                     Express + WebSocket (:3456)
                              │
                              ▼
                    React Dashboard (browser)
```

1. The proxy intercepts HTTPS CONNECT requests to `runtime.us-east-1.kiro.dev`
2. It performs TLS MITM using a local CA certificate (auto-generated)
3. Parses `GenerateAssistantResponse` responses (AWS EventStream binary protocol)
4. Extracts `contextUsageEvent` (context %) and `meteringEvent` (credits)
5. Calculates tokens: `total = 1M × context%`, output via context delta method
6. Pushes data to the web UI via WebSocket in real-time

## Token Calculation

| Metric | Formula |
|--------|---------|
| Total Tokens | 1,000,000 × context% |
| Output Tokens | current total - previous total - overhead |
| Input Tokens | total - output |
| Cache Read | previous round's input tokens |
| Cache Write | current input - cache read |

## Cost Calculation

| Type | Price (Claude Opus 4.6) |
|------|-------------------------|
| Input | $5.00 / M tokens |
| Output | $25.00 / M tokens |
| Cache Write | $6.25 / M tokens |
| Cache Read | $0.50 / M tokens |
| Kiro Credit | $0.02 / credit |

**Discount Ratio** = Equivalent API Cost ÷ Actual Credit Cost

Typical results: Kiro credit cost is **25x ~ 46x cheaper** than calling the API directly.

## Requirements

- Node.js 18+
- Kiro CLI

## Notes

- `NODE_TLS_REJECT_UNAUTHORIZED=0` is needed because Node.js doesn't trust the local CA by default
- Alternatively, set `NODE_EXTRA_CA_CERTS=~/.kiro-token-analyzer/ca.pem`
- All session data is persisted to `~/.kiro-token-analyzer/sessions.json`
- Non-intercepted traffic is tunneled directly (no MITM)

## License

MIT
