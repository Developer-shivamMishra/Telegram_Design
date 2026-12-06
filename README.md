# Telegram_Design

A learning-focused Telegram clone built to practice **WebSockets (Socket.IO)**, **Redis** and real-world chat system design.

Based on the [Telegram System Design](https://github.com/Eng-Elias/Distributed-Systems-Design-Handbook/blob/main/Real_World_Solutions_Examples/Chat_App_Telegram/Telegram_System_Design.md) from the Distributed Systems Design Handbook.

## Stack

| Layer | Tech |
|---|---|
| Client | React (Vite) + Tailwind CSS + socket.io-client + Zustand |
| Server | Node.js + Express + Socket.IO |
| Database | MongoDB (Mongoose) |
| Cache / Pub-Sub | Redis |
| Infra | Docker Compose |

## Repository structure

```
Telegram_Design/
├─ client/   # React + Tailwind frontend
├─ server/   # Express + Socket.IO backend
└─ docker-compose.yml
```

## Branching workflow

| Branch | Purpose |
|---|---|
| `main` | stable, merged code |
| `server` | all backend work (`server/` folder) |
| `client` | all frontend work (`client/` folder) |

Work happens on `server` / `client`, then gets merged into `main` via Pull Request after each phase.

## Features (planned)

- Phone + OTP login
- 1-on-1 chats, groups, channels
- Typing indicator, online / last seen
- Sent / delivered / read receipts
- Image & file sharing
- Horizontal scaling with the Socket.IO Redis adapter

---

## Learning Notes

### Phase 1 — Foundation (Express + Socket.IO + MongoDB + Redis + React)

#### 1. Express + HTTP Server + Socket.IO (`server/`)
- **Why `src/app.js` and `server.js` are separate:** `app.js` holds the HTTP/REST layer (Express middleware & routes), while `server.js` is the entry point that connects databases, attaches Socket.IO, and starts listening.
- **Why `http.createServer(app)` instead of `app.listen()`:** Express's `app.listen()` creates a hidden HTTP server internally. Socket.IO needs direct access to the **same** HTTP server so a single port (`3000`) handles both normal HTTP requests (`/api/health`) and WebSocket upgrade requests (`/socket.io`).
- **CORS:** CORS is a **browser** security rule (Node scripts like `test-socket.js` ignore it, browsers enforce it). Both Express (`cors` middleware) and Socket.IO (`new Server(httpServer, { cors: ... })`) must allow the React origin (`http://localhost:5173`).

#### 2. Socket.IO Core Concepts (`io` vs `socket` & `ack`)
- **`io`** = the entire Socket.IO server (all connected clients).
- **`socket`** = one single client connection (one browser tab / device), identified by a unique `socket.id`.
- **Event name gotcha:** Server listens for `io.on("connection", ...)`; client listens for `socket.on("connect", ...)`.
- **Per-socket listeners:** Events like `ping:server` and `disconnect` are registered **inside** `io.on("connection", (socket) => { ... })` so each client gets its own handlers.
- **Acknowledgements (`ack`):** Passing a callback as the last argument of `socket.emit("event", data, (reply) => ...)` turns a fire-and-forget event into a request + receipt. In Telegram, this confirms a message was saved to MongoDB (`✓` sent tick).
- **Why `test-socket.js` exists:** Browser address bars only send HTTP requests. A tiny Node script using `socket.io-client` lets you test socket events fast from the terminal without needing a UI.

#### 3. MongoDB + Redis + Fail-Fast Startup
- **MongoDB (disk — source of truth):** Stores permanent data (users, chats, messages) so nothing is ever lost.
- **Redis (RAM — fast cache & temporary state):** Sub-millisecond key-value store for expiring OTP codes (TTL), online/last-seen presence, message caching, and multi-server Pub/Sub.
- **Startup order:** Always `await ConnectDB()` and `await ConnectRedis()` **before** `httpServer.listen()`, and log `error.message` + `process.exit(1)` on failure ("fail fast").
- **Docker networking:** `0.0.0.0:27017->27017` means Docker listens on all interfaces; from local Node connect via `127.0.0.1` or `localhost`.
- **Redis error listener:** Always attach `redisClient.on("error", ...)` so a Redis hiccup doesn't crash Node with an unhandled error.
- **Health check (`/api/health`):** Verifies `mongoose.connection.readyState === 1` and `redisClient.isReady` (`200 OK` vs `503 Service Unavailable`).

#### 4. React + Socket.IO Best Practices (`client/`)
- **Single shared socket (`client/src/config/socket.js`):** Never call `io(...)` inside a React component, or every re-render opens a new connection. Keep one exported instance outside React.
- **`autoConnect: false`:** Prevents connecting on import so we control *when* to connect (e.g., only after OTP login).
- **`useEffect` lifecycle & cleanup:** Attach `socket.on(...)` **before** calling `socket.connect()`, store handlers in named functions (`onConnect`, `onDisconnect`), and always remove them with `socket.off(...)` + `socket.disconnect()` in the cleanup function so React StrictMode never causes duplicate listeners/messages.
- **Multi-tab insight:** Opening 2 browser tabs creates 2 separate connections with different `socket.id`s — the foundation of Telegram's multi-device sync.

#### 5. Ping / Pong (Heartbeats) — What It Is & Where Telegram Uses It
- **What it is:** A periodic `"ping"` → `"pong"` check ("Are you still alive?"). Socket.IO also runs one automatically every ~25s under the hood.
- **Why it's needed (Zombie Connections):** If a user's phone dies or loses signal in an elevator, it never sends a `"disconnect"` packet. Without pings, the server thinks the socket is alive forever, leaking RAM and showing a false `"Online"` status.
- **Where Telegram uses it:**
  1. **Online / Last Seen (Presence + Redis TTL):** Client sends periodic heartbeats to refresh a 60s Redis key (`presence:online:<userId>`). When pings stop, the key auto-expires → `"last seen ..."`.
  2. **`"Connecting..."` banner:** Missed pongs tell the client the network dropped so it triggers auto-reconnect.
  3. **Keep-alive through firewalls/load balancers:** Prevents mobile networks, routers, and load balancers from silently killing idle TCP tunnels.
  4. **Latency measurement (RTT):** Measures round-trip delay in ms to pick the fastest nearby Data Center.

