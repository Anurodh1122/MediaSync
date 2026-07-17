from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..models.room import Room
from ..services import media_service, playback_service
from .deps import require_owner

router = APIRouter(prefix="/api/playback")


class PlayBody(BaseModel):
    filename: str
    offset: float = Field(default=0.0, ge=0.0)


class SeekBody(BaseModel):
    offset: float = Field(default=0.0, ge=0.0)


@router.post("/play")
async def play(body: PlayBody, room: Room = Depends(require_owner)):
    try:
        p = await playback_service.start_playback(room, body.filename, body.offset)
    except media_service.MediaError as e:
        raise HTTPException(400, str(e))
    return p.to_dict()


@router.post("/pause")
async def pause(room: Room = Depends(require_owner)):
    await playback_service.pause(room)
    return room.playback.to_dict()


@router.post("/resume")
async def resume(room: Room = Depends(require_owner)):
    await playback_service.resume(room)
    return room.playback.to_dict()


@router.post("/stop")
async def stop(room: Room = Depends(require_owner)):
    await playback_service.stop(room)
    return {"stopped": True}


@router.post("/seek")
async def seek(body: SeekBody, room: Room = Depends(require_owner)):
    await playback_service.seek(room, body.offset)
    return room.playback.to_dict()


@router.post("/restart")
async def restart(room: Room = Depends(require_owner)):
    if not room.playback.filename:
        raise HTTPException(400, "no track loaded")
    await playback_service.seek(room, 0.0)
    return room.playback.to_dict()


@router.post("/sync_check")
async def sync_check(room: Room = Depends(require_owner)):
    await playback_service.hard_resync(room)
    return room.playback.to_dict()
