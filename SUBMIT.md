# Devpost submission: Reddit’s Game of the Day Hackathon

Form: https://redditgameofday2026.devpost.com/ → “Enter a submission”.
Deadline **9 Dec 2026, 03:00 Madrid / Warsaw (UTC+1)** = 8 Dec 2026, 18:00 PST.

`<<OPDE>>` marks values that only exist after a Reddit login, `devvit upload`, and a public demo post. Do **not** publish the app.

## Project overview

**Project name:** Cairn

**Elevator pitch (≤200 chars):**
A daily trail cairn for Reddit: stack today’s stones so they stand, comment your result, keep a streak, and leave a cairn for someone else to climb tomorrow.

**Thumbnail (1200×800 gallery image):** `assets/gallery-thumbnail.png`. Its HTML source is `assets/gallery-thumbnail.html`, generated from the game's own components by `assets/gallery-thumbnail.render.tsx` (`npx tsx --tsconfig tools/tsconfig.client.json assets/gallery-thumbnail.render.tsx`, then screenshot the HTML at 1200×800). App icon: `assets/icon.png` (1024×1024).

**Built with (tags):**
devvit, devvit-web, react, typescript, redis, hono, vite, tailwindcss, reddit

## Project details (“About the project”, markdown)

### Inspiration

On a trail, a cairn is a small stack of stones left for the next walker. It is a daily object, a shared language, and a quiet act of community. That is closer to how Reddit actually feels than a game “about” Reddit. We wanted a bite-size daily puzzle that is obvious in a feed, fair for everyone that day, and able to hand tomorrow’s board to another player.

### What it does

Each UTC day, a Cairn post appears with a fresh outline.

- Place every stone into the outline. Stones drop until they rest. If the centre of mass hangs past the support, the stone topples and stays in the tray.
- The same puzzle is served to the whole subreddit. A deterministic generator builds a solvable stack, then calibrates difficulty from the number of stones and how many opening moves exist.
- The result card gives a time, a topple count, and a streak. One tap posts a comment with that result and a tiny picture of the day’s silhouette. The app also tries to set user flair to `Cairn × N`.
- A subreddit leaderboard ranks today’s fastest stable stacks (fewer topples break ties) and the longest current streaks.
- After a solve, **Leave a cairn for tomorrow** opens a workshop. A stable stack of 3–8 stones joins a queue. If the queue is not empty at the next daily roll-over, that community cairn becomes the puzzle, credited to the person who left it.

The in-feed splash only shows the name, the date, the day’s silhouette, a one-line hook, and a single button. The full board opens in the expanded game view.

### How we built it

- Devvit Web (official React template): React 19 + Tailwind 4 on the client, Hono on the server, Redis for daily state, Vite via `@devvit/start`.
- Shared TypeScript in `src/shared` runs in the client, the server, unit tests, and a local preview harness, so the generator, the stability rule, and scoring cannot drift.
- Solves are checked on the server. Time is measured from `/api/start` to `/api/solve`. Comments use `SUBMIT_COMMENT` as the player. Flair is set by the app.
- A midnight UTC scheduler posts the new day. Installing the app also creates today’s post. Mods can post again from the subreddit menu.
- Offline tests cover geometry, stability, a known solution, 30 consecutive generated dates (each solvable and exact-cover), streaks, share copy, community submissions, and the HTTP handlers against an in-memory Redis. `npm run preview:local` is a full playable harness on http://localhost:7474, with no Reddit login.

### Challenges we ran into

- **Stability that you can feel in one second.** A stone supported only at the edge of a long bar should fall; a T-tetromino on its stem should stand. The rule is: the centre of mass must sit strictly inside the interval of supporting cells. Tests pin both cases.
- **Calibration without unsolvable days.** The generator stacks stones under the same rules the player uses, so every official puzzle has a build order. It then searches subseeds until the measured difficulty lands in that date’s band.
- **Playtesting without a Reddit account.** `devvit login` needs browser OAuth, and we did not sign up for a Reddit account from this machine. The local preview and the unit tests carry the game until an account is available for playtest, upload, and the public demo post.

### Accomplishments that we're proud of

- A daily loop that is also a community loop: the trail metaphor and the “leave a cairn” queue are the same idea.
- Every day’s official puzzle is solvable by construction and rechecked by a solver in tests.
- Judges can play the real rules offline in a minute, then play the same app in a Reddit post once it is uploaded.

### What we learned

A daily game is less about a new verb and more about whether today’s object is worth talking about. A silhouette, a time, and a name on tomorrow’s post are enough conversation. The Reddit features (comment, flair, leaderboard, workshop) only work if they attach to that object instead of decorating a generic puzzle.

### What's next for Cairn

- Optional first-solve celebrations in the comment thread when a new daily record is set.
- A short history of “cairns left by this community” in the splash.
- A design polish pass on typography, motion, and stone shapes.
- After the hackathon, a public subreddit — not before, and not through `devvit publish` during the event.

## “Try it out” links

- Source: https://github.com/yayguru/cairndaily
- Local preview (for us, and anyone who clones the repo): `npm run preview:local` → http://localhost:7474
- App listing: `<<OPDE: https://developers.reddit.com/apps/cairndaily after devvit upload>>`
- Demo subreddit: `<<OPDE: public test subreddit URL>>`
- Demo post: `<<OPDE: public post running Cairn>>`

## Video demo link (optional, under 1 minute)

`<<OPDE: public YouTube / Vimeo URL if you record one>>`

Suggested shots: splash with today’s silhouette, two or three placements including one topple, a solve and result card, the comment text, the workshop.

## Submission checklist

- [ ] App listing URL (private uploaded app, **not** published)
- [ ] Public test subreddit
- [ ] Public demo post running the game
- [ ] README in the repo root (this project already has one)
- [ ] Optional video under 1 minute
- [ ] Optional public repo URL: https://github.com/yayguru/cairndaily
- [ ] Optional developer satisfaction survey (Feedback Awards)

## Eligibility notes

- Original game, not a port (do not tick Best Ported Daily Game).
- Built with Devvit Web and Interactive Posts.
- Country: Spain. Personal declaration and any KYC are OPDE’s to confirm.
