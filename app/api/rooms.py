from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..models.room import Room
from ..services import media_service, playback_service
from ..services.room_manager import room_manager
from ..services.ws_manager import ws_manager
from .deps import require_owner

router = APIRouter(prefix="/api/rooms")


class CreateBody(BaseModel):
    name: str = Field(min_length=1, max_length=64)


@router.post("")
async def create_room(body: CreateBody):
    room = await room_manager.create(body.name)
    return {
        "code": room.code,
        "owner_token": room.owner_token,
        "name": room.name,
    }


@router.get("/{code}")
async def get_room(code: str):
    r = room_manager.get(code)
    if not r:
        raise HTTPException(404, "room not found")
    return {**r.to_public(), "library": await media_service.list_library()}


@router.delete("/{code}/devices/{device_id}")
async def kick_device(code: str, device_id: str, r: Room = Depends(require_owner)):
    """Owner-only: forcibly remove a device from the room."""
    if r.code != code.upper():
        raise HTTPException(403, "wrong room")
    if device_id == r.owner_device_id:
        raise HTTPException(400, "cannot remove the owner")
    if device_id not in r.devices:
        raise HTTPException(404, "device not in room")
    # Notify, then close the socket. Order matters: the kicked frame is in
    # the OS buffer before the close frame is queued.
    await ws_manager.send(r.code, device_id, {"type": "kicked", "reason": "removed by owner"})
    await ws_manager.close(r.code, device_id, code=4403, reason="removed by owner")
    r.devices.pop(device_id, None)
    r.touch()
    await playback_service.notify_room_update(r)
    return {"removed": device_id}
