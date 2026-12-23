from io import BytesIO
from PIL import Image
import pytest
from app.services.photo_service import MAX_BYTES


def file(fmt="JPEG", ext="jpg"):
    buf = BytesIO()
    img = Image.new("RGB", (2400, 1200), "blue")
    exif = Image.Exif()
    exif[270] = "Date interne"
    img.save(buf, fmt, exif=exif.tobytes())
    return ("files", ("intern."+ext, buf.getvalue(), "image/"+fmt.lower()))


@pytest.fixture()
def entry(admin, car):
    return admin.post("/api/admin/cars", json=car).json()


def test_gallery(admin, entry):
    base = f"/api/admin/cars/{entry['id']}"
    url = base + "/photos"
    response = admin.post(url, files=[file(), file("PNG", "png"), file("WEBP", "webp")])
    assert response.status_code == 201, response.text
    a, b, c = response.json()
    assert a["is_main"] and not b["is_main"]
    assert "intern" not in response.text
    for key, width in [("url", 1920), ("thumbnail_url", 640)]:
        photo = admin.get(a[key])
        assert photo.headers["content-type"] == "image/webp"
        with Image.open(BytesIO(photo.content)) as image:
            assert image.format == "WEBP" and image.width == width and not image.getexif()
    ids = [c["id"], a["id"], b["id"]]
    assert admin.put(url, json={"photo_ids": ids[:2], "main_id": a["id"]}).status_code == 422
    result = admin.put(url, json={"photo_ids": ids, "main_id": b["id"]}).json()
    assert [p["id"] for p in result] == ids
    assert b["url"] in admin.get("/masini/"+entry["slug"]).text
    assert admin.delete(url+"/"+str(b["id"])).status_code == 204
    assert admin.get(b["url"]).status_code == 404
    assert admin.get("/api/cars/"+entry["slug"]).json()["main_photo"]["id"] == c["id"]
    assert admin.delete(base+"?confirm=true").status_code == 204
    assert not list(admin.app.state.settings.uploads.rglob("*.webp"))


def test_invalid_batches(admin, entry):
    url = f"/api/admin/cars/{entry['id']}/photos"
    bad = ("files", ("test.jpg", b"text", "image/jpeg"))
    for files in [[file(), bad], [file("PNG", "jpg")], [file("JPEG", "exe")]]:
        assert admin.post(url, files=files).status_code == 422
    huge = ("files", ("big.jpg", bytes(MAX_BYTES+1), "image/jpeg"))
    assert admin.post(url, files=[huge]).status_code == 413
    assert admin.post(url, files=[bad]*31).status_code == 400
    assert admin.get("/api/cars/"+entry["slug"]).json()["photos"] == []
    assert not list(admin.app.state.settings.uploads.rglob("*.webp"))
