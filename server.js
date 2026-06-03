const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { URL } = require("node:url");

const args = process.argv.slice(2);
const readArg = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const port = Number(readArg("--port", "8080"));
const root = path.resolve(readArg("--root", __dirname));
const uploadsDir = path.join(root, "uploads");
const momentsFile = path.join(uploadsDir, "moments.json");
const maxBodySize = 60 * 1024 * 1024;
const isValidOwnerId = (ownerId) => typeof ownerId === "string" && ownerId.length >= 8 && ownerId.length <= 80;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8"
};

const ensureMomentsFile = () => {
  fs.mkdirSync(uploadsDir, { recursive: true });
  if (!fs.existsSync(momentsFile)) {
    fs.writeFileSync(momentsFile, "[]", "utf8");
  }
};

const readMoments = () => {
  ensureMomentsFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(momentsFile, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
};

const saveMoments = (moments) => {
  ensureMomentsFile();
  fs.writeFileSync(momentsFile, JSON.stringify(moments, null, 2), "utf8");
};

const send = (response, statusCode, body, contentType = "text/plain; charset=utf-8") => {
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body, "utf8");
  response.writeHead(statusCode, {
    "Content-Type": contentType,
    "Content-Length": bytes.length
  });
  response.end(bytes);
};

const sendJson = (response, statusCode, body) => {
  send(response, statusCode, JSON.stringify(body), "application/json; charset=utf-8");
};

const readJsonBody = (request) => new Promise((resolve, reject) => {
  const chunks = [];
  let size = 0;

  request.on("data", (chunk) => {
    size += chunk.length;
    if (size > maxBodySize) {
      reject(new Error("Request body is too large"));
      request.destroy();
      return;
    }
    chunks.push(chunk);
  });

  request.on("end", () => {
    try {
      const raw = Buffer.concat(chunks).toString("utf8") || "{}";
      resolve(JSON.parse(raw));
    } catch (error) {
      reject(new Error("Invalid JSON"));
    }
  });

  request.on("error", reject);
});

const handleMomentsApi = async (request, response) => {
  if (request.method === "GET") {
    sendJson(response, 200, readMoments());
    return;
  }

  if (request.method !== "POST") {
    sendJson(response, 405, { error: "Method not allowed" });
    return;
  }

  try {
    const payload = await readJsonBody(request);
    const moments = readMoments();

    if (payload.action === "upload") {
      const additions = Array.isArray(payload.moments) && isValidOwnerId(payload.ownerId)
        ? payload.moments.map((moment) => ({ ...moment, ownerId: payload.ownerId }))
        : [];
      const nextMoments = [...additions, ...moments];
      saveMoments(nextMoments);
      sendJson(response, 200, nextMoments);
      return;
    }

    if (payload.action === "delete") {
      const nextMoments = moments.filter((moment) => {
        if (moment.id !== payload.id) return true;
        return moment.ownerId !== payload.ownerId;
      });
      saveMoments(nextMoments);
      sendJson(response, 200, nextMoments);
      return;
    }

    if (payload.action === "clearMine") {
      const nextMoments = moments.filter((moment) => moment.ownerId !== payload.ownerId);
      saveMoments(nextMoments);
      sendJson(response, 200, nextMoments);
      return;
    }

    sendJson(response, 400, { error: "Unsupported action" });
  } catch (error) {
    sendJson(response, 400, { error: error.message });
  }
};

const handleStaticFile = (requestUrl, response) => {
  const decodedPath = decodeURIComponent(requestUrl.pathname);
  const relativePath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");
  const fullPath = path.resolve(root, relativePath);

  if (!fullPath.startsWith(root + path.sep) && fullPath !== root) {
    send(response, 403, "Forbidden");
    return;
  }

  fs.readFile(fullPath, (error, data) => {
    if (error) {
      send(response, error.code === "ENOENT" ? 404 : 500, error.code === "ENOENT" ? "Not found" : "Server error");
      return;
    }

    const contentType = mimeTypes[path.extname(fullPath).toLowerCase()] || "application/octet-stream";
    send(response, 200, data, contentType);
  });
};

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host || `localhost:${port}`}`);

  if (requestUrl.pathname === "/api/moments") {
    handleMomentsApi(request, response);
    return;
  }

  handleStaticFile(requestUrl, response);
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Serving ${root} at http://localhost:${port}/index.html`);
});
