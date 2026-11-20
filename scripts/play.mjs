import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const index = path.join(root, "index.html");
const port = 4319;
const origin = "http://127.0.0.1:" + port;
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".json": "application/json",
};
const launchBrowser = process.argv.includes("--open");
function openGame() {
  if (launchBrowser && process.platform === "darwin")
    spawn("open", [origin], { stdio: "ignore" }).unref();
}
try {
  await stat(index);
} catch {
  console.error("Build The Runed Deep 2 first with npm run build.");
  process.exit(1);
}
const server = createServer(async (req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405);
      res.end();
      return;
    }
    const url = new URL(req.url, "http://localhost");
    const file = path.resolve(
      root,
      "." +
        decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname),
    );
    if (!file.startsWith(root)) {
      res.writeHead(403);
      res.end();
      return;
    }
    const data = await readFile(file);
    res.writeHead(200, {
      "Content-Type": mime[path.extname(file)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
server.on("error", async (e) => {
  if (e.code === "EADDRINUSE") {
    try {
      const page = await fetch(origin, { signal: AbortSignal.timeout(1500) });
      if (
        page.ok &&
        (await page.text()).includes(
          "<title>The Runed Deep 2 · The Broken Lift</title>",
        )
      ) {
        console.log("The Runed Deep 2 is running at " + origin);
        openGame();
        return;
      }
    } catch {}
  }
  console.error("Could not serve The Runed Deep 2 at " + origin + ". " + e.message);
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () => {
  console.log("Play The Runed Deep 2 at " + origin + "  (Ctrl-C to stop)");
  openGame();
});
