from __future__ import annotations

import asyncio
import json
import logging
import secrets
import string
import time
from typing import Optional

from ..config import settings
from ..models.room import Room

logger = logging.getLogger(__name__)
_ROOM_CODE_ALPHABET = string.ascii_uppercase + string.digits


class RoomManager:
    """In-memory room registry with on-disk persistence of durable fields."""

    def __init__(self) -> None:
        self.rooms: dict[str, Room] = {}
        self._lock = asyncio.Lock()
        self._persist_path = settings.data_dir / "rooms.json"
        self._gc_task: Optional[asyncio.Task] = None

    async def start(self) -> None:
        if self._persist_path.exists():
            try:
                data = json.loads(self._persist_path.read_text("utf-8"))
                for rd in data.get("rooms", []):
                    r = Room(
                        code=rd["code"],
                        name=rd["name"],
                        owner_token=rd["owner_token"],
                        created_at=rd.get("created_at", time.time()),
                        last_active=rd.get("last_active", time.time()),
                    )
                    self.rooms[r.code] = r
                logger.info("loaded %d rooms", len(self.rooms))
            except Exception as e:
                logger.warning("failed to load rooms.json: %s", e)
        self._gc_task = asyncio.create_task(self._gc_loop())

    async def stop(self) -> None:
        if self._gc_task:
            self._gc_task.cancel()
        await self._persist()

    async def _persist(self) -> None:
        try:
            data = {
                "rooms": [
                    {
                        "code": r.code,
                        "name": r.name,
                        "owner_token": r.owner_token,
                        "created_at": r.created_at,
                        "last_active": r.last_active,
                    }
                    for r in self.rooms.values()
                ]
            }
            tmp = self._persist_path.with_suffix(".tmp")
            tmp.write_text(json.dumps(data, indent=2), "utf-8")
            tmp.replace(self._persist_path)
        except Exception as e:
            logger.warning("persist failed: %s", e)

    def _gen_code(self) -> str:
        for _ in range(64):
            code = "".join(secrets.choice(_ROOM_CODE_ALPHABET) for _ in range(6))
            if code not in self.rooms:
                return code
        raise RuntimeError("could not generate unique room code")

    async def create(self, name: str) -> Room:
        async with self._lock:
            room = Room(
                code=self._gen_code(),
                name=name.strip()[:64] or "Room",
                owner_token=secrets.token_urlsafe(32),
            )
            self.rooms[room.code] = room
        await self._persist()
        return room

    def get(self, code: str) -> Optional[Room]:
        if not code:
            return None
        return self.rooms.get(code.strip().upper())

    def auth_owner(self, code: str, token: str) -> Optional[Room]:
        r = self.get(code)
        if r and token and secrets.compare_digest(r.owner_token, token):
            return r
        return None

    async def persist(self) -> None:
        await self._persist()

    async def rotate_owner_token(self, room: Room) -> str:
        room.owner_token = secrets.token_urlsafe(32)
        await self._persist()
        return room.owner_token

    async def delete(self, code: str) -> bool:
        async with self._lock:
            removed = self.rooms.pop(code.upper(), None) is not None
        if removed:
            await self._persist()
        return removed

    async def _gc_loop(self) -> None:
        ttl = settings.room_ttl_hours * 3600
        try:
            while True:
                await asyncio.sleep(900)
                if ttl <= 0:
                    continue
                now = time.time()
                stale = [
                    c for c, r in self.rooms.items()
                    if not r.devices and (now - r.last_active) > ttl
                ]
                if stale:
                    async with self._lock:
                        for c in stale:
                            self.rooms.pop(c, None)
                    await self._persist()
                    logger.info("gc removed %d stale rooms", len(stale))
        except asyncio.CancelledError:
            return


room_manager = RoomManager()
