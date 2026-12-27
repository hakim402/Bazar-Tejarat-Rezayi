"""Normalize seller videos before storage and authorize byte ranges on every request."""

import json
import re
import subprocess
import tempfile
import uuid
from decimal import Decimal, InvalidOperation, ROUND_CEILING
from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.files.storage import storages
from django.db import transaction
from django.http import FileResponse, HttpResponse, StreamingHttpResponse
from rest_framework.exceptions import APIException, PermissionDenied

from apps.foundation.observability import log_failure
from apps.foundation.storage import FileLocation
from apps.organizations.access import assert_version
from . import access
from .media import MAX_BYTES, StorageUnavailable
from .models import ProductVideo
from .queries import video_data
from .services import bump, remove_private_asset
from .validation import fail

MAX_DURATION_MS = 60_000
CHUNK_SIZE = 64 * 1024
OUTPUT_EDGE = 960
OUTPUT_FPS = 24


class VideoProcessingUnavailable(APIException):
    status_code = 503
    default_code = "video_processing_unavailable"
    default_detail = "Product video processing is temporarily unavailable."


def probe(source, demuxer):
    options = ["-enable_drefs", "0"] if demuxer == "mov" else []
    result = subprocess.run(
        [
            "ffprobe", "-v", "error", "-protocol_whitelist", "file", "-max_alloc", "67108864",
            "-f", demuxer, *options,
            "-show_entries", "format=duration:stream=codec_type,width,height:stream_disposition=attached_pic",
            "-of", "json", str(source),
        ],
        capture_output=True, check=True, timeout=10,
    )
    metadata = json.loads(result.stdout)
    duration = Decimal(metadata["format"]["duration"])
    if not duration.is_finite() or duration <= 0:
        fail("body.video", "video_type")
    if duration * 1000 > MAX_DURATION_MS:
        fail("body.video", "video_duration")
    streams = [
        stream for stream in metadata["streams"]
        if stream["codec_type"] == "video" and not stream.get("disposition", {}).get("attached_pic")
    ]
    if not streams or not all(32 <= min(s["width"], s["height"]) <= max(s["width"], s["height"]) <= 4096 for s in streams):
        fail("body.video", "video_type")
    return int((duration * 1000).to_integral_value(rounding=ROUND_CEILING))


def normalize(upload, directory):
    if not upload or not 0 < upload.size <= MAX_BYTES:
        fail("body.video", "video_size")
    source = Path(directory) / "upload"
    output = Path(directory) / "normalized.mp4"
    header = upload.read(4096)
    if header[4:8] == b"ftyp" and header[8:12] != b"qt  ":
        demuxer = "mov"
    elif header.startswith(bytes.fromhex("1a45dfa3")) and bytes.fromhex("428284") + b"webm" in header:
        demuxer = "matroska"
    else:
        fail("body.video", "video_type")
    upload.seek(0)
    with source.open("wb") as stream:
        for chunk in upload.chunks():
            stream.write(chunk)
    options = ["-enable_drefs", "0"] if demuxer == "mov" else []
    try:
        probe(source, demuxer)
        subprocess.run(
            [
                "ffmpeg", "-v", "error", "-xerror", "-nostdin", "-protocol_whitelist", "file",
                "-max_alloc", "67108864", "-filter_threads", "1", "-threads", "1",
                "-f", demuxer, *options, "-i", str(source),
                "-map", "0:V:0", "-map", "0:a:0?", "-map_metadata", "-1", "-map_chapters", "-1",
                "-t", "61", "-vf",
                f"scale=w='min({OUTPUT_EDGE},iw)':h='min({OUTPUT_EDGE},ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
                "-fpsmax", str(OUTPUT_FPS), "-threads", "1", "-c:v", "libx264",
                "-preset", "veryfast", "-pix_fmt", "yuv420p", "-b:v", "700k", "-maxrate", "850k",
                "-bufsize", "1200k", "-c:a", "aac", "-b:a", "96k", "-ac", "2",
                "-movflags", "+faststart", "-fs", str(MAX_BYTES + 1), "-f", "mp4", str(output),
            ],
            stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, check=True, timeout=90,
        )
        if not 0 < output.stat().st_size <= MAX_BYTES:
            fail("body.video", "video_size")
        duration = probe(output, "mov")
    except FileNotFoundError:
        raise VideoProcessingUnavailable() from None
    except subprocess.TimeoutExpired:
        fail("body.video", "video_timeout")
    except subprocess.CalledProcessError as exc:
        detail = (exc.stderr or b"").lower()
        if any(marker in detail for marker in (
            b"unknown encoder", b"decoder not found", b"unknown input format",
            b"requested output format", b"unrecognized option", b"no such filter",
        )):
            raise VideoProcessingUnavailable() from None
        fail("body.video", "video_type")
    except (KeyError, TypeError, ValueError, InvalidOperation):
        fail("body.video", "video_type")
    return output, duration


