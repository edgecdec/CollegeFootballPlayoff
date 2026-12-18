const { createServer } = require("http");
const crypto = require("crypto");
const { spawn } = require("child_process");
const path = require("path");
const next = require("next");

// Secrets (JWT_SECRET, WEBHOOK_SECRET, ADMIN_USERNAMES) and NODE_ENV live in an untracked .env
// next to this file. Load it before deciding dev vs production.
require("@next/env").loadEnvConfig(__dirname, false);
const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT || 3014);
// Loopback by default: nginx terminates TLS and proxies here.
const host = process.env.HOST || "127.0.0.1";
const MAX_WEBHOOK_BODY_BYTES = 1024 * 1024;
const DEPLOY_SCRIPT = path.join(__dirname, "deploy_webhook.sh");
const DEPLOY_REF = "refs/heads/main";

const app = next({ dev, hostname: host, port });
const handle = app.getRequestHandler();

function signatureMatches(body, signature) {
  const expected = Buffer.from("sha256=" + crypto.createHmac("sha256", process.env.WEBHOOK_SECRET).update(body).digest("hex"));
  const given = Buffer.from(String(signature));
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

function handleWebhook(req, res) {
  const chunks = [];
  let size = 0;
  req.on("data", (chunk) => {
    size += chunk.length;
    if (size > MAX_WEBHOOK_BODY_BYTES) { res.statusCode = 413; res.end(); req.destroy(); return; }
    chunks.push(chunk);
  });
  req.on("end", () => {
    if (res.writableEnded) return;
    const signature = req.headers["x-hub-signature-256"];
    if (!process.env.WEBHOOK_SECRET) { res.statusCode = 500; res.end("Server misconfigured"); return; }
    if (!signature || !signatureMatches(Buffer.concat(chunks), signature)) { res.statusCode = 403; res.end("Forbidden"); return; }
    const event = req.headers["x-github-event"];
    let ref = "";
    try { ref = JSON.parse(Buffer.concat(chunks).toString("utf8")).ref || ""; } catch { /* not JSON */ }
    if (event !== "push" || ref !== DEPLOY_REF) { res.statusCode = 200; res.end("Ignored"); return; }
    console.log("Webhook verified. Deploying...");
    res.statusCode = 202;
    res.end("Deploying");
    spawn("bash", [DEPLOY_SCRIPT], { detached: true, stdio: "ignore" }).unref();
  });
}

app.prepare().then(() => {
  createServer((req, res) => {
    if (req.url === "/api/webhook" && req.method === "POST") return handleWebhook(req, res);
    handle(req, res);
  }).listen(port, host, () => {
    console.log(`> CFP Bracket Picker running on http://${host}:${port}`);
  });
});
