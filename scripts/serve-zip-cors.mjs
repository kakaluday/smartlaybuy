import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HOST = "127.0.0.1";
const PORT = 8765;
const ZIP_PATH = path.resolve(__dirname, "..", "..", "smartlaybuy-hostinger.zip");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, {
    ...corsHeaders,
    "Content-Type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  const url = req.url?.split("?")[0] ?? "/";

  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders);
    res.end();
    return;
  }

  if (req.method === "GET" && url === "/health") {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === "GET" && url === "/smartlaybuy-hostinger.zip") {
    if (!fs.existsSync(ZIP_PATH)) {
      sendJson(res, 404, { error: "Zip file not found" });
      return;
    }

    const stat = fs.statSync(ZIP_PATH);
    res.writeHead(200, {
      ...corsHeaders,
      "Content-Type": "application/zip",
      "Content-Length": stat.size,
      "Content-Disposition": 'attachment; filename="smartlaybuy-hostinger.zip"',
    });
    fs.createReadStream(ZIP_PATH).pipe(res);
    return;
  }

  sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, HOST, () => {
  console.log(`Serving ${ZIP_PATH} at http://${HOST}:${PORT}/smartlaybuy-hostinger.zip`);
});
