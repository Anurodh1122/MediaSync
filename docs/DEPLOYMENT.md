# Deployment

## Docker

```bash
# 1. Build the image
docker build -t media-sync:latest .

# 2. Run it (single command)
docker run -d \
  --name media-sync \
  -p 9482:9482 \
  -v "$(pwd)/media:/app/media" \
  -v "$(pwd)/cache:/app/cache" \
  -v "$(pwd)/data:/app/data" \
  --restart unless-stopped \
  media-sync:latest

# OR: with docker compose (recommended)
cp .env.example .env
docker compose up -d --build

# Logs / status
docker logs -f media-sync
docker compose logs -f
```

Once it's up, point every device's browser at `http://<host-lan-ip>:9482`.
**On the iPhone use the host's LAN IP — not `localhost`.**

The image is `python:3.12-slim` plus `ffmpeg` + `mediainfo` (~250 MB).
Persistent volumes:

| Volume    | Purpose                                        |
|-----------|------------------------------------------------|
| `/app/media` | Source files (uploads land here)              |
| `/app/cache` | Generated per-channel WAVs (regeneratable)    |
| `/app/data`  | `rooms.json` snapshot                         |

---

## Configuration (`.env` / `.env.example`)

| Variable | Default | Notes |
|---|---|---|
| `MEDIA_SYNC_HOST` | `0.0.0.0` | |
| `MEDIA_SYNC_PORT` | `9482`   | |
| `MEDIA_SYNC_LOG_LEVEL` | `INFO` | |
| `MEDIA_SYNC_MEDIA_DIR` | `./media` | Source library |
| `MEDIA_SYNC_CACHE_DIR` | `./cache` | Generated WAVs |
| `MEDIA_SYNC_DATA_DIR`  | `./data`  | rooms.json |
| `MEDIA_SYNC_WEB_DIR`   | `./web`   | Frontend bundle |
| `MEDIA_SYNC_MAX_UPLOAD_MB` | `1024` | |
| `MEDIA_SYNC_BASE_START_DELAY` | `3.5` | sec — head-room for buffer + scheduling |
| `MEDIA_SYNC_PER_DEVICE_DELAY` | `0.25` | sec — extra delay per joined device |
| `MEDIA_SYNC_RESYNC_EXTRA_DELAY` | `1.0` | sec — currently unused (legacy) |
| `MEDIA_SYNC_ROOM_TTL_HOURS` | `72` | GC for empty rooms |
| `MEDIA_SYNC_CORS_ORIGINS` | `["*"]` | Lock down in prod |

---

## Security notes

- **Path traversal blocked.** `safe_filename()` rejects anything that isn't
  a plain basename. Applied to every filename-taking route.
- **Owner authentication** via 32-byte URL-safe random tokens, compared with
  `secrets.compare_digest`. Tokens rotate on ownership transfer.
- **Upload validation**: extension allowlist + per-file size cap.
- **CORS**: `MEDIA_SYNC_CORS_ORIGINS` — default `*` for LAN dev convenience.
  In production, set to your origin only.
- For internet-facing deploys, terminate TLS at a reverse proxy (Caddy /
  Nginx / Traefik) and run uvicorn with `--proxy-headers --forwarded-allow-ips *`.

---

## Production checklist

- [ ] Reverse proxy with TLS (Caddy/Nginx). Both `/ws` and `/api/*` over HTTPS.
- [ ] Set `MEDIA_SYNC_CORS_ORIGINS` to your public origin.
- [ ] Bind-mount `media/`, `cache/`, `data/` to durable volumes.
- [ ] `cache/` can be ephemeral but cold starts re-encode on first play.
- [ ] Single uvicorn worker (in-process state). To scale: extract state to
      Redis and broadcast via pub/sub.
- [ ] Replace the Tailwind CDN with a pre-built `web/styles.tw.css` for fast
      first paint on mobile.
- [ ] Monitor `/healthz`.
