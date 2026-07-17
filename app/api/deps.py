from fastapi import Header, HTTPException

from ..models.room import Room
from ..services.room_manager import room_manager


def require_owner(
    room: str = Header(..., alias="X-Room"),
    token: str = Header(..., alias="X-Owner-Token"),
) -> Room:
    r = room_manager.auth_owner(room, token)
    if r is None:
        raise HTTPException(status_code=403, detail="owner auth required")
    return r
