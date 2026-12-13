#!/usr/bin/env python3
"""Génère les fiches arrêts (arrets/*.html) à partir du GTFS officiel de la CTS.

Usage :
  python tools/gen_arrets.py chemin/vers/google_transit.zip            # crée seulement les fiches manquantes
  python tools/gen_arrets.py chemin/vers/google_transit.zip --refresh  # regénère toutes les fiches

Le style (CSS, bandeau, pied de page) est repris d'une fiche de référence
existante, pour que toutes les fiches restent identiques visuellement.
Uniquement la bibliothèque standard Python.
"""
import csv, datetime as dt, glob, html, io, json, math, os, re, statistics, sys, unicodedata, zipfile
from collections import defaultdict, Counter

SITE = "https://strassgo.fr"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "arrets", "homme-de-fer-tram-bus-strasbourg.html")

esc = lambda s: html.escape(str(s), quote=True)


def slugify(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def hm(sec):
    h, m = divmod(sec // 60, 60)
    return f"{h % 24}h{m:02d}"


def secs(t):
    h, m, s = (int(x) for x in t.strip().split(":"))
    return h * 3600 + m * 60 + s


def dist(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    x = (lo2 - lo1) * math.cos((la1 + la2) / 2)
    return 6371000 * math.hypot(x, la2 - la1)


def read(z, name):
    if name not in z.namelist():
        return []
    return list(csv.DictReader(io.TextIOWrapper(z.open(name), encoding="utf-8-sig")))


# ---------------------------------------------------------------- calendrier
def active_services(cal, cal_dates, day):
    ds, wd = day.strftime("%Y%m%d"), ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"][day.weekday()]
    on = {c["service_id"] for c in cal if c["start_date"] <= ds <= c["end_date"] and c.get(wd) == "1"}
    for c in cal_dates:
        if c["date"] == ds:
            (on.add if c["exception_type"] == "1" else on.discard)(c["service_id"])
    return on


def pick_days(cal, cal_dates, trips_by_service):
    dates = [c["start_date"] for c in cal] + [c["date"] for c in cal_dates]
    start = max(dt.date.today(), dt.datetime.strptime(min(dates), "%Y%m%d").date()) if dates else dt.date.today()
    best = {}
    for i in range(35):
        d = start + dt.timedelta(days=i)
        kind = "sem" if d.weekday() in (1, 2, 3) else "sam" if d.weekday() == 5 else "dim" if d.weekday() == 6 else None
        if not kind:
            continue
        n = sum(trips_by_service.get(s, 0) for s in active_services(cal, cal_dates, d))
        if n > best.get(kind, (None, -1))[1]:
            best[kind] = (d, n)
    return {k: v[0] for k, v in best.items()}


# ---------------------------------------------------------------- données site
def existing_slugs():
    """Nom d'arrêt -> slug, d'après la liste A à Z (fait foi pour les liens déjà publiés)."""
    p = os.path.join(ROOT, "arrets-strasbourg.html")
    if not os.path.exists(p):
        return {}
    s = open(p, encoding="utf-8").read()
    return {html.unescape(n): f for f, n in re.findall(r'href="https://strassgo\.fr/arrets/([^"]+)-tram-bus-strasbourg\.html">(.*?)</a>', s)}


def parkings():
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, "parkings", "*.html"))):
        s = open(f, encoding="utf-8").read()
        la, lo = re.search(r'"latitude":\s*([\d.]+)', s), re.search(r'"longitude":\s*([\d.]+)', s)
        h1 = re.search(r"<h1>(.*?)</h1>", s)
        if not (la and lo and h1):
            continue
        name = html.unescape(re.sub(r"<[^>]+>", "", h1.group(1))).split(" à Strasbourg")[0].split(" Strasbourg :")[0]
        out.append((name, (float(la.group(1)), float(lo.group(1))), f"{SITE}/parkings/{os.path.basename(f)}"))
    return out


