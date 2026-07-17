from pathlib import Path
from typing import List

try:
    from pydantic_settings import BaseSettings
except ImportError:
    from pydantic import BaseSettings  # type: ignore


class Settings(BaseSettings):
    host: str = "0.0.0.0"
    port: int = 9482
    cors_origins: List[str] = ["*"]

    media_dir: Path = Path("./media")
    cache_dir: Path = Path("./cache")
    data_dir: Path = Path("./data")
    web_dir: Path = Path("./web")

    max_upload_mb: int = 1024
    log_level: str = "INFO"

    # Sync tuning. The initial start delay is wide enough that every device
    # finishes buffering and aligns its scheduling math before the first audio
    # sample fires. Resync (Sync button) adds extra head-room.
    base_start_delay: float = 3.5
    per_device_delay: float = 0.25
    resync_extra_delay: float = 1.0
    drift_correction_threshold: float = 0.080

    room_ttl_hours: int = 72

    class Config:
        env_file = ".env"
        env_prefix = "MEDIA_SYNC_"


settings = Settings()

for d in (settings.media_dir, settings.cache_dir, settings.data_dir):
    d.mkdir(parents=True, exist_ok=True)
