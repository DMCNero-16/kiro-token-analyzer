import http from "node:http";
import net from "node:net";
import tls from "node:tls";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import selfsigned from "selfsigned";
import { parseEventStream, extractFromEvents, type ExtractedData } from "./parser.js";

const DATA_DIR = join(homedir(), ".kiro-token-analyzer");
const CA_CERT_PATH = join(DATA_DIR, "ca.pem");
const CA_KEY_PATH = join(DATA_DIR, "ca-key.pem");

// Target to intercept
const INTERCEPT_HOST = "runtime.us-east-1.kiro.dev";

interface CAKeys {
  cert: string;
  key: string;
}

function getOrCreateCA(): CAKeys {
  mkdirSync(DATA_DIR, { recursive: true });
  if (existsSync(CA_CERT_PATH) && existsSync(CA_KEY_PATH)) {
    return { cert: readFileSync(CA_CERT_PATH, "utf8"), key: readFileSync(CA_KEY_PATH, "utf8") };
  }
  const attrs = [{ name: "commonName", value: "Kiro Token Analyzer CA" }];
  const pems = selfsigned.generate(attrs, { days: 825, keySize: 2048 });
  writeFileSync(CA_CERT_PATH, pems.cert);
  writeFileSync(CA_KEY_PATH, pems.private);
  return { cert: pems.cert, key: pems.private };
}

function createFakeCert(ca: CAKeys, hostname: string) {
  const attrs = [{ name: "commonName", value: hostname }];
  const pems = selfsigned.generate(attrs, {
    days: 825,
    keySize: 2048,
    extensions: [{ name: "subjectAltName", altNames: [{ type: 2, value: hostname }] }],
    clientCertificate: false,
    clientCertificateCN: undefined,
  });
  return { cert: pems.cert, key: pems.private, ca: ca.cert };
}

export type OnDataCallback = (data: ExtractedData) => void;

export function startProxy(port: number, onData: OnDataCallback): http.Server {
  const ca = getOrCreateCA();

  const server = http.createServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Kiro Token Analyzer Proxy Running\n");
  });

  server.on("connect", (req, clientSocket, head) => {
    const [hostname, portStr] = (req.url || "").split(":");
    const targetPort = parseInt(portStr || "443");

    if (hostname === INTERCEPT_HOST) {
      // Intercept: TLS MITM
      const fakeCert = createFakeCert(ca, hostname!);
      const tlsServer = new tls.TLSSocket(clientSocket, {
        isServer: true,
        cert: fakeCert.cert,
        key: fakeCert.key,
      });

      clientSocket.write("HTTP/1.1 200 Connection Established\r\n\r\n");

      // Connect to real server
      const realSocket = tls.connect({ host: hostname, port: targetPort, servername: hostname });

      let requestBuf = Buffer.alloc(0);
      let responseBuf = Buffer.alloc(0);
      let isGenerateRequest = false;
      let headersParsed = false;
      let contentLength = -1;
      let responseHeaderEnd = -1;

      tlsServer.on("data", (chunk: Buffer) => {
        const str = chunk.toString("utf8", 0, Math.min(chunk.length, 500));
        if (str.includes("GenerateAssistantResponse")) {
          isGenerateRequest = true;
        }
        requestBuf = Buffer.concat([requestBuf, chunk]);
        realSocket.write(chunk);
      });

      realSocket.on("data", (chunk: Buffer) => {
        tlsServer.write(chunk);
        if (!isGenerateRequest) return;

        responseBuf = Buffer.concat([responseBuf, chunk]);

        // Detect end of HTTP headers
        if (!headersParsed) {
          responseHeaderEnd = responseBuf.indexOf("\r\n\r\n");
          if (responseHeaderEnd !== -1) {
            headersParsed = true;
            const headers = responseBuf.subarray(0, responseHeaderEnd).toString("utf8");
            const clMatch = headers.match(/content-length:\s*(\d+)/i);
            if (clMatch) contentLength = parseInt(clMatch[1]!);
          }
        }
      });

      const handleClose = () => {
        if (isGenerateRequest && responseBuf.length > 0) {
          // Extract body from response
          const bodyStart = responseHeaderEnd !== -1 ? responseHeaderEnd + 4 : 0;
          const body = responseBuf.subarray(bodyStart);
          if (body.length > 0) {
            try {
              const events = parseEventStream(body);
              const data = extractFromEvents(events);
              if (data.contextPct > 0 || data.credits > 0) {
                onData(data);
              }
            } catch {}
          }
        }
        requestBuf = Buffer.alloc(0);
        responseBuf = Buffer.alloc(0);
        isGenerateRequest = false;
        headersParsed = false;
      };

      realSocket.on("end", handleClose);
      realSocket.on("close", handleClose);
      realSocket.on("error", () => { tlsServer.destroy(); });
      tlsServer.on("error", () => { realSocket.destroy(); });
      tlsServer.on("end", () => { realSocket.end(); });
    } else {
      // Pass-through: direct tunnel
      const targetSocket = net.connect(targetPort, hostname!, () => {
        clientSocket.write("HTTP/1.1 200 Connection Established\r\n\r\n");
        targetSocket.write(head);
        targetSocket.pipe(clientSocket);
        clientSocket.pipe(targetSocket);
      });
      targetSocket.on("error", () => clientSocket.destroy());
      clientSocket.on("error", () => targetSocket.destroy());
    }
  });

  server.listen(port, () => {
    console.log(`  Proxy:  http://127.0.0.1:${port}`);
    console.log(`  CA cert: ${CA_CERT_PATH}`);
  });

  return server;
}
