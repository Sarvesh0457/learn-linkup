# Lesson 0 — Warm-up: Promises and React hooks

**Time:** 4–6 hours (two or three sessions)
**Why:** almost every WebRTC call returns a Promise, and almost every call bug in React comes from
`useEffect` cleanup or stale state. Fix these two foundations and later lessons get much easier.

---

## Part A — Promises and async/await (plain Node)

### The idea in 60 seconds

A **Promise** is a box that will hold a value *later*. It's either pending, fulfilled (has a value)
or rejected (has an error).

- `new Promise((resolve, reject) => { ... })` — you create one and call `resolve(value)` or `reject(error)` when done.
- `await promise` — pause this `async` function until the box is filled, then give me the value
  (or throw the error, which `try/catch` can catch).
- `await a; await b;` runs one **after** the other. `await Promise.all([a, b])` runs them **at the same time**.

In WebRTC you'll write lines like:

```js
const offer = await pc.createOffer()
await pc.setLocalDescription(offer)
```

The order matters: the second line must not run before the first one finishes.

> Files end in `.mjs` so Node treats them as ES modules: `import` and top-level `await` just work.

### Task 0.1 — `wait(ms)`

File: `00-warmup/a-promises/wait.mjs` · run with `node wait.mjs`

1. Write `wait(ms)`: returns a Promise that resolves after `ms` milliseconds.
2. An `async` function that prints `start`, waits 1 s, prints `one`, waits 1 s, prints `two`.
3. After that, start three waits (1 s, 2 s, 3 s) **at the same time** and print `all done` when all finish.
   Also print how long it took (use `Date.now()`).

**Expected:** `start` → `one` (1 s) → `two` (2 s) → `all done (took ~3000 ms)`, not ~6000.

<details><summary>Hint 1</summary>

`setTimeout(fn, ms)` calls `fn` later. What if `fn` were `resolve`?
</details>

<details><summary>Hint 2</summary>

`Promise.all` takes an **array of promises that already started**. Calling `wait(1000)` starts the timer
immediately, even before you await it.
</details>

### Task 0.2 — errors

File: `00-warmup/a-promises/errors.mjs`

1. Write `fakeRequest(name)`: waits a random 200–800 ms, then either resolves with `"<name> ok"`
   or (30% of the time) **rejects** with `new Error("<name> failed")`.
2. Call it three times in a row with `await`, inside `try/catch`. Print the results, or the error message.
3. Now run 5 requests at once with `Promise.all`. What happens when one fails?
4. Do the same with `Promise.allSettled`. What's the difference? Write the answer in `NOTES.md`.

**Expected:** with `Promise.all`, one failure makes the whole thing fail; with `allSettled` you get
every result, each marked `fulfilled` or `rejected`.

<details><summary>Hint</summary>

`Math.random() < 0.3` is true about 30% of the time.
</details>

### Task 0.3 — turn an event into a Promise

File: `00-warmup/a-promises/once.mjs`

Sockets and WebRTC are **event-based** (`socket.on('x', fn)`, `pc.onicecandidate = fn`), but we often
want to `await` "the next time X happens".

1. Use Node's `EventEmitter` (`import { EventEmitter } from 'node:events'`). Create an emitter.
2. Write `nextEvent(emitter, name)`: returns a Promise that resolves with the data of the **next** `name`
   event, then stops listening.
3. Test: emit `'answer'` with `"hello"` after 1 s, and `await nextEvent(em, 'answer')` should print `hello`.
4. Bonus: add a timeout. `nextEvent(em, name, 2000)` rejects with `"timed out"` if nothing arrives in 2 s.
   Make sure the listener is removed in both cases.

<details><summary>Hint</summary>

`emitter.once(name, fn)` listens one time. For the timeout version, you need `emitter.off(name, fn)`
and `clearTimeout`, so keep references to both.
</details>

---

## Part B — React hooks (Vite app)

Create the app inside this folder:

```
cd 00-warmup
npm create vite@latest b-hooks -- --template react
cd b-hooks
npm install
npm run dev
```

Delete the starter content in `App.jsx` and build each task as its own small component.

### The idea in 60 seconds

- **`useState`** — a value that, when changed, **re-renders** the component.
- **`useEffect(fn, deps)`** — run side effects (timers, sockets, cameras) after render.
  If `fn` **returns a function**, React calls it to *clean up* before the effect runs again or when the
  component disappears. Forgetting cleanup = timers that never stop, sockets that connect twice, cameras that stay on.
- **`useRef`** — a box (`ref.current`) that survives re-renders but **doesn't** cause one when changed.
  Use it for things like a socket, a peer connection, a timer id, or "the latest value" inside a callback.
- **StrictMode** (on by default in dev) runs every effect **twice** (mount → cleanup → mount) on purpose,
  to catch missing cleanups.

### Task 0.4 — a clock with cleanup

Component `Clock`: shows the current time, updated every second, with a button that hides/shows it.

1. Use `setInterval` inside `useEffect`.
2. Add `console.log('start')` when the interval starts and `console.log('stop')` in cleanup.
3. Hide and show the clock a few times. Check the console: every `start` must have a matching `stop`.
4. In `NOTES.md`: why do you see `start, stop, start` once at page load?

### Task 0.5 — the stale value bug

Component `StaleCounter`: a number with a `+1` button, and an effect (empty deps `[]`) that logs the
number every 2 seconds.

1. Build it the obvious way. Click `+1` several times. **What does the log print? Why?**
2. Fix it with `useRef` so the log always prints the current number, **without** restarting the interval.
3. Write in `NOTES.md` what a "stale closure" is, in one or two sentences.

This exact bug is common in call apps: a socket handler registered once keeps seeing old state.

<details><summary>Hint</summary>

The function inside `setInterval` was created during the first render. Which value of `count` did it capture?
A ref is the same object on every render, so `ref.current` is always the latest.
</details>

### Task 0.6 — listening and un-listening

Component `KeyLogger`: shows the last key the user pressed.

1. In `useEffect`, add a `keydown` listener on `window`; remove it in cleanup.
2. Prove it: temporarily remove the cleanup, toggle the component a few times, press a key. How many logs?
3. Put the cleanup back.

This is the same shape as `socket.on(...)` / `socket.off(...)` you'll write in lesson 2.

---

## Check yourself (answer in NOTES.md, no peeking)

1. What's the difference between `await a(); await b();` and `await Promise.all([a(), b()])`?
2. What happens to an error thrown inside an `async` function that nobody awaits?
3. When does React run an effect's cleanup function? (two cases)
4. When would you use `useRef` instead of `useState`?
5. Why does StrictMode run effects twice in development?

## Done when

- [x] Tasks 0.1–0.3 run and print what's expected
- [x] Tasks 0.4–0.6 work, and the console shows no leaked timers/listeners (0.4 ✅ 0.5 ✅ 0.6 ✅)
- [ ] "Check yourself" answered in NOTES.md
- [ ] Code reviewed and committed
