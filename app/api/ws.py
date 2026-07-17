import json
import logging
import secrets
import time

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from ..models.room import Device
from ..services import playback_service
from ..services.room_manager import room_manager
from ..services.ws_manager import ws_manager

router = APIRouter()
logger = logging.getLogger(__name__)


@router.websocket("/ws")
async def ws_endpoint(
    websocket: WebSocket,
    room: str = Query(...),
    device_id: str = Query(default=""),
    owner_token: str = Query(default=""),
    name: str = Query(default="Device"),
):
    r = room_manager.get(room)
    if not r:
        await websocket.close(code=4404, reason="room not found")
        return

    is_owner = bool(owner_token) and secrets.compare_digest(r.owner_token, owner_token)
    if not device_id or device_id.lower() == "null":
        device_id = secrets.token_urlsafe(8)

    await websocket.accept()

    dev = r.devices.get(device_id)
    state_changed = False
    if dev:
        if not dev.connected:
            state_changed = True
        dev.connected = True
        dev.last_seen = time.time()
        if is_owner and dev.role != "owner":
            dev.role = "owner"
            state_changed = True
        if name and name != "Device" and dev.name != name[:64]:
            dev.name = name[:64]
            state_changed = True
    else:
        dev = Device(
            device_id=device_id,
            name=(name or "Device")[:64],
            role="owner" if is_owner else "member",
            connected=True,
        )
        r.devices[device_id] = dev
        state_changed = True

    if is_owner:
        r.owner_device_id = device_id
    r.touch()

    await ws_manager.add(r.code, device_id, websocket)

    await websocket.send_text(json.dumps({
        "type": "welcome",
        "device_id": device_id,
        "role": dev.role,
        "channel": dev.channel,
        "room": r.to_public(),
        "server_time": time.time(),
    }))

    # Only broadcast a room update when something visible changed. This stops
    # the rapid-fire re-render storm from iOS Safari reconnect races.
    if state_changed:
        await playback_service.notify_room_update(r)
    await playback_service.resync_device(r, device_id)

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except (ValueError, TypeError):
                continue
            await _handle_client_message(r, dev, websocket, msg)
    except WebSocketDisconnect:
        pass
    except Exception:
        logger.exception("ws handler failure")
    finally:
        await ws_manager.remove(r.code, device_id, websocket)
        # Only mark the device offline if NO newer socket exists for the same
        # device_id (i.e. this isn't a "replaced" close from a reconnect race).
        if device_id not in ws_manager.device_ids(r.code):
            if dev.connected:
                dev.connected = False
                dev.last_seen = time.time()
                r.touch()

                # Owner inheritance: if the leaving device was the owner,
                # promote the oldest still-connected device (insertion order)
                # and rotate the owner_token so the old owner can't sneak back.
                promoted = None
                if dev.role == "owner":
                    dev.role = "member"
                    r.owner_device_id = None
                    for d in r.devices.values():
                        if d.device_id != dev.device_id and d.connected:
                            d.role = "owner"
                            r.owner_device_id = d.device_id
                            promoted = d
                            break

                if promoted:
                    new_token = await room_manager.rotate_owner_token(r)
                    await ws_manager.send(r.code, promoted.device_id, {
                        "type": "ownership_granted",
                        "owner_token": new_token,
                    })
                    logger.info("room %s ownership: %s → %s",
                                r.code, dev.device_id, promoted.device_id)

                await playback_service.notify_room_update(r)


async def _handle_client_message(room, dev, ws, msg: dict) -> None:
    t = msg.get("type")
    if t == "ping":
        await ws.send_text(json.dumps({
            "type": "pong",
            "t_client": msg.get("t"),
            "t_server": time.time(),
        }))
        return
    if t == "assign_channel":
        try:
            ch = int(msg.get("channel", 0))
        except (TypeError, ValueError):
            return
        if 0 <= ch <= 6 and ch != dev.channel:
            dev.channel = ch
            await playback_service.notify_room_update(room)
            # If actively playing, push a fresh play frame to retarget stream URL.
            if room.playback.filename and not room.playback.paused:
                await playback_service.resync_device(room, dev.device_id)
        return
    if t == "player_state":
        try:
            dev.drift = float(msg.get("drift", 0.0))
        except (TypeError, ValueError):
            dev.drift = 0.0
        dev.last_seen = time.time()
        return
    if t == "rename":
        new = str(msg.get("name", ""))[:64].strip()
        if new and new != dev.name:
            dev.name = new
            await playback_service.notify_room_update(room)
        return
