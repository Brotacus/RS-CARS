# RS CARS

RS CARS is a Romanian used-car catalogue at `/` with an administration panel at `/admin`. FastAPI serves both React interfaces, the API, photos and page metadata from one origin. SQLite stores the listings and admin accounts, while the image files live on disk.

## Run a checkout

Use Python 3.12 and Node.js 24 with npm. This checkout was tested on Windows with Python 3.12.14 and Node.js 24.20.0. Python 3.11 cannot parse `class Page[T]` in `car_public.py`. Vite accepts Node 20.19+ on the 20.x line or 22.12 and above. Node is only needed to build, develop and test the frontend.

Start in the repository root. Build before starting FastAPI because it registers the admin UI and static asset routes when it finds `frontend/dist/index.html` at import time. Git ignores `dist`. If a release archive already contains a matching build, you can skip the npm commands to run it.

### Windows PowerShell

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run build
Set-Location ..\backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\python.exe -m app.setup
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers
```

For subsequent starts, `backend\porneste.bat` runs the local server with the same virtual environment. `backend\configureaza-admin.bat` is the Windows shortcut for first-time account setup.

### Linux and macOS

```sh
cd frontend
npm ci
npm run build
cd ../backend
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
test -f .env || cp .env.example .env
python -m app.setup
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers
```

Run `app.setup` only on a fresh install. It prompts for the initial account. For six local DEMO cars, run `python -m app.seed` from `backend/` before starting Uvicorn. On Windows, use `.\.venv\Scripts\python.exe` for `python` in backend commands. The server adds missing equipment options on startup. It never adds demo listings by itself.

Open [the catalogue](http://127.0.0.1:8000/), [admin](http://127.0.0.1:8000/admin) and [the health check](http://127.0.0.1:8000/api/health). The health endpoint runs a SQLite query. It cannot tell you whether images or JavaScript are present.

For live frontend edits, leave Uvicorn running and run `npm run dev` in `frontend/` in a second terminal. Open [Vite](http://127.0.0.1:5173/). `vite.config.js` proxies `/api` and `/uploads` and rewrites the exact development origin to `http://127.0.0.1:8000`. Use port 8000 to check metadata, sitemap, HTTP status codes and the built app.

## Where to make changes

| Path | Responsibility |
| --- | --- |
| `backend/app/main.py` | Startup, route registration, origin checks, static mounts and validation errors. |
| `backend/app/config.py`, `backend/.env.example` | Defaults and install template. Set the actual numbers, address, email and hours in `backend/.env`. |
| `backend/app/routers/public_cars.py` | Public catalogue and the list of settings exposed by `/api/contact`. |
| `backend/app/routers/seo.py` | Page titles, descriptions, canonical URLs, Open Graph, car JSON-LD, sitemap and robots. Keep the `<title>RS CARS</title>` marker in `frontend/index.html`. The renderer replaces it before a crawler runs JavaScript. |
| `backend/app/models/`, `schemas/`, `services/` | SQLAlchemy tables, request/response validation and business logic. Migrations live in `backend/alembic/versions/`. |
| `frontend/src/main.jsx`, `PublicApp.jsx`, `App.jsx` | The entry point selects the public or admin router from the URL. |
| `frontend/src/pages/`, `components/` | Romanian text and layout. Edit `Hero.jsx` for the banner, `Information.jsx` for about and policy copy, `Layout.jsx` for navigation and `Contact.jsx` for call links, WhatsApp messages and Maps. Social URLs are in `src/api/public.js`. |
| `frontend/src/styles/` | Shared colors in `global.css`, public palette and layout in `public.css`, filters in `catalog.css`, gallery in `details.css`, admin styles in `admin.css` and `form.css`. |
| `frontend/src/styles/motion.css`, `src/components/reveal.js` | Transitions, placeholders and reduced motion. A shared IntersectionObserver reveals each section once. Transforms keep the header's layout height stable. `Hero.jsx` supplies the swipe handler and `CarGallery.jsx` decodes the next image before showing it. |
| `frontend/public/images/` | Logo, banner and generated illustrations for the six sample listings. The mapping is in `CarCard.jsx`. Real listings use uploaded photos. |
| `backend/tests/`, `frontend/tests/` | API and browser regression tests. |

