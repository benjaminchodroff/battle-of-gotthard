// Battle of Gotthard online relay (Cloudflare Worker + Durable Objects).
// The host phone still runs the whole game. The relay only:
//   - passes text between the phones in a room (one Room object per game),
//   - keeps the public game list and the lobby chat (one Lobby object for everyone),
//   - hands out unique ancient-kingdom names for games.
//
// Room wire format (text frames only):
//   host  -> room  : "<guestId>|<payload>"  to one guest ("*" = every guest)
//                    "!kick|<guestId>"      disconnect a guest
//                    "!info|<json>"         listing details (public, wanted, bots, size, diff, status, minutes, age, host, locked, extra)
//                    "!reroll"              ask for a different kingdom name
//   guest -> room  : "<payload>"            forwarded to the host as "<guestId>|<payload>"
//   room  -> host  : "<guestId>|<payload>", or "#{json}" events: join, leave, name, region
//   room  -> guest : "<payload>", or "#{json}" events: joined, nohost, hostgone, hostback, closed, full, locked, taken
// Game payloads are JSON objects and start with "{", so "#" and "!" never clash with them.
import { DurableObject } from "cloudflare:workers";

const MAX_GUESTS = 3;
const HOST_GRACE_MS = 10 * 60 * 1000; // guests wait this long for a host who dropped
const IDLE_MS = 60 * 60 * 1000;       // a game nobody has used (no orders or chat) for this long is purged
const CODE_RE = /^[A-Z0-9]{4,8}$/;
const KINGDOMS = ["Akkad", "Sumer", "Elam", "Assyria", "Babylon", "Mitanni", "Hatti", "Urartu", "Lydia", "Phrygia", "Media", "Parthia",
  "Kush", "Nubia", "Axum", "Saba", "Dilmun", "Magan", "Punt", "Carthage", "Numidia", "Troy", "Mycenae", "Minoa", "Sparta", "Athens",
  "Macedon", "Epirus", "Etruria", "Dacia", "Thrace", "Colchis", "Bactria", "Sogdia", "Gandhara", "Magadha", "Kosala", "Shang", "Zhou",
  "Qin", "Goguryeo", "Silla", "Baekje", "Funan", "Champa", "Olmec", "Maya", "Zapotec", "Moche", "Nabataea", "Palmyra", "Edom", "Moab",
  "Ugarit", "Ebla", "Mari", "Kish", "Uruk", "Lagash", "Ur", "Nineveh", "Sheba", "Meroe", "Kerma", "Armenia", "Iberia", "Pontus", "Kanem"];
