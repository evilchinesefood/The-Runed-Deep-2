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
  const cached = read(localKey);
  let pending = token && cached?.queuedWrite ? cached : null;
  let state = pending ? pending.state : cached,
    rev = 0,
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
  function saveQueue() {
    try {
      write(localKey, pending);
    } catch {
      // Keep sending to the paired host even if this browser's cache is full.
      notify("This browser could not cache your turn. Keep this tab open until it saves.");
    }
  }
  function clearQueue() {
    // A second tab may have saved to this browser key while the PUT ran.
    if (read(localKey)?.queuedWrite === pending.queuedWrite) localStorage.removeItem(localKey);
    pending = null;
  }
  function reconcile(latest) {
    if (!pending || latest.revision === pending.revision) return;
    const accepted = latest.state?._pairedWrite;
    if (latest.revision === pending.revision + 1 && pending.attempts.includes(accepted)
        && accepted !== pending.queuedWrite) {
      // The previous PUT succeeded before its reply was lost. The queued
      // snapshot also includes newer turns, so replay it against that revision.
      pending.revision = latest.revision;
      pending.attempts = [];
      saveQueue();
    } else {
      // The latest turn is already on the host, or another device advanced it.
      const conflict = latest.revision !== pending.revision + 1 || accepted !== pending.queuedWrite;
      clearQueue();
      return conflict;
    }
    return false;
  }
  const retryMessage = "Your turn has not been confirmed. Keep this tab open and retry when connected.";
  async function retrySave() {
    try {
      const response = await remote("GET");
      if (!response.ok) throw Error();
      const latest = await response.json();
      if (reconcile(latest)) {
        notify("Another device advanced this save. Reload to resume there.", true);
        return false;
      }
      rev = latest.revision;
      stopped = false;
      if (pending) await flush();
      else status("Saved to host");
      return !stopped;
    } catch {
      notify(retryMessage, true, retrySave);
      return false;
    }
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
      if (incoming || cookieToken) {
        try {
          write(pairingKey, token);
          if (incoming) history.replaceState(null, "", location.pathname + location.search);
        } catch {
          // Keep the private fragment available for reload if storage is disabled.
        }
      }
      const hadPending = !!pending;
      reconcile(latest);
      if (pending) {
        state = structuredClone(pending.state);
        resumed = true;
        await flush();
        if (stopped) throw Error();
      } else if (latest.state || hadPending) {
        state = latest.state;
        resumed = !!state;
      }
      if (state) delete state._pairedWrite;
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
        if (!snapshot.attempts.includes(snapshot.queuedWrite)) {
          snapshot.attempts.push(snapshot.queuedWrite);
          saveQueue();
        }
        const response = await remote("PUT", {
          revision: snapshot.revision,
          state: { ...snapshot.state, _pairedWrite: snapshot.queuedWrite },
        });
        if (response.status === 409) {
          // Keep the journal until reload can tell an accepted PUT with a lost
          // reply from an actual competing device.
          stopped = true;
          notify("Check the newer host save before continuing.", true, retrySave);
          break;
        }
        if (!response.ok) throw Error();
        rev = (await response.json()).revision;
        if (pending === snapshot) clearQueue();
        else {
          pending.revision = rev;
          pending.attempts = [];
          saveQueue();
        }
      }
    } catch {
      stopped = true;
      notify(retryMessage, true, retrySave);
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
      delete latest.state._pairedWrite;
      prepareCampaign(latest.state);
      for (const key of Object.keys(state)) if (!(key in latest.state)) delete state[key];
      Object.assign(state, latest.state);
      rev = latest.revision;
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
        if (token) {
          if (stopped) return;
          const bytes = crypto.getRandomValues(new Uint32Array(4));
          pending = {
            queuedWrite: Array.from(bytes, n => n.toString(16).padStart(8, "0")).join(""),
            revision: rev,
            attempts: pending?.attempts.slice() ?? [],
            state: structuredClone(state),
          };
          if (saving) saveQueue();
          else void flush();
        } else {
          write(localKey, state);
          status("Saved here");
        }
      } catch {
        status("Save failed");
        notify("This browser could not write its save. Keep this tab open.");
      }
    },
  };
}
