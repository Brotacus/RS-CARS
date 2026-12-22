from sqlalchemy.orm import Session
from app.seed import seed_demo

BASE = "/api/admin/cars"


def test_operations_and_public_boundary(admin, car):
    assert len(admin.get("/api/admin/features").json()) == 28
    created = admin.post(BASE, json=car)
    assert created.status_code == 201, created.text
    data = created.json()
    assert data["vin"] == car["vin"] and len(data["features"]) == 2
    assert not data["is_demo"]
    assert admin.post(BASE, json=car).status_code == 409
    url = f"{BASE}/{data['id']}"
    assert admin.get(url).json()["vin"] == car["vin"]
    slug = data["slug"]
    assert admin.get(BASE, params={"q": car["vin"]}).json()["total"] == 1
    assert admin.get("/api/cars", params={"q": car["vin"]}).json()["total"] == 0
    public = "/api/cars/" + slug
    for path in ["/api/cars", public, public+"/similar", "/api/filters", "/api/contact",
                 "/masini/"+slug, "/sitemap.xml", "/api/cars?vin=" + car["vin"]]:
        response = admin.get(path)
        assert car["vin"] not in response.text
        assert all(field not in response.text for field in
                   ('"vin"', "password_hash", "created_at", "updated_at", "filename"))
    assert admin.get(public).json()["description"] == car["description"]
    assert slug in admin.get("/sitemap.xml").text
    assert 'property="og:title"' in admin.get("/masini/"+slug).text
    assert admin.put(url, json=dict(car, description=car["vin"])).status_code == 422
    edited = admin.put(url, json=dict(car, version="Comfort", feature_ids=[]))
    assert edited.json()["features"] == [] and edited.json()["slug"] == slug
    assert admin.patch(url+"/status", json={"status": "sold"}).json()["status"] == "sold"
    assert admin.get("/api/admin/dashboard").json()["sold"] == 1
    assert admin.delete(url+"?confirm=false").status_code == 400
    assert admin.delete(url+"?confirm=true").status_code == 204
    assert admin.get(public).status_code == 404


def test_validation(admin, car):
    for invalid in [dict(price_cents=-5), dict(year=1500), dict(vin="X"), dict(feature_ids=[999]),
                    dict(status="test"), dict(tiktok_url="https://tiktok.com.example.com/x"),
                    dict(is_demo=True), dict(price_cents=0.1)]:
        assert admin.post(BASE, json=car | invalid).status_code == 422
    assert admin.get("/api/cars?year_min=2019&year_max=2014").status_code == 422
    assert admin.get("/api/cars?page_size=500").status_code == 422


def test_demo_filters(admin):
    with Session(admin.app.state.engine) as db:
        seed_demo(db)
        seed_demo(db)
    results = admin.get("/api/cars").json()
    assert results["total"] == 6 and all(item["is_demo"] for item in results["items"])
    assert results["items"][-1]["status"] == "sold"
    assert admin.get("/api/admin/dashboard").json() == dict(available=3, reserved=1, sold=1, coming_soon=1)
    assert admin.get("/api/filters?make=BMW").json()["model"] == ["320d", "X3"]
    assert admin.get("/api/cars?sort=price_asc&page_size=2&page=2").json()["items"][0]["make"] == "BMW"
    assert admin.get("/api/cars?sort=price_desc").json()["items"][0]["model"] == "X3"
    params = dict(make="BMW", model="320d", year_min=2019, price_max=23000, mileage_min=130000,
                  gearbox="Automată", fuel="Diesel", body_type="Sedan", featured=True, status="available")
    result = admin.get("/api/cars", params=params).json()
    assert result["total"] == 1
    slug = result["items"][0]["slug"]
    assert slug not in admin.get("/sitemap.xml").text
    assert "noindex" in admin.get("/masini/"+slug).text
    assert admin.get(f"/api/cars/{slug}/similar").json()
