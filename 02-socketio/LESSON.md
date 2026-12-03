# Lesson 2 — Socket.IO: events, rooms, broadcast

**Time:** ~3 hours (fast track: 2.1, 2.3, 2.4; 2.2 is a 10-minute look; 2.5 skipped)
**Why:** this is what LinkUp actually uses. You built names, broadcast, join/leave and reconnect by hand
in Lesson 1. Now see which of those Socket.IO gives you, which it doesn't, and what it adds on top.

**Tools:** Node's `http` module, `socket.io` on the server, and its browser client. Still no React, no Express.

```
cd 02-socketio
npm init -y
npm pkg set type=module
npm install socket.io
```

The server serves the browser client for you at `/socket.io/socket.io.js`, so the page needs no install:

```html
<script src="/socket.io/socket.io.js"></script>
```

---

## The idea in 60 seconds

Socket.IO is a layer **on top of** WebSocket. Underneath, it's still the same `101` connection.

| Lesson 1 (raw `ws`) | Socket.IO |
|---|---|
| One `message` event + a `type` field | **Named events**: `socket.emit('chat', data)` / `socket.on('chat', fn)` |
| `JSON.stringify` / `JSON.parse` by hand | Objects in, objects out |
| `wss.clients.forEach(...)` for broadcast | `io.emit(...)`, `socket.broadcast.emit(...)` |
| Store the name on `socket.name` | `socket.data.name` (a place made for it) |
| Your own reconnect + backoff | Built in |
| Messages sent while offline are lost | **Buffered** and sent after reconnecting |
| — | **Rooms**: `socket.join('room1')`, `io.to('room1').emit(...)` |
| — | **Acknowledgements**: the receiver can answer a single message |

Who receives what:

| Code (on the server) | Who gets it |
|---|---|
| `socket.emit('x')` | Only this client |
| `io.emit('x')` | Everyone, including this client |
| `socket.broadcast.emit('x')` | Everyone **except** this client |
| `io.to('r').emit('x')` | Everyone in room `r` |
| `socket.to('r').emit('x')` | Everyone in room `r` except this client |
| `io.to(socketId).emit('x')` | One specific client (every socket is in a room named after its own id) |

---

## Task 2.1 — rebuild the chat with Socket.IO

Files: `02-socketio/1-chat/server.mjs` and `index.html`

1. Same as Task 1.4: serve `index.html` with `http.createServer` on port 3000.
   Attach Socket.IO with `new Server(server)` (`import { Server } from 'socket.io'`).
2. Page: ask for a name, then `const socket = io()` connects to the same host.
3. Use **named events** instead of `type`: `join`, `chat`, `system`.
4. Keep both rules from 1.4: no chat before joining, no renaming after joining.
5. Leaving: Socket.IO's event is `'disconnect'`, not `'close'`.

**Compare:** count the lines of your 1.4 server and this one. What disappeared?

<details><summary>Hint 1</summary>

The server side has the same two levels as Lesson 1: `io.on('connection', (socket) => { ... })`,
and the per-client events are on `socket`.
</details>

<details><summary>Hint 2</summary>

`socket.emit('chat', { text })` on one side arrives as `socket.on('chat', (data) => ...)` on the other,
already an object. No `JSON`, no `try/catch` around parsing.
</details>

---

## Task 2.2 — look under the hood (10 minutes)

Use your 2.1 chat. No new code: just observe, and tell me what you see in chat.

1. DevTools → Network → filter **WS** → click the connection → **Messages**.
   Send a chat message. What does the frame look like? (Look for a number in front of `["chat", ...]`.)
2. Leave the tab idle for a minute. Do frames appear that you never sent? What are they for?
3. Stop the server, type and send 2 messages, then start the server again. Do they arrive?
   Compare with Task 1.5.
4. Does Socket.IO resend your `join` after a reconnect? Check the server log. If not, why not, and what
   would you do about it?

> Question 4 matters for LinkUp: after a reconnect you get a **new** `socket.id`, so the server sees a
> brand-new client that isn't in any room yet.

---

## Task 2.3 — rooms

