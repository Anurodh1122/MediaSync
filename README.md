# Media Sync

Distributed surround-sound playback over LAN. One source file is split into
per-channel mono streams (FL / FR / FC / BL / BR / SL / SR) and multiple
phones, tablets and laptops play their assigned channel in clock-synchronized
lockstep — turning N devices into a distributed speaker array.

```mermaid
flowchart LR
    Client(["📱 Browser / iOS Safari"])

    subgraph Server["FastAPI service"]
        API["REST + WebSocket API"]
        SVC["Services
        rooms · playback · media"]
        API --> SVC
    end

    FFMPEG["ffmpeg / ffprobe"]
    Cache[("cache/
    per-channel audio")]
    Data[("data/
    rooms.json")]

    SVC -->|encode| FFMPEG --> Cache
    SVC -->|persist| Data

    Client == "play · pause · seek" ==> API
    Cache == "channel stream" ==> Client

    classDef client fill:#0891b2,stroke:#22d3ee,color:#fff
    classDef store fill:#0f172a,stroke:#34d399,color:#e2e8f0
    class Client client
    class Cache,Data store
```

---

## Quick start

### Local dev (Windows)

```powershell
scripts\start.bat
# → http://<your-lan-ip>:9482
```

### Local dev (POSIX)

```bash
./scripts/start.sh
# → http://<your-lan-ip>:9482
```

The default port is **9482** (env var: `MEDIA_SYNC_PORT`). The scripts will
create `.venv` on first run and install dependencies from `requirements.txt`.

System dependencies: **`ffmpeg`**, **`ffprobe`** (required), **`mediainfo`**
(optional — improves Atmos detection accuracy).

### Docker

```bash
cp .env.example .env
docker compose up -d --build
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the full Docker workflow,
volumes, configuration reference, security notes, and a production checklist.

Once it's up, point every device's browser at `http://<host-lan-ip>:9482`.
**On the iPhone use the host's LAN IP — not `localhost`.**

---

## How it works

- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — folder layout, the
  clock-sync / scheduled-start / resync model, the iOS autoplay-unlock
  banner, format detection (Atmos / Lossless / Surround), and cache
  management.
- **[docs/API.md](docs/API.md)** — full REST endpoint table, WebSocket
  message protocol, close codes, and how QR invites work.
- **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** — Docker, environment
  variables, security notes, production checklist.
- **[docs/HISTORY.md](docs/HISTORY.md)** — what changed vs. the original
  single-file prototype, and why.

---

## Screenshots

**1. Start a room.** Create or join from the landing screen.

<p align="center">
<img src="docs/assets/landing.png" width="320" alt="Landing screen">
</p>

**2. Invite the other devices.** The owner shares a QR code — anyone on the
LAN scans it to join.

<p align="center">
<img src="docs/assets/qr-invite.png" width="320" alt="QR invite modal">
</p>

**3. Run the room.** The owner's dashboard — Now Playing, Controls, connected
Devices, the media Library, and Storage — all in one view.

<p align="center">
<img src="docs/assets/room-owner.png" width="800" alt="Owner room view">
</p>

**4. Watch it stay in lockstep.** Two devices playing the same track, each on
its own assigned channel — switching channels and clearing the stream cache
mid-session without breaking sync.

<p align="center">
<img src="docs/assets/playback.gif" width="800" alt="Two devices playing in sync, switching channels, clearing cache">
</p>

**5. Under the hood.** Server-side logs as devices join a room and their
per-channel streams get served.

<p align="center">
<img src="docs/assets/backend.gif" width="800" alt="Server logs: devices joining and streaming">
</p>

