# Design history

This project started as a single-file prototype (`backend.py`, one global
in-memory session, no auth, no rooms). The table below tracks what changed
when it was rebuilt as the modular `app/` service in this repo.

| Area | Before | After |
|------|--------|-------|
| Architecture | 1 file, module-level globals | Modular `app/{api,services,models}` |
| Rooms | None — one global session | Multi-room with codes, per-room state |
| Auth | None | Owner token, constant-time compare, rotation on transfer |
| Owner failover | – | Auto-promote oldest connected device on owner disconnect |
| Kick device | – | Owner DELETE endpoint, close-code 4403, immediate UI removal |
| Path traversal | Vulnerable (`FileResponse(./media/{filename})`) | `safe_filename()` + 404/400 |
| ffmpeg | Sequential, blocking thread | Parallel `asyncio.subprocess` |
| Cache invalidation | `clear_cache()` on every play | Content-hashed, reuse-by-default |
| Cache management UI | – | Storage card + clear-cache endpoint |
| Format tags | – | Atmos / Lossless / Surround detection (mediainfo + ffprobe) |
| Pause/resume | Drift accumulating bug | Track-time offset preserved |
| Sync mechanism | – | Pause + Play (silent server-side reschedule) |
| iOS rejoin autoplay | Always-failing autoplay | Audio toggle banner — one tap re-arms |
| Disconnects | Pause-all cascade | Local cleanup only; room continues |
| Reconnect | Manual reload | Same `device_id` re-attaches, no ghost devices |
| QR invite | – | Owner displays QR; member scans with native camera or in-app |
| Frontend | One mega-`init()` | Component functions + reactive `render()` |
| Stream URLs | Hard-coded IP | `location.origin` |
| Status codes | 200 OK with `{error: …}` | Proper HTTP semantics |
| Deployment | Broken `.bat` path | Docker + scripts + env-driven config |
