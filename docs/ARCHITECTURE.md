# Architecture

## Folder layout

```
app/
  main.py              FastAPI factory + lifespan + static mount
  config.py            Pydantic settings (env-driven)
  logging_setup.py
  models/
    room.py            Room, Device, PlaybackState dataclasses
  services/
    room_manager.py    Room registry + persistence + GC + owner-token rotation
    ws_manager.py      Room-scoped WebSocket fan-out + force-close
    media_service.py   ffmpeg/ffprobe, content-hashed cache, format detection,
                       cache stats / clear
    playback_service.py  Sync state machine (play/pause/resume/seek/stop)
  api/
    deps.py            require_owner dependency
    time.py            /api/time
    rooms.py           /api/rooms + DELETE /devices/{id} (kick)
    media.py           /api/media (list/upload/delete/download/stream/cache)
    playback.py        /api/playback (play/pause/resume/stop/seek/restart)
    ws.py              /ws endpoint
web/
  index.html, app.js, styles.css   SPA (Tailwind CDN + vanilla JS + qrcode)
  logo/                Bundled SVGs (Atmos / lossless marks)
media/                 source files (uploaded)
cache/                 per-channel WAVs (content-hashed)
data/                  rooms.json
scripts/
  start.sh / start.bat / dev.sh
Dockerfile, docker-compose.yml, requirements.txt, .env.example
```

---

## Synchronization model

1. **Clock sync** — at join the client runs a 7-probe Cristian-style handshake
   against `/api/time`, keeps the lowest-RTT half, and takes the median offset.
   Continuous EWMA refinement via the 3 s `ping/pong` heartbeat.
2. **Scheduled start** — the server picks
   `start_at = now + base_start_delay + N · per_device_delay`
   (default **3.5 s + 0.25 s/device**) and broadcasts it. Every device converts
   to local `performance.now()` and uses a coarse `setTimeout` → fine
   `requestAnimationFrame` waiter.
3. **Fresh-load on every play** — `streamUrl` appends a `_t` cache-buster, so
   each `play` event triggers `loadTrack(): pause → src → load → wait for
   canplay → seek → schedule`. This is what prevents the "owner starts
   instantly from cache, others wait" desync.
4. **Resync = Pause → Play.** There is **no separate Sync button** by design.
   `resume()` on the server already recomputes `start_at` from scratch, so a
   pause/resume cycle realigns every device silently during the buffer window.
5. **Owner inheritance** — when an owner's last socket closes, the oldest
   still-connected device is promoted. The owner_token is rotated and pushed
   to the new owner via WS. The old owner, if they ever reconnect, joins as a
   member (their cached token is now invalid).
6. **Reconnect** — clients carry the same persisted `device_id` so the server
   re-attaches them to the existing Device row. State is auto-resynced via
   `resync_device()`. Exponential backoff on disconnects; never reconnects on
   close-code 4000 (replaced) or 4403 (kicked).

### Audio toggle (iOS rejoin fix)

`state.audioEnabled` starts **`false`** on every page load. It's flipped
**`true`** automatically when the user taps **Create** or **Join** (those are
gestures — iOS allows the unlock). On a refresh / rejoin there's no gesture,
so it stays `false` and `handlePlay` does everything *except* call
`player.play()` — the file still loads in the background.

The UI:
- **Audio on**: a thin emerald pill: *"Audio enabled · tap to mute"*.
- **Audio off**: a large amber banner with a pulsing glow that begs to be
  tapped. The tap *is* the gesture that unlocks audio, and the handler
  re-runs `handlePlay` to catch up to the live position.

Belt-and-suspenders: if `player.play()` is ever rejected by Safari (e.g., on
a backgrounded tab), `.catch()` flips the toggle off so the banner reappears.

---

## Format detection

Library entries are tagged on first scan:

| Tag        | Detection                                                          | Badge |
|------------|--------------------------------------------------------------------|-------|
| `atmos`    | `mediainfo` reports JOC / "Dolby Atmos" on the audio track         | Dolby DD glyph, violet glow |
| `lossless` | Codec ∈ FLAC / ALAC / TrueHD / WAV-PCM / WavPack / APE / TAK       | Lossless wordmark, cyan→emerald gradient with glow |
| `surround` | ≥ 6 audio channels (not Atmos)                                     | quiet cyan pill |
| `stereo`   | 2 channels                                                         | (no badge)    |
| `mono`     | 1 channel                                                          | (no badge)    |

Results memoized by `(filename, mtime_ns, size)` so refresh is instant after
first scan; cache invalidated automatically on delete.

---

## Cache management

Per-channel WAVs are content-hashed by `(filename, mtime_ns, size)` and reused
across plays, so the same source is never re-encoded twice.

The owner sees a **Storage** card with current cache size and a **Clear cache
streams** button. It calls `POST /api/media/cache/clear` which deletes
everything in `cache/` **except files belonging to a track currently playing
in this room** (so a clear mid-playback doesn't break the stream). Files
regenerate automatically on the next play.

```
curl -X POST http://host:9482/api/media/cache/clear \
  -H "X-Room: ABC123" -H "X-Owner-Token: <token>"
# → {"removed": 28, "freed_bytes": 257698304}
```
