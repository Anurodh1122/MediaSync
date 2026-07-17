# API Reference

Default base URL: `http://<host>:9482`. All bodies / responses are JSON.

## REST

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET    | `/healthz`                              | –     | Liveness |
| GET    | `/api/time`                             | –     | Server epoch (NTP-style clock probe) |
| POST   | `/api/rooms`                            | –     | `{name}` → `{code, owner_token, name}` |
| GET    | `/api/rooms/{code}`                     | –     | Public room view + library |
| DELETE | `/api/rooms/{code}/devices/{device_id}` | owner | Kick a device (close-code 4403) |
| GET    | `/api/media`                            | –     | Library list with format tag, codec, channels |
| GET    | `/api/media/cache/stats`                | –     | `{files, size_bytes}` |
| POST   | `/api/media/cache/clear`                | owner | Wipe cache (preserves currently-playing track) |
| POST   | `/api/media/upload`                     | owner | multipart upload |
| DELETE | `/api/media/{filename}`                 | owner | Delete source + invalidate cache |
| GET    | `/api/media/download/{filename}`        | –     | Original source file |
| GET    | `/api/media/stream/{f}?channel=N`       | –     | Per-channel WAV from cache |
| POST   | `/api/playback/play`                    | owner | `{filename, offset}` |
| POST   | `/api/playback/pause`                   | owner | – |
| POST   | `/api/playback/resume`                  | owner | – (the **resync mechanism** — see [Architecture](ARCHITECTURE.md)) |
| POST   | `/api/playback/stop`                    | owner | – |
| POST   | `/api/playback/seek`                    | owner | `{offset}` |
| POST   | `/api/playback/restart`                 | owner | seek to 0 |

Owner-only routes require two headers:

```
X-Room: <ROOM CODE>
X-Owner-Token: <token from /api/rooms response>
```

Tokens are compared with `secrets.compare_digest`. They rotate automatically
when ownership transfers.

---

## WebSocket protocol

`GET ws://host/ws?room=<CODE>&device_id=<id>&owner_token=<token?>&name=<label>`

The client generates `device_id` once and persists it (so reconnects re-attach
to the same Device row instead of spawning ghosts).

### Client → server

| `type`            | Fields                                |
|-------------------|---------------------------------------|
| `ping`            | `{ t: <client epoch> }`               |
| `assign_channel`  | `{ channel: 0..6 }`                   |
| `player_state`    | `{ current_time, playing, drift }`    |
| `rename`          | `{ name }`                            |

### Server → client

| `type`              | Fields                                                                  |
|---------------------|---------------------------------------------------------------------------|
| `welcome`           | `{ device_id, role, channel, room, server_time }`                       |
| `room_update`       | `{ room: { code, name, devices[], playback, … } }`                      |
| `play`              | `{ filename, channel, start_at, offset, duration, paused, server_time }`|
| `pause`             | `{ at }`                                                                |
| `stop`              | `{}`                                                                    |
| `ownership_granted` | `{ owner_token }` — sent to the new owner on inheritance                |
| `kicked`            | `{ reason }` — followed by close code 4403                              |
| `pong`              | `{ t_client, t_server }`                                                |
| `error`             | `{ message }`                                                           |

### Close codes

| Code | Meaning                            | Client action |
|------|------------------------------------|---------------|
| 4404 | Room not found                     | Leave room    |
| 4403 | Kicked by owner                    | Leave room    |
| 4000 | Replaced by newer connection       | Stay quiet (don't auto-reconnect) |

---

## QR codes

The owner's **Invite** card shows a QR encoding `https://<host>:9482/?join=CODE`.
Anyone on the network can either:

- Scan with their phone's native camera app — the URL opens the app with the
  code pre-filled.
- Tap **Scan QR** on the landing page to scan in-app (uses
  `BarcodeDetector`; falls back to a hint message on unsupported browsers).
- Tap **Copy link** and share over a messenger.
