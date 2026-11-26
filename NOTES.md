# Learning Notes

My notes while learning WebRTC and WebSockets, in my own words. One entry per task, written right after finishing it.

## Contents

| Lesson | Task | Topic | Status |
|---|---|---|---|
| 0 | [0.1](#task-01--waitms) | Promises and `await` timing | ✅ |
| 0 | [0.2](#task-02--promise-errors) | Errors, `Promise.all` vs `allSettled` | ✅ |
| 0 | [0.3](#task-03--turn-an-event-into-a-promise) | Events, listeners, timeouts | ✅ |
| 0 | [0.4](#task-04--clock-with-useeffect-cleanup) | `useEffect` cleanup, StrictMode | ✅ |

## Quick rules

The short version of everything below, for quick revision.

1. **Calling** an async function starts the work. `await` only waits for the result.
2. A Promise **remembers** its result. An event does **not**: if nobody is listening, it's lost.
3. Register listeners **before** the event can happen.
4. Two functions with identical code are **different** functions. To remove a listener, keep it in a variable.
5. Whatever you start, clean up: `clearTimeout`, `clearInterval`, `off`, and the `useEffect` cleanup.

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
