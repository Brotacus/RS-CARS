# RS CARS backend

Use the [project README](../README.md) for the initial build, account setup, configuration, migration and deployment commands. Run Python commands from this directory. The Windows shortcuts expect the Python environment in `.venv` here.

## Check the API locally

Use a development database. The sample below creates a public listing. Set `DOCS_ENABLED=true` in `.env`, restart FastAPI and open [Swagger UI](http://127.0.0.1:8000/docs) at the origin configured in `SITE_URL`. Swagger loads assets from a CDN.

1. Run `POST /api/auth/login` with your local credentials. The browser stores the session cookie. Copy `csrf_token` from the response or retrieve it with `GET /api/auth/me`. Supply it in `X-CSRF-Token` for subsequent writes.
2. Check `GET /api/admin/dashboard`. A freshly seeded database has three available cars, one reserved, one sold and one coming soon.
3. Send this JSON to `POST /api/admin/cars` and keep the returned `id` and `slug`. The amount represents EUR 15,250. For equipment IDs, use `GET /api/admin/features`.

```json
{
  "make": "Dacia",
  "model": "Duster",
  "version": "Test local",
  "year": 2021,
  "mileage": 42000,
  "price_cents": 1525000,
  "fuel": "Benzină",
  "gearbox": "Manuală",
  "drivetrain": "4x4",
  "engine_capacity": 1332,
  "power_hp": 150,
  "body_type": "SUV",
  "color": "Alb",
  "seats": 5,
  "emission_standard": "Euro 6",
  "feature_ids": []
}
```

4. Upload two images as `files` with `POST /api/admin/cars/{id}/photos`. Use `PUT` at that path with all IDs in `photo_ids` and the selected cover in `main_id`.
5. Check `GET /api/cars/{slug}`, the source of `/masini/{slug}` and `/sitemap.xml`. The public response must omit VIN. Check the preview image URL against the cover. The protected edit endpoint returns the admin fields.
6. Delete the test record with `DELETE /api/admin/cars/{id}?confirm=true`. End the session with `POST /api/auth/logout`. A new dashboard request should return 401.

For the combined multipart save used by the React form, see `app/routers/listings.py`, `../frontend/src/api/cars.js` and `tests/test_listing.py`. The router parses the JSON string and uploaded files directly from the request. Swagger does not describe that form in full.