To add a car field, start in `models/car.py` and `schemas/car_admin.py`. Add a migration, update `frontend/src/admin/CarForm.jsx` and check the payload in `src/api/cars.js`. For public fields, update `schemas/car_public.py` and the card or detail view. Filters also go through `services/car_service.py`, `CarFilters.jsx` and the query parameter list in `Cars.jsx`.

Keep VIN in the admin schema. The public response models deliberately list the fields that can leave the server. The validator rejects the car's VIN in public text, but cannot detect it in photo pixels.

## Configuration

Settings read `backend/.env` at startup. Process environment values take precedence. Empty values are ignored, so older blank contact settings pick up the defaults in `config.py`. Restart Uvicorn after an edit. Changing `.env.example` alone has no effect on existing installs.

```dotenv
SITE_URL=http://127.0.0.1:8000
DOCS_ENABLED=true
ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=
PHONE="0721 453 376"
PHONE_SECONDARY="0743 333 327"
WHATSAPP=+40743333327
ADDRESS="Str. Ana Argeseanu 2, 237410 Slătioara, Județul Olt, România"
OPENING_HOURS=
EMAIL=
DB_PATH=data/rs_cars.db
UPLOADS=uploads
```

The last two lines show the equivalent paths when running from `backend/`. Omit them to use the backend-relative defaults. Explicit relative paths follow the process working directory. Use absolute paths on a server to avoid accidentally creating a new database on the next release.

`SITE_URL` is the exact origin, including the port when needed. Use HTTPS outside loopback and omit any path. `DOCS_ENABLED` defaults to false in code and is true in the development template. It controls `/docs` and `/openapi.json`.

The first number is the quick-call target. Both numbers have separate call links in the home contact section, contact page and footer. WhatsApp uses its own number. Email and hours are hidden until supplied.

The map loads after a click. For the default address, `/api/contact` returns the RS Auto Rulate listing from `SHOWROOM_MAP` in `backend/app/config.py`. The embed uses the Google Maps CID as a string to preserve its digits. The address link opens the shared listing and directions use its marker coordinates. Changing `ADDRESS` switches all three to address search until you update `SHOWROOM_ADDRESS` and `SHOWROOM_MAP` together.

## Accounts and sessions

`python -m app.setup` migrates the database, prompts for a username and a 12–256 character password, and saves an Argon2id hash in `.env` and the new admin row. A supplied `ADMIN_PASSWORD_HASH` can bootstrap the first account without prompting. Both startup and setup skip account creation once an admin exists. With no hash and no account, the catalogue still works.

A successful login sets an eight-hour `rs_session` cookie scoped to `/api`, with HttpOnly and SameSite Strict. HTTPS origins also set Secure. SQLite stores a SHA-256 digest of the random session token. Login and `GET /api/auth/me` return the CSRF token. Send it as `X-CSRF-Token` on protected writes, including search and logout. The server also checks the Origin header when present on writes to admin and auth routes.

Five failed attempts within 15 minutes for either an IP or a case-folded username block further attempts with HTTP 429. The counters live in SQLite and survive restarts.

### Change an existing password

There is no password reset page or dedicated command. Editing `ADMIN_PASSWORD_HASH` leaves existing accounts unchanged. Stop the service and take the backup described below. From `backend/` with the correct environment, run `python` interactively and paste the following function. Call `change_password()` on a separate line after the definition.

```python
from getpass import getpass
from sqlalchemy import delete, select
from sqlalchemy.orm import Session
from app.config import Settings
from app.database import make_engine
from app.models import Admin, AdminSession
from app.services.security import HASHER

def change_password():
    path = Settings().db_path.resolve()
    print(path)
    if not path.is_file():
        raise FileNotFoundError(path)
    name = input("Existing username: ").strip()
    password = getpass("New password: ")
    if not 12 <= len(password) <= 256 or password != getpass("Repeat password: "):
        raise ValueError("Check password length and confirmation")
    with Session(make_engine(path)) as db:
        admin = db.scalars(select(Admin).where(Admin.username == name)).one()
        admin.password_hash = HASHER.hash(password)
        db.execute(delete(AdminSession).where(AdminSession.admin_id == admin.id))
        db.commit()
```

