import logging
import shutil
from pathlib import Path

from fastapi import (APIRouter, Depends, File, HTTPException, Query,
                     UploadFile)
from fastapi.responses import FileResponse

from ..config import settings
from ..services import media_service
from .deps import require_owner

router = APIRouter(prefix="/api/media")
logger = logging.getLogger(__name__)

CHUNK = 1024 * 1024


@router.get("")
async def list_media():
    return await media_service.list_library()


@router.get("/cache/stats")
def cache_stats():
    return media_service.cache_stats()


@router.post("/cache/clear")
def cache_clear(r=Depends(require_owner)):
    # Preserve cache files for any track currently playing in this room so
    # an active stream isn't broken mid-flight.
    keep = r.playback.filename if (r.playback and not r.playback.paused) else None
    return media_service.clear_cache(keep_filename=keep)


@router.post("/upload")
async def upload(file: UploadFile = File(...), _=Depends(require_owner)):
    name = Path(file.filename or "").name
    if not name:
        raise HTTPException(400, "no filename")
    ext = Path(name).suffix.lower()
    if ext not in media_service.ALLOWED_EXT:
        raise HTTPException(400, f"unsupported extension {ext}")

    dst = settings.media_dir / name
    if dst.exists():
        raise HTTPException(409, "file already exists")

    max_bytes = settings.max_upload_mb * 1024 * 1024
    size = 0
    try:
        with dst.open("wb") as out:
            while True:
                chunk = await file.read(CHUNK)
                if not chunk:
                    break
                size += len(chunk)
                if size > max_bytes:
                    raise HTTPException(413, "file too large")
                out.write(chunk)
    except HTTPException:
        dst.unlink(missing_ok=True)
        raise
    except Exception as e:
        dst.unlink(missing_ok=True)
        logger.exception("upload failed")
        raise HTTPException(500, f"upload failed: {e}")
    return {"filename": name, "size": size}


@router.delete("/{filename:path}")
def delete_media(filename: str, _=Depends(require_owner)):
    try:
        ok = media_service.delete_media(filename)
    except media_service.MediaError as e:
        raise HTTPException(400, str(e))
    if not ok:
        raise HTTPException(404, "not found")
    return {"deleted": filename}


@router.get("/download/{filename:path}")
def download(filename: str):
    try:
        filename = media_service.safe_filename(filename)
    except media_service.MediaError as e:
        raise HTTPException(400, str(e))
    p = settings.media_dir / filename
    if not p.exists() or not p.is_file():
        raise HTTPException(404, "not found")
    # Use the basename for the download prompt so the browser doesn't try
    # to save the relative folder path as part of the filename.
    return FileResponse(p, filename=Path(filename).name)


@router.get("/stream/{filename:path}")
def stream_channel(filename: str, channel: int = Query(0, ge=0, le=6)):
    try:
        p = media_service.cached_channel_path(filename, channel)
    except media_service.MediaError as e:
        raise HTTPException(400, str(e))
    if not p.exists():
        raise HTTPException(425, "channel not ready")  # 425 Too Early
    return FileResponse(p, media_type="audio/wav")
