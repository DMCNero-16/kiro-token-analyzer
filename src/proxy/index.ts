import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync, readFileSync, watchFile, unwatchFile } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtractedData } from "./parser.js";

const DATA_DIR = join(homedir(), ".kiro-token-analyzer");
const CAPTURE_SCRIPT = join(DATA_DIR, "capture_addon.py");
const CAPTURE_OUTPUT = join(DATA_DIR, "live_capture.jsonl");

export type OnDataCallback = (data: ExtractedData) => void;

function writeCaptureScript() {
  mkdirSync(DATA_DIR, { recursive: true });
  const script = `
import json, struct, os, time
from mitmproxy import http

OUTPUT = "${CAPTURE_OUTPUT.replace(/\\/g, "\\\\")}"

def decode_eventstream(data):
    events = []
    offset = 0
    while offset + 12 <= len(data):
        total_length = struct.unpack(">I", data[offset:offset+4])[0]
        headers_length = struct.unpack(">I", data[offset+4:offset+8])[0]
        if total_length < 16 or offset + total_length > len(data):
            break
        event_type = ""
        hdr_offset = offset + 12
        hdr_end = offset + 12 + headers_length
        while hdr_offset < hdr_end:
            if hdr_offset + 1 > hdr_end: break
            name_len = data[hdr_offset]
            hdr_offset += 1
            if hdr_offset + name_len > hdr_end: break
            name = data[hdr_offset:hdr_offset+name_len].decode("utf-8", errors="ignore")
            hdr_offset += name_len
            if hdr_offset + 1 > hdr_end: break
            value_type = data[hdr_offset]
            hdr_offset += 1
            if value_type == 7:
                if hdr_offset + 2 > hdr_end: break
                val_len = struct.unpack(">H", data[hdr_offset:hdr_offset+2])[0]
                hdr_offset += 2
                if hdr_offset + val_len > hdr_end: break
                val = data[hdr_offset:hdr_offset+val_len].decode("utf-8", errors="ignore")
                hdr_offset += val_len
                if name == ":event-type": event_type = val
            else:
                break
        payload_start = offset + 12 + headers_length
        payload_end = offset + total_length - 4
        payload = data[payload_start:payload_end]
        if payload:
            try:
                events.append((event_type, json.loads(payload.decode("utf-8", errors="ignore"))))
            except:
                pass
        offset += total_length
    return events

def response(flow: http.HTTPFlow):
    target = flow.request.headers.get("x-amz-target", "")
    if "GenerateAssistantResponse" not in target:
        return
    if not flow.response or not flow.response.content:
        return
    events = decode_eventstream(flow.response.content)
    ctx_pct = 0.0
    credits = 0.0
    output_text = ""
    model = ""
    for et, payload in events:
        if et == "contextUsageEvent":
            ctx_pct = payload.get("contextUsagePercentage", 0)
        elif et == "meteringEvent":
            credits = payload.get("usage", 0)
        elif et == "assistantResponseEvent":
            output_text += payload.get("content", "")
            if not model: model = payload.get("modelId", "")
    if ctx_pct > 0 or credits > 0:
        entry = {"ts": time.time(), "contextPct": ctx_pct, "credits": credits, "model": model, "outputLen": len(output_text)}
        with open(OUTPUT, "a") as f:
            f.write(json.dumps(entry) + "\\n")
`;
  writeFileSync(CAPTURE_SCRIPT, script);
}

export function startProxy(port: number, onData: OnDataCallback): { kill: () => void } {
  writeCaptureScript();

  // Clear previous output
  writeFileSync(CAPTURE_OUTPUT, "");

  const mitm = spawn("mitmdump", [
    "-s", CAPTURE_SCRIPT,
    "--mode", `regular@${port}`,
    "--set", "stream_large_bodies=10m",
  ], { stdio: ["ignore", "pipe", "pipe"] });

  mitm.stdout?.on("data", (d: Buffer) => {
    const line = d.toString().trim();
    if (line) console.log(`  [mitm] ${line}`);
  });
  mitm.stderr?.on("data", (d: Buffer) => {
    const line = d.toString().trim();
    if (line && !line.includes("Loading")) console.error(`  [mitm] ${line}`);
  });
  mitm.on("error", (err) => {
    console.error(`  [mitm] Failed to start: ${err.message}`);
    console.error("  Please install mitmproxy: brew install mitmproxy");
  });

  // Watch the output file for new lines
  let lastSize = 0;
  const checkFile = () => {
    try {
      if (!existsSync(CAPTURE_OUTPUT)) return;
      const content = readFileSync(CAPTURE_OUTPUT, "utf8");
      const lines = content.trim().split("\n").filter(Boolean);
      if (lines.length > lastSize) {
        for (let i = lastSize; i < lines.length; i++) {
          try {
            const d = JSON.parse(lines[i]!);
            onData({
              contextPct: d.contextPct || 0,
              credits: d.credits || 0,
              model: d.model || "",
              outputText: "",
            });
          } catch {}
        }
        lastSize = lines.length;
      }
    } catch {}
  };

  // Poll file every 500ms
  const interval = setInterval(checkFile, 500);

  console.log(`  Proxy:  http://127.0.0.1:${port} (mitmproxy)`);

  return {
    kill: () => {
      clearInterval(interval);
      mitm.kill();
    },
  };
}
