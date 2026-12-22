// Battle of Gotthard relay.
// The host phone still runs the whole game; this only passes messages between the phones in a room.
//
// Wire format (text frames only):
//   host  -> relay : "<guestId>|<payload>"   send to one guest ("*" = every guest)
//                    "!kick|<guestId>"       disconnect a guest
//   guest -> relay : "<payload>"             forwarded to the host as "<guestId>|<payload>"
//   relay -> host  : "<guestId>|<payload>", or "#{json}" events: join, leave
//   relay -> guest : "<payload>", or "#{json}" events: joined, nohost, hostgone, full, taken
// Game payloads are JSON objects and always start with "{", so "#" and "!" never clash with them.
import { DurableObject } from "cloudflare:workers";

const MAX_GUESTS = 3;
const CODE_RE = /^[A-Z0-9]{4,8}$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const cors = { "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "*" };
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9]+)$/);
    if (!m) return new Response("Battle of Gotthard relay is running.", { headers: { "content-type": "text/plain", ...cors } });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426, headers: cors });
    if (allowed.length && origin && !allowed.includes(origin)) return new Response("Origin not allowed", { status: 403 });
    const code = m[1].toUpperCase();
    if (!CODE_RE.test(code)) return new Response("Bad room code", { status: 400 });
    const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
    return stub.fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // keep-alive pings are answered without waking the object
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  sockets(role) {
    return this.ctx.getWebSockets(role);
  }
  att(ws) {
    try { return ws.deserializeAttachment() || {}; } catch { return {}; }
  }
  ev(ws, obj) {
    try { ws.send("#" + JSON.stringify(obj)); } catch {}
  }
  async fetch(req) {
    const url = new URL(req.url);
    const role = url.searchParams.get("role") === "host" ? "host" : "guest";
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const hosts = this.sockets("host");

    if (role === "host") {
      const gid = (url.searchParams.get("gid") || "").slice(0, 16);
      // the same host coming back (same game id) replaces its old connection; anyone else is refused
      for (const h of hosts) {
        if (this.att(h).gid === gid) { try { h.close(4000, "replaced"); } catch {} }
        else { this.ctx.acceptWebSocket(server, ["refused"]); this.ev(server, { ev: "taken" }); server.close(4001, "taken"); return new Response(null, { status: 101, webSocket: client }); }
      }
      this.ctx.acceptWebSocket(server, ["host"]);
      server.serializeAttachment({ role: "host", gid });
      return new Response(null, { status: 101, webSocket: client });
    }

    // guest
    if (!hosts.length) {
      this.ctx.acceptWebSocket(server, ["refused"]);
      this.ev(server, { ev: "nohost" });
      server.close(4002, "no host");
      return new Response(null, { status: 101, webSocket: client });
    }
    const name = (url.searchParams.get("name") || "Player").slice(0, 20);
    const device = (url.searchParams.get("device") || "").slice(0, 32);
    // a guest reconnecting with the same device id replaces its old socket
    for (const g of this.sockets("guest")) if (device && this.att(g).device === device) { try { g.close(4000, "replaced"); } catch {} }
    const live = this.sockets("guest").filter((g) => !(device && this.att(g).device === device));
    if (live.length >= MAX_GUESTS) {
      this.ctx.acceptWebSocket(server, ["refused"]);
      this.ev(server, { ev: "full" });
      server.close(4003, "full");
      return new Response(null, { status: 101, webSocket: client });
    }
    const id = "g" + crypto.randomUUID().slice(0, 8);
    this.ctx.acceptWebSocket(server, ["guest", id]);
    server.serializeAttachment({ role: "guest", id, name, device });
    this.ev(server, { ev: "joined", id });
    for (const h of hosts) this.ev(h, { ev: "join", id, name, device });
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, msg) {
    if (typeof msg !== "string") return;
    const a = this.att(ws);
    if (a.role === "host") {
      if (msg.startsWith("!kick|")) { for (const g of this.sockets(msg.slice(6))) { try { g.close(4004, "removed"); } catch {} } return; }
      const i = msg.indexOf("|");
      if (i < 1) return;
      const to = msg.slice(0, i), payload = msg.slice(i + 1);
      const targets = to === "*" ? this.sockets("guest") : this.sockets(to);
      for (const g of targets) { try { g.send(payload); } catch {} }
    } else if (a.role === "guest") {
      for (const h of this.sockets("host")) { try { h.send(a.id + "|" + msg); } catch {} }
    }
  }
  async webSocketClose(ws, code) {
    const a = this.att(ws);
    if (a.role === "host") {
      if (code === 4000) return; // replaced by the same host reconnecting
      for (const g of this.sockets("guest")) { this.ev(g, { ev: "hostgone" }); try { g.close(4005, "host left"); } catch {} }
    } else if (a.role === "guest") {
      if (code === 4000) return;
      for (const h of this.sockets("host")) this.ev(h, { ev: "leave", id: a.id });
    }
    try { ws.close(); } catch {}
  }
  async webSocketError(ws) {
    await this.webSocketClose(ws, 1006);
  }
}
