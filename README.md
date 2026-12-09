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


LEARNING NOTES (PHASE 2 — PHONE + OTP AUTH, REDIS TTL, COOKIES & SOCKET AUTH)
=============================================================================

1. Redis TTL & OTP Flow
-----------------------

Q: Why store OTP codes in Redis instead of MongoDB?
A: An OTP only lives for 5 minutes and is used once. Storing it in Redis with { EX: 300 } (Time-To-Live) means Redis automatically deletes expired OTPs from RAM — zero database clutter, faster lookups, and no cleanup cron job needed.

Q: Why do we call redisClient.del("otp:" + phone) right after verifying the OTP?
A: To make the OTP strictly one-time use. Without deleting it, someone could replay the same OTP for the remaining 5 minutes.

Q: How can you inspect a live OTP countdown inside Redis?
A: Run: docker exec -it telegram-redis redis-cli TTL otp:<phone>
It returns remaining seconds (e.g. 287), or -2 once expired/deleted.


2. MongoDB User Model & Find-or-Create
--------------------------------------

Q: Why does Telegram NOT have separate "Sign Up" and "Log In" endpoints?
A: Both are handled in one verify-otp route using the "find-or-create" pattern:
- UserModel.findOne({ phone }) checks if the user already exists (returning user -> isNew: false).
- If not found, UserModel.create({ phone }) creates a new user document (first-time user -> isNew: true) so the frontend knows to show the Profile Setup screen.

Q: Why did we put sparse: true alongside unique: true on username?
A: New users sign up with only a phone number, so username is initially undefined. Without sparse: true, MongoDB treats missing usernames as duplicates and blocks the second user from signing up. sparse: true enforces uniqueness only on documents that actually have a username.


3. JWT & httpOnly Cookies
-------------------------

Q: What packages did we install in Phase 2 and why?
A:
- jsonwebtoken: signs and verifies tamper-proof JWT tokens ({ userId, phone }).
- cookie-parser: Express middleware that parses incoming Cookie headers into req.cookies.
- cookie: parses raw Cookie strings (parseCookie) inside Socket.IO handshakes where Express middleware does not run.

Q: Why store the JWT in an httpOnly cookie instead of localStorage?
A: JavaScript running in the browser (including malicious XSS scripts) cannot read an httpOnly cookie. The browser attaches it automatically to every HTTP request and WebSocket handshake (when credentials: true is enabled in CORS).

Q: If we have GET /api/auth/me, why does POST /api/auth/verify-otp still return user and isNew?
A:
- verify-otp returns { user, isNew } to avoid an extra network round-trip right after login.
- GET /api/auth/me is used on page refresh (F5): React memory resets to null, but the httpOnly cookie survives — calling /me restores the logged-in user (200) or redirects to Login (401).


4. Express Auth vs Socket.IO Auth
---------------------------------

Q: How is Socket.IO authentication different from Express authentication?
A:
- Express (HTTP is stateless): authMiddleware runs on EVERY single API request and attaches req.user.
- Socket.IO (WebSocket is stateful): io.use((socket, next) => ...) runs ONCE during the initial handshake, verifies the JWT from parseCookie(socket.handshake.headers.cookie), and attaches socket.user for the entire lifetime of the connection.

Q: Why did we call socket.join("user:" + socket.user.userId) on connect?
A: A Socket.IO Room is a named group of sockets. When one user opens 3 tabs/devices, all 3 sockets join "user:<userId>". Delivering a message via io.to("user:" + bobId).emit("message:new", msg) automatically syncs all of Bob's devices at once.

Q: What is the difference between parseCookie and parseSetCookie in cookie v2?
A:
- parseCookie parses the client's Cookie request header ("token=abc") into { token: "abc" }.
- parseSetCookie parses a server's Set-Cookie response header into { name, value } — using it on incoming headers breaks cookies.token!


5. Interview-Style Questions (Phase 2)
--------------------------------------

