You are working on Cairn, a Devvit Web daily puzzle for Reddit’s Game of the Day hackathon.

## Tech stack

- Frontend: React 19, Tailwind CSS 4, Vite
- Backend: Node 24 serverless (Devvit), Hono
- Shared game logic in `src/shared` (generator, stability, solver, scoring)
- Storage: Devvit Redis, via `RedisLike` so tests and the local preview can use `MemoryRedis`

## Layout

- `src/client/splash.tsx` — in-feed splash (`splash.html`)
- `src/client/game.tsx` — expanded game (`game.html`)
- `src/client/views` and `src/client/components` — UI, kept structured for a later design pass
- `src/server` — API, menu, install trigger, daily scheduler
- `src/preview` — offline harness (`npm run preview:local`)

## Rules

- Use Devvit Web only. Do not add Blocks or `@devvit/public-api`.
- Use `navigateTo` and `requestExpandedMode` from `@devvit/web/client`.
- Do not publish the app (`devvit publish` / `npm run launch`) for this hackathon.
- Do not invent a Reddit account or run `devvit login` interactively unless the user is present.
- Keep CSS variables and component boundaries intact so a designer can polish later.
- Prefer type aliases, named exports, and no type casts unless a Devvit typings gap requires one.

Docs: https://developers.reddit.com/docs/llms.txt
