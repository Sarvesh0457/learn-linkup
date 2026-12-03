# Learning Notes

My notes while learning WebRTC and WebSockets, in my own words. One entry per task, written right after finishing it.

## Contents

| Lesson | Task | Topic | Status |
|---|---|---|---|
| 0 | [0.1](#task-01--waitms) | Promises and `await` timing | ✅ |
| 0 | [0.2](#task-02--promise-errors) | Errors, `Promise.all` vs `allSettled` | ✅ |
| 0 | [0.3](#task-03--turn-an-event-into-a-promise) | Events, listeners, timeouts | ✅ |
| 0 | [0.4](#task-04--clock-with-useeffect-cleanup) | `useEffect` cleanup, StrictMode | ✅ |
| 0 | [0.5](#task-05--the-stale-value-bug) | Stale closures, `useRef` | ✅ |
| 0 | [0.6](#task-06--listening-and-un-listening) | Window listeners and cleanup | ✅ |
| 0 | [Quiz](#lesson-0-quiz) | Check yourself | ✅ |
| 1 | [1.1](#task-11--polling-with-plain-node-http) | Polling, plain Node `http` | ✅ |
| 1 | [1.2](#task-12--first-websocket-echo) | WebSocket handshake and echo | ✅ |
| 1 | [1.3](#task-13--server-push) | Server push, one timer per client | ✅ |
| 1 | [1.4](#task-14--group-chat-broadcast) | Broadcast, JSON messages, never trust the client | ✅ |
| 1 | [1.5](#task-15--bonus-reconnect) | Reconnect with exponential backoff | ✅ |
| 1 | [Quiz](#lesson-1-quiz) | Check yourself | ✅ |

## Quick rules

The short version of everything below, for quick revision.

1. **Calling** an async function starts the work. `await` only waits for the result.
2. A Promise **remembers** its result. An event does **not**: if nobody is listening, it's lost.
3. Register listeners **before** the event can happen.
4. Two functions with identical code are **different** functions. To remove a listener, keep it in a variable.
5. Every Promise needs an `await` inside `try/catch`, or a `.catch()`. An unhandled rejection crashes Node.
6. Whatever you start, clean up: `clearTimeout`, `clearInterval`, `off`, and the `useEffect` cleanup.
7. A function only sees the values from the render it was created in. For the latest value inside a long-lived callback, read a **ref**.
8. **State** is for what the screen shows. A **ref** is for what code reads later. Don't read or write refs during render.

---

## Lesson 0 · Warm-up

### Task 0.1 · `wait(ms)`

**Date:** 2026-11-23 · **Status:** ✅

#### What I learned

- `wait(ms)` is `new Promise(resolve => setTimeout(resolve, ms))`, written once and reused.
- `await a; await b;` runs one after the other: 1 s + 1 s = **2 s**.
- `await Promise.all([wait(1000), wait(2000), wait(3000)])` runs all at once and finishes with the slowest: **3 s**, not 6 s.

#### Question: separate `await`s

```js
const a = wait(1000); const b = wait(2000); const c = wait(3000);
await a; await b; await c;
```

| | Answer |
|---|---|
| My prediction | 6 s (1 + 2 + 3) |
| Actual | **~3 s** |

**Why:** a timer starts when `wait()` is **called**, not when it's awaited. All three start at 0 s, so while I wait for `a`, `b` and `c` keep counting down. Total time = the slowest one.

It would only be 6 s written as `await wait(1000); await wait(2000); await wait(3000);`, where each one starts after the previous one finishes.

> `Promise.all` doesn't make things parallel. Starting them all before awaiting does. `Promise.all` just waits for all of them in one line.

---

### Task 0.2 · Promise errors

**Date:** 2026-11-23 · **Status:** ✅

#### What I learned

| | `Promise.all` | `Promise.allSettled` |
|---|---|---|
| One request fails | Rejects straight away with that error | Keeps waiting for the rest |
| What I get back | Array of values, only if **all** succeed | Every outcome: `fulfilled` + `value`, or `rejected` + `reason` |
| Goes to `catch`? | Yes, on the first failure | Never because of a failed request |
| Use it when | I need **all** of them to succeed | I want to know how **each one** ended |

#### Questions

**Three requests in a row with `await`: if Request 1 fails, does Request 2 start?**
No. `await` throws, `catch` runs immediately, and the rest of the `try` block is skipped. Lines **before** the failure still ran.

**In `Promise.all`, if A fails, do B, C, D and E stop?**
No. They keep running; `Promise.all` just stops waiting for them. I proved it by logging inside the timer: other requests printed "completed" **after** the failure message.

> In a call app: if one of four connections fails, the other three keep going, and I have to close the failed one myself.

---

### Task 0.3 · Turn an event into a Promise

**Date:** 2026-11-25 · **Status:** ✅

#### What I learned

- `emitter.once(name, fn)` listens one time. The data from `emit` arrives as `fn`'s parameter, and I pass it out with `resolve(msg)`.
- The event and the timer race. **Whoever wins cleans up the other:**

| Winner | Clean up | Then |
|---|---|---|
| Event | `clearTimeout(timer)` | `resolve(msg)` |
| Timer | `emitter.off(name, onEvent)` | `reject(new Error('timed out'))` |

- **Without `clearTimeout`** the answer is still right, because a Promise settles only once. But the timer keeps the program alive: it ended at 3 s instead of 1 s.

#### Where I got stuck

`off` didn't remove the listener: `listenerCount` was 1, not 0.

**Cause:** I wrote the same arrow function twice, once for `once` and once for `off`. JavaScript treats those as **two different functions**, even with identical code:

```js
(msg) => {} === (msg) => {}   // false
```

`off` looked for the exact function given to `once`, didn't find it, and silently did nothing.

**Fix:** store the function in one variable and pass that same function to both.

```js
const onEvent = (msg) => { clearTimeout(timer); resolve(msg); };
emitter.once(name, onEvent);   // start listening
emitter.off(name, onEvent);    // stop listening (same function)
```

`onEvent` without brackets **passes** the function; `onEvent()` would **run** it immediately.

#### Questions

**Why isn't the event name enough for `off`?**
One event can have many listeners, so `off` needs to know which one to remove. `removeAllListeners(name)` would remove all of them, including other people's.

**Experiment: what if I emit before anyone listens?**
Nothing prints. `emit` returned `false`: nobody heard it.

| | Remembers its result? | A late listener gets it? |
|---|---|---|
| Event | No | No, it's lost |
| Promise | Yes | Yes, a late `.then` still works |

---

### Task 0.4 · Clock with `useEffect` cleanup

**Date:** 2026-11-26 · **Status:** ✅

#### What I learned

- `setInterval` goes inside `useEffect`. The function returned from the effect is the **cleanup**, and it calls `clearInterval`.
- With `[]`, the effect starts once when the component appears, and the cleanup runs when it disappears.

#### Question: why `start, stop, start` on page load?

**StrictMode** (development only) runs every effect twice on purpose: start → stop → start. It does this to catch missing cleanups early.

#### Question: no cleanup, hide and show the clock 5 times. How many intervals are running?

| | Intervals running |
|---|---|
| My prediction | 6 (1 on load + 1 per show) |
| Without StrictMode | 6 |
| **With StrictMode (my app)** | **12** (2 on load + 2 per show) |

StrictMode runs the effect twice on **every** mount, not just on page load. Its practice "stop" calls the cleanup, and without a cleanup that does nothing. Intervals keep ticking even while the clock is **hidden**.

> In a call app, this same bug shows a chat message twice, or keeps the camera light on after leaving the call.

---

### Task 0.5 · The stale value bug

**Date:** 2026-11-26 · **Status:** ✅

#### The bug

```js
const [number, setNumber] = useState(0);

useEffect(() => {
  const interval = setInterval(() => console.log(number), 2000);
  return () => clearInterval(interval);
}, []);
```

Clicking `+1` updates the screen, but the console prints **`0` forever**.

**Why:**
- Every render is a **new call** of `StaleCounter`, with its **own** `number` constant: render 1 has `0`, render 2 has `1`, and so on.
- With `[]`, the effect runs only after render 1. The interval's function was created in render 1, so it can only ever see render 1's `number`, which is `0`.
- Nothing "updates" the old value. Newer renders have newer values, but the old function never sees them.

> **Stale closure:** a function that keeps seeing the variables from the render it was created in, even after newer values exist.

#### The fix: a ref

A ref is **one box shared by every render**. The interval reads `ref.current` every time it runs, so it always gets the latest value.

```js
const latest = useRef(number);

useEffect(() => {
  latest.current = number;          // copy into the ref after every change
}, [number]);

useEffect(() => {
  const interval = setInterval(() => console.log(latest.current), 2000);
  return () => clearInterval(interval);
}, []);                             // the interval is still created only once
```

#### Where I got stuck

**1. Lint: "Cannot access refs during render"**

| Line | Problem |
|---|---|
| `latest.current = number` in the component body | Writing a ref **during render**. Rendering should only work out what to show; React can render and then throw that render away. |
| `<h1>{latest.current}</h1>` | Reading a ref **in JSX**. Changing a ref doesn't re-render, so the screen should show **state** (`number`). |

Fixed by moving the copy into its own `useEffect` with `[number]`, and showing `number` in the `<h1>`.

**2. Updating the ref in the click handler printed one less (`number - 1`)**

```js
const handleCount = () => {
  setNumber(n => n + 1);
  latest.current = number;   // ❌ still the OLD number
};
```

- `setNumber` **doesn't change `number`** right away. It asks React for a new render.
- Inside this click handler, `number` is the value from the **current** render, the one before the click. So the ref got the old value.
- The new value only exists in the **next** render, so the `useEffect` with `[number]` sees it.
- To do it in the handler, work out the new value first and use it for both:
  `const next = number + 1; setNumber(next); latest.current = next;`

> `setState` schedules a new render. It never changes the variable in the code that's already running.

---

### Task 0.6 · Listening and un-listening

**Date:** 2026-11-26 · **Status:** ✅

#### What I learned

The same pattern as Task 0.3, in the browser:

| Task 0.3 (Node) | Task 0.6 (browser) |
|---|---|
| `emitter.once('answer', onEvent)` | `window.addEventListener('keydown', onKey)` |
| `emitter.off('answer', onEvent)` | `window.removeEventListener('keydown', onKey)` |
| The handler gets `msg` | The handler gets an event object `e`; `e.key` is the key (`"a"`, `"Enter"`, `" "` for Space) |

```js
useEffect(() => {
  const onKey = (e) => setLastKey(e.key);
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);   // same function
}, []);
```

#### Where I got stuck

**1. `onKey is not defined`:** I put `addEventListener` outside the effect. A variable made inside `{ }` only exists inside those braces, so it has to go inside the effect, below `onKey`.
It also **must** be in the effect: code in the component body runs on every render, so each key press (which re-renders) would add another listener.

**2. The paragraph didn't update:** `console.log(e.key)` only prints. The screen changes only when **state** changes, so `onKey` also has to call `setLastKey(e.key)`.

**3. Why `onKey` isn't stale:** it was created once, in the first render, but it only **writes** state, it never reads it. State setters stay the same across renders, so writing always works. Stale closures only bite when you **read** a value.

#### Experiment: no cleanup

I removed the cleanup, toggled hide/show a few times, then pressed one key.

- One key press logged **6 times**.
- Keys were still logged even while the key logger was **hidden**.

**Why 6:** StrictMode adds 2 listeners on every mount (start → practice stop → start), and without a cleanup the practice stop removes nothing.
Page load = 2, plus 2 for each time it was shown again: 2 + 2 + 2 = **6**. With the cleanup back: exactly **1** log per key press.

**Why it logs while hidden:** hiding removes the component from the screen, but the listener lives on `window`, which never goes away. Only the cleanup removes it.

> In LinkUp, a missing `socket.off(...)` causes the same bug: every message handled twice, or handled after leaving the call.

---

### Lesson 0 quiz

**Date:** 2026-11-26 · **Status:** ✅ (one point to revisit)

| # | Question | Result |
|---|---|---|
| 1 | `await a(); await b();` vs `Promise.all` | 🟨 → ✅ on retry |
| 2 | An error in an `async` function nobody awaits | 📘 new, learned below |
| 3 | When does an effect's cleanup run? | 🟨 → still to revisit |
| 4 | `useRef` vs `useState` | ✅ |
| 5 | Why StrictMode runs effects twice | ✅ |

**1. Sequential vs parallel.** If A and B each take 2 s:
- `await a(); await b();` → b doesn't **start** until a finishes → **4 s**. If a rejects, b is never even called.
- `await Promise.all([a(), b()])` → both start on the same line → **2 s** (the slower one).

**2. An error nobody awaits** becomes a rejected Promise that nothing catches (an "unhandled rejection").
- Code after the call keeps running at first, because the call doesn't block.
- **Node:** the whole process crashes. On a server, everyone's calls drop.
- **Browser:** `Uncaught (in promise)` in the console; the page keeps going and the user never knows something failed.

**3. Cleanup runs in two cases:**
1. When the component **unmounts**.
2. **Before the effect runs again** because a value in its `[]` changed.

Order when `count` goes from 1 → 2 with `useEffect(fn, [count])`:

```
setCount(2)
  → the component re-renders (count = 2) and React updates the screen
  → cleanup from the OLD run (it still sees count = 1)
  → the effect runs again (sees count = 2)
```

The effect doesn't render anything or update the UI; **rendering** does that. The effect runs **after** the render.
Example for later: `useEffect(() => { join(room); return () => leave(room) }, [room])`. When `room` changes, it leaves the old room before joining the new one.

**4.** `useRef` for values the screen doesn't show: the latest value inside long-lived callbacks, a socket, DOM elements like `<video>`. Changing it doesn't re-render.

**5.** StrictMode simulates unmount + remount on every mount (dev only), to expose missing cleanups.

---

## Lesson 1 · WebSockets from scratch

### Task 1.1 · Polling with plain Node `http`

**Date:** 2026-12-01 · **Status:** ✅

#### What I learned: plain Node vs Express

There is **one function for every request**. I check `req.url` myself; Express does this for me.

| Express | Plain Node `http` |
|---|---|
| `app.get('/time', handler)` | `if (req.url === '/time') { ... }` inside the one function |
| `res.send('hi')` | `res.end('hi')` |
| `res.status(404)` | `res.statusCode = 404` |
| `res.sendFile(path)` | `const content = await readFile('index.html')`, then `res.end(content)` |
| Automatic 404 | My own `else` branch |

```js
const app = createServer(async (req, res) => {
  if (req.url === '/time') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain');
    res.end(new Date().toLocaleTimeString());
  } else if (req.url === '/') {
    res.setHeader('Content-Type', 'text/html');
    res.end(await readFile('index.html'));
  } else {
    res.statusCode = 404;
    res.end('Not Found');
  }
});
app.listen(3000);
```

Browser side: `setInterval` + `fetch('/time')` + `await res.text()` every second.

#### Where I got stuck

| Bug | What happened | Fix |
|---|---|---|
| `readFile(index.html)` (no quotes) | JavaScript read it as the variable `index` → `ReferenceError` → unhandled rejection → **the whole server crashed** | `'index.html'` as a string |
| `await readFile(...)` result not used | The file was read and thrown away; `res.end()` never ran, so the browser waited forever | Store it, then `res.end(content)` |
| `/time` sent status 404 | The page still worked, because **`fetch` doesn't throw on 404/500**; it only throws if the server can't be reached | Status 200. To detect error statuses, check `res.ok` |

- Every request must end with `res.end()`, or the browser hangs.
- `readFile('index.html')` looks in the folder where I **ran** `node`, not where the file is.
- Use `===`, not `==`.

#### Polling: what the Network tab showed

10 seconds → **10 requests** to `/time`, all identical (`GET`, 200). Each **response** was different (a new time), because a clock really changes every second.

#### Check: two problems with polling for a chat app

If `/time` became `/messages`, and someone sends a message about once a minute:

1. **Wasted requests.** Polling every second = 60 requests a minute, and only ~1 brings a new message. With 100 people that's 6,000 requests a minute (~100 every second) for ~1 useful answer.
2. **Delay.** Polling every 10 s to waste less means a message sent right after my last poll takes ~9–10 s to reach me.

> Fixing one makes the other worse: poll faster = more waste, poll slower = more delay. WebSockets fix both: one open connection, and the server **pushes** the message the moment it arrives.

---

### Task 1.2 · First WebSocket: echo

**Date:** 2026-12-01 · **Status:** ✅

#### What I learned

There are **two levels** on the server:

```
wss    = the server, one for everybody   → event: 'connection'
socket = one client, one per tab         → events: 'message', 'close'
```

```js
const wss = new WebSocketServer({ port: 8080 });
wss.on('connection', (socket) => {
  socket.send('Welcome');                                   // server speaks first
  socket.on('message', (msg) => socket.send('echo: ' + msg.toString()));  // msg is a Buffer
  socket.on('close', () => console.log('Client disconnected'));
});
```

The two sides mirror each other: one side's `send` is the other side's `message`.

| Browser (`WebSocket`) | Server (`ws`) |
|---|---|
| `new WebSocket(url)` | `wss.on('connection', socket => ...)` |
| `ws.send(text)` | `socket.on('message', data => ...)` |
| `ws.onmessage = e => ...` (`e.data`) | `socket.send(text)` |
| `ws.close()` / closing the tab | `socket.on('close', ...)` |

#### How it connects

1. **Handshake:** the browser sends a normal HTTP request with `Upgrade: websocket`.
   The server answers **`101 Switching Protocols`**, the last HTTP message. The connection stays open.
2. **Messages:** small **frames** in both directions on that open connection. No new request per message, and either side can send first.
3. **Close:** closing the tab sends a close frame, and the server's `'close'` fires.
   If the network just dies, there's no close frame; the server only notices later.

Network tab → filter **WS** → the row shows status **101**, and the **Messages** tab lists every frame.

#### Where I got stuck

**"Welcome" never showed in the browser console**, but the Network tab showed it arrived.
I typed `new WebSocket(...)` and `ws.onmessage = ...` one line at a time. The server sent Welcome the moment I connected, before I'd typed the listener line, so nobody was listening and it was dropped.
Fix: create the socket and attach `onmessage` **together**. (Task 0.3 again: events aren't remembered.)

#### Questions

**Can I name it anything other than `onmessage`?**
No. The browser only calls `onopen`, `onmessage`, `onclose` and `onerror`, **all lowercase**. `ws.onMessage = ...` silently does nothing.

| | `ws.onmessage = fn` | `ws.addEventListener('message', fn)` |
|---|---|---|
| Handlers | One (assigning again replaces it) | Many |
| Remove | `ws.onmessage = null` | `removeEventListener('message', fn)`, same function |

The function, its name and its parameter names are my choice. The event name and `e.data` are fixed.
Plain WebSocket has only **one** message event, so different kinds of messages need a `type` field (Task 1.4). Socket.IO lets me invent event names (`'chat-message'`, `'signal'`); that's Lesson 2.

---

### Task 1.3 · Server push

**Date:** 2026-12-01 · **Status:** ✅

#### What I learned

```js
wss.on('connection', (socket) => {
  const interval = setInterval(() => socket.send(new Date().toLocaleTimeString()), 1000);
  socket.on('close', () => clearInterval(interval));   // stop THIS client's timer
});
```

- The server sends without being asked: impossible with plain HTTP.
- **Network tab:** **one** request per tab for the whole session, vs 10 requests in 10 s with polling (Task 1.1).
- Two tabs → two timers. Closing tab A stopped only A's timer; tab B kept receiving. Closing both stopped everything.

**Why closing A doesn't stop B's timer:** the `'connection'` function runs **once per client**, so each client gets its **own** `interval` constant. A's `'close'` handler was created in A's call, so it can only see A's `interval`.
That's a closure doing something **useful**: in Task 0.5 a closure gave a stale value, here it keeps each client's data separate.

> Lesson 0's cleanup rule again: whatever I start per client (`setInterval`), I stop on that client's `'close'`.

---

### Task 1.4 · Group chat (broadcast)

**Date:** 2026-12-02 · **Status:** ✅

#### What I learned

- **One port for both:** `new WebSocketServer({ server })` shares port 3000 with the HTTP server. Normal requests get the page; requests with `Upgrade: websocket` become WebSockets. So the page connects with `'ws://' + location.host`.
- **Broadcast** = send to every open socket:
  ```js
  wss.clients.forEach(c => { if (c.readyState === WebSocket.OPEN) c.send(JSON.stringify(obj)); });
  ```
- **JSON with a `type` field:** there's only one `message` event, so `type` says what kind of message it is. `JSON.parse` goes inside `try/catch`, or one bad message crashes the server for everyone.
- **Data on the socket:** on `join`, I store `socket.name = message.name`. After that the server knows who sends each message, so chat messages don't need to (and shouldn't) carry a name.
- **In `'close'`** the connection is gone but the `socket` object still exists (the closure holds it), so `socket.name` is still readable for the "... left" message.
- `textContent`, not `innerHTML`, so a message like `<img onerror=...>` shows as text instead of running (XSS).

#### Where I got stuck

**Join/leave showed empty grey bullets.** The server sent `{ type: 'join', name }` with no `text`, and the page shows `message.text` for non-chat messages → `undefined` → empty `<li>`.
A **protocol mismatch**: each side was fine alone, but they disagreed on the message format. Fix: add `text: \`${socket.name} has joined the chat\``.

**Testing before join:** typing `ws.send(...)` while the name prompt was open gave *"can't access lexical declaration 'ws' before initialization"*. The script was paused at `prompt()`, so `const ws` hadn't run yet (temporal dead zone). That error came from the browser, not the server.

#### Never trust the client

A raw connection from the console that skipped `join` could still chat, and every tab showed **`undefined: x`**. My `index.html` always joins first, but anyone can skip it.
Fix: the server enforces the rules itself.

```js
if (message.type === 'join') {
  if (!socket.name) socket.name = message.name;      // no renaming after joining
  ...
} else if (message.type === 'chat' && socket.name) { // no chat before joining
  ...
}
```

LinkUp does the same: the socket middleware checks the session cookie, and room handlers check you're in the room before relaying anything.

#### Questions

**After a tab closes, does the `socket` object stay in memory forever?**
No. `ws` removes it from `wss.clients`, and once nothing references it, JavaScript's **garbage collector** frees it automatically. A leak only happens if **my** code keeps a reference: for example, pushing sockets into my own array or Map and never deleting them, or a `setInterval` that's never cleared (Task 1.3). Rule: whatever I store per client, I remove on `'close'`.

---

### Task 1.5 · Bonus: reconnect

**Date:** 2026-12-03 · **Status:** ✅

> Built in `4-chats/index.html`. The 1.4 version is kept commented out at the top of the file.

#### What I learned

A browser `WebSocket` **never reconnects by itself**; once closed, that object is finished. To reconnect, make a **new** one, so the setup goes in a function that can run again:

```js
let ws;              // outside: Send always uses the newest socket
let wait = 1000;     // outside: otherwise every call resets it and backoff never grows

const connect = () => {
  ws = new WebSocket('ws://' + location.host);
  ws.onopen  = () => { /* "Connected", send join, wait = 1000 */ };
  ws.onclose = () => { setTimeout(connect, wait); wait = Math.min(wait * 2, 10000); };
};
connect();
```

- **Exponential backoff:** 1 s, 2 s, 4 s, 8 s, 10 s, 10 s... About 5 attempts in 30 s instead of 30. With 1,000 users, ~5,000 requests instead of ~30,000 hitting a server that's trying to restart.
- **Rejoin for free:** `onopen` runs on every new connection and sends `join` again with `name`, which was saved outside `connect()`, so there's no second prompt. The server sees a brand-new socket with no `socket.name`, so my "no second join" guard allows it.

#### Where I got stuck

**Two connections per tab.** `let ws = new WebSocket(...)` at the top, then `connect()` made another. The first had no handlers but stayed open: "New client connected" printed twice per tab. Fix: `let ws;`, and only `connect()` creates sockets.

**Sending while disconnected** threw *"DOMException: An attempt was made to use an object that is not, or is no longer, usable"* and the message was **lost**. Fix: send only if `ws.readyState === WebSocket.OPEN`, otherwise tell the user and keep the text in the input.
Real apps keep a **queue** of unsent messages and flush it on `onopen`. Socket.IO does this for me (Lesson 2).

---

### Lesson 1 quiz

**Date:** 2026-12-03 · **Status:** ✅ (two points learned from the review)

| # | Question | Result |
|---|---|---|
| 1 | Why plain HTTP can't push a chat message | ✅ (one wording fix) |
| 2 | What `101` means and when it appears | ✅ |
| 3 | Why JSON with a `type` field | 📘 new, learned below |
| 4 | What the server must do when a client leaves | 🟨 → learned below |
| 5 | What Socket.IO gives for free | 🟨 good guess, Lesson 2 answers it |

**1.** In HTTP only the browser can start: the server answers requests and can never speak first. With WebSocket the server just **sends** whenever it has something; nobody asks "anything new?" (that asking is polling, the thing WebSocket removes).

**2.** `101 Switching Protocols` appears **once**, at the start: the server's answer to the browser's `Upgrade: websocket` request. It's the last HTTP message on that connection; after it, the same connection carries WebSocket frames. Network tab → WS → status 101.

**3.** WebSocket sends **text (or binary), not objects**, which is why I `JSON.stringify` before sending and `JSON.parse` after. The `type` field is needed because there's only **one** `message` event: without it, the receiver can't tell a chat message from a join or a system message.

**4.** The `ws` library already removes a closed socket from `wss.clients`, and the connection is already closed. What the server must do is clean up **what my code started or stored** for that client:
- stop its timers (`clearInterval`, Task 1.3), or they keep running and try to send to a dead socket;
- remove it from any list or Map I keep, or memory grows forever;
- tell the others ("... left"), or they think that person is still there.

**5.** My guess: names, broadcast, join/leave, reconnect. Lesson 2 checks it.
