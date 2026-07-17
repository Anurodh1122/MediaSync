from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .api import media, playback, rooms
from .api import time as time_api
from .api import ws as ws_api
from .config import settings
from .logging_setup import setup_logging
from .services.room_manager import room_manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_logging()
    await room_manager.start()
    yield
    await room_manager.stop()


app = FastAPI(title="Media Sync", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(time_api.router)
app.include_router(rooms.router)
app.include_router(media.router)
app.include_router(playback.router)
app.include_router(ws_api.router)


@app.get("/healthz")
def healthz():
    return {"ok": True}


# Serve frontend last so it doesn't shadow /api or /ws.
if settings.web_dir.exists():
    app.mount("/", StaticFiles(directory=str(settings.web_dir), html=True), name="web")
else:
    @app.get("/")
    def root():
        return {"detail": "web dir missing"}
