# Astro Rocket - app

The Astro Rocket game: a React + Vite SPA served by an Express server that also
provides the daily leaderboard API and multiplayer WebSockets.

See the [root README](../README.md) for the full project documentation,
deployment and security notes.

## Run locally

**Prerequisites:** Node.js 22+

```bash
npm ci
npm run dev     # http://localhost:3000
```

## Build

```bash
npm run build   # SPA -> dist/, server -> dist/server.cjs
npm start       # production server on PORT (default 3000)
```

## Docker

```bash
docker build -t astro-rocket .
docker run --rm -p 3000:3000 -v astro-rocket-data:/app/data astro-rocket
```
