"""Generates the medieval maps (core/src/maps/medieval/*.ts).

Historic regions are unions of modern provinces, so borders are
approximations of the medieval ones. Source: Natural Earth 1:10m admin-1
boundaries (public domain), https://www.naturalearthdata.com/

    pip install "shapely>=2.1"
    python gen_medieval_maps.py ne_10m_admin_1_states_provinces.geojson \
        ../../core/src/maps/medieval

A region is a list of selectors:
    "BGR"            a whole country (what other selectors don't claim)
    "BGR:BG-05,..."  provinces by ISO 3166-2 code
    "ESP@Galicia"    provinces by their `region` attribute
    "ITA=Bologna"    provinces by name
Earlier selectors win: a province belongs to the first region claiming it
by code, region or name, then to whoever claims its whole country.
"""
import itertools
import json
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import shapely
from shapely.geometry import Polygon, box, shape
from shapely.ops import nearest_points, polylabel, unary_union

MAX_W, MAX_H = 800, 500
SIMPLIFY = 1.4  # px (shapely takes the square root of the removed area)
SLIVER = 0.6  # px, gaps closed between provinces of one region
MIN_PART = 14  # px², smaller islands are dropped

MAPS = {
    "balkans": {
        "bbox": (13, 34, 30.2, 48.5),
        "regions": {
            "slavonia": ["HRV:HR-10,HR-14,HR-12,HR-16,HR-07"],
            "croatia": ["HRV:HR-01,HR-21,HR-02,HR-05,HR-20,HR-03,HR-04,HR-06,HR-08,HR-09"],
            "dalmatia": ["HRV:HR-13,HR-15,HR-17,HR-19"],
            "hum": ["BIH=Herzegovina-Neretva,Trebinje,West Herzegovina,Foča"],
            "bosnia": ["BIH"],
            "zeta": ["MNE", "ALB:AL-10"],
            "syrmia": ["SRB:RS-07,RS-08,RS-09"],
            "branichevo": ["SRB:RS-00,RS-10,RS-11,RS-12,RS-13,RS-14"],
            "rascia": ["SRB:RS-16,RS-17,RS-18,RS-19"],
            "nish": ["SRB:RS-15,RS-20,RS-21,RS-22,RS-23,RS-24"],
            "kosovo": ["KOS"],
            "oltenia": ["ROU:RO-MH,RO-DJ,RO-OT,RO-GJ,RO-VL"],
            "wallachia": ["ROU:RO-AG,RO-DB,RO-PH,RO-TR,RO-GR,RO-IF,RO-B,RO-CL,RO-IL,RO-BZ,RO-BR"],
            "dobruja": ["ROU:RO-CT,RO-TL", "BGR:BG-08,BG-19,BG-03"],
            "vidin": ["BGR:BG-05,BG-12,BG-06"],
            "tarnovo": ["BGR:BG-04,BG-15,BG-11,BG-07,BG-18,BG-17,BG-25,BG-27"],
            "sredets": ["BGR:BG-23,BG-22,BG-14,BG-10"],
            "zagore": ["BGR:BG-24,BG-20,BG-28,BG-02"],
            "philippopolis": ["BGR:BG-16,BG-13,BG-21,BG-26,BG-09"],
            "skopje": ["MKD"],
            "ohrid": [
                "MKD@Southwestern,Pelagonia",
                "MKD=Oslomej,Drugovo,Plasnica,Mogila",
                "ALB:AL-06",
            ],
            "serres": ["BGR:BG-01", "GRC:GR-A|west 24.75"],
            "adrianople": ["TUR=Edirne", "GRC:GR-A|east 24.75"],
            "constantinople": ["TUR=Tekirdag,Kirklareli", "TUR=Istanbul|west 29.03"],
            "thessalonica": ["GRC:GR-B,GR-69"],
            "albania": ["ALB:AL-09,AL-07,AL-08,AL-11,AL-02,AL-03,AL-01,AL-04"],
            "epirus": ["GRC:GR-D,GR-F", "GRC:GR-G|north 38.33", "ALB:AL-05,AL-12"],
            "kastoria": ["GRC:GR-C"],
            "thessaly": ["GRC:GR-E"],
            "athens": ["GRC:GR-H", "GRC:GR-A1|north 37.6"],
            "morea": ["GRC:GR-J", "GRC:GR-G|south 38.33"],
            "crete": ["GRC:GR-M"],
        },
        "sea": [("morea", "crete")],
    },
    "europe": {
        "bbox": (-11, 34, 44, 71),
        # Projected crop, as fractions of the drawing (left, top, right, bottom).
        "crop": (0.0, 0.17, 0.985, 1.0),
        "regions": {
            "ireland": ["IRL", "GBR@Northern Ireland"],
            "scotland": ["GBR@Eastern,South Western,Highlands and Islands,North Eastern"],
            "england": ["GBR", "IMN"],
            "aquitaine": ["FRA@Nouvelle-Aquitaine,Occitanie"],
            "burgundy": ["FRA@Bourgogne-Franche-Comté,Auvergne-Rhône-Alpes,Provence-Alpes-Côte-d'Azur"],
            "sardinia": ["ITA@Sardegna", "FRA@Corse"],
            "france": ["FRA"],
            "portugal": ["PRT"],
            "aragon": ["ESP@Aragón,Cataluña,Valenciana,Foral de Navarra,Islas Baleares"],
            "al-andalus": ["ESP@Andalucía,Murcia"],
            "castile": ["ESP"],
            "flanders": ["NLD", "BEL", "LUX"],
            "saxony": ["DEU=Niedersachsen,Schleswig-Holstein,Hamburg,Bremen,Mecklenburg-Vorpommern,Sachsen-Anhalt,Brandenburg,Berlin,Sachsen"],
            "franconia": ["DEU=Nordrhein-Westfalen,Hessen,Rheinland-Pfalz,Saarland,Thüringen"],
            "swabia": ["DEU=Baden-Württemberg", "CHE", "LIE"],
            "bavaria": ["DEU=Bayern", "AUT", "SVN"],
            "bohemia": ["CZE"],
            "papal-states": ["ITA@Toscana,Umbria,Marche,Lazio", "ITA=Rimini,Ravenna,Forlì-Cesena,Bologna,Ferrara", "SMR", "VAT"],
            "sicily": ["ITA@Abruzzo,Molise,Apulia,Basilicata,Calabria,Campania,Sicily"],
            "lombardy": ["ITA"],
            "denmark": ["DNK", "SWE=Skåne,Halland,Blekinge"],
            "norway": ["NOR"],
            "sweden": ["SWE"],
            "finland": ["FIN"],
            "prussia": ["POL=Warmian-Masurian,Pomeranian", "RUS=Kaliningrad"],
            "poland": ["POL"],
            "livonia": ["EST", "LVA"],
            "lithuania": ["LTU", "BLR"],
            "novgorod": ["RUS=Pskov,Novgorod,Leningrad,City of St. Petersburg,Karelia,Vologda,Arkhangel'sk"],
            "vladimir": ["RUS=Smolensk,Bryansk,Kaluga,Tula,Orel,Kursk,Tver',Moskovskaya,Moskva,Vladimir,Yaroslavl',Kostroma,Ivanovo,Ryazan',Lipetsk,Tambov,Nizhegorod,Belgorod,Voronezh"],
            "halych": ["UKR=Volyn,Rivne,L'viv,Ternopil',Ivano-Frankivs'k,Khmel'nyts'kyy,Chernivtsi"],
            "kiev": ["UKR=Kiev,Kiev City,Chernihiv,Zhytomyr,Cherkasy,Sumy,Poltava,Vinnytsya"],
            "cumania": ["UKR=Odessa,Mykolayiv,Kherson,Zaporizhzhya,Dnipropetrovs'k,Donets'k,Luhans'k,Kharkiv,Kirovohrad", "RUS=Crimea,Sevastopol,Rostov,Krasnodar,Adygey"],
            "hungary": ["HUN", "SVK", "UKR=Transcarpathia", "SRB:RS-01,RS-05,RS-06,RS-03,RS-02,RS-04,RS-07", "ROU:RO-SM,RO-AR,RO-BH,RO-TM,RO-CS,RO-MM,RO-CJ,RO-BN,RO-SJ,RO-HD,RO-CV,RO-BV,RO-SB,RO-MS,RO-HR,RO-AB"],
            "croatia": ["HRV", "BIH"],
            "serbia": ["SRB", "MNE", "KOS"],
            "wallachia": ["ROU", "MDA"],
            "bulgaria": ["BGR", "MKD", "ROU:RO-CT,RO-TL"],
            "byzantium": ["GRC", "ALB", "TUR=Edirne,Kirklareli,Tekirdag,Istanbul,Çanakkale,Kocaeli,Yalova,Bursa,Balikesir,Izmir,Manisa,Aydin,Sakarya,Bilecik,Mugla"],
            "rum": ["TUR"],
        },
        "sea": [
            ("ireland", "scotland"), ("ireland", "england"),
            ("england", "france"), ("england", "flanders"),
            ("denmark", "norway"),
            ("finland", "livonia"), ("sweden", "finland"),
            ("sicily", "byzantium"),
            ("sardinia", "papal-states"), ("sardinia", "aragon"),
            ("scotland", "norway"),
        ],
    },
    "britishIsles": {
        "bbox": (-11, 49.8, 2, 59.45),
        "regions": {
            "bernicia": ["GBR:GB-NBL,GB-NTY,GB-STY,GB-SND,GB-DUR,GB-HPL,GB-STT,GB-DAL,GB-MDB,GB-GAT,GB-NET"],
            "jorvik": ["GBR@Yorkshire and the Humber", "GBR:GB-RCC"],
            "cumbria": ["GBR:GB-CMA,GB-LAN,GB-BPL,GB-BBD"],
            "lindsey": ["GBR:GB-LIN,GB-NLN,GB-NEL,GB-NTT,GB-NGM"],
            "hwicce": ["GBR:GB-GLS,GB-SGC,GB-WOR,GB-WAR,GB-SOL,GB-COV,GB-HEF"],
            "middle-anglia": ["GBR:GB-LEC,GB-LCE,GB-RUT,GB-NTH,GB-BDF,GB-CBF,GB-LUT,GB-MIK"],
            "east-anglia": ["GBR:GB-NFK,GB-SFK,GB-CAM,GB-PTE"],
            "essex": ["GBR:GB-ESS,GB-SOS,GB-THR,GB-HRT", "GBR@Greater London"],
            "kent": ["GBR:GB-KEN,GB-MDW,GB-BRY,GB-BEX,GB-GRE,GB-LEW"],
            "sussex": ["GBR:GB-ESX,GB-BNH,GB-WSX,GB-SRY"],
            "dumnonia": ["GBR:GB-DEV,GB-TOB,GB-PLY,GB-CON,GB-IOS"],
            "wessex": ["GBR@South East,South West"],
            "mercia": ["GBR@West Midlands,East Midlands,North West"],
            "gwynedd": ["GBR:GB-AGY,GB-GWN,GB-CWY,GB-DEN,GB-FLN,GB-WRX"],
            "powys": ["GBR:GB-POW"],
            "deheubarth": ["GBR:GB-PEM,GB-CMN,GB-CGN,GB-SWA,GB-NTL"],
            "morgannwg": ["GBR@East Wales,West Wales and the Valleys"],
            "galloway": ["GBR:GB-DGY,GB-SAY"],
            "strathclyde": ["GBR@South Western"],
            "lothian": ["GBR:GB-SCB,GB-WLN,GB-EDH,GB-MLN,GB-ELN,GB-FAL"],
            "alba": ["GBR@Eastern"],
            "buchan": ["GBR@North Eastern", "GBR:GB-MRY"],
            "isles": ["GBR:GB-ELS,GB-AGB", "GBR:GB-NAY|west -5.02", "IMN"],
            "moray": ["GBR:GB-HLD"],
            "orkney": ["GBR:GB-ORK"],
            "ailech": ["IRL:IE-DL", "GBR:GB-DRY,GB-STB,GB-OMH,GB-FER,GB-LMV,GB-CLR,GB-MFT,GB-CKT"],
            "oriel": ["IRL:IE-MN,IE-LH,IE-CN", "GBR:GB-ARM,GB-DGN,GB-CGV"],
            "ulaid": ["GBR@Northern Ireland"],
            "connacht": ["IRL:IE-G,IE-MO,IE-SO,IE-RN,IE-LM"],
            "meath": ["IRL:IE-MH,IE-WH,IE-LD,IE-D"],
            "leinster": ["IRL:IE-WW,IE-WX,IE-KK,IE-CW,IE-KE,IE-LS,IE-OY"],
            "thomond": ["IRL:IE-CE,IE-LK,IE-TA"],
            "desmond": ["IRL:IE-CO,IE-KY,IE-WD"],
        },
        "sea": [
            ("orkney", "moray"), ("ulaid", "galloway"), ("isles", "ailech"),
            ("meath", "gwynedd"), ("leinster", "deheubarth"),
            ("desmond", "dumnonia"), ("morgannwg", "dumnonia"),
            ("isles", "galloway"),
        ],
    },
    "iberia": {
        "bbox": (-10, 35.9, 4.6, 44.2),
        "regions": {
            "galicia": ["ESP@Galicia"],
            "asturias": ["ESP@Asturias,Cantabria"],
            "leon": ["ESP=León,Zamora,Salamanca"],
            "castile": ["ESP@Castilla y León"],
            "navarre": ["ESP@Foral de Navarra,País Vasco,La Rioja"],
            "aragon": ["ESP=Huesca"],
            "zaragoza": ["ESP=Zaragoza,Teruel"],
            "barcelona": ["ESP@Cataluña", "AND"],
            "valencia": ["ESP=Valencia,Castellón"],
            "denia": ["ESP=Alicante"],
            "mallorca": ["ESP@Islas Baleares"],
            "murcia": ["ESP@Murcia", "ESP=Albacete"],
            "toledo": ["ESP@Castilla-La Mancha,Madrid"],
            "badajoz": ["ESP@Extremadura"],
            "seville": ["ESP=Huelva,Sevilla,Cádiz", "GIB"],
            "cordoba": ["ESP=Córdoba,Jaén"],
            "granada": ["ESP=Granada,Málaga,Almería"],
            "portucale": ["PRT@Norte", "PRT@Norte, Centro"],
            "coimbra": ["PRT@Centro"],
            "lisbon": ["PRT@Lisbon"],
            "evora": ["PRT@Alentejo"],
            "algarve": ["PRT@Algarve"],
        },
        "sea": [("mallorca", "barcelona"), ("mallorca", "denia"), ("mallorca", "valencia")],
    },
}


