import time

from fastapi import APIRouter

router = APIRouter(prefix="/api")


@router.get("/time")
def get_time():
    """High-frequency epoch source for the client clock-sync handshake."""
    return {"t": time.time()}