const LEADERS = ["Leonidas","Pericles","Themistocles","Alexander","Philip","Miltiades","Epaminondas","Xenophon","Pyrrhus","Lysander","Alcibiades","Seleucus","Ptolemy","Caesar","Augustus","Trajan","Hadrian","Scipio","Agrippa","Marius","Sulla","Pompey","Aurelius","Constantine","Vespasian","Belisarius","Camillus","Cincinnatus","Justinian","Ramesses","Thutmose","Khufu","Narmer","Ahmose","Hatshepsut","Akhenaten","Seti","Sneferu","Djoser","Cleopatra","Tutankhamun","Amenhotep","Nefertiti","Qin Shi Huang","Sun Tzu","Cao Cao","Zhuge Liang","Yue Fei","Han Xin","Bai Qi","Wu Zetian","Taizong","Guan Yu","Li Jing","Kublai","Oda","Tokugawa","Toyotomi","Takeda","Uesugi","Minamoto","Shimazu","Honda","Sanada","Kusunoki","Mori","Date","Ashoka","Chandragupta","Shivaji","Porus","Harsha","Rajendra","Pulakeshin","Bindusara","Samudragupta","Lakshmibai","Prithviraj","Rajaraja","Charlemagne","Napoleon","Wellington","Nelson","Bismarck","Frederick","Gustavus","Richelieu","Wallace","Barbarossa","Suvorov","Kutuzov","Sobieski","Hunyadi","El Cid","Charles Martel","Joan of Arc","Alfred","Hannibal","Hammurabi","Sargon","Cyrus","Darius","Xerxes","Attila","Genghis","Saladin","Tamerlane","Shaka","Montezuma","Pachacuti","Sundiata","Mansa Musa","Menelik","Tomyris","Boudica","Nebuchadnezzar","Ashurbanipal","Vercingetorix","Arminius","Spartacus","Zenobia"];
const ROMAN = ["", " II", " III", " IV", " V", " VI", " VII", " VIII", " IX", " X"];
const MIDDLE_EAST = new Set(["AE", "SA", "QA", "KW", "BH", "OM", "YE", "JO", "IL", "PS", "LB", "SY", "IQ", "IR", "TR", "EG", "CY"]);
const CONTINENT = { AF: "Africa", AS: "Asia", EU: "Europe", NA: "North America", SA: "South America", OC: "Oceania", AN: "Antarctica" };
const BAD = /(fuck|shit|cunt|bitch|nigg|fag|rape|porn|nazi|whore|slut|dick|pussy|cock|asshole|retard)/i;
const regionOf = (cf) => (cf && MIDDLE_EAST.has(cf.country)) ? "Middle East" : (cf && CONTINENT[cf.continent]) || "";
const clean = (s, n) => String(s || "").replace(/[^\x20-\x7E]/g, "").slice(0, n);

