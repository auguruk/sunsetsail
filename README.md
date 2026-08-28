# Sunset Sail

A webapp to record sailing competition results and corrected times based on
a fleet of boats and their handicaps. Simple to use — designed for friendly
competitions for holiday resorts.

I wrote this when on holiday at Mark Warner in Palairos to help the waterfront staff to track and record sunset sailing races.

The application enables you to:
- have multiple users — each user has their own data which is not shared with any other user
- define a fleet of boats and their handicaps
- define a competition where you can choose the number of discards and select if you want a DNF/DNS to score zero or the maximum
- define competitors by a name (e.g. Mike) and a room number
- define a race which belongs to a competition and contains competitors
- for each race, the competitor is linked to one of the boats in the fleet and their time is input
- the system corrects their time according to the handicap of the boat and creates a scoreboard of the results over multiple races

Please log any Issues and Enhancements. You're welcome to use this and I hope people do. It has been packaged as a docker image to make for easy deployment. A sample `.env` and `docker-compose.yaml` is provided to get you started.

## How it scores

- **Corrected time** = `time ÷ (handicap ÷ 1000)`
- **Race points**: 1 = fastest corrected time, increasing from there; ties
  share the same (lower) point value (standard competition ranking, e.g.
  1, 1, 3). A competitor who does not finish or does not race gets the
  maximum points for that race (the number of competitors in it).
- **Overall standings**: sum of a competitor's points across every race in
  the competition, ranked lowest total first (same tie-handling rule).

Each user account has its own private boats, competitions, and results.

## Tech stack

- **Server**: Node.js + Express + TypeScript, SQLite (`better-sqlite3`),
  JWT auth in an httpOnly cookie.
- **Client**: React + Vite + TypeScript + Tailwind CSS.
- In production the server also serves the built client, so the whole app
  ships as a single process on a single port.

## Local development

Requires Node.js 20+.

```bash
npm install
npm run dev
```

This starts the Express API on `:4000` and the Vite dev server on `:5173`
(which proxies `/api` requests to the Express server). Open
`http://localhost:5173`.

Run the scoring logic's unit tests with:

```bash
npm test
```

## Production build (without Docker)

```bash
npm run build   # builds the client, then the server
npm start       # serves the API and the built client on :4000
```

By default this writes its SQLite database to `server/data/sunsetsail.db`.
Set `JWT_SECRET` (a long random string) and `PORT` via environment
variables in production.

## Deploying with Docker

The published image is [`majjudd/sunsetsail`](https://hub.docker.com/r/majjudd/sunsetsail)
on Docker Hub — a single small image that serves both the API and the
built frontend on port 4000, with the SQLite database stored in a mounted
volume so it survives container restarts and image updates.

### Quick start with docker-compose

`docker-compose.yml` pulls the published image, so a deployment server
only needs that one file — it doesn't need the rest of this repo.

```bash
cp .env.example .env
# put a long random string in .env, e.g.:
echo "JWT_SECRET=$(openssl rand -hex 32)" > .env

docker compose up -d
```

To pick up a newer push of the image later: `docker compose pull && docker compose up -d`.

The app is then available at `http://<your-server>:4000`. Data persists in
the `sunsetsail-data` named volume.

### Plain `docker build` / `docker run`

```bash
docker build -t sunsetsail .
docker run -d \
  --name sunsetsail \
  -p 4000:4000 \
  -e JWT_SECRET="$(openssl rand -hex 32)" \
  -v sunsetsail-data:/app/data \
  --restart unless-stopped \
  sunsetsail
```

### Moving to another server

Since all state lives in the `sunsetsail-data` volume (a single SQLite
file), you can move the app by copying that volume, e.g.:

```bash
docker run --rm -v sunsetsail-data:/from -v /tmp/sunsetsail-backup:/to alpine \
  cp /from/sunsetsail.db /to/sunsetsail.db
```

then restoring it into the volume on the new host the same way in reverse.

**Note**: this app does not terminate HTTPS itself. By default the login
cookie is sent over plain HTTP so a fresh deploy works immediately. If you
put it behind a reverse proxy (e.g. Caddy, nginx, or Traefik) that
terminates TLS — recommended for anything reachable over the public
internet — set `COOKIE_SECURE=true` so the cookie is only ever sent over
HTTPS.

## License

GPLv3 — see [LICENSE](LICENSE).