This revokes that account's sessions in the same transaction. Clear the old bootstrap hash in the environment and `.env` so an empty database cannot recreate the old login. Restart and sign in again. A password change does not clear the rate limit.

## HTTP API

All paths below start at the site origin. Use the same browser session for login and subsequent requests. The `/admin` HTML shell is public so the sign-in form can load. FastAPI applies `require_admin` to every `/api/admin` route.

### Public

| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | Database connectivity. |
| `GET /api/contact` | Two phones, WhatsApp, address, hours and email. |
| `GET /api/filters?make=BMW` | Distinct filter options. The optional make narrows the model list. |
| `GET /api/cars` | Paginated cards. |
| `GET /api/cars/{slug}` | Public details, equipment and gallery. |
| `GET /api/cars/{slug}/similar` | Up to four other unsold matches. The UI shows three. |
| `POST /api/auth/login` | JSON with `username` and `password`. |
| `GET /uploads/cars/{file}`, `GET /uploads/thumbnails/{file}` | Processed public images. |
| `GET /robots.txt`, `GET /sitemap.xml` | Crawl rules and page URLs. |

The car list accepts `q`, `make`, `model`, `fuel`, `gearbox`, `body_type`, `status`, `featured` and paired `_min` / `_max` for `price`, `year` and `mileage`. Price filters use whole euros. Stored and returned `price_cents` uses euro cents. Mileage is in kilometres.

`sort` accepts `newest`, `price_asc` and `price_desc`. The default public sort puts sold vehicles last. Pages start at 1. `page_size` defaults to 12 and accepts 1–60. The home page requests six and the catalogue requests nine. The result contains `items`, `page`, `page_size`, `pages` and `total`.

### Authenticated

| Method and path | Purpose |
| --- | --- |
| `GET /api/auth/me`, `POST /api/auth/logout` | Recover the user and CSRF token or end the session. |
| `GET /api/admin/dashboard`, `GET /api/admin/features` | Status counts and equipment options. |
| `GET /api/admin/cars`, `POST /api/admin/search` | Admin filters include VIN in the text search. The UI posts JSON to keep VIN out of URLs and access logs. |
| `GET /api/admin/cars/{id}` | Load a full record for editing. |
| `POST /api/admin/cars`, `PUT /api/admin/cars/{id}` | Create or replace car fields using JSON. |
| `PATCH /api/admin/cars/{id}/status` | Send `{"status":"sold"}`. Other values are `available`, `reserved` and `coming_soon`. |
| `DELETE /api/admin/cars/{id}?confirm=true` | Delete a listing and its photos. |
| `POST /api/admin/cars/{id}/photos` | Append repeated multipart `files` fields. |
| `PUT /api/admin/cars/{id}/photos` | Supply every ID in `photo_ids` and select `main_id`. |
| `DELETE /api/admin/cars/{id}/photos/{photo_id}` | Remove one photo. |
| `POST /api/admin/listings`, `PUT /api/admin/listings/{id}` | Save the car and gallery together, as the admin form does. |

For the combined form, send multipart `data` as a JSON string containing `car`, `updated_at`, `order` and `cover`. Each entry in `order` is a retained photo ID or `null` for the next new `files` part. Omitted old photos are removed. `cover` is a zero-based position or `null` for an empty gallery. Return the original `updated_at` on edit. A stale value gives 409 so one editor cannot silently overwrite another's form. The separate JSON car update lacks this check.

## Vehicle details

The four new fields are optional. Both admin save routes accept them inside the car object. The public detail response at `GET /api/cars/{slug}` includes them. Catalogue cards keep the smaller response. Include all four values on a full edit. Omitting an optional field on PUT resets it to its default.

| Field | JSON example | Meaning |
| --- | --- | --- |
| `first_registration` | `"2021-04"` | Year and month. The form and public card display `04/2021`. The month cannot be in the future or before the manufacture year. |
| `owner_count` | `2` | Non-negative integer. Zero is distinct from unknown. |
| `country_of_origin` | `"România"` | Up to 80 characters. |
| `registered` | `false` | True displays “Da”, false displays “Nu”. |

