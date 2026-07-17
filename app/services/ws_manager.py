from __future__ import annotations

import asyncio
import json
import logging
from typing import Optional

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class WSManager:
    """Owns the room_code -> {device_id -> WebSocket} mapping."""

    def __init__(self) -> None:
        self._conns: dict[str, dict[str, WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def add(self, room: str, device_id: str, ws: WebSocket) -> None:
        async with self._lock:
            old = self._conns.get(room, {}).get(device_id)
            self._conns.setdefault(room, {})[device_id] = ws
        if old is not None and old is not ws:
            try:
                await old.close(code=4000, reason="replaced")
            except Exception:
                pass

    async def remove(self, room: str, device_id: str, ws: Optional[WebSocket] = None) -> None:
        async with self._lock:
            bucket = self._conns.get(room)
            if not bucket:
                return
            current = bucket.get(device_id)
            if ws is not None and current is not ws:
                return  # newer connection already replaced this one
            bucket.pop(device_id, None)
            if not bucket:
                self._conns.pop(room, None)

    async def send(self, room: str, device_id: str, message: dict) -> bool:
        ws = self._conns.get(room, {}).get(device_id)
        if ws is None:
            return False
        try:
            await ws.send_text(json.dumps(message))
            return True
        except Exception:
            await self.remove(room, device_id, ws)
            return False

    async def broadcast(self, room: str, message: dict, exclude: Optional[str] = None) -> int:
        bucket = list(self._conns.get(room, {}).items())
        payload = json.dumps(message)
        sent = 0
        for dev_id, ws in bucket:
            if dev_id == exclude:
                continue
            try:
                await ws.send_text(payload)
                sent += 1
            except Exception:
                await self.remove(room, dev_id, ws)
        return sent

    def device_ids(self, room: str) -> list[str]:
        return list(self._conns.get(room, {}).keys())

    def count(self, room: str) -> int:
        return len(self._conns.get(room, {}))

    async def close(self, room: str, device_id: str, code: int = 1000, reason: str = "") -> None:
        """Server-side close for a specific device's socket (kick)."""
        ws = self._conns.get(room, {}).get(device_id)
        if ws is not None:
            try:
                await ws.close(code=code, reason=reason)
            except Exception:
                pass
        await self.remove(room, device_id, ws)


ws_manager = WSManager()