Q1 (Interview): What happens if an attacker intercepts or edits a JWT payload to change userId to another user?
A: jwt.verify(token, JWT_SECRET) recalculates the cryptographic signature using the server's private JWT_SECRET. Because the attacker does not have JWT_SECRET, the signature will not match and jwt.verify throws an error, blocking the request (401) or socket (connect_error).

Q2 (Interview): Why is a JWT alone hard to revoke immediately (e.g. if a user clicks "Log out from all devices")?
A: JWTs are stateless — any unexpired token with a valid signature is accepted until exp passes. To support instant revocation in production, you either keep short-lived access tokens + refresh tokens, or store a token/session blacklist or active session ID in Redis and check it during auth.

Q3 (Interview): How would you prevent OTP spam / brute-force attacks in production?
A: Using Redis counters with TTL:
- Rate-limit request-otp (e.g. INCR otp:req:<phone> with EX 900, max 3 requests per 15 min).
- Limit wrong guesses on verify-otp (e.g. max 5 wrong attempts, then delete the OTP and lock briefly).

Q4 (Interview): If a user logs out via POST /api/auth/logout (clearing the cookie), what happens to their already-open WebSocket?
A: Clearing the HTTP cookie does NOT automatically close an already-connected WebSocket because io.use() only ran at handshake time! In production, the logout handler (or client) must also disconnect the socket (e.g. io.in("user:" + userId).disconnectSockets(true)).