const SITE_HOST = "battle.benchodroff.com";
const PAGES = "https://benjaminchodroff.github.io/battle-of-gotthard";
async function serveSite(req, url) {
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
  const path = url.pathname === "" ? "/" : url.pathname;
  // the page and the service worker are always fetched fresh, so a new deploy reaches phones quickly
  const fresh = path === "/" || path === "/index.html" || path === "/sw.js";
  const r = await fetch(PAGES + path + url.search, { method: req.method, redirect: "manual", cf: fresh ? { cacheTtl: 0 } : { cacheTtl: 120, cacheEverything: true } });
  if (r.status >= 300 && r.status < 400) {   // keep redirects on this domain
    const loc = (r.headers.get("location") || "").replace(PAGES, "https://" + SITE_HOST).replace("https://benjaminchodroff.github.io", "https://" + SITE_HOST);
    return new Response(null, { status: r.status, headers: { location: loc } });
  }
  const h = new Headers(r.headers);
  if (fresh) h.set("cache-control", "no-cache");
  h.delete("x-github-request-id"); h.delete("via"); h.delete("x-served-by");
  return new Response(r.body, { status: r.status, headers: h });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // the game itself at battle.benchodroff.com: served from the GitHub Pages build (that build stays the source of truth)
    if (url.hostname === SITE_HOST && req.headers.get("Upgrade") !== "websocket" && !/^\/(lobby|reports?|room\/)/.test(url.pathname)) return serveSite(req, url);
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const cors = { "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "*" };
    if (url.pathname === "/" || url.pathname === "") return new Response("Battle of Gotthard relay is running.", { headers: { "content-type": "text/plain", ...cors } });
    // anonymous error reports from the game (no names or personal data): the last 200 are kept
    if (url.pathname === "/report") {
      if (req.method === "OPTIONS") return new Response(null, { headers: { ...cors, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "content-type" } });
      if (req.method !== "POST" || (allowed.length && !allowed.includes(origin))) return new Response("No", { status: 403, headers: cors });
      let d; try { d = await req.json(); } catch { return new Response("Bad", { status: 400, headers: cors }); }
      const r = { m: clean(d.m, 400), v: clean(d.v, 40), ua: clean(d.ua, 80), w: clean(d.w, 60) };
      if (r.m) await env.LOBBY.get(env.LOBBY.idFromName("lobby")).report(r);
      return new Response("ok", { headers: cors });
    }
    // view the reports at /reports?key=… once a REPORT_KEY secret is set on the Worker
    if (url.pathname === "/reports") {
      if (!env.REPORT_KEY || url.searchParams.get("key") !== env.REPORT_KEY) return new Response("Not found", { status: 404 });
      const list = await env.LOBBY.get(env.LOBBY.idFromName("lobby")).reports();
      if (url.searchParams.get("format") === "json") return Response.json(list);
      const e = (x) => String(x || "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
      const rows = list.slice().reverse().map((r) => `<tr><td>${new Date(r.at).toISOString().slice(0, 16).replace("T", " ")}</td><td>${r.n > 1 ? r.n + "×" : ""}</td><td>${e(r.v)}</td><td>${e(r.ua)}</td><td>${e(r.w)}</td><td><code>${e(r.m)}</code></td></tr>`).join("");
      return new Response(`<!doctype html><meta name=viewport content="width=device-width"><title>Battle of Gotthard errors</title><style>body{font:13px system-ui;margin:12px}td{border-bottom:1px solid #ddd;padding:4px;vertical-align:top}code{white-space:pre-wrap}</style><h2>Error reports (${list.length})</h2><table>${rows}</table>`, { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    const ws = req.headers.get("Upgrade") === "websocket";
    if (ws && allowed.length && origin && !allowed.includes(origin)) return new Response("Origin not allowed", { status: 403 });
    if (url.pathname === "/lobby") {
      if (!ws) return new Response("Expected a WebSocket", { status: 426, headers: cors });
      return env.LOBBY.get(env.LOBBY.idFromName("lobby")).fetch(req);
    }
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9]+)$/);
    if (!m) return new Response("Not found", { status: 404, headers: cors });
    if (!ws) return new Response("Expected a WebSocket", { status: 426, headers: cors });
    const code = m[1].toUpperCase();
    if (!CODE_RE.test(code)) return new Response("Bad room code", { status: 400 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
  },
};

/* ================= one game room ================= */
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  sockets(tag) { return this.ctx.getWebSockets(tag); }
  att(ws) { try { return ws.deserializeAttachment() || {}; } catch { return {}; } }
  ev(ws, obj) { try { ws.send("#" + JSON.stringify(obj)); } catch {} }
  refuse(server, client, ev, code) {
    this.ctx.acceptWebSocket(server, ["refused"]);
    this.ev(server, { ev });
    server.close(code, ev);
    return new Response(null, { status: 101, webSocket: client });
  }
  lobby() { return this.env.LOBBY.get(this.env.LOBBY.idFromName("lobby")); }
  async meta() { return (await this.ctx.storage.get("meta")) || {}; }

  async fetch(req) {
    const url = new URL(req.url);
    const role = url.searchParams.get("role") === "host" ? "host" : "guest";
    const [client, server] = Object.values(new WebSocketPair());
    const hosts = this.sockets("host");
    const meta = await this.meta();
    const code = url.pathname.split("/").pop().toUpperCase();

    if (role === "host") {
      const gid = clean(url.searchParams.get("gid"), 16);
      const device = clean(url.searchParams.get("device"), 32);
      if (meta.gid && meta.gid !== gid && (hosts.length || meta.hostGoneAt)) return this.refuse(server, client, "taken", 4001);
      for (const h of hosts) { try { h.close(4000, "replaced"); } catch {} }
      this.ctx.acceptWebSocket(server, ["host"]);
      server.serializeAttachment({ role: "host", gid });
      const back = !!meta.hostGoneAt;
      const lastUse = back || !meta.lastUse ? Date.now() : meta.lastUse;
      await this.ctx.storage.put("meta", { ...meta, gid, code, device, region: regionOf(req.cf), hostGoneAt: 0, lastUse });
      await this.ctx.storage.setAlarm(lastUse + IDLE_MS);
      this.ev(server, { ev: "region", region: regionOf(req.cf) });
      if (meta.name) this.ev(server, { ev: "name", name: meta.name });
      // tell the (returning) host who is still here, and tell guests the host is back
      for (const g of this.sockets("guest")) { const a = this.att(g); this.ev(server, { ev: "join", id: a.id, name: a.name, device: a.device }); if (back) this.ev(g, { ev: "hostback" }); }
      return new Response(null, { status: 101, webSocket: client });
    }

    // guest
    if (!hosts.length && !meta.hostGoneAt) return this.refuse(server, client, "nohost", 4002);
    const name = clean(url.searchParams.get("name"), 20) || "Player";
    const device = clean(url.searchParams.get("device"), 32);
    const known = (meta.devices || []).includes(device);
    for (const g of this.sockets("guest")) if (device && this.att(g).device === device) { try { g.close(4000, "replaced"); } catch {} }
    const live = this.sockets("guest").filter((g) => !(device && this.att(g).device === device));
    const cap = Math.max(1, Math.min(MAX_GUESTS, (meta.wanted || 4) - 1));
    if (!known && meta.locked) return this.refuse(server, client, "locked", 4006);
    if (!known && live.length >= cap) return this.refuse(server, client, "full", 4003);
    const id = "g" + crypto.randomUUID().slice(0, 8);
    this.ctx.acceptWebSocket(server, ["guest", id]);
    server.serializeAttachment({ role: "guest", id, name, device });
    if (device && !known) await this.ctx.storage.put("meta", { ...meta, devices: [...(meta.devices || []), device].slice(-12) });
    this.ev(server, { ev: "joined", id, hostAway: !hosts.length });
    for (const h of hosts) this.ev(h, { ev: "join", id, name, device });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, msg) {
    if (typeof msg !== "string" || msg.length > 1048576) return;
    const a = this.att(ws);
    if (a.role === "host") {
      if (msg.startsWith("!kick|")) { for (const g of this.sockets(msg.slice(6))) { try { g.close(4004, "removed"); } catch {} } return; }
      if (msg.startsWith("!info|")) { await this.info(ws, msg.slice(6)); return; }
      if (msg === "!reroll") { await this.reroll(ws); return; }
      if (msg === "!close") { await this.alarmNow(); return; }
      const i = msg.indexOf("|");
      if (i < 1) return;
      const to = msg.slice(0, i), payload = msg.slice(i + 1);
      for (const g of (to === "*" ? this.sockets("guest") : this.sockets(to))) { try { g.send(payload); } catch {} }
    } else if (a.role === "guest") {
      const hosts = this.sockets("host");
      if (hosts.length) { for (const h of hosts) { try { h.send(a.id + "|" + msg); } catch {} } }
      if (msg.length < 2000 && !msg.includes('"t":"ping"') && !msg.includes('"t":"ack"')) this.used(Date.now());
      if (hosts.length) return;
      // host away: let the waiting guests keep chatting with each other
      if (msg.length < 600 && msg.includes('"t":"chat"')) {
        let text = ""; try { text = clean(JSON.parse(msg).text, 200); } catch {}
        if (!text || BAD.test(text)) return;
        const out = JSON.stringify({ t: "chat", m: { from: a.name, text, tribe: null } });
        for (const g of this.sockets("guest")) { try { g.send(out); } catch {} }
      }
    }
  }

  async info(ws, raw) {
    let d; try { d = JSON.parse(raw); } catch { return; }
    const meta = await this.meta();
    // the host reports how many seconds the game has gone without orders or chat
    const idle = Math.max(0, Number(d.idle) || 0) * 1000;
    if (idle >= IDLE_MS) { await this.purge(); return; }
    const next = { ...meta, wanted: Math.max(2, Math.min(4, d.wanted | 0 || 4)), locked: !!d.locked };
    if (Date.now() - idle > (meta.lastUse || 0) + 60000) next.lastUse = Date.now() - idle;
    if (!next.name) next.name = await this.lobby().claimName(meta.code || "", "");
    await this.ctx.storage.put("meta", next);
    if (!meta.name) this.ev(ws, { ev: "name", name: next.name });
    const listing = {
      code: next.code, name: next.name, region: next.region || "", public: !!d.public, device: next.device || "",
      host: clean(d.host, 20) || "Host", joined: this.sockets("guest").length + 1, wanted: next.wanted,
      bots: Math.max(0, Math.min(3, d.bots | 0)), size: clean(d.size, 10), diff: clean(d.diff, 10),
      status: ["waiting", "playing", "paused"].includes(d.status) ? d.status : "waiting",
      minutes: Math.max(0, d.minutes | 0), age: clean(d.age, 16), locked: !!d.locked,
      extra: (d.extra && typeof d.extra === "object") ? JSON.parse(JSON.stringify(d.extra).slice(0, 400) || "{}") : {},
    };
    await this.lobby().upsert(listing);
  }
  async reroll(ws) {
    const meta = await this.meta();
    const name = await this.lobby().claimName(meta.code || "", meta.name || "");
    await this.ctx.storage.put("meta", { ...meta, name });
    this.ev(ws, { ev: "name", name });
  }

  async webSocketClose(ws, code) {
    const a = this.att(ws);
    if (code === 4000) return; // replaced by the same phone reconnecting
    if (a.role === "host") {
      const meta = await this.meta();
      if (!this.sockets("host").filter(h => h !== ws).length) {
        await this.ctx.storage.put("meta", { ...meta, hostGoneAt: Date.now() });
        for (const g of this.sockets("guest")) this.ev(g, { ev: "hostgone", until: Date.now() + HOST_GRACE_MS });
        await this.ctx.storage.setAlarm(Date.now() + HOST_GRACE_MS);
        if (!this.sockets("guest").length) await this.ctx.storage.setAlarm(Date.now() + 60 * 1000);
        await this.lobby().setStatus(meta.code || "", "hostaway");
      }
    } else if (a.role === "guest") {
      for (const h of this.sockets("host")) this.ev(h, { ev: "leave", id: a.id });
    }
    try { ws.close(); } catch {}
  }
  async webSocketError(ws) { await this.webSocketClose(ws, 1006); }

  // remember the last time anyone used the game (written at most once a minute)
  async used(t) {
    if (t - (this.lastSeenUse || 0) < 60000) return; // cheap in-memory check first
    this.lastSeenUse = t;
    const meta = await this.meta();
    if (t - (meta.lastUse || 0) < 60000) return;
    await this.ctx.storage.put("meta", { ...meta, lastUse: t });
  }
  // nobody used the game for 60 minutes: close it for everyone and free its name
  async purge() {
    const meta = await this.meta();
    for (const w of [...this.sockets("guest"), ...this.sockets("host")]) { this.ev(w, { ev: "closed", why: "idle" }); try { w.close(4007, "idle"); } catch {} }
    await this.lobby().remove(meta.code || "");
    await this.ctx.storage.deleteAll();
  }
  // the host closed the game on purpose
  async alarmNow() {
    const meta = await this.meta();
    for (const g of this.sockets("guest")) { this.ev(g, { ev: "closed", why: "host" }); try { g.close(4005, "closed"); } catch {} }
    await this.lobby().remove(meta.code || "");
    await this.ctx.storage.deleteAll();
  }
  // the host never came back: end the game for everyone and free the name
  async alarm() {
    if (this.sockets("host").length) {
      const meta = await this.meta();
      const last = meta.lastUse || Date.now();
      if (Date.now() - last >= IDLE_MS) { await this.purge(); return; }
      await this.ctx.storage.setAlarm(last + IDLE_MS);
      return;
    }
    const meta = await this.meta();
    for (const g of this.sockets("guest")) { this.ev(g, { ev: "closed" }); try { g.close(4005, "closed"); } catch {} }
    await this.lobby().remove(meta.code || "");
    await this.ctx.storage.deleteAll();
  }
}

/* ================= game list + lobby chat (one for everyone) ================= */
export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async games() { return (await this.ctx.storage.get("games")) || {}; }
  async save(g) { await this.ctx.storage.put("games", g); }
  publicList(g) {
    return Object.values(g).filter((x) => x.public && x.status !== "hostaway")
      .map(({ device, public: _p, at, ...rest }) => rest)
      .sort((a, b) => (a.status === "waiting" ? 0 : 1) - (b.status === "waiting" ? 0 : 1) || b.created - a.created);
  }
  async broadcast() {
    const list = JSON.stringify({ t: "list", games: this.publicList(await this.games()) });
    for (const s of this.ctx.getWebSockets()) { try { s.send(list); } catch {} }
  }
  async fetch(req) {
    const [client, server] = Object.values(new WebSocketPair());
    const url = new URL(req.url);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ device: clean(url.searchParams.get("device"), 32), name: clean(url.searchParams.get("name"), 20) || "Player", last: 0 });
    server.send(JSON.stringify({ t: "list", games: this.publicList(await this.games()) }));
    server.send(JSON.stringify({ t: "chatlog", log: (await this.ctx.storage.get("chat")) || [] }));
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, msg) {
    if (typeof msg !== "string" || msg.length > 1000) return;
    let d; try { d = JSON.parse(msg); } catch { return; }
    if (d.t === "name") { await this.playerName(ws, d); return; }
    if (d.t !== "chat") return;
    const a = ws.deserializeAttachment() || {};
    const now = Date.now();
    if (now - (a.last || 0) < 3000) { try { ws.send(JSON.stringify({ t: "slow" })); } catch {} return; }
    const text = clean(d.text, 140).trim();
    if (!text) return;
    if (BAD.test(text)) { try { ws.send(JSON.stringify({ t: "blocked" })); } catch {} return; }
    a.last = now; ws.serializeAttachment(a);
    { const names = (await this.ctx.storage.get("names")) || {}; const n = Object.keys(names).find((k) => names[k].device === a.device); if (n) { names[n].lock = now + 10 * 60 * 1000; await this.ctx.storage.put("names", names); } }
    const m = { from: a.name, text, at: now };
    const log = ((await this.ctx.storage.get("chat")) || []).concat(m).slice(-50);
    await this.ctx.storage.put("chat", log);
    const out = JSON.stringify({ t: "chat", m });
    for (const s of this.ctx.getWebSockets()) { try { s.send(out); } catch {} }
  }
  async webSocketClose(ws) { try { ws.close(); } catch {} }

  // ---- player names: a famous leader, unique on the server (Roman numerals on a clash) ----
  // op "get": keep this phone's name (or the one it asks for, if it is a leader name), otherwise a random one
  // op "next": rotate to the next leader in the list. Not allowed for 10 minutes after the player chats,
  //   hosts or joins (op "lock"), so nobody can say something and then slip away under a new name.
  // ---- error reports: identical messages are counted instead of stored twice ----
  async report(r) {
    const list = (await this.ctx.storage.get("reports")) || [];
    const same = list.find((x) => x.m === r.m && x.v === r.v);
    if (same) { same.n = (same.n || 1) + 1; same.at = Date.now(); same.ua = r.ua; same.w = r.w; }
    else list.push({ ...r, n: 1, at: Date.now() });
    while (list.length > 200) list.shift();
    await this.ctx.storage.put("reports", list);
  }
  async reports() { return (await this.ctx.storage.get("reports")) || []; }

  async playerName(ws, d) {
    const a = ws.deserializeAttachment() || {};
    if (!a.device) return;
    const now = Date.now(), KEEP = 14 * 86400000;
    const names = (await this.ctx.storage.get("names")) || {};
    for (const [n, x] of Object.entries(names)) if (now - x.at > KEEP) delete names[n];
    const mine = Object.keys(names).find((n) => names[n].device === a.device);
    const baseOf = (n) => String(n || "").replace(/ [IVXL]+$/, "");
    const free = (n) => !names[n] || names[n].device === a.device;
    const roman = (k) => { const t = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let s = ""; for (const [v, c] of t) while (k >= v) { s += c; k -= v; } return s; };
    const uniq = (base) => { for (let k = 1; k < 40; k++) { const n = k === 1 ? base : base + " " + roman(k); if (free(n)) return n; } return null; };
    let name = null;
    const LOCK = 10 * 60 * 1000, mineRec = mine && names[mine];
    if (d.op === "lock") { if (mineRec) { mineRec.lock = now + LOCK; await this.ctx.storage.put("names", names); } return; }
    if (d.op === "next" && mineRec && (mineRec.lock || 0) > now) {
      try { ws.send(JSON.stringify({ t: "yourname", name: mine, wait: Math.ceil((mineRec.lock - now) / 1000) })); } catch {}
      return;
    }
    if (d.op === "next") {
      const cur = baseOf(d.current || mine);
      let i = LEADERS.indexOf(cur);
      for (let step = 1; step <= LEADERS.length && !name; step++) name = uniq(LEADERS[(i + step + LEADERS.length) % LEADERS.length]);
    } else {
      const want = clean(d.current, 20);
      if (mine && (!want || mine === want)) name = mine;
      else if (want && LEADERS.includes(baseOf(want)) && free(want)) name = want;
      else if (want && LEADERS.includes(baseOf(want))) name = uniq(baseOf(want));
      else if (mine) name = mine;
      else name = uniq(LEADERS[Math.floor(Math.random() * LEADERS.length)]);
    }
    if (!name) name = "Leader " + Math.floor(Math.random() * 9000 + 1000);
    if (mine && mine !== name) delete names[mine];
    names[name] = { device: a.device, at: now, lock: (mineRec && mineRec.lock) || 0 };
    await this.ctx.storage.put("names", names);
    a.name = name; ws.serializeAttachment(a);
    try { ws.send(JSON.stringify({ t: "yourname", name })); } catch {}
  }

  // ---- called by rooms ----
  async claimName(code, current) {
    const g = await this.games();
    const taken = new Set(Object.values(g).filter((x) => x.code !== code).map((x) => (x.name || "").toLowerCase()));
    const pool = KINGDOMS.filter((k) => k !== current);
    for (let n = 0; n < ROMAN.length; n++) {
      const free = pool.map((k) => k + ROMAN[n]).filter((k) => !taken.has(k.toLowerCase()));
      if (free.length) {
        const name = free[Math.floor(Math.random() * free.length)];
        if (code) { g[code] = { ...(g[code] || { code, created: Date.now() }), name, at: Date.now() }; await this.save(g); }
        return name;
      }
    }
    return "Realm " + Math.floor(Math.random() * 9000 + 1000);
  }
  async upsert(l) {
    if (!l || !l.code) return;
    const g = await this.games();
    // one open game per phone: a newer game from the same phone replaces the older listing
    for (const [c, x] of Object.entries(g)) if (c !== l.code && l.device && x.device === l.device) delete g[c];
    g[l.code] = { ...(g[l.code] || { created: Date.now() }), ...l, at: Date.now() };
    await this.save(g);
    await this.broadcast();
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 60 * 1000);
  }
  async setStatus(code, status) {
    const g = await this.games();
    if (!g[code]) return;
    g[code].status = status; g[code].at = Date.now();
    await this.save(g); await this.broadcast();
  }
  async remove(code) {
    const g = await this.games();
    if (!g[code]) return;
    delete g[code]; await this.save(g); await this.broadcast();
  }
  // drop listings whose host stopped sending updates (closed tab, dead phone); host-away games keep 11 minutes
  async alarm() {
    const g = await this.games(), now = Date.now();
    let changed = false;
    for (const [c, x] of Object.entries(g)) {
      const limit = x.status === "hostaway" ? 11 * 60 * 1000 : 2.5 * 60 * 1000;
      if (now - (x.at || 0) > limit) { delete g[c]; changed = true; }
    }
    if (changed) { await this.save(g); await this.broadcast(); }
    if (Object.keys(g).length) await this.ctx.storage.setAlarm(now + 60 * 1000);
  }
}