Use JSON `null` for unknown values. Existing listings start with all four unset. The public page hides blank cards, including the old “Neprecizată” option. A production year alone cannot establish the date of first registration.

`frontend/src/components/VehicleInfo.jsx` owns the card order, icons, expandable description and equipment panel. In `styles/details.css`, cards use one column below 350 px, two from 350 px and three from 1024 px. The description measures the full paragraph when its width or font changes. It only shows a toggle above four lines. Reduced motion disables the transition.

Edit `backend/app/seed.py` for equipment options. Startup adds missing names. Renaming a seeded category or item needs a migration to preserve existing associations. `frontend/src/api/vehicleDetails.js` supplies the category order to both the public panel and the admin checkboxes. Unrecognised categories appear under “Altele”.

## Upgrade an existing RS CARS installation

Revision `b82ea4197d6a` follows `571b2316cebd`. It adds four nullable columns directly to `cars` and renames the existing “Multimedia” category to “Audio și conectivitate” in place. The photo files and feature links keep their IDs. The regular server seeds the additional “Altele” options at startup.

1. Stop the regular server and the optional phone preview. Back up the configured database and uploads together as described below. Save the previous application version and configuration. If rehearsing on a copy, set both `DB_PATH` and `UPLOADS` to the copy and confirm the paths before running migrations.
2. Keep the existing `.env`, database and uploads. Install the updated source and rebuild in `frontend/` with `npm ci` and `npm run build` (use `npm.cmd` in PowerShell). An archive containing a starter database is for a fresh installation only. Never unpack it over existing data.
3. From `backend/`, run the commands below. Check the printed paths before the upgrade. On Linux and macOS use `.venv/bin/python` in place of the Windows executable.

```powershell
.\.venv\Scripts\python.exe -c "from app.config import Settings; s=Settings(); print(s.db_path.resolve(), s.uploads.resolve())"
.\.venv\Scripts\python.exe -m alembic current
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m alembic current
.\.venv\Scripts\python.exe -m alembic check
```

4. Confirm the revision is at head. Run the integrity and foreign key check below. Start the regular server before the phone preview, which opens SQLite read-only. Check an existing gallery and selected equipment. Test edits on the copy, including “Nu” and “Neprecizată”. Skip `app.setup` and `app.seed` on an existing installation.

For rollback, keep a separate copy of the new state first. Restoring the pre-upgrade backup and matching release preserves the old data. Downgrading this revision directly drops the four new columns and their contents and requires SQLite 3.35 or later.

## Data and migrations

SQLite holds cars, equipment links, photo records, admin accounts, sessions and login attempts. A car's slug is generated once so edits preserve shared links. `uploads/cars/` and `uploads/thumbnails/` contain WebP files with generated names. Keep these directories together with their database.

`services/photo_service.py` accepts static JPEG, PNG and WebP files, up to 15 MiB and 32 million pixels each, with 30 photos per car. It checks the extension, MIME and decoded image, applies EXIF orientation, removes metadata and writes versions bounded by 1920 and 640 pixels. Originals are discarded. Keep source photos separately if you will need them again.

Startup, `app.setup` and `app.seed` all upgrade the configured database to Alembic head. Work on a restored copy before starting new code against live data. From `backend/` with `DB_PATH` pointing to the copy, edit the model and generate a new revision.

```sh
python -m alembic current
python -m alembic revision --autogenerate -m "add car field"
```

Read both migration directions. SQLite batch operations can recreate tables. Check foreign keys and indexes, distinguish renames from drop/add pairs and backfill existing rows before requiring a new column. Keep previously applied revisions unchanged. Apply and verify on the copy.

```sh
python -m alembic upgrade head
python -m alembic check
python -m pytest -q
```

### Backup and restore

There is no scheduled backup job. Stop Uvicorn and any other writers first. File deletion and the SQLite commit are separate operations, so a busy copy can pair a listing with the wrong files.

1. Record the deployed Git revision or release archive. Save a private copy of the active configuration. Keep secrets and backups outside the web root.
2. With the service stopped, copy the SQLite database and any adjacent journal, WAL and SHM files plus the entire uploads directory to the same dated backup. Include empty directories. Check that the copied files can be read.
3. For a restore, preserve the current files separately. Restore the matching database and uploads into clean paths. Point `DB_PATH` and `UPLOADS` there and check permissions for the service user. Avoid overlaying a database on another version's journal files.
4. Use the matching application revision. Before startup, check `python -m alembic current` and run the following command from `backend/`. The expected results are `ok` and an empty list.