def parse(selector):
    """-> (country, kind, values, cut)"""
    selector, _, cut = selector.partition("|")
    for kind in ":@=":
        if kind in selector:
            country, _, rest = selector.partition(kind)
            # "Norte, Centro" is one region name in the data.
            values = [rest] if ", " in rest else rest.split(",")
            return country, kind, values, cut
    return selector, "", [], cut


def matches(p, country, kind, values):
    if p["adm0_a3"] != country:
        return False
    if kind == "":
        return True
    return p[{":": "iso_3166_2", "@": "region", "=": "name"}[kind]] in values


def cut_box(cut):
    if not cut:
        return None
    side, value = cut.split(" ")
    v = float(value)
    return {
        "west": box(-180, -90, v, 90),
        "east": box(v, -90, 180, 90),
        "north": box(-180, v, 180, 90),
        "south": box(-180, -90, 180, v),
    }[side]


def projection(bbox):
    """Lambert azimuthal equal-area centred on the map; y grows downwards."""
    lon0 = math.radians((bbox[0] + bbox[2]) / 2)
    lat0 = math.radians((bbox[1] + bbox[3]) / 2)

    def project(pts):
        x, y = np.radians(pts[:, 0]) - lon0, np.radians(pts[:, 1])
        k = np.sqrt(2 / (1 + math.sin(lat0) * np.sin(y) + math.cos(lat0) * np.cos(y) * np.cos(x)))
        return np.column_stack([
            k * np.cos(y) * np.sin(x),
            -k * (math.cos(lat0) * np.sin(y) - math.sin(lat0) * np.cos(y) * np.cos(x)),
        ])

    return lambda geom: shapely.transform(geom, project)


