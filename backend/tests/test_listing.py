import json
from test_photos import file


def test_atomic_form(admin, car):
    path = "/api/admin/listings"
    data = {"car":car, "order":[None, None], "cover":0}
    bad = ("files", ("broken.jpg", b"invalid", "image/jpeg"))
    result = admin.post(path, data={"data":json.dumps(data)}, files=[file(),bad])
    assert result.status_code == 422
    assert admin.get("/api/cars").json()["total"] == 0
    assert not list(admin.app.state.settings.uploads.rglob("*.webp"))
    result = admin.post(path, data={"data":json.dumps(data)}, files=[file(),file()])
    assert result.status_code == 201, result.text
    saved = result.json()
    path += "/" + str(saved["id"])
    a,b = saved["photos"]
    data.update(car=dict(car, make="Test"), order=[b["id"], None], updated_at=saved["updated_at"])
    assert admin.put(path,data={"data":json.dumps(data)},files=[bad]).status_code == 422
    assert admin.get("/api/cars").json()["items"][0]["make"] == car["make"]
    assert admin.get(a["url"]).status_code == 200
    updated = admin.put(path,data={"data":json.dumps(data)},files=[file()])
    assert updated.status_code == 200, updated.text
    assert updated.json()["main_photo"]["id"] == b["id"]
    assert admin.get(a["url"]).status_code == 404
    assert admin.put(path,data={"data":json.dumps(data)},files=[file()]).status_code == 409
    assert len(list(admin.app.state.settings.uploads.rglob("*.webp"))) == 4
    data.update(order=[], cover=None, updated_at=updated.json()["updated_at"])
    result = admin.put(path,files={"data":(None,json.dumps(data))})
    assert result.status_code == 200 and result.json()["photos"] == []
    assert not list(admin.app.state.settings.uploads.rglob("*.webp"))
