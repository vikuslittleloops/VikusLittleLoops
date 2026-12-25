import logging

import cloudinary
import cloudinary.exceptions
import cloudinary.uploader
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.api.deps import get_current_admin
from app.core.config import settings
from app.models.admin import Admin

router = APIRouter(prefix="/uploads", tags=["uploads"])
log = logging.getLogger(__name__)

_UPLOAD_FOLDER = "vikus-little-loops"
_MB = 1024 * 1024
_MAX_PHOTO_MB = 10  # Cloudinary's own limit on the free plan
_MAX_REVIEW_PHOTO_MB = 5


def _configure():
    if not settings.CLOUDINARY_CLOUD_NAME:
        raise HTTPException(status_code=400, detail="Cloudinary is not configured")
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )


def _save_photo(file: UploadFile, folder: str, max_mb: int) -> dict:
    """Check a photo and store it at Cloudinary, as WebP."""
    _configure()
    if not (file.content_type or "").startswith("image/"):
        raise HTTPException(status_code=422, detail="File must be an image")
    contents = file.file.read(max_mb * _MB + 1)
    if len(contents) > max_mb * _MB:
        raise HTTPException(status_code=413, detail=f"Image must be under {max_mb} MB")
    try:
        return cloudinary.uploader.upload(
            contents,
            folder=folder,
            resource_type="image",
            format="webp",
            quality="auto",
            fetch_format="auto",
        )
    except cloudinary.exceptions.Error as exc:
        log.warning("Cloudinary refused %s: %s", file.filename, exc)
        raise HTTPException(status_code=502, detail="This photo could not be saved. Please try again, or use another photo.") from exc


# Plain functions, not "async": the wait for Cloudinary then happens in the
# background and the shop keeps answering other visitors.
@router.post("/image")
def upload_image(
    file: UploadFile = File(...),
    _: Admin = Depends(get_current_admin),
):
    """Upload an image to Cloudinary; auto WebP + optimized delivery URL."""
    result = _save_photo(file, _UPLOAD_FOLDER, _MAX_PHOTO_MB)
    return {
        "url": result["secure_url"],
        "public_id": result["public_id"],
        "width": result.get("width"),
        "height": result.get("height"),
    }


@router.delete("/image")
def delete_image(public_id: str, _: Admin = Depends(get_current_admin)):
    _configure()
    result = cloudinary.uploader.destroy(public_id)
    return {"result": result.get("result", "ok")}


@router.post("/review-photo")
def upload_review_photo(file: UploadFile = File(...)):
    """Public — customers attach a photo to their review.

    Safe to expose: reviews are hidden until an admin approves them,
    and this only accepts images up to 5 MB.
    """
    result = _save_photo(file, f"{_UPLOAD_FOLDER}/reviews", _MAX_REVIEW_PHOTO_MB)
    return {"url": result["secure_url"], "public_id": result["public_id"]}
