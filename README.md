# Culturizz: research it yourself, then tell it out loud

**Live app: https://app-restitution-tau.vercel.app** (the interface is in French)

Draw a topic, spend 30 minutes researching it **without AI**, then explain what you
learned out loud in 2 or 5 minutes. The browser records you. Afterwards, you listen to
yourself, compare with a model answer, and grade your explanation on a simple rubric.

The idea: you remember what you look up and explain yourself far better than what an
AI hands you.

## How a session works

1. **Spin the wheel.** Choose the domains you want (physics, history, economics…): the
   wheel holds every topic from those domains, one colour per domain. Spin again as
   often as you like before the clock starts.
2. **Research (30 min).** Sources are suggested for each topic, and you are free to
   look elsewhere, on your honour: no AI. A notepad is available, but notes on paper
   are recommended. You can switch topic once, during the first 10 minutes.
3. **Prepare, then explain (2 or 5 min).** Your microphone records the explanation.
   You have up to 3 attempts. If the microphone is denied or missing, you type your
   explanation instead.
4. **Listen back**, then reveal the model answer.
5. **Self-assess.** Tick the key points you covered (10 points) and grade 5 criteria
   (10 points): understanding, concepts, structure, examples, clarity.
6. **History.** The session is saved with its frozen score and your last recording,
   so you can track your progress.

There is no server and no account. Everything stays in the browser: the current
session in `localStorage`, and recordings and history in IndexedDB.

## Tech stack

- **Next.js 16** (App Router) with **static export**: the whole site is plain HTML/JS
  files, deployed on **Vercel**.
- **React 19**, **TypeScript**, **Tailwind CSS 4**.
- **Zod** validates the topic files at build time.
- Browser APIs: `getUserMedia` and `MediaRecorder` for recording, the Web Audio API for
  the input level meter, and IndexedDB through `idb-keyval` for storage.
- **Vitest** for unit tests. GitHub Actions runs lint, tests and build on every push
  and pull request.

## Design notes

- **The screen is a function of the state.** A session is a small, serialisable object
  (phase, topic, end time of the clock, notes, ticked points…). Everything else (time
  left, score, the topic's content) is derived from it.
- **A pure state machine** ([`src/lib/session.ts`](src/lib/session.ts)) is the only way
  to change a session: `transition(session, event)` returns a new session, or the *same*
  one if the event makes no sense in the current phase. This handles race conditions for
  free. For example, when "I'm ready" and "time's up" fire almost together, the second
  event lands in the next phase and is ignored.
- **Randomness and time stay outside the machine.** The draw happens in
  [`tirage.ts`](src/lib/tirage.ts), with an injectable random source, and the chosen id
  arrives inside the event. Events that need the time carry a timestamp. The machine is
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
- **The score is frozen in the history.** A history entry is a snapshot of the topic
  title, the covered points and the score, so it stays correct even if a topic changes
  later.

## Project structure

```
sujets/<domain>/<id>.json   topics (one JSON file each), validated at build time
src/app/                    pages: home, /session, /historique
src/components/session/     one component per phase of a session
src/components/historique/  history page
src/lib/                    pure logic (state machine, clock, score, draw, history)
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
that every reference link still answers (optionally for one domain: `npm run liens -- arts`).

## Roadmap

- [x] Research → explanation → model answer loop, with the state machine and tests
- [x] Audio recording, listening back, up to 3 attempts
- [x] Topic catalogue, random draw with filters, topic switch
- [x] Visual identity (Culturizz) and the topic wheel
- [x] History with frozen scores
- [x] Catalogue of 210 topics across 10 domains, with a link checker
- [ ] Testing with real users
- [ ] V2: AI-assisted feedback on the explanation (the research itself stays AI-free)
