import http from "node:http";
import crypto from "node:crypto";

export const DEFAULT_PORT = 8080;
export const MAX_RETRIES = 3;

export function verifySignature(payload, sig, secret) {
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig || ""));
}

export function createServer() {
  return http.createServer((req, res) => {
    if (req.url === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, maxRetries: MAX_RETRIES }));
      return;
    }
    res.writeHead(404);
    res.end();
  });
}
