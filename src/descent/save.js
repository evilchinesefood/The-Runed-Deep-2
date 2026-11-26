// Only a private pairing link opts a browser into a shared campaign.
const hosted = import.meta.env?.VITE_HOSTED_SAVE === "1";
const SLOT = "runed-deep:first-descent:v1" + (hosted ? ":" + new URL(".", location.href).pathname : "");
const pairingKey = SLOT + ":link";
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
export async function openSave(createGame, notify, prepareCampaign, status = () => {}) {
  const incoming = new URLSearchParams(location.hash.slice(1)).get("pair");
  // iOS copies first-party cookies when installing a Home Screen app, but starts
  // the app with fresh local storage. Only the validated hosted pairing travels.
  const webPairing = hosted && location.protocol === "https:";
  const cookieToken = webPairing && document.cookie.match(/(?:^|; *)rd2_pair=([a-f0-9]{64})(?:;|$)/)?.[1];
  const token = incoming || read(pairingKey) || cookieToken;
  const localKey = token ? SLOT + ":paired:" + token.slice(0, 10) : SLOT;
  let state = read(localKey),
    rev = 0,
    pending = null,
    saving = false,
    stopped = false;
  async function remote(method, data) {
    return fetch(hosted ? "./cloud-save.php" : "./session/save", {
      method,
      cache: "no-store",
      headers: {
        ...(hosted ? { "X-RD2-Pair": token } : { Authorization: "Bearer " + token }),
        "Content-Type": "application/json",
      },
      body: data && JSON.stringify(data),
    });
  }
  let resumed = false;
  if (token) {
    try {
      const response = await remote("GET");
      if (!response.ok) throw Error();
      const latest = await response.json();
      rev = latest.revision;
      if (webPairing && /^[a-f0-9]{64}$/.test(token)) {
        const path = new URL(".", location.href).pathname;
        document.cookie = `rd2_pair=${token}; Path=${path}; Max-Age=31536000; Secure; SameSite=Strict`;
      }
      if (incoming || cookieToken) write(pairingKey, token);
      if (incoming) {
        history.replaceState(null, "", location.pathname + location.search);
      }
      if (latest.state) { state = latest.state; resumed = true; }
    } catch {
      throw Error(
        "Your paired save is unavailable. Reconnect to the host and reload to resume.",
      );
    }
  }
  if (!state || state.version !== createGame(1).version) state = createGame();
  prepareCampaign(state);
  async function flush() {
    if (saving || stopped || !pending || !token) return;
    saving = true;
    status("Saving…");
    try {
      while (pending) {
        const snapshot = pending;
        pending = null;
        const response = await remote("PUT", {
          revision: rev,
          state: snapshot,
        });
        if (response.status === 409) {
          stopped = true;
          notify(
            "Another device advanced this save. Reload to resume there.",
            true,
          );
          break;
        }
        if (!response.ok) throw Error();
        rev = (await response.json()).revision;
      }
    } catch {
      stopped = true;
      notify(
        "Save connection lost. Reconnect and reload before continuing.",
        true,
      );
    } finally {
      saving = false;
      status(stopped ? "Sync paused" : "Saved to host");
    }
  }
  return {
    state,
    shared: !!token,
    hosted,
    resumed,
    async refresh() {
      if (saving || pending || stopped) return false;
      const localRevision = rev;
      const response = await remote("GET");
      if (!response.ok) throw Error();
      const latest = await response.json();
      if (
        saving ||
        pending ||
        stopped ||
        rev !== localRevision ||
        latest.revision <= rev ||
        !latest.state
      )
        return false;
      prepareCampaign(latest.state);
      for (const key of Object.keys(state)) if (!(key in latest.state)) delete state[key];
      Object.assign(state, latest.state);
      rev = latest.revision;
      write(localKey, state);
      status("Saved to host");
      return true;
    },
    async phoneLink() {
      if (hosted) {
        const link = new URL(".", location.href);
        link.hash = new URLSearchParams({ pair: token }).toString();
        return link.href;
      }
      const response = await fetch("./session/link", {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
      });
      if (!response.ok)
        throw Error(
          "Connect the host to a local network to get its phone link.",
        );
      return (await response.json()).link;
    },
    store() {
      try {
        write(localKey, state);
        if (!token) status("Saved here");
      } catch {
        status("Save failed");
        notify("This browser could not write its save. Keep this tab open.");
      }
      if (token) {
        pending = structuredClone(state);
        void flush();
      }
    },
  };
}
