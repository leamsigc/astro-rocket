# 🚀 Astro Rocket

A pixel-art space shooter. Pilot your rocket with A/D controls, complete missions, upgrade your ship, and climb the daily leaderboard.

The game is a React single-page app served by a small Express server that also provides the daily leaderboard API and WebSocket-based multiplayer.

## Features

- Arcade space combat with missions, bosses, and a story mode
- Ship, astronaut and equipment customization with an in-game store
- Daily global leaderboard (persisted to JSON on the server)
- Two-player multiplayer lobby over WebSockets
- Touch controls for mobile
- Runs as a static site or as a full server (Docker)

## Tech stack

| Layer | Technology |
| --- | --- |
| UI | React 19, TypeScript |
| Build | Vite 6, esbuild, Tailwind CSS (compiled at build time) |
| Server | Express 5, `ws` (WebSockets) |
| Runtime | Node.js 22 |
| Container | Docker (multi-stage, Alpine, non-root) |
| CI | GitHub Actions |

## Project structure

```
.
├── .github/workflows/ci.yml   # lint, audit, build, Docker image
├── astro-rocket/             # the application
│   ├── components/           # React views (menu, game, store, multiplayer...)
│   ├── utils/                # audio and model helpers
│   ├── public/               # static assets (sprites, videos, audio)
│   ├── server.ts             # Express + WebSocket server
│   ├── App.tsx               # game state and screen routing
│   └── Dockerfile            # production container
├── netlify.toml              # static deploy (frontend only)
└── vercel.json               # static deploy (frontend only)
```

## Getting started

**Prerequisites:** Node.js 22+ and npm.

```bash
cd astro-rocket
npm ci
npm run dev        # http://localhost:3000
```

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server (Vite middleware + API + WebSockets) |
| `npm run build` | Build the SPA and bundle the server into `dist/` |
| `npm start` | Run the production server from `dist/` |
| `npm run lint` | Type check with `tsc --noEmit` |
| `npm run preview` | Preview the built SPA |

### Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP/WebSocket port |
| `DATA_DIR` | working directory | Where `leaderboard_data.json` is stored |
| `TRUST_PROXY` | `false` | Set to `true` only when running behind a reverse proxy (needed for correct rate limiting) |
| `NODE_ENV` | - | Set to `production` to serve the built app |

## Docker

The image builds the app and serves it with a production-only dependency set.

```bash
cd astro-rocket
docker build -t astro-rocket .
docker run --rm -p 3000:3000 \
  -v astro-rocket-data:/app/data \
  astro-rocket
```

Open http://localhost:3000. The `astro-rocket-data` volume keeps the leaderboard across restarts. The container runs as the non-root `node` user and exposes a healthcheck on `/api/leaderboard/history`.

## CI

`.github/workflows/ci.yml` runs on every push and pull request:

1. `npm ci`
2. `npm audit --omit=dev --audit-level=high`
3. Type check (`npm run lint`)
4. Production build (`npm run build`)
5. Docker image build - pushed to GitHub Container Registry (`ghcr.io/<owner>/<repo>:latest` + short SHA) on pushes to `main`

## Deployment

**Full experience (leaderboard + multiplayer):** deploy the Docker image to any host that supports WebSockets (Fly.io, Railway, Render, a VPS...).

**Static hosting (Netlify / Vercel):** the frontend is a plain Vite SPA and deploys statically via the included `netlify.toml` / `vercel.json`. Note that the leaderboard API and multiplayer WebSockets need the Node server, so those features are unavailable on static hosts - the single-player game works fine.

## Security notes

Implemented:

- Strict Content-Security-Policy and standard security headers (Helmet)
- Rate limiting on all API routes (tighter on score submission)
- Server-side input validation, sanitization and clamping on every API and WebSocket field
- Request body size limits and WebSocket frame size limits (`maxPayload`)
- WebSocket flood protection, room caps, socket error handling, and bounded leaderboard history
- Atomic leaderboard file writes and pruning of old data
- No secrets in the client bundle; production container runs as non-root

Known limitations (by design of a client-side game):

- Scores and multiplayer state come from the client, so a determined cheater can forge them. A trusted leaderboard would need server-authoritative gameplay.
- The leaderboard is stored in a JSON file, so the server is meant to run as a single instance.

## License

No license has been declared yet. All rights reserved by the author.
