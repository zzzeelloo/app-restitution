# Culturizz: explain how everyday things work, then watch yourself back

**Live app: https://app-restitution-tau.vercel.app** (the interface is in French)

Draw an everyday "how does it work?" question (how does a fridge make cold, how does
a microphone turn your voice into electricity, how does an automatic rifle fire in
bursts without any electricity…), take 15 to 30 minutes to prepare, then explain it to
the camera in 2, 3 or 5 minutes. Correct yourself right away on the transcript and a
hidden answer sheet. **The recording stays locked for 24 hours**: the next day you
review it cold, sound only, then picture only, then both, grading each on a 1–5 rubric.

The idea: explaining a mechanism clearly is great speaking practice, and you only
really see your own habits when you watch yourself with fresh eyes.

## How a session works

1. **Spin the wheel.** 50 topics in 6 domains (home, objects, transport, waves and
   digital, energy, chemistry and life). Each has a level (simple, medium, expert) that
   sets the target speaking time (2, 3 or 5 min).
2. **Prepare (15–30 min).** A simple outline (hook, principle, mechanism, conclusion);
   the camera stays off. A beep marks the end, then you frame yourself with a live
   preview and start recording.
3. **Explain.** Camera and microphone are recorded; the browser's speech recognition
   transcribes live (optional). No camera: audio only. No microphone: written answer.
   Up to 3 attempts.
4. **Self-correct on the spot.** Duration, word count, words per minute and filler
   words ("euh", "du coup", "en fait"…) highlighted in the transcript. Write down what
   was wrong, then reveal the answer sheet and tick the key points you covered.
5. **24-hour lock.** The recording cannot be played before. A calendar reminder (.ics)
   can be added in one click.
6. **Cold review, in order.** Audio only (pace, fillers, intonation, clarity), video only
   with the sound forced off (eye contact, posture, gestures), then both (coherence,
   impact). Each step unlocks the next.
7. **Progress.** A "to review" queue, a daily streak, and a trend line per criterion.

There is no server and no account. Everything stays in the browser: the current
session in `localStorage`, passages and recordings in IndexedDB. The only exception
is live transcription, which uses the browser's speech service (on Chrome, audio is
sent to Google for recognition); the app says so and lets you turn it off.

## Tech stack

- **Next.js 16** (App Router) with **static export**: the whole site is plain HTML/JS
  files, deployed on **Vercel**.
- **React 19**, **TypeScript**, **Tailwind CSS 4**.
- **Zod** validates the topic files at build time.
- Browser APIs: `getUserMedia` and `MediaRecorder` for audio/video recording, the Web
  Speech API for live transcription, the Web Audio API for the input level meter, and
  IndexedDB through `idb-keyval` for storage.
- **Vitest** for unit tests. GitHub Actions runs lint, tests and build on every push
  and pull request.

## Design notes

- **The screen is a function of the state.** A session is a small, serialisable object
  (phase, topic, end time of the clock, transcript, ticked points…). Everything else (time
  left, score, the topic's content) is derived from it.
- **A pure state machine** ([`src/lib/session.ts`](src/lib/session.ts)) is the only way
  to change a session: `transition(session, event)` returns a new session, or the *same*
  one if the event makes no sense in the current phase. This handles race conditions for
  free. For example, when "I'm ready" and "time's up" fire almost together, the second
  event lands in the next phase and is ignored.
- **Randomness and time stay outside the machine.** The draw happens in
  [`tirage.ts`](src/lib/tirage.ts), with an injectable random source, and the chosen id
  (with its target time) arrives inside the event. Events that need the time carry a timestamp. The machine is
  deterministic, so it is easy to test.
- **The clock stores an end time, never a counter.** A timer only says *when* to look
  at the clock; the end time says *where we are*. A reload or a throttled background tab
  cannot make the clock drift.
- **The wheel is just a view.** The topic is drawn in `tirage.ts`; the wheel then
  computes the rotation that brings that topic under the pointer
  ([`src/lib/roue.ts`](src/lib/roue.ts), pure geometry with tests) and a CSS transition
  does the rest. With reduced motion turned on, it jumps straight to the result.
- **Design system.** Paper-and-ink palette, Space Grotesk / Cormorant Garamond /
  IBM Plex Mono, defined once as Tailwind theme tokens in
  [`globals.css`](src/app/globals.css). Each domain gets a colour derived from the
  palette, and a test checks that every domain label has a WCAG contrast of at least 4.5:1.
- **Topics are validated at build time.** The Zod schema in
  [`src/lib/sujet.ts`](src/lib/sujet.ts) is the single source of truth for the topic
  format, and the TypeScript type is inferred from it. Any invalid file fails the build
  with a list of every problem. Zod is not shipped to the browser.
- **The 24-hour lock and the review order live in pure functions.**
  [`passage.ts`](src/lib/passage.ts) decides whether a passage is locked and which review
  step comes next; `validerEtape` refuses an out-of-order or early step, and the storage
  layer refuses to read a locked recording. The screens cannot get it wrong by accident.
- **One recording, three ways to watch it.** The same file feeds an `<audio>` element
  (sound only), a muted `<video>` that re-mutes itself if you touch the volume (picture
  only), and a normal `<video>` (both).
- **Reminders without a server.** A static site cannot wake you up, but your calendar
  can: the app generates an iCalendar file for the unlock time
  ([`rappel.ts`](src/lib/rappel.ts)).
- **A passage is frozen in the history.** It snapshots the topic title, the key points
  and the transcript statistics, so it stays correct even if a topic changes later.

## Project structure

```
sujets/<domain>/<id>.json   topics (one JSON file each), validated at build time
src/app/                    pages: home, /session, /historique, /revue
src/components/session/     one component per phase of a session
src/components/passages/    passages list, cold review, progress
src/lib/                    pure logic (state machine, clock, transcript, lock, streak…)
                            and storage (localStorage, IndexedDB), with their tests
```

## Run it locally

Requires Node.js 24.

```bash
npm ci
npm run dev       # http://localhost:3000
npm test          # unit tests (Vitest)
npm run lint
npm run build     # static export into out/
```

## Adding a topic

Create `sujets/<domain>/<id>.json`. The file name must match `id` and the folder must
match `domaine`. The format is defined by the schema in
[`src/lib/sujet.ts`](src/lib/sujet.ts); the existing files are good examples. Then run
`npm test`: one of the tests validates the whole `sujets/` folder. `npm run liens` checks
that every reference link still answers (optionally for one domain: `npm run liens -- maison`).

## Roadmap

- [x] Explanation → correction loop, with the state machine and tests
- [x] Audio recording, up to 3 attempts
- [x] Topic wheel, visual identity (Culturizz)
- [x] Step 9: everyday "how does it work" topics, video, live transcript, self-correction,
      24-hour lock, three-step cold review, streak and progress
- [ ] Testing with real users, on phones and computers
- [ ] V2: optional AI feedback on the explanation
