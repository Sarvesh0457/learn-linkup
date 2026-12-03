# Lesson 1 — WebSockets from scratch

**Time:** 3–4 hours (two sessions)
**Why:** Socket.IO (what LinkUp uses) is built on top of WebSockets. Before using the comfortable
version, see what's underneath: what problem WebSockets solve, and what you'd have to build yourself
without Socket.IO.

**Tools:** Node's built-in `http` module, the small `ws` package for the server, and the browser's
built-in `WebSocket` for the client. No Socket.IO, no React, no Express.

```
cd 01-websockets
npm init -y
npm pkg set type=module
npm install ws
```

---

## The idea in 60 seconds

**HTTP** is like sending letters: the browser asks, the server answers, the conversation ends.
The server can **never** speak first. To get new chat messages over HTTP, the browser has to keep
asking "anything new?" (**polling**), which wastes requests and adds delay.

**WebSocket** is like a phone call: one connection stays open, and **either side** can send a message
at any time.

How it starts:
1. The browser sends a normal HTTP request with `Upgrade: websocket`.
2. The server answers **`101 Switching Protocols`**.
3. From then on, the same connection carries messages both ways until someone closes it.

The browser side has four events and two methods:

| | What |
|---|---|
| `ws.onopen` | The connection is ready |
| `ws.onmessage` | A message arrived (`e.data`) |
| `ws.onclose` | The connection ended |
| `ws.onerror` | Something went wrong |
| `ws.send(text)` | Send a message |
| `ws.close()` | Hang up |

---

## Task 1.1 — feel the problem: polling

File: `01-websockets/1-polling/server.mjs` and `index.html`

1. With `http.createServer`, make a server on port 3000 with two routes:
   - `GET /` sends `index.html` (read it with `fs`).
   - `GET /time` returns the current time as text.
2. In `index.html`, use `setInterval` + `fetch('/time')` every second and show the result on the page.
3. Open DevTools → **Network** and watch for 10 seconds.

**Check:** how many requests did it make? How many of them carried something new?
Write in NOTES.md: what are two problems with polling for a chat app?

<details><summary>Hint</summary>

`req.url` tells you which route was asked for. `res.writeHead(200, { 'Content-Type': 'text/html' })`,
then `res.end(content)`.
</details>

---

## Task 1.2 — the first WebSocket: echo

File: `01-websockets/2-echo/server.mjs`

1. Create a `WebSocketServer` (from `ws`) on port 8080.
2. On `'connection'`, log `client connected`, and send the client `"welcome"`.
3. When that client sends a message, send it back as `echo: <message>`.
4. On `'close'`, log `client left`.

Test **from the browser console** (any page, F12):

```js
const ws = new WebSocket('ws://localhost:8080')
ws.onmessage = (e) => console.log('got:', e.data)
ws.send('hi')
```

**Expected:** `got: welcome`, then `got: echo: hi`.

Then open DevTools → **Network** → click the `localhost:8080` request:
- **Headers:** find the status code. What is it?
- **Messages:** every message in both directions is listed there.

<details><summary>Hint 1</summary>

The connection handler gets the client's socket: `wss.on('connection', (socket) => { ... })`.
Messages and close events are on **that socket**, not on `wss`.
</details>

<details><summary>Hint 2</summary>

In Node, a message arrives as a `Buffer` (raw bytes). `data.toString()` turns it into text.
</details>

---

## Task 1.3 — the server speaks first: push

File: `01-websockets/3-push/server.mjs`

1. When a client connects, the server sends it the time **every second**, without being asked.
2. When that client disconnects, stop its timer.
3. Test with 2 browser tabs. Close one tab: the server log must show it stopped that timer, and the
   other tab must keep receiving.

**Compare with 1.1:** how many requests does the Network tab show now?

> This is Lesson 0's cleanup rule again: whatever you start (`setInterval`), you stop when it's no
> longer needed (`'close'`).

---

## Task 1.4 — group chat (broadcast)

Files: `01-websockets/4-chats/server.mjs` and `index.html`

1. Serve `index.html` **and** the WebSocket from the **same** port (3000).
   `new WebSocketServer({ server })` attaches to your HTTP server.
2. The page asks for a name (`prompt()` is fine), then shows a message list, an input and a Send button.
3. Messages are **JSON**, not plain text, so they can carry different kinds of data:
   ```js
   { type: 'chat', name: 'Sarvesh', text: 'hello' }
   ```
4. When the server receives a chat message, it sends it to **every connected client**, including the sender.
5. When someone connects or leaves, everyone gets `{ type: 'system', text: 'Sarvesh joined' }`.
6. Test with 3 tabs.

**Expected:** a message typed in any tab appears in all three. Closing a tab shows "... left" in the others.

<details><summary>Hint 1</summary>

`wss.clients` is a Set of every connected socket. Only send to sockets whose
`readyState === WebSocket.OPEN`.
</details>

<details><summary>Hint 2</summary>

`JSON.stringify(obj)` before sending, `JSON.parse(text)` after receiving. Wrap `JSON.parse` in
`try/catch`: a client could send anything.
</details>

<details><summary>Hint 3</summary>

How does the server know a socket's name when it leaves? Store it **on the socket** when the first
message arrives, or send a `{ type: 'join', name }` message right after connecting.
</details>

---

## Task 1.5 — bonus: reconnect

Stop the server (Ctrl+C) while the chat page is open. Nothing tells the user, and nothing recovers.

1. On `onclose`, show "Reconnecting…" on the page and try again after 1 second.
2. Each failed try waits longer: 1 s, 2 s, 4 s, ... up to 10 s (**exponential backoff**).
3. When it connects again, show "Connected" and reset the wait to 1 s.
4. Try sending while disconnected. What happens to that message?

---

## Check yourself (answer in chat, no peeking)

1. Why can't a plain HTTP server send a chat message to the browser the moment it arrives?
2. What does status `101` mean, and when does it appear?
3. Why send JSON with a `type` field instead of plain text?
4. Your chat server has 3 clients and one closes its tab. What must the server do, and what goes
   wrong if it doesn't?
5. You've now built by hand: names, broadcast, join/leave messages, reconnect. Which of these does
   Socket.IO give you for free? What else might it add? (Guess; Lesson 2 answers it.)

## Where this is in LinkUp

LinkUp never uses raw WebSockets directly; Socket.IO does it underneath. Open DevTools → Network
during a LinkUp call and filter by **WS**: you'll find the WebSocket connection, and the Messages
tab shows Socket.IO's events (`chat-message`, `signal`, ...) travelling as text frames.

## Done when

- [x] Tasks 1.1–1.4 work (1.5 is a bonus) (1.1 ✅ 1.2 ✅ 1.3 ✅ 1.4 ✅ 1.5 ✅)
- [ ] "Check yourself" answered
- [ ] NOTES.md updated, code reviewed and committed
