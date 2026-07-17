"""Playback state machine: schedules synchronized START/PAUSE/RESUME/STOP."""
from __future__ import annotations

import logging
import time

from ..config import settings
from ..models.room import PlaybackState, Room
from . import media_service
from .ws_manager import ws_manager

logger = logging.getLogger(__name__)


def _start_delay(room: Room) -> float:
    """Heuristic head-room to give every device time to buffer."""
    n = max(1, ws_manager.count(room.code))
    return settings.base_start_delay + n * settings.per_device_delay


async def _play_payload(room: Room, device_id: str, channel: int, *, paused: bool = False) -> dict:
    p = room.playback
    return {
        "type": "play",
        "filename": p.filename,
        "channel": channel,
        "start_at": p.start_at,
        "offset": p.offset,
        "duration": p.duration,
        "paused": paused or p.paused,
        "server_time": time.time(),
    }


async def _broadcast_play(room: Room) -> None:
    p = room.playback
    for dev_id, dev in list(room.devices.items()):
        msg = await _play_payload(room, dev_id, dev.channel)
        await ws_manager.send(room.code, dev_id, msg)


async def start_playback(room: Room, filename: str, offset: float = 0.0) -> PlaybackState:
    info = await media_service.prepare_channels(filename)
    start_at = time.time() + _start_delay(room)
    room.playback = PlaybackState(
        filename=filename,
        start_at=start_at,
        offset=max(0.0, offset),
        paused=False,
        paused_at=max(0.0, offset),
        duration=info.get("duration", 0.0),
    )
    room.touch()
    await _broadcast_play(room)
    await notify_room_update(room)
    logger.info("room %s play %s @%.2f", room.code, filename, start_at)
    return room.playback


async def pause(room: Room) -> None:
    p = room.playback
    if not p.filename or p.paused:
        return
    now = time.time()
    elapsed = max(0.0, now - (p.start_at or now)) + p.offset
    if p.duration:
        elapsed = min(elapsed, p.duration)
    p.paused = True
    p.paused_at = elapsed
    room.touch()
    await ws_manager.broadcast(room.code, {"type": "pause", "at": elapsed})
    await notify_room_update(room)


async def resume(room: Room) -> None:
    p = room.playback
    if not p.filename or not p.paused:
        return
    p.start_at = time.time() + _start_delay(room)
    p.offset = p.paused_at
    p.paused = False
    room.touch()
    await _broadcast_play(room)
    await notify_room_update(room)


async def stop(room: Room) -> None:
    room.playback = PlaybackState()
    room.touch()
    await ws_manager.broadcast(room.code, {"type": "stop"})
    await notify_room_update(room)


async def seek(room: Room, offset: float) -> None:
    p = room.playback
    if not p.filename:
        return
    p.offset = max(0.0, offset)
    p.paused_at = p.offset
    p.start_at = time.time() + _start_delay(room)
    p.paused = False
    room.touch()
    await _broadcast_play(room)
    await notify_room_update(room)


async def resync_device(room: Room, device_id: str) -> None:
    """Bring a (re)connecting device in line with the current state."""
    p = room.playback
    if not p.filename:
        return
    dev = room.devices.get(device_id)
    if not dev:
        return
    if p.paused:
        msg = {
            "type": "play",
            "filename": p.filename,
            "channel": dev.channel,
            "start_at": None,
            "offset": p.paused_at,
            "duration": p.duration,
            "paused": True,
            "server_time": time.time(),
        }
    else:
        now = time.time()
        elapsed = max(0.0, now - (p.start_at or now)) + p.offset
        catchup = 1.5
        msg = {
            "type": "play",
            "filename": p.filename,
            "channel": dev.channel,
            "start_at": now + catchup,
            "offset": elapsed + catchup,
            "duration": p.duration,
            "paused": False,
            "server_time": now,
        }
    await ws_manager.send(room.code, device_id, msg)


async def notify_room_update(room: Room) -> None:
    await ws_manager.broadcast(room.code, {
        "type": "room_update",
        "room": room.to_public(),
    })


async def hard_resync(room: Room) -> None:
    """Force every device back into lockstep.

    Computes the live playback position right now, picks a future ``start_at``
    with extra head-room, and broadcasts a fresh ``play`` frame. Each client
    re-probes the clock, seeks, and reschedules. This replaces the old in-place
    drift snap (which caused audible jumps).
    """
    p = room.playback
    if not p.filename:
        return
    if p.paused:
        # Nothing playing — just rebroadcast paused state so any stragglers
        # converge to the right currentTime.
        await _broadcast_play(room)
        return
    now = time.time()
    elapsed = max(0.0, now - (p.start_at or now)) + p.offset
    if p.duration:
        elapsed = min(elapsed, max(0.0, p.duration - 0.5))
    delay = _start_delay(room) + settings.resync_extra_delay
    p.start_at = now + delay
    # The audio file will be at `elapsed + delay` by the time start_at hits,
    # so that's the seek target — keeps the song flowing without rewinding.
    p.offset = elapsed + delay
    p.paused_at = p.offset
    room.touch()
    await _broadcast_play(room)
    await notify_room_update(room)
