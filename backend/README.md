# RS CARS · Backend

Backend în Python 3.12, FastAPI, SQLAlchemy și SQLite. API-ul catalogului răspunde în JSON. După compilarea frontend-ului, serviciul oferă site-ul la / și panoul la /admin. Vezi și ghidul din directorul principal pentru etapa 3.

## Pornire pe Windows

Deschide PowerShell în folderul backend. Dacă ai deja mediul local .venv pregătit și catalogul DEMO, poți trece direct la configurarea administratorului. Pentru o copie nouă din arhivă rulează comenzile de mai jos cu Python 3.12 instalat.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m app.seed
```

Ultima comandă adaugă șase mașini DEMO fără fotografii. Este opțională. La pornire se creează automat baza SQLite, tabelele, directoarele pentru fotografii și cele 28 de dotări. Mașinile DEMO nu sunt introduse automat la fiecare pornire. Dacă vrei o bază nouă pentru publicare, folosește un fișier SQLite separat și omite pasul de populare DEMO.

## Configurarea administratorului

```powershell
.\.venv\Scripts\python.exe -m app.setup
```

Alege numele de utilizator și o parolă de 12–256 de caractere. Parola nu se afișează la tastare. Comanda salvează în .env utilizatorul și hash-ul Argon2id, apoi inițializează contul în SQLite. Poți configura direct ADMIN_USERNAME și ADMIN_PASSWORD_HASH în .env înainte de prima pornire. Dacă baza conține deja un administrator, configurarea inițială nu îi modifică parola. Nu există un cont cu parolă implicită. Fără configurare, catalogul rămâne accesibil, dar autentificarea nu este posibilă.

## Pornirea serviciului local

Dacă serverul este deja pornit, nu porni încă o instanță. Pentru pornirile ulterioare, deschide porneste.bat sau rulează comanda de mai jos. Folosește Ctrl+C în terminalul serverului pentru oprire.

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers
```

- [Verifică serviciul](http://127.0.0.1:8000/api/health) și urmărește câmpul status cu valoarea ok.
- [Deschide catalogul](http://127.0.0.1:8000/api/cars) și caută total egal cu 6 după popularea DEMO.
- [Testează filtrele](http://127.0.0.1:8000/api/cars?make=BMW&price_max=23000) și verifică rezultatul BMW 320d.
- [Deschide documentația interactivă](http://127.0.0.1:8000/docs) pentru apeluri API. Interfața Swagger folosește resurse de pe un CDN.
- [Verifică protecția panoului](http://127.0.0.1:8000/api/admin/dashboard) într-o fereastră privată. Răspunsul așteptat este 401.

## Probă de administrare în Swagger

1. Deschide POST /api/auth/login, apasă „Try it out”, completează username și password, apoi „Execute”. Folosește exclusiv adresa 127.0.0.1 de mai sus, pentru a corespunde cu SITE_URL.
2. Browserul păstrează cookie-ul HttpOnly. Copiază câmpul csrf_token primit. Îl poți recupera prin GET /api/auth/me.
3. Execută GET /api/admin/dashboard. Cu anunțurile DEMO inițiale sunt trei disponibile, una rezervată, una vândută și una în curând.
4. În POST /api/admin/cars introdu tokenul în antetul x-csrf-token și folosește obiectul de mai jos. Exemplul creează un anunț obișnuit. Șterge-l la final.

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
  "feature_ids": [1, 3]
}
```

5. În POST /api/admin/cars/{car_id}/photos trimite una sau mai multe fotografii cu parametrul files. Sunt acceptate JPEG, PNG și WebP statice de maximum 15 MiB și 32 megapixeli fiecare, în limita a 30 pe mașină. Serverul salvează două versiuni WebP de maximum 1920 și 640 px, fără original. Evită cadrele în care seria VIN este lizibilă. Nu există recunoaștere automată a textului din fotografii.
6. PUT pe aceeași adresă acceptă câmpurile photo_ids cu lista completă a identificatorilor în ordinea dorită și main_id cu identificatorul copertei. PATCH /api/admin/cars/{car_id}/status acceptă de exemplu `{"status":"sold"}`.
7. Verifică GET /api/cars/{slug}, pagina HTML de previzualizare /masini/{slug} și /sitemap.xml. Anunțurile DEMO au noindex și sunt omise din sitemap. Previzualizarea Facebook reală necesită un domeniu public și o fotografie.
8. Șterge exemplul prin DELETE /api/admin/cars/{car_id} cu confirm=true. Execută POST /api/auth/logout. Pentru toate modificările după autentificare este necesar antetul x-csrf-token.

Prețurile din anunțuri sunt stocate în eurocenți. Filtrele price_min și price_max folosesc euro întregi. Valorile status sunt available, reserved, sold și coming_soon. Sortarea acceptă newest, price_asc și price_desc. Paginarea folosește page și page_size.

## Verificări automate

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m alembic check
.\.venv\Scripts\python.exe -m pip check
```

Testele folosesc baze și fotografii temporare. Migrarea inițială se află în alembic/versions. Fă o copie a bazei data/rs_cars.db și a directorului uploads înainte de actualizări.

## Configurare pentru etapele următoare

În .env completează PHONE, WHATSAPP, ADDRESS, OPENING_HOURS și EMAIL când sunt disponibile. Repornește serviciul după modificări de configurare. Pentru producție setează SITE_URL la originea HTTPS, DOCS_ENABLED=false și folosește un proxy configurat să transmită corect IP-ul clientului. Sesiunile expiră după 8 ore. După 5 eșecuri în 15 minute, autentificarea este limitată pentru adresa IP și separat pentru utilizator.

Nu distribui fișierul .env, baza de date, jurnalele sau fotografiile private. Arhiva include numai sursele, configurația exemplu și testele.