Q5 (Interview): Why must CORS have BOTH a specific origin (not "*") AND credentials: true when using cookie auth?
A: Browser security rules forbid Access-Control-Allow-Origin: * whenever credentials (cookies) are included. You must explicitly whitelist the frontend origin (http://localhost:5173) and set credentials: true on both server and client.


6. Phase 2 Frontend — React Login UI, Cookies & Conditional Socket.IO
---------------------------------------------------------------------

Q: Why did we create client/src/config/api.js with axios.create({ baseURL, withCredentials: true })?
A: Creating one shared Axios instance avoids repeating the server URL and ensures EVERY HTTP request automatically sends and saves httpOnly cookies (withCredentials: true).

Q: Why did client/src/config/socket.js ALSO need withCredentials: true?
A: By default, cross-origin WebSocket handshakes (localhost:5173 -> localhost:3000) do NOT attach browser cookies. Adding withCredentials: true makes the browser automatically send the httpOnly token cookie during the Socket.IO handshake so io.use(...) can verify it.

Q: Why does App.jsx have TWO separate useEffect hooks instead of one?
A:
- Effect 1 ([]): runs ONCE on page load / F5 refresh -> calls GET /api/auth/me to restore the logged-in user from the httpOnly cookie.
- Effect 2 ([user]): watches the user state like an automatic light switch:
  1. When user is null -> "if (!user) return;" exits early (never opens an unauthenticated socket).
  2. When user logs in -> registers connect/disconnect listeners and calls socket.connect().
  3. When user logs out -> cleanup "return () => { socket.off(...); socket.disconnect(); }" closes the socket cleanly.

Q: Why do we have a checkingAuth loading state before showing <Login />?
A: On page refresh (F5), user starts as null while GET /api/auth/me is still in flight (~50ms). Without checkingAuth, an already-logged-in user would briefly see the Login screen flash before jumping back into the app.

Q: How does Login.jsx pass the logged-in user back to App.jsx?
A: Lifting state up — App.jsx owns [user, setUser] and passes onLogin={setUser} as a prop to <Login />. When verify-otp returns 200, Login calls onLogin(res.data.user), which updates user in App and automatically triggers Effect 2 to connect Socket.IO.

Q: Why did forgetting "(e)" in handleVerifyOtp cause the whole page to reload?
A: Without the event parameter "e", e.preventDefault() crashed before cancelling the browser's default HTML <form> submit behavior, so the browser refreshed the entire page back to step "phone".


7. Interview-Style Questions (Phase 2 Frontend)
-----------------------------------------------

Q6 (Interview): Why is a 401 response on GET /api/auth/me on initial page load NOT a bug?
A: Because browser JavaScript cannot read an httpOnly cookie (that's the security feature!), React has NO way to check if you're logged in without asking the server. Calling /api/auth/me on boot and receiving 401 simply tells React "no valid session cookie -> render Login".

Q7 (Interview): What happens if you forget "return" before <Login /> in "if (!user) { <Login /> }"?
A: JavaScript creates the JSX element and throws it away, then keeps executing the rest of the component — crashing on the next line that reads user.phone when user is null!

Q8 (Interview): What is a CORS preflight request (OPTIONS), and why did POST /api/auth/request-otp trigger one while a simple GET might not?
A: Sending JSON (Content-Type: application/json) or credentials across origins makes the browser first send an automatic HTTP OPTIONS "preflight" request asking the server "are you okay with origin http://localhost:5173 sending JSON + cookies?". If Express doesn't have cors({ origin, credentials: true }) mounted, the preflight fails and the browser blocks the real POST request.

Q9 (Interview): Why should socket.connect() only run AFTER user state is set, not at app startup?
A: Connecting before login fails io.use() with Authentication token required and wastes reconnect loops. Tying socket lifecycle to useEffect([user]) guarantees the WebSocket only exists while a verified session cookie exists, and automatically tears down on logout.


LEARNING NOTES (PHASE 3 — 1-ON-1 REAL-TIME CHAT, DATA MODELING & SEARCH)
========================================================================

1. MongoDB Chat Data Modeling (Chat, Membership, Message)
---------------------------------------------------------

Q: Why use ONE Chat model for private DMs, groups, and channels?
A: A 1-on-1 DM is simply a chat with type: "private" and 2 members. Reusing one Chat schema lets groups and channels share the exact same message history, sidebar queries, and socket events later.

Q: How does privateKey prevent duplicate 1-on-1 chats?
A: Before creating a DM, we sort both user IDs and join them: [myId, targetUserId].sort().join("_"). Whether Alice opens Bob or Bob opens Alice, both generate the EXACT same string. Putting unique: true + sparse: true on privateKey guarantees MongoDB can never create two separate DMs between the same pair of users.

Q: Why is Membership a separate collection instead of a members: [] array inside Chat?
A: In Telegram, groups can hold 200,000 members (which would blow past MongoDB's 16 MB document size limit). A separate Membership collection scales cleanly, makes "find all chats I belong to" fast via index({ user: 1 }), and gives each user per-chat fields like role, lastDeliveredMessage, and lastSeenMessage (blue ticks).

Q: Why store lastMessage directly on Chat (denormalization)?
A: When rendering a sidebar of 50 chats, storing { text, sender, createdAt } right on Chat avoids running 50 extra queries on the Message collection just to display sidebar previews.

Q: Why did we put a compound index { chat: 1, _id: -1 } on MessageModel?
A: MongoDB ObjectIds have a creation timestamp baked into their first 4 bytes (time-sortable, like Telegram's Snowflake IDs). Indexing (chat ascending, _id descending) lets MongoDB jump directly to one chat's messages in chronological order without scanning the whole collection.


2. Real-Time Messaging Over Socket.IO (message:send -> message:new)
-------------------------------------------------------------------

Q: Why does the server read senderId from socket.user.userId instead of the client payload?
A: Never trust client-supplied user IDs. Because io.use() already verified the JWT cookie during handshake, socket.user.userId is tamper-proof and stops users from spoofing messages as someone else.

Q: Why check MembershipModel inside message:send AND inside GET /api/chats/:chatId/messages?
A: Authentication (401 — "who are you?") is NOT enough; you also need Authorization (403 — "are you allowed in THIS chat?"). Without membership checks, any logged-in user who guessed a chatId could read or spam someone else's private DM.

Q: Why did we write m.user.toString() === senderId?
A: In Mongoose, m.user is an ObjectId object while senderId (from JWT) is a plain string. In JavaScript, ObjectId === string is always false unless you convert with .toString().

Q: Why save the message to MongoDB BEFORE emitting message:new (Durability First)?
A: If the server crashes right after emitting, the recipient would see a message that vanished on refresh. Saving to MongoDB first guarantees durability and gives the message a real _id and createdAt before broadcasting.

Q: How does emitting to io.to("user:" + member.user.toString()).emit("message:new", message) give multi-device sync for free?
A: In Phase 2, every socket of a user joined their personal room user:<userId>. Looping over all members of the chat delivers the message simultaneously to Bob's devices AND to Alice's other open browser tabs.


3. My Chats Sidebar, Search Bar & React Patterns
------------------------------------------------

Q: Why should the sidebar load GET /api/chats (MembershipModel) instead of GET /api/chats/users?
A: Listing all users dumps every stranger in the database into your sidebar. Querying MembershipModel shows ONLY conversations you actually participate in, sorted by newest lastMessage, while the Search Bar queries UserModel with $or + case-insensitive $regex only when you type.

Q: What is Debouncing in the search bar (setTimeout 250ms + clearTimeout)?
A: Without debouncing, typing "shivam" fires 6 separate HTTP requests (s, sh, shi, shiv, shiva, shivam). Waiting 250ms and cancelling the previous timer in useEffect cleanup ensures MongoDB only gets 1 search query once you pause typing.

Q: Why is isSearching a normal const instead of useState?
A: Derived State — isSearching = searchQuery.trim().length > 0 is computed directly from searchQuery on every render. Duplicating it in a second useState risks the two states falling out of sync.

Q: Why can you NEVER pass an async function directly to useEffect(async () => ...)?
A: An async function always returns a Promise, whereas React expects useEffect to return either nothing or a synchronous cleanup function (() => void). Define an async helper inside useEffect (or use .then()) instead.

Q: Why did we use a functional updater with duplicate protection: setMessages((prev) => prev.some((m) => m._id === msg._id) ? prev : [...prev, msg])?
A: (prev) => ... guarantees we append onto the latest messages array, and checking prev.some(...) ensures network retries or double events never render the same message bubble twice.

Q: Why is [activeChat] in the dependency array of the socket.on("message:new") effect?
A: So onNewMessage always reads the CURRENT activeChat._id (avoiding stale closures). When you switch chats, React cleans up the old listener with socket.off and attaches one pointing at the newly opened chat.


4. Interview-Style Questions (Phase 3)
--------------------------------------

Q1 (Interview): Two users click "Start Chat" with each other at the exact same millisecond. Could two duplicate private chats get created?
A: Even if two requests pass findOne({ privateKey }) at the same time before either inserts, the unique index on privateKey in MongoDB rejects the second insert with duplicate key error 11000! In production, catching 11000 and re-running findOne({ privateKey }) makes get-or-create 100% race-condition safe.

Q2 (Interview): Why did we use a ProfileSetup gate (if (!user.name) return <ProfileSetup />) + PATCH /api/auth/me with { new: true }?
A: HTTP PATCH updates only specified fields (leaving phone, avatar, etc. intact), and { new: true } tells Mongoose to return the updated document instead of the old one before the write. Checking !user.name in App.jsx automatically prompts any unnamed account once before entering Chat.

Q3 (Interview): What is the N+1 query problem in our current getMyChats loop, and how would you optimize it at scale?
A: Right now getMyChats runs 1 query for my memberships, plus 1 extra MembershipModel.findOne() per chat inside the for loop (1 + N database round-trips!). At scale you fix it by fetching all other memberships in ONE query using { chat: { $in: chatIds }, user: { $ne: myId } }, or caching the sidebar list in Redis!

Q4 (Interview): In Express routing, why must router.get("/search", ...) be declared ABOVE router.get("/:chatId", ...)?
A: Express matches routes top-to-bottom. If "/:chatId" comes first, Express treats the word "search" as req.params.chatId and sends it to the wrong controller.

Q5 (Interview): What happens if Bob messages Alice while Alice has Charlie's chat open?
A: Alice's socket receives message:new (because it was emitted to user:<aliceId>). The guard "if (msg.chat === activeChat?._id)" prevents Bob's message from appearing inside Charlie's window, while loadMyChats() refreshes Alice's sidebar so Bob's chat jumps to the top with the new preview!