```sh
python -c "import sqlite3; from app.config import Settings; p=Settings().db_path.resolve(); c=sqlite3.connect(p.as_uri()+'?mode=ro', uri=True); print(c.execute('PRAGMA integrity_check').fetchone()[0], c.execute('PRAGMA foreign_key_check').fetchall())"
```

Start the service and check login, one thumbnail and its full-size image. A restore brings back old passwords and any sessions still within their expiry window. Review account access before reopening the site.

## Deploy, update and roll back

This repository contains no hosting account settings, service unit, proxy configuration or deployment pipeline. The procedure below assumes a single server with persistent local storage, a process manager and a TLS reverse proxy on the same host. A static host alone cannot run authentication, uploads or per-car metadata.

1. Prepare a separate release directory containing both folders. Install dependencies and build as in the local setup. Keep the Python environment and compiled frontend with that release.
2. Configure `backend/.env` or the service environment. Set `SITE_URL` to the public origin, for example `https://cars.example.org`, and `DOCS_ENABLED=false`. Use persistent paths outside the release, for example `DB_PATH=/srv/rs-cars/data/rs_cars.db` and `UPLOADS=/srv/rs-cars/uploads`. Grant the service account write access to the data directory and uploads. On first install run `python -m app.setup` there. Skip `app.seed`.
3. Run the following process from `backend/` with its virtual environment. One worker keeps startup migrations and SQLite writes simple.

```sh
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1 --proxy-headers --forwarded-allow-ips=127.0.0.1
```

4. Forward all paths to Uvicorn. Preserve the public host and origin. Have the proxy replace forwarded client IP and scheme headers with trusted values so the login limiter sees individual IPs. Preserve `Content-Length` for uploads. The application's multipart limit is 451 MiB including overhead. A smaller proxy limit restricts batches earlier. Keep admin and auth responses out of shared caches.
5. Check `/api/health`, `/api/contact`, `/`, `/admin`, a direct `/masini/{slug}` link and its HTML `og:image`. Request `/api/admin/dashboard` without a cookie and expect 401. Check that the sitemap uses the public host.

For an update, build and test in a new directory first. Keep the previous release. Stop the service, take the paired backup, point the new release at the persistent paths and run `python -m alembic upgrade head` from its backend. Switch the service working directory and interpreter to that release. Restart and repeat the checks before allowing edits.

For rollback, stop the new process. If the schema and file format are compatible, switch the working directory and interpreter back and keep current data. Otherwise save the failed state, restore the pre-update database and uploads together with the old configuration, then run the previous release. Restoring a snapshot loses later edits. Reconcile them from the saved copy before reopening writes.

## Tests and common problems

Run `python -m pytest -q` in `backend/`. In `frontend/` run `npm run build` followed by `npm test`. Use `npm run test:public` or `npm run test:admin` for one suite. The browser runner starts a temporary FastAPI server with a disposable database, photos and credentials. It expects `backend/.venv`. It uses Chrome at the configured Windows path when present. Otherwise run `npx playwright install chromium` first.

- A plain title and description or a missing admin page usually means the build is absent. Rebuild and restart FastAPI. The browser tests use the compiled files too.
- A 403 after login or on save usually means the browser origin differs from `SITE_URL` or the CSRF token belongs to an older session. Check `localhost` versus `127.0.0.1`, the scheme and port. Sign in again on the configured origin.
- A 409 on save can mean a duplicate VIN or a stale form. Copy unsaved edits before reloading. A 411 or 413 on uploads can mean missing length, oversized files or a proxy limit. HEIC is unsupported.
- DEMO cars are visible in the catalogue. They are excluded from the sitemap and have `noindex` detail pages. Remove them through admin before publishing a database used for demos.
- Opening hours and email are still empty. The privacy and cookie text in `Information.jsx` has no company registration details or hosting-specific disclosures.
- The backend test client currently emits a Starlette deprecation warning about `httpx`. The pinned versions still run the suite.