def polygons(geom):
    return [g for g in getattr(geom, "geoms", [geom]) if isinstance(g, Polygon) and not g.is_empty]


def build(name, spec, features):
    area = box(*spec["bbox"])
    raw = {r: [] for r in spec["regions"]}
    # Specific selectors claim first, then whole countries.
    ranked = [(parse(s), r) for r, ss in spec["regions"].items() for s in ss]
    used = {id(sel): False for sel, _ in ranked}
    for p, geom in features:
        for wanted in (":", "=", "@", ""):
            hits = [(s, r) for s, r in ranked if s[1] == wanted and matches(p, *s[:3])]
            if hits:
                break
        for sel, r in hits:
            used[id(sel)] = True
            part = geom.intersection(cut_box(sel[3])) if sel[3] else geom
            part = part.intersection(area)
            if not part.is_empty:
                raw[r].append(part)
            if not sel[3]:
                break
    for sel, r in ranked:
        if not used[id(sel)]:
            raise SystemExit(f"{name}: {r}: nothing matches {sel}")
        known = {p[{":": "iso_3166_2", "@": "region", "=": "name", "": "adm0_a3"}[sel[1]]] for p, _ in features if p["adm0_a3"] == sel[0]}
        missing = [v for v in sel[2] if v not in known]
        if missing:
            raise SystemExit(f"{name}: {r}: unknown {missing}")

    project = projection(spec["bbox"])
    geoms = {r: project(unary_union([shapely.make_valid(g) for g in gs])) for r, gs in raw.items()}

    def fit(gs):
        x0, y0, x1, y1 = unary_union(list(gs.values())).bounds
        s = min(MAX_W / (x1 - x0), MAX_H / (y1 - y0))
        return {r: shapely.transform(g, lambda p: (p - [x0, y0]) * s) for r, g in gs.items()}

    if "crop" in spec:
        geoms = fit(geoms)
        x1, y1 = (max(g.bounds[i] for g in geoms.values()) for i in (2, 3))
        l, t, r, b = spec["crop"]
        window = box(l * x1, t * y1, r * x1, b * y1)
        geoms = {k: g.intersection(window) for k, g in geoms.items()}
    geoms = fit(geoms)

    # Close hairline gaps inside regions, then cut the plane along all borders
    # at once: neighbours get exactly the same border points, so borders can
    # be simplified together and still fit.
    grid = 0.05
    solid = {
        r: shapely.set_precision(
            shapely.make_valid(g.buffer(SLIVER / 2, join_style="mitre").buffer(-SLIVER / 2, join_style="mitre")),
            grid,
        )
        for r, g in geoms.items()
    }
    lines = shapely.union_all([g.boundary for g in solid.values()], grid_size=grid)
    faces = {r: [] for r in solid}
    for g in solid.values():
        shapely.prepare(g)
    for face in shapely.get_parts(shapely.polygonize([lines])):
        at = face.representative_point()
        owner = next((r for r, g in solid.items() if g.contains(at)), None)
        if owner:
            faces[owner].append(face)
    clean = {}
    for r, fs in faces.items():
        ps = polygons(shapely.coverage_union_all(fs))
        big = max(p.area for p in ps)
        clean[r] = shapely.MultiPolygon([p for p in ps if p.area >= min(MIN_PART, big)])
    ids = list(clean)
    simple = dict(zip(ids, shapely.coverage_simplify([clean[r] for r in ids], SIMPLIFY)))

    parts = {}
    for r, g in simple.items():
        # Holes are dropped: they're lakes or slivers at this size.
        parts[r] = [Polygon(p.exterior) for p in sorted(polygons(g), key=lambda p: -p.area)]

    neighbors = {r: set() for r in ids}
    wide = {r: clean[r].buffer(0.4) for r in ids}
    for a, b in itertools.combinations(ids, 2):
        near = wide[a].intersection(wide[b])
        # Longer than a corner touch.
        if near.area > 0.8 * 4:
            neighbors[a].add(b)
            neighbors[b].add(a)
    crossings = []
    for a, b in spec["sea"]:
        if b in neighbors[a]:
            raise SystemExit(f"{name}: {a}-{b} already share a border")
        neighbors[a].add(b)
        neighbors[b].add(a)
        p, q = nearest_points(unary_union(parts[a]), unary_union(parts[b]))
        crossings.append([p.x, p.y, q.x, q.y])

    labels = {r: polylabel(ps[0], 0.5) for r, ps in parts.items()}
    x1 = max(p.bounds[2] for ps in parts.values() for p in ps)
    y1 = max(p.bounds[3] for ps in parts.values() for p in ps)
    return {
        "size": (math.ceil(x1), math.ceil(y1)),
        "neighbors": {r: sorted(n, key=ids.index) for r, n in neighbors.items()},
        "shapes": {r: [[round(c, 1) for xy in list(p.exterior.coords)[:-1] for c in xy] for p in ps] for r, ps in parts.items()},
        "labels": {r: [round(p.x, 1), round(p.y, 1)] for r, p in labels.items()},
        "crossings": [[round(c, 1) for c in line] for line in crossings],
    }


