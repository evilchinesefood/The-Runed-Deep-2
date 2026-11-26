import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { networkInterfaces, homedir } from "node:os";
import { sharedCampaign } from "./shared-campaign.mjs";
import { spawn } from "node:child_process";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const index = path.join(root, "index.html");
const paired = process.argv.includes("--phone");
const port = Number(process.env.RUNED_PORT || (paired ? 4320 : 4319));
const session = paired
  ? await sharedCampaign(
      process.env.RUNED_SAVE_DIR ||
        path.join(
          homedir(),
          "Library",
          "Application Support",
          "The Runed Deep 2",
          "First Descent",
        ),
    )
  : null;
// A second launch may reuse only the same game and campaign on this port.
const instance = session
  ? "rd2-" + createHash("sha256").update(session.token).digest("hex")
  : "rd2-local";
const privateAddress = Object.values(networkInterfaces())
  .flat()
  .find(
    (entry) =>
      !entry.internal &&
      entry.family === "IPv4" &&
      /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(entry.address),
  )?.address;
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
  ".webmanifest": "application/manifest+json",
};
const launchBrowser = process.argv.includes("--open");
const fragment = session ? "/#pair=" + session.token : "";
const playURL = session ? origin + "/?phone=1" + fragment.slice(1) : origin;
function openGame() {
  if (launchBrowser && process.platform === "darwin")
    spawn("open", [playURL], { stdio: "ignore" }).unref();
}
try {
  await stat(index);
} catch {
  console.error("Build The Runed Deep 2 first with npm run build.");
  process.exit(1);
}
const server = createServer(async (req, res) => {
  try {
    if (req.url === "/session/save" && session) {
      await session.handle(req, res);
      return;
    }
    if (
      req.url === "/session/link" &&
      session &&
      privateAddress &&
      req.headers.authorization === "Bearer " + session.token
    ) {
      res.writeHead(200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(
        JSON.stringify({
          link: "http://" + privateAddress + ":" + port + fragment,
        }),
      );
      return;
    }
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
      ...(file === index ? { "X-Runed-Deep-Instance": instance } : {}),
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
      const page = await fetch(origin, {
        method: "HEAD",
        redirect: "error",
        signal: AbortSignal.timeout(1500),
      });
      if (page.ok && page.headers.get("X-Runed-Deep-Instance") === instance) {
        console.log("The Runed Deep 2 is running at " + origin);
        openGame();
        return;
      }
    } catch {}
  }
  console.error(
    "Could not serve The Runed Deep 2 at " + origin + ". " + e.message,
  );
  process.exitCode = 1;
});
server.listen(port, paired ? "0.0.0.0" : "127.0.0.1", () => {
  console.log("Play The Runed Deep 2 at " + origin + "  (Ctrl-C to stop)");
  if (paired && privateAddress)
    console.log("Open the game menu on this Mac for your private phone link.");
  openGame();
});
