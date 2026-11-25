# Notes

One short entry per study day, in your own words. This is what you'll re-read when you forget something.

Template:

```
## YYYY-MM-DD · Lesson N · ~X h
Learned:
Got stuck on:
How I fixed it:
Still unsure about:
```

---

## 2026-11-23 · Lesson 0 · Task 0.1 ✅

Learned:
- `wait(ms)` = `new Promise(resolve => setTimeout(resolve, ms))`, written once and reused.
- `await a; await b;` → one after the other (1 s + 1 s = 2 s).
- `await Promise.all([wait(1000), wait(2000), wait(3000)])` → all at the same time, finishes when the slowest one does (3 s, not 6 s).

Question: `const a = wait(1000); const b = wait(2000); const c = wait(3000); await a; await b; await c;` takes how long?
- My prediction: 6 s (1 + 2 + 3), because each await waits before the next starts.
- Actual (ran it): **~3 s**.
- Why: a timer starts the moment `wait()` is **called**, not when it's awaited. All three lines run at t = 0, so all three timers are already counting.
  `await a` waits 1 s; by then b has 1 s left; by the time b is done, c has 1 s left. Total = the slowest one = 3 s.
- Rule: **calling** an async function starts the work; `await` only waits for the result.
  It would be 6 s only if written `await wait(1000); await wait(2000); await wait(3000);` (each one starts after the previous finishes).
- So `Promise.all` isn't what makes things parallel; starting them all before awaiting is. `Promise.all` just waits for all of them in one line (and fails fast if one rejects; see task 0.2).

Still unsure about:
- From my first try: a Promise resolved at 0 ms, `.then` attached at 500 ms still got `'done'`. Why? (Hint: a Promise remembers its result.)

---

## 2026-11-23 · Lesson 0 · Task 0.2 ✅

Learned:

| | `Promise.all` | `Promise.allSettled` |
|---|---|---|
| One request fails | The whole promise rejects straight away with that error | It keeps waiting for the rest |
| What I get back | An array of values, only if **all** succeed | An array of every outcome: `fulfilled` + `value`, or `rejected` + `reason` |
| Goes to `catch`? | Yes, on the first failure | Never because of a failed request |
| I pick it when | I need **all** of them to succeed before the next step | I want to know how each one ended, success or failure |

Question: three requests in a row with `await`. If Request 1 fails, does Request 2 ever start?
- My answer: no. `await` throws the error, `catch` runs immediately and the rest of the `try` block is skipped. ✅

Question: in `Promise.all`, if A fails, do B, C, D and E stop?
- My answer: no, they keep running, but we don't get their results because `Promise.all` only reports A's failure. ✅
- Proof: I logged inside the timer, and other requests still printed "completed" after "One of the requests failed".

---

## 2026-11-25 · Lesson 0 · Task 0.3 ✅

Learned:
- `emitter.once(name, fn)` listens one time. The data passed to `emit` arrives as `fn`'s parameter, and I pass it out with `resolve(msg)`.
- Two things race: the event and the timer. **Whoever wins cleans up the other.**
  - Event wins → `clearTimeout(timer)`, then `resolve`.
  - Timer wins → `emitter.off(name, onEvent)`, then `reject`.
- `clearTimeout` is built in. Without it the answer is still right (a Promise settles only once), but the program stays alive until the timer ends (3 s instead of 1 s).

Got stuck on: `off` didn't remove the listener (`listenerCount` was 1, not 0).
- I wrote the same arrow function twice, once in `once` and once in `off`. JavaScript treats those as **two different functions**, even with identical code: `(msg) => {} === (msg) => {}` is `false`.
- `off` looks for the exact function given to `once`, didn't find it, and silently did nothing.

How I fixed it:
- Stored the function in one variable (`onEvent`) and gave that **same function** to both `once` and `off`.
- `onEvent` (no brackets) hands the function over; `onEvent()` would run it immediately.

Question: why isn't the event name enough for `off`?
- One event can have many listeners, so `off` needs to know which one to remove.

Experiment: I emitted before anyone was listening, and nothing printed.
- **Events are not remembered:** if nobody is listening at that moment, the event is lost. So register `on` / `once` before the emit.
- **Promises are remembered:** a late `.then` still gets the result. (Answers my open question from task 0.1.)
