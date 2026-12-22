# RS CARS · Etapa 3

Aplicația include site-ul public, panoul de administrare React și serviciul FastAPI. În arhivă sunt incluse sursele și interfața compilată din frontend/dist. Pentru a porni versiunea compilată este suficient Python 3.12 cu dependențele din backend/requirements.txt.

## Testarea site-ului public

1. Intră pe [pagina principală](http://127.0.0.1:8000/). Dacă serviciul este oprit, deschide backend/porneste.bat. Pe o instalare nouă urmează întâi instrucțiunile din secțiunea „Instalare nouă din ZIP”.
2. Selectează BMW, modelul 320d și un buget de 25.000 €. Cu exemplele DEMO, căutarea va returna un singur anunț.
3. Deschide [catalogul](http://127.0.0.1:8000/masini). Aplică mai multe filtre, apoi schimbă ordinea prețurilor. Poți trimite linkul cu filtrele aplicate. O pagină conține cel mult nouă anunțuri.
4. Deschide un anunț. Verifică imaginile, mărirea, specificațiile, dotările, descrierea și linkul către videoclip dacă există. Pe telefon, glisează în galerie. Pe desktop poți folosi și săgețile tastaturii după deschiderea fotografiei.
5. Folosește „Copiază linkul” și deschide adresa într-o filă nouă. Modificările salvate în admin apar la reîncărcarea paginii. Autoturismele vândute sunt ultimele la sortarea implicită.
6. Deschide [Contact](http://127.0.0.1:8000/contact), [Despre noi](http://127.0.0.1:8000/despre-noi) și linkurile din subsol. Secțiunea de contact folosește profilurile sociale până la completarea datelor.

## Înainte de publicare

Completează în backend/.env variabilele PHONE și WHATSAPP cu numere în format internațional, ADDRESS cu adresa completă, OPENING_HOURS cu programul și EMAIL cu adresa publică. Repornește serviciul după modificări. Fără numere, butoanele oferă contact prin Facebook. Harta apare după completarea adresei și se încarcă doar la cererea vizitatorului. Mesajele WhatsApp pot fi modificate înainte de trimitere.

Fotografiile din banner și ilustrațiile DEMO sunt generate. Pentru anunțurile reale, interfața folosește exclusiv fotografiile încărcate de administrator. Șterge anunțurile DEMO înainte de lansare sau începe cu o bază nouă, fără app.seed. Exemplele nu sunt incluse în sitemap și sunt marcate noindex.

Pentru publicare, configurează SITE_URL cu domeniul HTTPS, dezactivează DOCS_ENABLED și verifică previzualizarea linkurilor de pe domeniul public. Paginile despre confidențialitate și cookie-uri sunt texte de lucru care trebuie completate cu identitatea firmei și revizuite în funcție de găzduire și serviciile folosite. Publicarea este prevăzută în etapa 4.

## Pe calculatorul unde a fost pregătit proiectul

1. Pentru administrare, deschide backend/configureaza-admin.bat. Alege numele de utilizator și o parolă de 12–256 de caractere, apoi repetă parola. La tastare parola rămâne invizibilă. Nu există parolă implicită. Dacă ai creat deja contul, acest pas nu îl modifică.
2. Deschide [panoul RS CARS](http://127.0.0.1:8000/admin). Dacă serviciul este oprit, pornește backend/porneste.bat și lasă terminalul deschis. Folosește aceeași adresă ca în SITE_URL.
3. Autentifică-te. În Panou general, apasă o statistică pentru a vedea mașinile din categoria respectivă sau intră la Autoturisme. Mașinile DEMO folosesc în listă imagini ilustrative generate. Ele nu au fotografii reale în galerie. Când adaugi o fotografie, coperta ta înlocuiește ilustrația.

Interfața funcționează pe ecrane mici. Adresa 127.0.0.1 funcționează numai pe calculatorul pe care rulează serviciul. Pentru acces de pe un telefon separat se va configura adresa HTTPS în etapa de publicare. Nu expune serverul local pe internet.

## Probă practică

1. Apasă „Adaugă mașină” și încearcă „Salvează” pentru a vedea rubricile obligatorii. Introdu suma în euro fără separator de mii, de exemplu 15900,50.
2. Completează datele, alege dotări și selectează două fotografii JPG, PNG sau WebP. Fiecare fotografie poate avea maximum 15 MiB și 32 megapixeli. Poți încărca 30 în total. Pe telefon, folosește săgețile pentru ordine și steaua pentru copertă.
3. Salvează și caută anunțul în Autoturisme. Schimbă starea direct din listă. Verifică numărătoarea din Panou general.
4. Redeschide anunțul cu pictograma creion. Schimbă prețul, apoi salvează. La ieșirea dintr-un formular modificat poți renunța sau continua editarea. Dacă sesiunea expiră, reconectează-te cu același cont fără a reîncărca pagina, apoi apasă din nou „Salvează”.
5. Șterge doar anunțul de probă și confirmă. Deconectează-te cu pictograma din dreapta sus. O nouă accesare a paginii /admin trebuie să ceară autentificarea.

Anunțurile adăugate manual sunt reale și apar imediat în API-ul public. Nu pune VIN-ul în textul public sau în fotografii. Folosește câmpul privat din „Date interne”.

## Instalare nouă din ZIP, pe Windows

Instalează Python 3.12 și extrage arhiva într-un folder nou. Rulează comenzile de mai jos în PowerShell, din directorul principal. Pentru o bază fără exemple, omite comanda app.seed.

```powershell
Set-Location backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m app.seed
.\.venv\Scripts\python.exe -m app.setup
.\porneste.bat
```

Dacă folosești Linux, utilizează python3.12 și executabilul .venv/bin/python. Pornește serviciul cu `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers` în mediul virtual din backend.

## Dezvoltare și teste

Din directorul principal al proiectului rulează comenzile următoare. Sunt necesare Node.js 22.12+ sau 24, npm și Chrome pentru teste. Dacă nu ai Chrome, instalează Chromium cu `npx playwright install chromium` după npm ci.

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m pytest -q
Set-Location ..\frontend
npm.cmd ci
npm.cmd run build
npm.cmd test
```

Testele folosesc un cont generat și baze temporare. Testele Playwright pornesc și opresc automat un server separat și pun capturile în frontend/test-results. Poți rula separat `npm.cmd run test:public` sau `npm.cmd run test:admin`. Pentru dezvoltare, cu backend-ul pornit, rulează `npm.cmd run dev` din frontend și accesează http://127.0.0.1:5173/. Pentru verificarea metadatelor folosește serverul FastAPI de pe portul 8000, după compilare.

## Date și acces

Contul se inițializează din .env. Parola se păstrează exclusiv sub formă de hash Argon2id. Nu distribui .env, jurnalele, baza de date sau directorul uploads. Păstrează copii de siguranță pentru backend/data și backend/uploads. Vezi și [ghidul API](backend/README.md).
