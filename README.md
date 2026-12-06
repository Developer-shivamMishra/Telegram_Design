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

LEARNING NOTES (PHASE 1 — Q&A)
==============================

1. Express, HTTP & Socket.IO Setup (server/)
--------------------------------------------

Q: What packages did we install on the server and why?
A:
- express: handles HTTP routes (/api/health, auth, chats) and JSON parsing.
- socket.io: real-time two-way communication on top of WebSockets.
- cors: lets our React app (localhost:5173) talk to Express (localhost:3000).
- dotenv: loads variables from .env into process.env.
- mongoose: connects to MongoDB and defines schemas/models.
- redis: connects to our Redis in-memory server.
- nodemon (dev): auto-restarts Node whenever we save a file.
- socket.io-client (dev): lets us simulate a socket client in Node (test-socket.js).

Q: Why did we split src/app.js and server.js?
A: src/app.js is only the Express HTTP layer (middleware + routes). server.js is the entry point that loads .env, connects MongoDB + Redis, creates the HTTP server, attaches Socket.IO, and starts listening.

Q: Why http.createServer(app) + httpServer.listen() instead of app.listen()?
A: app.listen() creates a hidden HTTP server inside Express that Socket.IO cannot reach. Creating httpServer explicitly lets Express and Socket.IO share the same port (3000): normal HTTP requests go to Express, WebSocket upgrades go to Socket.IO.

Q: Why did test-socket.js work without CORS, while React needed CORS?
A: CORS is enforced by browsers, not by Node.js. Because React runs on :5173 and the server runs on :3000 (different origins), both Express (app.use(cors(...))) and Socket.IO (new Server(httpServer, { cors: ... })) must allow http://localhost:5173.


2. Socket.IO Fundamentals
-------------------------

Q: What is the difference between io and socket?
A:
- io = the entire Socket.IO server (all connected users combined).
- socket = one individual client connection (one browser tab/device), with its own unique socket.id.

Q: Why does the server listen for "connection" while the client listens for "connect"?
A: That is Socket.IO's event naming rule:
- Server: io.on("connection", (socket) => ...)
- Client: socket.on("connect", () => ...)
Using "connection" on the client silently never fires.

Q: Why do socket.on("ping:server", ...) and socket.on("disconnect", ...) go inside io.on("connection")?
A: Because those events belong to each individual client. When a client connects, io.on("connection") gives you their socket object so you can attach listeners to it. Always keep ping:server and disconnect as siblings (never nested inside each other).

Q: What is an Acknowledgement (ack) and how does Telegram use it?
A: Passing a callback as the last argument of socket.emit("event", data, (reply) => ...) turns a fire-and-forget event into a request + receipt when the server calls ack(reply). In Telegram, when you send a message, the server saves it to MongoDB and calls ack(...) — that is what turns your message icon into a sent tick (✓).

Q: Why did we write test-socket.js?
A: A browser address bar only sends HTTP requests, not Socket.IO events. test-socket.js acts as a fake client in Node so we can test socket events from the terminal before building UI.


3. Ping / Pong (Heartbeats)
---------------------------

Q: What is Ping/Pong and why do WebSockets need it?
A: A periodic "Are you still alive?" check (ping -> pong). Socket.IO also runs one automatically every ~25s under the hood. It solves "zombie connections": if a user's phone dies or loses signal in an elevator, no disconnect packet is ever sent. Without pings, the server thinks the socket is alive forever and leaks RAM.

Q: Where does Telegram use heartbeats in real life?
A:
1. Online / Last Seen (Presence + Redis TTL): periodic heartbeats keep a 60s Redis key (presence:online:<userId>) alive; when pings stop, Redis auto-deletes it -> "last seen ...".
2. "Connecting..." banner: missed pongs tell the client the network dropped so it auto-reconnects.
3. Keep-alive through firewalls & load balancers: stops routers and proxies from killing idle TCP tunnels after ~60s.
4. Latency (RTT): measures round-trip ms to pick the fastest Data Center.


4. MongoDB, Redis & Startup Hygiene
-----------------------------------

Q: Why do we use BOTH MongoDB and Redis?
A:
- MongoDB (disk — source of truth): permanent, durable storage for users, chats, and messages.
- Redis (RAM — sub-millisecond speed): temporary/hot data — auto-expiring OTPs (TTL), online presence, cached recent messages/unread counts, and Pub/Sub for scaling across servers.

Q: Why await ConnectDB() and await ConnectRedis() before httpServer.listen()?
A: "Fail fast" — never accept traffic if your database or cache is not ready. Always log error.message inside catch and call process.exit(1) so bugs show up immediately.

Q: What does 0.0.0.0:27017->27017 mean in Docker, and what goes in .env?
A: 0.0.0.0 means Docker listens on all network interfaces of your PC. From your local Node app, connect using 127.0.0.1 or localhost (mongodb://127.0.0.1:27017/telegram and redis://127.0.0.1:6379).

Q: Why must we attach redisClient.on("error", ...)?
A: Without an "error" listener, any Redis hiccup triggers an unhandled EventEmitter error and crashes Node.

Q: What does /api/health check?
A: Checks mongoose.connection.readyState === 1 and redisClient.isReady, returning HTTP 200 if both are healthy or 503 (Service Unavailable) if either is down.


5. React + Socket.IO (client/)
------------------------------

Q: What packages did we install on the client and why?
A:
- react + vite: UI library + fast dev server/bundler.
- tailwindcss + @tailwindcss/vite: Tailwind v4 styling directly inside Vite.
- socket.io-client: browser WebSocket client matching our backend.
- lucide-react: icon library.

Q: Why create socket in src/config/socket.js instead of inside App.jsx?
A: Every useState update re-runs App(). Calling io(...) inside a component would open a new WebSocket on every render. Exporting one shared instance outside React keeps a single connection for the whole app.

Q: Why { autoConnect: false }?
A: Stops the socket from connecting the moment the file loads, so we control when it connects (in Phase 2, only after OTP login).

Q: Why does socket.on(...) go before socket.connect(), and why is cleanup (socket.off + socket.disconnect) required in useEffect?
A: Attaching listeners first ensures we never miss an instant "connect" event. React StrictMode runs useEffect twice in dev — without socket.off("connect", onConnect) in cleanup (using the exact same named function reference), listeners stack up and later every incoming message would appear twice.

Q: Why did two browser tabs get two different socket.ids?
A: Each tab opens its own WebSocket tunnel. Later, we put all tabs of the same user into one room (user:<userId>) — that is how Telegram syncs messages across phone, laptop, and browser tabs simultaneously.


