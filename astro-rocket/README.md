<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/2b864b8f-12eb-48b2-88fc-b2a4c41fd8f8

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Docker

Build and run the production container (Express server + built SPA):

```bash
docker build -t astro-rocket .
docker run --rm -p 3000:3000 \
  -v astro-rocket-data:/app/data \
  astro-rocket
```

The app is available at http://localhost:3000. The named volume keeps
`leaderboard_data.json` across container restarts (`DATA_DIR=/app/data`).
`PORT` can be overridden with `-e PORT=8080 -p 8080:8080`.

## CI

`.github/workflows/ci.yml` runs on every push/PR:

1. `npm ci`, type check (`npm run lint`) and production build.
2. Docker image build. On pushes to `main` the image is pushed to
   GitHub Container Registry as `ghcr.io/<owner>/<repo>:latest` and a
   short-SHA tag.

## Static hosting (Netlify / Vercel)

The frontend is a plain Vite SPA, so it can be deployed statically with
the `netlify.toml` / `vercel.json` files at the repository root.

Heads-up: static hosting only serves the UI. The daily leaderboard API
and multiplayer WebSockets require the Node server, so those features
only work when running the Docker container (or `npm run dev`). The
single-player game works fine as a static site.
