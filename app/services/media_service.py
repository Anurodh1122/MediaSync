"""ffmpeg / ffprobe pipeline + media library.

Cache files are keyed by content hash (mtime + size + filename), so the same
source never gets re-encoded twice and renaming a file invalidates its cache.

Library entries are tagged with a format hint (atmos / lossless / surround /
stereo / mono). Detection uses `mediainfo` when available (it reliably
identifies Dolby Atmos via the JOC flag) and falls back to ffprobe for codec
and channel counts.
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import shutil
from pathlib import Path
from typing import List, Tuple

from ..config import settings

logger = logging.getLogger(__name__)

CHANNEL_MAP = ["FL", "FR", "FC", "BL", "BR", "SL", "SR"]
ALLOWED_EXT = {
    ".mp3", ".flac", ".wav", ".m4a", ".aac", ".ogg", ".opus",
    ".mp4", ".mkv", ".webm", ".ac3", ".eac3",
}
LOSSLESS_CODECS = {
    "flac", "alac", "truehd", "wavpack", "ape", "tak",
    "pcm_s16le", "pcm_s24le", "pcm_s32le", "pcm_s16be", "pcm_s24be",
    "pcm_f32le", "pcm_f64le",
}

_HAS_MEDIAINFO = shutil.which("mediainfo") is not None
# In-memory cache: (filename, mtime_ns, size) -> meta dict
_meta_cache: dict[Tuple[str, int, int], dict] = {}


class MediaError(Exception):
    pass


def safe_filename(name: str) -> str:
    """Validate a path relative to MEDIA_DIR. Allows forward-slash
    subfolders (e.g. ``sample/song3.wav``) but rejects absolute paths,
    drive letters, and ``..`` traversal. Backslashes are normalized to
    forward slashes so the same key works on Windows and POSIX."""
    if not name:
        raise MediaError("empty filename")
    norm = name.replace("\\", "/").strip("/")
    if not norm:
        raise MediaError("invalid filename")
    p = Path(norm)
    if p.is_absolute() or any(part in ("", "..") for part in p.parts):
        raise MediaError("invalid filename")
    # Resolve against media_dir and confirm it stays inside.
    try:
        resolved = (settings.media_dir / norm).resolve()
        base = settings.media_dir.resolve()
        resolved.relative_to(base)
    except (ValueError, OSError) as e:
        raise MediaError("invalid filename") from e
    return norm


async def _run(*cmd: str) -> tuple[int, bytes, bytes]:
    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    out, err = await proc.communicate()
    return proc.returncode or 0, out, err


async def probe(path: Path) -> dict:
    code, out, err = await _run(
        "ffprobe", "-v", "error",
        "-show_streams", "-show_format",
        "-of", "json", str(path),
    )
    if code != 0:
        raise MediaError(f"ffprobe failed: {err.decode(errors='ignore')[:200]}")
    try:
        return json.loads(out or b"{}")
    except json.JSONDecodeError as e:
        raise MediaError(f"ffprobe parse: {e}") from e


async def media_info(path: Path) -> dict:
    info = await probe(path)
    audio = next(
        (s for s in info.get("streams", []) if s.get("codec_type") == "audio"),
        None,
    )
    if not audio:
        raise MediaError("no audio stream")
    return {
        "channels": int(audio.get("channels", 2)),
        "codec": audio.get("codec_name", ""),
        "duration": float(info.get("format", {}).get("duration", 0.0)),
    }


def _cache_key(filename: str) -> str:
    # Normalize separators so the same file produces the same key on
    # Windows and POSIX regardless of caller-supplied slashes.
    rel = filename.replace("\\", "/")
    src = settings.media_dir / rel
    st = src.stat()
    h = hashlib.sha1()
    h.update(rel.encode("utf-8"))
    h.update(str(st.st_mtime_ns).encode())
    h.update(str(st.st_size).encode())
    return h.hexdigest()[:16]


def cached_channel_path(filename: str, channel: int) -> Path:
    filename = safe_filename(filename)
    return settings.cache_dir / f"{_cache_key(filename)}_ch{channel}.wav"


async def prepare_channels(filename: str) -> dict:
    filename = safe_filename(filename)
    src = settings.media_dir / filename
    if not src.exists():
        raise MediaError("file not found")

    info = await media_info(src)
    n = info["channels"]
    layout = ["FL", "FR", "FC"] if n <= 2 else CHANNEL_MAP[: min(n, 7)]

    async def extract(idx: int, ch_name: str) -> None:
        out = cached_channel_path(filename, idx)
        if out.exists() and out.stat().st_size > 0:
            return
        if n == 2 and ch_name == "FC":
            af = "pan=mono|c0=0.5*FL+0.5*FR"
        elif n <= 2:
            af = f"pan=mono|c0={ch_name}"
        else:
            af = f"pan=mono|c0={ch_name}+0.5*LFE"
        code, _, err = await _run(
            "ffmpeg", "-y", "-i", str(src),
            "-vn", "-af", af, "-c:a", "pcm_s16le",
            str(out),
        )
        if code != 0:
            logger.warning(
                "ffmpeg ch%d (%s) failed: %s",
                idx, ch_name, err.decode(errors="ignore")[:200],
            )
            out.unlink(missing_ok=True)

    await asyncio.gather(*(extract(i, ch) for i, ch in enumerate(layout)))
    return {"channels": layout, "duration": info["duration"]}


async def _is_atmos_mediainfo(path: Path) -> bool:
    """Return True if mediainfo reports Dolby Atmos (JOC) on this file."""
    if not _HAS_MEDIAINFO:
        return False
    code, out, _ = await _run("mediainfo", "--Output=JSON", str(path))
    if code != 0 or not out:
        return False
    try:
        data = json.loads(out)
    except json.JSONDecodeError:
        return False
    tracks = data.get("media", {}).get("track", []) or []
    for tr in tracks:
        if (tr.get("@type") or "").lower() != "audio":
            continue
        haystack = " ".join(
            str(tr.get(k, "")) for k in (
                "Format", "Format_Commercial", "Format_Commercial_IfAny",
                "Format_AdditionalFeatures", "Format_Profile",
            )
        ).lower()
        if "joc" in haystack or "atmos" in haystack:
            return True
    return False


async def _detect_format(path: Path) -> dict:
    """Return {format, channels, codec, duration} for one file."""
    info = await media_info(path)
    n = int(info.get("channels", 2))
    codec = (info.get("codec") or "").lower()
    duration = float(info.get("duration") or 0.0)

    is_atmos = False
    if path.suffix.lower() in {".eac3", ".mkv", ".mp4", ".m4a", ".ac3"} or codec in {"eac3", "truehd"}:
        try:
            is_atmos = await _is_atmos_mediainfo(path)
        except Exception as e:
            logger.debug("atmos probe failed for %s: %s", path.name, e)

    if is_atmos:
        tag = "atmos"
    elif codec in LOSSLESS_CODECS:
        tag = "lossless"
    elif n >= 6:
        tag = "surround"
    elif n == 1:
        tag = "mono"
    else:
        tag = "stereo"

    return {"format": tag, "channels": n, "codec": codec, "duration": duration}


async def list_library() -> List[dict]:
    base = settings.media_dir
    files: List[Tuple[Path, str]] = []
    for p in base.rglob("*"):
        if not p.is_file():
            continue
        # Skip dotfiles and anything under a dotted subfolder (e.g. .Trash).
        rel = p.relative_to(base)
        if any(part.startswith(".") for part in rel.parts):
            continue
        if p.suffix.lower() not in ALLOWED_EXT:
            continue
        rel_str = rel.as_posix()
        files.append((p, rel_str))

    async def info_for(p: Path, rel_str: str) -> dict:
        st = p.stat()
        key = (rel_str, st.st_mtime_ns, st.st_size)
        cached = _meta_cache.get(key)
        if cached is not None:
            return cached
        try:
            meta = await _detect_format(p)
        except Exception as e:
            logger.warning("probe failed for %s: %s", rel_str, e)
            meta = {"format": "unknown", "channels": 0, "codec": "", "duration": 0.0}
        _meta_cache[key] = meta
        return meta

    metas = await asyncio.gather(*(info_for(p, rel) for p, rel in files))

    items: List[dict] = []
    for (p, rel_str), meta in zip(files, metas):
        st = p.stat()
        items.append({
            "filename": rel_str,
            "size": st.st_size,
            "mtime": st.st_mtime,
            **meta,
        })
    return sorted(items, key=lambda x: x["filename"].lower())


def invalidate_meta(filename: str) -> None:
    for key in [k for k in _meta_cache if k[0] == filename]:
        _meta_cache.pop(key, None)


def cache_stats() -> dict:
    files = 0
    size = 0
    for p in settings.cache_dir.iterdir():
        if p.is_file():
            files += 1
            try:
                size += p.stat().st_size
            except OSError:
                pass
    return {"files": files, "size_bytes": size}


def clear_cache(*, keep_filename: str | None = None) -> dict:
    """Delete all generated per-channel WAVs. If keep_filename is provided,
    that track's cache files are preserved so an active stream isn't broken."""
    skip_prefix = None
    if keep_filename:
        try:
            skip_prefix = _cache_key(keep_filename)
        except Exception:
            skip_prefix = None
    removed = 0
    freed = 0
    for p in settings.cache_dir.iterdir():
        if not p.is_file():
            continue
        if skip_prefix and p.name.startswith(skip_prefix):
            continue
        try:
            sz = p.stat().st_size
            p.unlink()
            removed += 1
            freed += sz
        except OSError as e:
            logger.warning("cache rm %s: %s", p.name, e)
    return {"removed": removed, "freed_bytes": freed}


def delete_media(filename: str) -> bool:
    filename = safe_filename(filename)
    src = settings.media_dir / filename
    if not src.exists() or not src.is_file():
        return False
    try:
        key = _cache_key(filename)
        for cf in settings.cache_dir.glob(f"{key}_*"):
            cf.unlink(missing_ok=True)
    except Exception as e:
        logger.warning("cache cleanup failed: %s", e)
    src.unlink()
    invalidate_meta(filename)
    return True