def template():
    s = open(REF, encoding="utf-8").read()
    css = re.search(r"<style>.*?</style>", s, re.S).group(0)
    head_links = s[s.find('<link rel="icon"'):s.find("<style>")]
    header = s[s.find("<body>") + 6:s.find("<main")].strip()
    footer = s[s.find("<footer"):s.find("</footer>") + 9]
    return css, head_links, header, footer


# ---------------------------------------------------------------- calcul
def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    refresh = "--refresh" in sys.argv
    z = zipfile.ZipFile(sys.argv[1])
    stops = read(z, "stops.txt")
    routes = {r["route_id"]: r for r in read(z, "routes.txt")}
    trips = {t["trip_id"]: t for t in read(z, "trips.txt")}
    cal, cal_dates = read(z, "calendar.txt"), read(z, "calendar_dates.txt")
    trips_by_service = Counter(t["service_id"] for t in trips.values())
    days = pick_days(cal, cal_dates, trips_by_service)
    active = {k: active_services(cal, cal_dates, d) for k, d in days.items()}
    print("Jours de référence :", {k: str(v) for k, v in days.items()})

    # Quais (location_type 0/vide) regroupés par nom exact, comme les fiches existantes
    quay = {s["stop_id"]: s for s in stops if s.get("location_type", "0") in ("", "0")}
    by_name = defaultdict(list)
    for s in quay.values():
        by_name[s["stop_name"].strip()].append(s)

    # Passages : (nom, route, direction) -> {jour: [secondes]}
    deps = defaultdict(lambda: defaultdict(list))
    seq = defaultdict(list)  # trip -> [(seq, nom)] pour arrêts précédents / suivants
    last_name = {}
    with z.open("stop_times.txt") as fh:
        for r in csv.DictReader(io.TextIOWrapper(fh, encoding="utf-8-sig")):
            t = trips.get(r["trip_id"])
            q = quay.get(r["stop_id"])
            if not t or not q or not (r.get("departure_time") or r.get("arrival_time")):
                continue
            name = q["stop_name"].strip()
            seq[r["trip_id"]].append((int(r["stop_sequence"]), name, secs(r.get("departure_time") or r["arrival_time"])))
    for tid, lst in seq.items():
        lst.sort()
        t = trips[tid]
        head = (t.get("trip_headsign") or "").strip() or lst[-1][1]
        kinds = [k for k, srv in active.items() if t["service_id"] in srv]
        for i, (_, name, sec) in enumerate(lst[:-1]):  # pas de départ au terminus
            if name == head:
                continue
            for k in kinds:
                deps[(name, t["route_id"], head)][k].append(sec)
    # voisins sur chaque ligne (trajet le plus long = itinéraire de référence)
    longest = {}
    for tid, lst in seq.items():
        key = (trips[tid]["route_id"], trips[tid].get("direction_id", "0"))
        if len(lst) > len(longest.get(key, [])):
            longest[key] = [n for _, n, _ in lst]
    neighbours = defaultdict(dict)  # name -> route_id -> (prev, next)
    for (rid, _), names in longest.items():
        for i, n in enumerate(names):
            if rid not in neighbours[n]:
                neighbours[n][rid] = (names[i - 1] if i else None, names[i + 1] if i + 1 < len(names) else None)

    def label(r):
        return ("Tram " if r.get("route_type") == "0" else "Bus ") + r["route_short_name"]

    def line_url(r):
        f = f"lignes/{'tram' if r.get('route_type') == '0' else 'bus'}-{slugify(r['route_short_name'])}-strasbourg.html"
        return f"{SITE}/{f}" if os.path.exists(os.path.join(ROOT, f)) else None

    def freq(times):
        day = sorted(t for t in times if 7 * 3600 <= t <= 19 * 3600)
        gaps = [b - a for a, b in zip(day, day[1:]) if b > a]
        return round(statistics.median(gaps) / 60) if len(gaps) >= 3 else None

    known = existing_slugs()
    used, slug_of = set(), {}
    for name in sorted(by_name, key=lambda n: (n not in known, n)):
        base = known.get(name) or slugify(name)
        s, i = base, 2
        while s in used:
            s, i = f"{base}-{i}", i + 1
        used.add(s)
        slug_of[name] = s
    url_of = lambda n: f"{SITE}/arrets/{slug_of[n]}-tram-bus-strasbourg.html"

    groups = {}
    for name, qs in by_name.items():
        rows = [(rid, head, d) for (n, rid, head), d in deps.items() if n == name and any(d.get(k) for k in ("sem", "sam", "dim"))]
        if not rows:
            continue
        pos = (statistics.mean(float(q["stop_lat"]) for q in qs), statistics.mean(float(q["stop_lon"]) for q in qs))
        groups[name] = {"pos": pos, "quays": len(qs), "rows": rows,
                        "wheel": Counter(q.get("wheelchair_boarding", "") for q in qs)}

    css, head_links, header, footer = template()
    pk = parkings()
    today = dt.date.today().isoformat()
    os.makedirs(os.path.join(ROOT, "arrets"), exist_ok=True)
    made = skipped = 0
    order = lambda rid: (routes[rid].get("route_type") != "0", len(routes[rid]["route_short_name"]), routes[rid]["route_short_name"])

    for name, g in sorted(groups.items()):
        path = os.path.join(ROOT, "arrets", f"{slug_of[name]}-tram-bus-strasbourg.html")
        if os.path.exists(path) and not refresh:
            skipped += 1
            continue
        rids = sorted({r for r, _, _ in g["rows"]}, key=order)
        types = {routes[r].get("route_type") for r in rids}
        mode = "tram et bus" if types >= {"0", "3"} else "tram" if types == {"0"} else "bus"
        lines_txt = ", ".join(label(routes[r]) for r in rids)
        title = f"Arrêt {name} Strasbourg : horaires {mode}, lignes et GPS"
        desc = f"Horaires {mode} à l’arrêt {name} (Strasbourg) : lignes {lines_txt}, premier et dernier départ, fréquence, GPS et prochains passages en direct."
        url = url_of(name)

        trs, all_sem, freqs = [], [], []
        for rid, head, d in sorted(g["rows"], key=lambda x: (order(x[0]), x[1])):
            r = routes[rid]
            sem = sorted(d.get("sem", []))
            all_sem += sem
            f = freq(sem)
            if f:
                freqs.append(f)
            col, txt = "#" + (r.get("route_color") or "666666"), "#" + (r.get("route_text_color") or "FFFFFF")
            badge = f'<span class="ln" style="background:{col.upper()};color:{txt.upper()}">{esc(r["route_short_name"])}</span>'
            lu = line_url(r)
            trs.append(f'<tr><td>{f"<a href={chr(34)}{lu}{chr(34)}>{badge}</a>" if lu else badge}</td><td>{esc(head)}</td>'
                       f'<td>{f"{hm(sem[0])} → {hm(sem[-1])}" if sem else "—"}</td><td>{len(sem) or "—"}</td>'
                       f'<td>{f"{f} min" if f else "—"}</td><td>{len(d.get("sam", [])) or "—"}</td><td>{len(d.get("dim", [])) or "—"}</td></tr>')
        all_sem.sort()
        if all_sem:
            lead_t = f"En semaine, le premier départ est à {hm(all_sem[0])} et le dernier à {hm(all_sem[-1])}, soit {len(all_sem)} passages par jour, toutes lignes et directions confondues"
            lead_t += f", jusqu’à un toutes les {min(freqs)} minutes en journée." if freqs else "."
        else:
            lead_t = "Cet arrêt n’est desservi que le week-end : consultez le tableau pour les horaires du samedi et du dimanche."

        lat, lon = g["pos"]
        wheel = g["wheel"]
        access = ""
        if wheel.get("1", 0) == g["quays"]:
            access = " Accessible aux fauteuils roulants selon la CTS."
        elif wheel.get("1"):
            access = " Une partie des quais est accessible aux fauteuils roulants selon la CTS."

        near = sorted(((dist(g["pos"], o["pos"]), n) for n, o in groups.items() if n != name), key=lambda x: x[0])
        near = [(d_, n) for d_, n in near if d_ <= 600][:8]
        near_pk = sorted(((dist(g["pos"], p[1]), p) for p in pk), key=lambda x: x[0])
        near_pk = [(d_, p) for d_, p in near_pk if d_ <= 700][:4]
        rnd = lambda m: f"{int(round(m / 10.0) * 10)} m"

        lines_nav = "".join(
            f'<a href="{line_url(routes[r]) or SITE + "/" + ("tram" if routes[r].get("route_type") == "0" else "bus") + "-strasbourg.html"}">{esc(label(routes[r]))}'
            f'{" · " + esc(routes[r]["route_long_name"]) if routes[r].get("route_long_name") else ""}</a>' for r in rids)

        seq_items = []
        for r in rids:
            pv, nx = neighbours.get(name, {}).get(r, (None, None))
            parts = []
            if pv and pv in slug_of and pv in groups:
                parts.append(f'arrêt précédent <a href="{url_of(pv)}">{esc(pv)}</a>')
            if nx and nx in slug_of and nx in groups:
                parts.append(f'arrêt suivant <a href="{url_of(nx)}">{esc(nx)}</a>')
            if parts:
                seq_items.append(f"<li><b>{esc(label(routes[r]))}</b> : {' · '.join(parts)}</li>")

        first_last = (f"En semaine, le premier départ à {name} est à {hm(all_sem[0])} et le dernier à {hm(all_sem[-1])} (horaires théoriques CTS)."
                      if all_sem else f"{name} n’est desservi que le week-end ; les horaires figurent dans le tableau.")
        faq = [
            (f"Quelles lignes passent à l’arrêt {name} à Strasbourg ?", f"Les lignes {lines_txt} desservent l’arrêt {name}."),
            (f"À quelle heure passe le premier et le dernier tram ou bus à {name} ?", first_last),
        ]
        if freqs:
            faq.append((f"Combien de temps entre deux passages à {name} ?",
                        f"En journée en semaine, il y a un passage environ toutes les {min(freqs)} minutes sur la ligne la plus fréquente à {name}. Le détail par ligne figure dans le tableau ci-dessus."))
        if near_pk:
            faq.append((f"Où se garer près de l’arrêt {name} ?", f"Le parking le plus proche est {near_pk[0][1][0]}, à environ {rnd(near_pk[0][0])} de l’arrêt."))
        faq.append((f"Comment voir l’attente en temps réel à {name} ?",
                     f"Ouvrez l’application gratuite Strass Go : elle affiche en direct les prochains passages des trams et bus CTS à {name}, sans compte ni publicité."))

        ld = {"@context": "https://schema.org", "@graph": [
            {"@type": "WebPage", "@id": url + "#webpage", "url": url, "name": title, "description": desc, "inLanguage": "fr-FR",
             "isPartOf": {"@type": "WebSite", "name": "Strass Go", "alternateName": ["StrassGo", "Strass-Go", "Stras Go"], "url": SITE + "/"},
             "primaryImageOfPage": {"@type": "ImageObject", "url": SITE + "/og-preview.png"}, "dateModified": today},
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Strass Go", "item": SITE + "/"},
                {"@type": "ListItem", "position": 2, "name": "Arrêts de Strasbourg", "item": SITE + "/arrets-strasbourg.html"},
                {"@type": "ListItem", "position": 3, "name": name, "item": url}]},
            {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]},
            {"@type": "BusStop" if mode == "bus" else "TrainStation" if mode == "tram" else "Place", "name": f"Arrêt {name}",
             "geo": {"@type": "GeoCoordinates", "latitude": round(lat, 6), "longitude": round(lon, 6)},
             "address": {"@type": "PostalAddress", "addressLocality": "Strasbourg", "addressCountry": "FR"}}]}

        kick = {"tram": "Arrêt de tram", "bus": "Arrêt de bus"}.get(mode, "Arrêt de tram et bus")
        body = [f'<span class="kick">{kick}</span>',
                f'<h1>Arrêt {esc(name)} à Strasbourg : horaires {mode}, lignes et GPS</h1>',
                f'<p class="lead">L’arrêt <b>{esc(name)}</b> à Strasbourg est desservi par {esc(lines_txt)}. {esc(lead_t)}</p>',
                f'<div class="card"><h2>Lignes et horaires à l’arrêt {esc(name)}</h2><div class="tw"><table class="tbl"><thead><tr><th>Ligne</th><th>Direction</th><th>Semaine (1er → dernier)</th><th>Passages</th><th>Fréquence</th><th>Sam.</th><th>Dim.</th></tr></thead><tbody>{"".join(trs)}</tbody></table></div>'
                f'<p style="font-size:12.5px;color:var(--ink3)">Horaires théoriques du réseau CTS (jeu de données ouvert, mis à jour le {today}). Pour l’attente réelle, ouvrez l’app Strass Go.</p></div>',
                f'<div class="card"><h2>Prochains passages en direct à {esc(name)}</h2><p>Les horaires ci-dessus sont les horaires prévus. Strass Go affiche en direct la position des trams et bus CTS, l’attente avant le prochain passage à <b>{esc(name)}</b> et les perturbations, gratuitement et sans compte.</p><p><a class="pill" href="{SITE}/">Ouvrir Strass Go</a></p></div>',
                f'<div class="card"><h2>Où se trouve l’arrêt {esc(name)} ? Coordonnées GPS</h2><p>Position : <b>{lat:.5f}, {lon:.5f}</b> (latitude, longitude). Arrêts : {g["quays"]} quai{"s" if g["quays"] > 1 else ""} / poteau{"x" if g["quays"] > 1 else ""}.{access}</p>'
                f'<div class="nav2"><a href="https://www.google.com/maps/dir/?api=1&amp;destination={lat:.6f},{lon:.6f}" rel="noopener">Itinéraire Google Maps</a><a href="https://waze.com/ul?ll={lat:.6f},{lon:.6f}&amp;navigate=yes" rel="noopener">Ouvrir dans Waze</a><a href="https://maps.apple.com/?daddr={lat:.6f},{lon:.6f}" rel="noopener">Plans (Apple)</a></div></div>',
                f'<h2>Lignes qui passent à {esc(name)}</h2><div class="nav2">{lines_nav}</div>']
        if seq_items:
            body.append(f'<h2>Arrêts avant et après {esc(name)}</h2><ul class="stl">{"".join(seq_items)}</ul>')
        if near:
            body.append(f'<h2>Arrêts à proximité de {esc(name)}</h2><ul class="stl">' + "".join(f'<li><a href="{url_of(n)}">{esc(n)}</a><small>{rnd(d_)}</small></li>' for d_, n in near) + "</ul>")
        if near_pk:
            body.append(f'<h2>Parkings près de l’arrêt {esc(name)}</h2><ul class="stl">' + "".join(f'<li><a href="{p[2]}">{esc(p[0])}</a><small>{rnd(d_)}</small></li>' for d_, p in near_pk) + "</ul>")
        body.append("<h2>Questions fréquentes</h2>" + "".join(f'<details class="fq"><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in faq))
        body.append(f'\n<p style="text-align:center"><a class="big" href="{SITE}/">Voir les prochains passages en direct</a></p>')

        page = f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#F6F6F4">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="Strass Go">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og-preview.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{SITE}/og-preview.png">
{head_links}{css}
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=1)}
</script>
</head>
<body>
{header}
<main class="wrap">
{"".join(body)}
</main>
{footer}
</body>
</html>
"""
        if os.path.exists(path) and os.path.samefile(path, REF):
            pass  # on ne réécrit jamais la fiche de référence du style
        else:
            open(path, "w", encoding="utf-8").write(page)
            made += 1
    print(f"{len(groups)} arrêts dans le GTFS · {made} fiches écrites · {skipped} déjà présentes")
    missing = sorted(set(known.values()) - set(slug_of[n] for n in groups))
    if missing:
        print(f"::warning::{len(missing)} arrêts de la liste A à Z absents du GTFS :", ", ".join(missing[:30]))


if __name__ == "__main__":
    main()
