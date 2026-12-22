from html import escape
import json
from xml.etree import ElementTree as ET

from fastapi import APIRouter, Depends, Request, Response
from fastapi.responses import HTMLResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import ROOT
from ..database import get_db
from ..models import Car

router = APIRouter(include_in_schema=False)
PAGES = {
    "/": ("RS CARS | Autoturisme rulate", "Descoperă mașinile de la RS CARS. Caută după marcă, model și buget și compară fotografii, dotări și prețuri."),
    "/masini": ("Mașini de vânzare | RS CARS", "Explorează catalogul RS CARS după preț, an, kilometraj, caroserie, combustibil și cutie de viteze."),
    "/despre-noi": ("Despre noi | RS CARS", "Află cum poți alege o mașină din parcul auto RS CARS și cum stabilești o vizionare."),
    "/contact": ("Contact | RS CARS", "Ia legătura cu echipa RS CARS pentru detalii despre un autoturism sau pentru o vizionare."),
    "/confidentialitate": ("Confidențialitate | RS CARS", "Cum sunt folosite informațiile atunci când vizitezi site-ul RS CARS."),
    "/cookies": ("Politica de cookie-uri | RS CARS", "Detalii despre cookie-urile și serviciile externe folosite de RS CARS."),
}
AVAILABILITY = {"available":"InStock", "sold":"SoldOut"}


@router.get("/sitemap.xml")
def sitemap(request: Request, db: Session = Depends(get_db)):
    origin = request.app.state.settings.site_url
    root = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for path in PAGES:
        ET.SubElement(ET.SubElement(root, "url"), "loc").text = origin + path
    for slug, updated in db.execute(select(Car.slug, Car.updated_at).where(~Car.is_demo)):
        node = ET.SubElement(root, "url")
        ET.SubElement(node, "loc").text = origin + "/masini/" + slug
        ET.SubElement(node, "lastmod").text = updated.date().isoformat()
    return Response(ET.tostring(root, encoding="utf-8", xml_declaration=True), media_type="application/xml")


@router.get("/robots.txt")
def robots(request: Request):
    return Response("User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: " +
                    request.app.state.settings.site_url + "/sitemap.xml\n", media_type="text/plain")


def render(origin, path, title, description, image="/images/showroom-0.webp",
           noindex=False, structured=None, status=200):
    url = escape(origin + path)
    title, description = escape(title), escape(description)
    head = f"""<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{url}">
<meta property="og:url" content="{url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ro_RO">
<meta property="og:site_name" content="RS CARS">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:image" content="{escape(origin + image)}">"""
    if path == "/":
        head += '<link rel="preload" as="image" href="/images/showroom-0.webp" fetchpriority="high">'
    if noindex:
        head += '<meta name="robots" content="noindex">'
    if structured:
        data = json.dumps(structured, ensure_ascii=False).replace("<", "\\u003c")
        head += f'<script type="application/ld+json">{data}</script>'
    index = ROOT.parent / "frontend" / "dist" / "index.html"
    if index.is_file():
        html = index.read_text(encoding="utf-8").replace("<title>RS CARS</title>", head, 1)
    else:
        html = (f'<!doctype html><html lang="ro"><head><meta charset="utf-8">{head}</head>'
                f'<body><h1>{title}</h1><p>{description}</p></body></html>')
    return HTMLResponse(html, status_code=status, headers={"Cache-Control": "no-cache"})


def missing(origin):
    return render(origin, "/404", "Pagina nu a fost găsită | RS CARS",
                  "Acest anunț sau această pagină nu mai este disponibilă.", noindex=True, status=404)


@router.api_route("/masini/{slug}", methods=["GET", "HEAD"])
def preview(slug: str, request: Request, db: Session = Depends(get_db)):
    origin = request.app.state.settings.site_url
    car = db.scalar(select(Car).where(Car.slug == slug))
    if not car:
        return missing(origin)
    path = "/masini/" + car.slug
    name = " ".join(filter(None, ["DEMO" if car.is_demo else "", car.make, car.model,
                                  car.version, str(car.year)]))
    title = f"{name} – {car.power_hp} CP | RS CARS"
    price = f"{car.price_cents // 100:,}".replace(",", ".")
    if car.price_cents % 100:
        price += f",{car.price_cents % 100:02d}"
    mileage = f"{car.mileage:,}".replace(",", ".")
    desc = f"{name} • {mileage} km • {car.fuel} • {car.gearbox} • {price} €"
    image = car.main_photo.url if car.main_photo else "/images/logo.webp"
    schema = {
        "@context": "https://schema.org", "@type": "Car", "name": name, "description": desc,
        "brand": {"@type": "Brand", "name": car.make}, "model": car.model,
        "vehicleModelDate": str(car.year), "fuelType": car.fuel, "url": origin + path,
        "mileageFromOdometer": {"@type": "QuantitativeValue", "value": car.mileage, "unitCode": "KMT"},
        "offers": {"@type": "Offer", "priceCurrency": "EUR", "price": f"{car.price_cents/100:.2f}",
                   "itemCondition": "https://schema.org/UsedCondition", "url": origin + path}
    }
    if car.status in ("available", "sold"):
        schema["offers"]["availability"] = "https://schema.org/" + AVAILABILITY[car.status]
    if car.main_photo:
        schema["image"] = origin + image
    return render(origin, path, title, desc, image, car.is_demo, None if car.is_demo else schema)


def public_page(request: Request):
    path = request.url.path
    return render(request.app.state.settings.site_url, path, *PAGES[path])


for page in PAGES:
    router.add_api_route(page, public_page, methods=["GET", "HEAD"])
