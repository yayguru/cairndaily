# Cairn

A daily stacking puzzle for Reddit, built with Devvit Web.

Each UTC day brings a new outline of stones. You place every stone into that outline so the cairn stands: a stone falls if its centre of gravity hangs past whatever it sits on. When you finish, you can comment your time, keep a streak (shown as user flair), appear on the subreddit leaderboard, and leave a cairn of your own for someone else to climb tomorrow.

This is an original daily puzzle, not a port, and not a 3D reflex stacker. The official Devvit Three.js template is a physics tower game. Cairn is a 2D polyomino packing puzzle with a centre-of-mass stability rule, a calibrated daily generator, and a community queue that can become the next day’s puzzle.

## How to play

1. Open the day’s post and tap **Stack today’s cairn**.
2. Pick a stone from the tray. Use **Rotate** (or the R key) if you need to turn it.
3. Click a cell in the outline. The stone drops until it rests. If it would fall, it goes back to the tray and counts as a topple.
4. Fill the outline completely. Fewer topples and a faster time rank higher on the daily board.
5. Optionally **Comment this result**, then **Leave a cairn for tomorrow**.

Today’s puzzle is the same for everyone. The date on the post is the UTC date.

## Why this game

Judges score Delightful UX, Polish, Reddit-y, and Daily Content equally. Cairn is built around that:

- **Daily content.** A deterministic generator (seeded by the date) builds a solvable cairn, then measures how tight the opening moves are and picks a difficulty band for that day. If someone left a valid cairn in the queue, that stack is used instead, credited to them.
- **Easy in ten seconds.** The feed splash shows the day’s silhouette and one line of rules. There is no setup screen.
- **Shareable and Reddit-y.** A result comment includes the date, time, topples, streak, and a tiny picture of the silhouette. Streaks update user flair (`Cairn × 7`). The subreddit has a daily time board and a streak board. Leaving a cairn is the same metaphor as a trail marker: you stack something for the next hiker.
- **Not trivia, not Wordle, not Reddit-themed slop.** There is no Snoo, karma, or “guess the subreddit”. The theme is trail waymarkers.

## Project layout

Scaffolded from the official [Devvit React starter](https://github.com/reddit/devvit-template-react) (`npm create devvit --template=react`), then replaced with Cairn.

- `src/shared` — generator, stability, solver, scoring (used by the client, the server, tests, and the local preview)
- `src/server` — Hono routes, Redis state, daily post, comments, flair
- `src/client` — splash (in-feed) and expanded game, with structured components for a later design pass
- `src/preview` — offline preview harness (no Reddit login)

## Commands

Needs Node 24+.

```bash
npm install
npm test              # types, lint, unit tests, production build
npm run preview:local # http://localhost:7474 — play any date, no login
```

`npm run preview:local` is the offline playtest. The official `devvit playtest` path is documented below and needs a Reddit account.

## Playing on Reddit (needs a Reddit login)

Do **not** publish the app for this hackathon. Upload and playtest only.

1. Create or use a Reddit account, then from this folder run `npm run login`. That runs `devvit login` and opens a browser OAuth page for developers.reddit.com. Complete it in the browser.
2. `npm run dev` runs `devvit playtest`. Devvit creates a test subreddit and a test post. Open the printed URL and refresh.
3. Make that test subreddit public, or install [devvit-dev-bot](https://developers.reddit.com/apps/devvit-dev-bot) so judges can join a private one. Create a public demo post (the install trigger posts one; mods can also use **Post today’s Cairn** in the subreddit menu). For user flair to appear, the app account should be a moderator and user flair should be enabled in the subreddit.
4. When the game works on that post, run `npm run deploy` (`devvit upload`). This keeps the app private. Do not run `devvit publish` or `npm run launch`.
5. On Devpost, submit the app listing (`https://developers.reddit.com/apps/cairndaily`), the public test subreddit, the public demo post, this README, and optionally a video under one minute.

Backend routes only work on Reddit (or in the local preview harness). Opening the built HTML files alone will not talk to Redis.

## Licence

MIT. See `LICENSE`.