def upload_video(actor, pk, version, uploaded):
    if actor.context != "seller":
        raise PermissionDenied()
    item = access.resource(actor, pk)
    assert_version(item, version)
    if item.videos.count() >= 30:
        fail("body.video", "video_count")
    alias = settings.CATALOGUE_STORAGE_ALIAS
    if alias not in {"catalogue_local", "catalogue_s3"}:
        raise StorageUnavailable()
    key = None
    stored = None
    try:
        with tempfile.TemporaryDirectory(prefix="catalogue-video-") as directory:
            output, duration = normalize(uploaded, directory)
            with transaction.atomic():
                item = access.resource(actor, pk, lock=True)
                assert_version(item, version)
                key = f"{item.pk}/video/{uuid.uuid4().hex}.mp4"
                with output.open("rb") as stream:
                    stored = storages[alias].save(key, File(stream))
                video = ProductVideo.objects.create(
                    product=item, storage_alias=alias, key=stored, duration_ms=duration, size=output.stat().st_size,
                )
                bump(item)
                access.audit(actor, item, "video_upload")
        return {**video_data(video, actor.context), "version": item.version}
    except Exception as exc:
        if key:
            remove_private_asset(alias, stored or key)
        if isinstance(exc, VideoProcessingUnavailable):
            log_failure(actor.request, exc, operation="catalogue_video_upload", dependency="video_processing")
        if isinstance(exc, APIException):
            raise
        log_failure(actor.request, exc, operation="catalogue_video_upload", dependency="video_processing")
        raise StorageUnavailable() from None


def byte_range(value, size):
    match = re.fullmatch(r"bytes=([0-9]{0,20})-([0-9]{0,20})", value)
    if not match:
        return None
    first, last = match.groups()
    if not first:
        if not last or int(last) == 0:
            return None
        return max(0, size - int(last)), size - 1
    start = int(first)
    end = min(int(last), size - 1) if last else size - 1
    return (start, end) if start <= end else None


class VideoSlice:
    def __init__(self, stream, length):
        self.stream = stream
        self.remaining = length

    def __iter__(self):
        while self.remaining:
            block = self.stream.read(min(CHUNK_SIZE, self.remaining))
            if not block:
                break
            self.remaining -= len(block)
            yield block

    def close(self):
        self.stream.close()


def video_response(request, video):
    value = request.headers.get("Range")
    selected = byte_range(value, video.size) if value else None
    headers = {
        "Accept-Ranges": "bytes", "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'",
    }
    if value and selected is None:
        return HttpResponse(status=416, headers={**headers, "Content-Range": f"bytes */{video.size}"})
    if selected:
        start, end = selected
        headers.update({"Content-Range": f"bytes {start}-{end}/{video.size}", "Content-Length": end - start + 1})
    else:
        headers["Content-Length"] = video.size
    if request.method == "HEAD":
        return HttpResponse(status=206 if selected else 200, content_type="video/mp4", headers=headers)
    stream = None
    try:
        stream = FileLocation(video.storage_alias, video.key).open()
        if selected:
            stream.seek(start)
            return StreamingHttpResponse(VideoSlice(stream, end - start + 1), status=206, content_type="video/mp4", headers=headers)
        return FileResponse(stream, content_type="video/mp4", headers=headers)
    except Exception as exc:
        if stream is not None:
            stream.close()
        log_failure(request, exc, operation="catalogue_video_read", dependency="storage")
        raise StorageUnavailable() from None