Files: `02-socketio/3-rooms/server.mjs` and `index.html` (copy 2.1 to start)

1. The page reads the room from the URL: `localhost:3000/?room=red` (`new URLSearchParams(location.search)`).
   No room → `lobby`.
2. On `join`, the server puts the socket into that room (`socket.join(room)`) and stores the room in `socket.data`.
3. Chat messages and join/leave messages go **only** to that room.
4. Bonus: every time someone joins or leaves, send the room an updated **people count**.
5. Test with 4 tabs: two in `red`, two in `blue`. Messages must never cross rooms.

<details><summary>Hint 1</summary>

The server's request handler must still answer `/?room=red`: `req.url` now includes the query string,
so `req.url === '/'` is no longer true. Look at `new URL(req.url, 'http://x').pathname`.
</details>

<details><summary>Hint 2</summary>

`io.in(room).fetchSockets()` returns a Promise of the sockets in a room; `.length` is the count.
On `'disconnect'` the socket has **already left** its rooms. Which way do you need to count?
</details>

---

## Task 2.4 — check before connecting (middleware)

File: `02-socketio/3-rooms/server.mjs`

In Lesson 1, anyone could connect and send events, so you had to check `socket.name` in every handler.
Socket.IO can check **once, before** the connection is accepted.

1. The client sends its name **with the connection**: `io({ auth: { name } })`.
2. On the server, `io.use((socket, next) => { ... })` reads `socket.handshake.auth.name`.
   - Missing or empty → `next(new Error('name required'))`: the connection is refused.
   - Otherwise store it in `socket.data.name` and call `next()`.
3. Remove the `join` name logic: by the time `'connection'` fires, the name is guaranteed.
4. In the browser, `socket.on('connect_error', (err) => ...)` shows `err.message`. Show it on the page.
5. Test: refuse the prompt (empty name). The page must show "name required", and the server must
   never log a connection.

> This is exactly what LinkUp does, except it reads the session cookie instead of a name.

---

## Task 2.5 — skipped (fast track)

For later, if you want it: acknowledgements.

1. When the client sends a chat message, pass a function as the **last** argument:
   `socket.emit('chat', { text }, (reply) => ...)`.
2. On the server, the handler gets it as its last parameter. Call it with
   `{ ok: true }`, or `{ ok: false, error: 'too long' }` if the text is over 200 characters.
3. In the page, show a small "✓" next to your own message only after `ok: true` arrives.

This is how apps show "sent" ticks: the server confirms each message.

---

## Check yourself (answer in chat, no peeking)

1. Which of your Lesson 1 hand-built features does Socket.IO give you, and which do you still write yourself?
2. `io.emit`, `socket.broadcast.emit`, `io.to(room).emit`: who receives each one?
3. Why is `io.use` middleware better than checking the name inside every event handler?
4. After a reconnect, what changes about the socket on the server, and why does that matter for rooms?
5. Socket.IO messages are buffered while offline. When could that be a **bad** thing in a video call?

## Where this is in LinkUp

Open `LinkUp/backend/src/controllers/SocketManager.js`:

- `io.use((socket, next) => ...)` reads the session cookie and stores the user in `socket.data.user`.
  That's Task 2.4.
- `socket.data.meeting`, `socket.data.waitingFor`: per-client data, like `socket.data.name`.
- `io.to(id).emit('signal', ...)`, `io.to(r.hostId).emit('waiting-list', ...)`: sending to **one**
  specific client by its id. WebRTC signaling (Lesson 6) depends on this.
- LinkUp **doesn't** use `socket.join(room)`. It keeps its own `connections[path]` list and loops
  over it (`emitRoom`). After Task 2.3, think about why: what does the app need to know about a room
  that Socket.IO's rooms don't give it? (Hint: the host, the waiting list, who was removed.)

## Done when

- [ ] Tasks 2.1–2.4 work (2.1 ⬜ 2.2 ⬜ 2.3 ⬜ 2.4 ⬜)
- [ ] "Check yourself" answered
- [ ] NOTES.md updated, code reviewed and committed
