# learn-Linkup

Learning WebRTC and WebSockets by rebuilding the pieces of a video-call app from scratch.

## How each lesson works

1. Read the lesson's `LESSON.md` (concept + tasks).
2. Write the code yourself. Open the hints only after you've been stuck for ~15 minutes.
3. Get it reviewed, fix what's pointed out.
4. Answer the "Check yourself" questions in `NOTES.md` in your own words.
5. Commit: `lesson 0: task 0.1 wait() with promises`.

Review day (once a week): rebuild the previous lesson's main task from memory, without looking.

## Roadmap (fast track, deadline 15 Dec 2026)

Cut to what matters for calls. Features LinkUp already has are read in its code, not rebuilt.

| # | Lesson | Hours | Target | Status |
|---|---|---|---|---|
| 0 | Warm-up: Promises, async/await, `useEffect`, `useRef` | 4–6 | — | ✅ |
| 1 | WebSockets from scratch (no Socket.IO) | 3–4 | — | ✅ |
| 2 | Socket.IO: events, rooms, middleware | 3 | 4–5 Dec | 🟨 |
| 3 | Camera and mic: `getUserMedia`, tracks, streams | 2 | 6 Dec | ⬜ |
| 4 | WebRTC 1:1 on one page (no server) | 4–5 | 7–8 Dec | ⬜ |
| 5 | Signaling: video call between two tabs | 5 | 9–10 Dec | ⬜ |
| 6 | Group calls (mesh) + screen share | 5 | 11–12 Dec | ⬜ |
| 7 | Networks: NAT, STUN, TURN, connection stats | 1–2 | 13 Dec | ⬜ |
| 8 | Final: read LinkUp's call code end to end | 2 | 14 Dec | ⬜ |
| — | Buffer day | — | 15 Dec | |

**Cut:** chat features (history, typing, reactions), auth and host controls, and SFU. LinkUp already
has the first two, and Lesson 8 covers reading that code. SFU is a "read about it later" topic.

Status: ⬜ not started · 🟨 in progress · ✅ done
