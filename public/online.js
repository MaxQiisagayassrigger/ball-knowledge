/* Guest identity and realtime rooms for this site. Hosted on this site. */
(function () {
  const KEY = "bk-online-id";
  let profile;
  try { profile = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { profile = null; }
  if (!profile || typeof profile.uid !== "string") {
    const uid = crypto.randomUUID();
    const names = ["Ace", "Nova", "Pixel", "Lucky", "Comet", "Rio", "Maple", "Juno", "Scout", "Nico"];
    profile = {
      uid,
      name: names[Math.floor(Math.random() * names.length)] + " " + uid.slice(0, 4).toUpperCase(),
      color: "#ffc500",
    };
    try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch { /* private mode still plays this tab */ }
  }

  function publishProfile() {
    return fetch("/api/profiles", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(profile),
    }).catch(() => {});
  }

  function cleanName(name) {
    return String(name || "").replace(/\s+/g, " ").trim().slice(0, 24);
  }

  const user = {
    id() { return Promise.resolve(profile.uid); },
    async me() {
      await publishProfile();
      return { name: profile.name, color: profile.color };
    },
    async rename(name) {
      const next = cleanName(name);
      if (next.length < 2) {
        const err = new Error("short");
        err.code = "short";
        throw err;
      }
      profile.name = next;
      try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch { /* this tab still uses the new name */ }
      await publishProfile();
      return profile.name;
    },
    async profiles(uids) {
      const out = {};
      const list = Array.isArray(uids) ? uids.map(String) : [];
      if (list.includes(profile.uid)) out[profile.uid] = { name: profile.name, color: profile.color };
      if (!list.length) return out;
      try {
        const res = await fetch("/api/profiles?ids=" + encodeURIComponent(list.join(",")));
        if (res.ok) Object.assign(out, await res.json());
      } catch { /* names fall back to blank */ }
      return out;
    },
  };

  function joinRoom(name) {
    return new Promise((resolve, reject) => {
      const proto = location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(proto + "//" + location.host + "/api/room?name=" + encodeURIComponent(name));
      const listeners = new Set();
      let peers = [];
      let myId = null;
      let opened = false;
      const fail = (code) => {
        const err = new Error(code);
        err.code = code;
        reject(err);
      };
      const timer = setTimeout(() => {
        if (opened) return;
        try { ws.close(); } catch { /* ignore */ }
        fail("timeout");
      }, 8000);
      const view = () => peers.map((p) => ({
        peer: p.peer,
        isMe: p.peer === myId,
        sameTab: p.peer === myId,
        presence: p.presence || {},
      }));
      const emit = () => {
        const list = view();
        for (const cb of listeners) {
          try { cb({ peers: list }); } catch { /* a listener must not break the room */ }
        }
      };
      const session = {
        peers: view,
        onPeers(cb) {
          listeners.add(cb);
          return () => listeners.delete(cb);
        },
        presence(patch) {
          const me = peers.find((p) => p.peer === myId);
          if (me) me.presence = { ...me.presence, ...patch };
          if (ws.readyState === 1) ws.send(JSON.stringify({ t: "presence", p: patch || {} }));
          emit();
          return Promise.resolve();
        },
        leave() {
          try { if (ws.readyState === 1) ws.send(JSON.stringify({ t: "leave" })); } catch { /* ignore */ }
          try { ws.close(); } catch { /* ignore */ }
          return Promise.resolve();
        },
      };
      ws.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.t === "hello" && !opened) {
          myId = msg.peer;
          peers = msg.peers || [];
          opened = true;
          clearTimeout(timer);
          resolve(session);
          return;
        }
        if (msg.t === "peers") {
          peers = msg.peers || [];
          emit();
        }
      };
      ws.onerror = () => { if (!opened) { clearTimeout(timer); fail("error"); } };
      ws.onclose = () => {
        if (!opened) { clearTimeout(timer); fail("closed"); return; }
        peers = peers.filter((p) => p.peer === myId);
        emit();
      };
    });
  }

  const sample = {
    async json(input) {
      const res = await fetch("/api/referee", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input: String(input || "") }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 429) throw { code: "rate_limited" };
      if (data && data.error === "no_key") throw { code: "not_granted" };
      if (!res.ok || !data || data.error) throw { code: "invalid_json" };
      return data;
    },
  };

  window.BKOnline = {
    use(kind) {
      if (kind === "user") return Promise.resolve(user);
      if (kind === "room") return Promise.resolve({ join: joinRoom });
      if (kind === "sample") return Promise.resolve(sample);
      return Promise.resolve(null);
    },
  };
})();
