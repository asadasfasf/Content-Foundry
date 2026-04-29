import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { generateContentWorkflow } from "./content-agent.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const publicDir = normalize(join(__dirname, "..", "public"));
const port = Number(process.env.PORT || 3000);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon"
};

const server = createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/api/health") {
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "POST" && req.url === "/api/generate") {
      const payload = await readJsonBody(req);
      const result = await generateContentWorkflow(payload);
      return sendJson(res, 200, result);
    }

    if (req.method === "GET") {
      const safePath = resolvePublicPath(req.url || "/");
      const fileContent = await readFile(safePath);
      const extension = extname(safePath);
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[extension] || "application/octet-stream"
      });
      res.end(fileContent);
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (error) {
    const statusCode = error.message === "Not found" ? 404 : 400;
    sendJson(res, statusCode, { error: error.message || "Unexpected error" });
  }
});

server.listen(port, () => {
  console.log(`AI Content Agent running at http://localhost:${port}`);
});

function resolvePublicPath(urlPath) {
  const pathName = urlPath === "/" ? "/index.html" : urlPath;
  const normalizedPath = normalize(join(publicDir, pathName));
  if (!normalizedPath.startsWith(publicDir)) {
    throw new Error("Not found");
  }
  return normalizedPath;
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8"
  });
  res.end(JSON.stringify(payload, null, 2));
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf-8");
  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("Request body must be valid JSON");
  }
}
