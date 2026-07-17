from dataclasses import dataclass, field
from time import time
from typing import Dict, Optional


@dataclass
class Device:
    device_id: str
    name: str
    role: str  # "owner" | "member"
    channel: int = 0
    connected: bool = False
    last_seen: float = field(default_factory=time)
    drift: float = 0.0

    def to_dict(self) -> dict:
        return {
            "device_id": self.device_id,
            "name": self.name,
            "role": self.role,
            "channel": self.channel,
            "connected": self.connected,
            "drift": round(self.drift, 4),
        }


@dataclass
class PlaybackState:
    filename: Optional[str] = None
    start_at: Optional[float] = None   # server epoch when track should start
    offset: float = 0.0                # seconds into track at start_at
    paused: bool = True
    paused_at: float = 0.0             # currentTime captured at last pause
    duration: float = 0.0

    def to_dict(self) -> dict:
        return {
            "filename": self.filename,
            "start_at": self.start_at,
            "offset": self.offset,
            "paused": self.paused,
            "paused_at": self.paused_at,
            "duration": self.duration,
        }


@dataclass
class Room:
    code: str
    name: str
    owner_token: str
    owner_device_id: Optional[str] = None
    devices: Dict[str, Device] = field(default_factory=dict)
    playback: PlaybackState = field(default_factory=PlaybackState)
    created_at: float = field(default_factory=time)
    last_active: float = field(default_factory=time)

    def touch(self) -> None:
        self.last_active = time()

    def to_public(self) -> dict:
        return {
            "code": self.code,
            "name": self.name,
            "owner_device_id": self.owner_device_id,
            "devices": [d.to_dict() for d in self.devices.values()],
            "playback": self.playback.to_dict(),
            "created_at": self.created_at,
        }
