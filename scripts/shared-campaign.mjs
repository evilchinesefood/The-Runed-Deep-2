import { randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export async function sharedCampaign(dir) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const keyPath = path.join(dir, "pairing-key");
  try {
    await writeFile(keyPath, randomBytes(24).toString("hex"), {
      flag: "wx",
      mode: 0o600,
    });
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
  }
  const token = await readFile(keyPath, "utf8");
  const file = path.join(dir, "campaign.json");
  let data = { revision: 0, state: null },
    commits = Promise.resolve();
  try {
    data = JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  async function handle(req, res) {
    const send = (code, message) => {
      res.writeHead(code, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(JSON.stringify(message));
    };
    const supplied = Buffer.from(req.headers.authorization || ""),
      expected = Buffer.from("Bearer " + token);
    if (
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)
    ) {
      send(403, {});
      return;
    }
    if (req.method === "GET") {
      send(200, data);
      return;
    }
    if (req.method !== "PUT") {
      send(405, {});
      return;
    }
    const chunks = [];
    let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      // Two full, separately explored mine campaigns travel in one revision.
      if (bytes > 4 * 1024 * 1024) {
        send(413, {});
        return;
      }
      chunks.push(Buffer.from(chunk));
    }
    let update;
    try {
      update = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      send(400, {});
      return;
    }
    if (
      update?.state?.version !== 1 ||
      !Array.isArray(update.state.mine?.map) ||
      !update.state.hero ||
      !Array.isArray(update.state.pack)
    ) {
      send(400, {});
      return;
    }
    // Serialize the revision check and the atomic replace together across both devices.
    commits = commits
      .then(async () => {
        if (update.revision !== data.revision) {
          send(409, { revision: data.revision });
          return;
        }
        const next = { revision: data.revision + 1, state: update.state };
        await writeFile(file + ".tmp", JSON.stringify(next), { mode: 0o600 });
        await rename(file + ".tmp", file);
        data = next;
        send(200, { revision: next.revision });
      })
      .catch(() => send(500, {}));
    await commits;
  }
  return { token, handle };
}