def write(name, m, out):
    j = lambda v: json.dumps(v, ensure_ascii=False)
    const = {"britishIsles": "BRITISH_ISLES"}.get(name, name.upper())
    lines = [
        "// Generated by app/scripts/gen_medieval_maps.py. Do not edit.",
        "// Borders: Natural Earth 1:10m admin-1 (public domain).",
        'import type { MapSource } from "../types";',
        "",
        f"export const {const}: MapSource = {{",
        f"    size: {{ width: {m['size'][0]}, height: {m['size'][1]} }},",
        "    neighbors: {",
        *[f"        {j(r)}: {j(n)}," for r, n in m["neighbors"].items()],
        "    },",
        "    shapes: {",
        *[f"        {j(r)}: {j(s)}," for r, s in m["shapes"].items()],
        "    },",
        "    labels: {",
        *[f"        {j(r)}: {j(p)}," for r, p in m["labels"].items()],
        "    },",
        f"    crossings: {j(m['crossings'])},",
        "};",
    ]
    with open(os.path.join(out, f"{name}.ts"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    points = sum(len(p) // 2 for ps in m["shapes"].values() for p in ps)
    print(f"{name}: {len(m['shapes'])} regions, {m['size']}, {points} points")


def generate(job):
    name, features, out = job
    m = build(name, MAPS[name], features)
    write(name, m, out)


def main():
    source, out = sys.argv[1:3]
    with open(source, encoding="utf-8") as f:
        raw = json.load(f)["features"]
    os.makedirs(out, exist_ok=True)
    jobs = []
    for name, spec in MAPS.items():
        countries = {parse(s)[0] for ss in spec["regions"].values() for s in ss}
        own = [x for x in raw if x["properties"]["adm0_a3"] in countries]
        jobs.append((name, [(x["properties"], shapely.make_valid(shape(x["geometry"]))) for x in own], out))
    with ProcessPoolExecutor(len(jobs)) as pool:
        list(pool.map(generate, jobs))


if __name__ == "__main__":
    main()
