"""Generates the historic maps (core/src/maps/<era>/*.ts).

Historic regions are unions of modern provinces, so borders are
approximations of the historic ones. Sources:
- Natural Earth 1:10m admin-1 boundaries (public domain),
  https://www.naturalearthdata.com/
- geoBoundaries GRC ADM3, simplified (CC0): Greek municipalities, for the
  Greek world. They go by the country code GRM.
  https://www.geoboundaries.org/

    pip install "shapely>=2.1"
    python gen_historic_maps.py ne_10m_admin_1_states_provinces.geojson \
        geoBoundaries-GRC-ADM3_simplified.geojson ../../core/src/maps [map ...]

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
import re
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
        "era": "medieval",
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
        "era": "medieval",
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
        "era": "medieval",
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
        "era": "medieval",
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
    "mediterranean": {
        "era": "ancient",
        "bbox": (-10, 28, 46, 50),
        "crop": (0.0, 0.03, 1.0, 0.94),
        "regions": {
            "lusitania": ["PRT@Centro,Lisbon,Alentejo,Algarve", "ESP@Extremadura", "ESP=Salamanca,Ávila"],
            "baetica": ["ESP@Andalucía", "GIB"],
            "tarraconensis": ["ESP|north 36", "PRT@Norte", "PRT@Norte, Centro", "AND"],
            "aquitania": ["FRA@Nouvelle-Aquitaine,Centre-Val de Loire", "FRA=Allier,Puy-de-Dôme,Cantal,Haute-Loire,Aveyron,Lot,Lozère,Gers"],
            "narbonensis": ["FRA@Occitanie,Provence-Alpes-Côte-d'Azur", "FRA=Drôme,Isère,Ardèche,Savoie,Haute-Savoie", "MCO"],
            "lugdunensis": ["FRA@Bretagne,Normandie,Pays de la Loire,Île-de-France,Bourgogne-Franche-Comté,Auvergne-Rhône-Alpes"],
            "belgica": ["FRA@Hauts-de-France,Grand Est"],
            "raetia": ["CHE", "LIE", "DEU=Bayern,Baden-Württemberg", "AUT=Tirol,Vorarlberg"],
            "noricum": ["AUT"],
            "pannonia": ["HUN", "SVN", "HRV:HR-01,HR-21,HR-02,HR-05,HR-20,HR-03,HR-06,HR-07,HR-10,HR-14,HR-12,HR-16"],
            "dalmatia": ["HRV", "BIH", "MNE"],
            "dacia": ["ROU:RO-SM,RO-AR,RO-BH,RO-TM,RO-CS,RO-MM,RO-CJ,RO-BN,RO-SJ,RO-HD,RO-CV,RO-BV,RO-SB,RO-MS,RO-HR,RO-AB,RO-MH,RO-DJ,RO-OT,RO-GJ,RO-VL"],
            "moesia": ["SRB", "KOS", "ROU", "BGR:BG-05,BG-12,BG-06,BG-15,BG-11,BG-04,BG-07,BG-18,BG-17,BG-27,BG-25,BG-19,BG-08,BG-03"],
            "thracia": ["BGR", "GRC=Anatoliki Makedonia kai Thraki", "TUR=Edirne,Kirklareli,Tekirdag", "TUR=Istanbul|west 29.03"],
            "roman-macedonia": ["MKD", "ALB", "GRC=Dytiki Makedonia,Kentriki Makedonia,Ayion Oros,Thessalia"],
            "roman-achaea": ["GRC"],
            "creta": ["GRC=Kriti"],
            "cisalpina": ["ITA@Valle d'Aosta,Piemonte,Lombardia,Trentino-Alto Adige,Liguria,Emilia-Romagna,Veneto,Friuli-Venezia Giulia", "SMR"],
            "italia": ["ITA", "VAT"],
            "magna-graecia": ["ITA@Apulia,Basilicata,Calabria,Campania,Molise"],
            "sicilia": ["ITA@Sicily", "MLT"],
            "sardinia-corsica": ["ITA@Sardegna", "FRA@Corse"],
            "tingitana": ["MAR=Tanger - Tétouan,Taza - Al Hoceima - Taounate,Gharb - Chrarda - Béni Hssen,Rabat - Salé - Zemmour - Zaer,Chaouia - Ouardigha,Grand Casablanca,Doukkala - Abda,Marrakech - Tensift - Al Haouz,Fès - Boulemane,Tadla - Azilal", "MAR=Meknès - Tafilalet|north 32.6", "MAR=Oriental|north 33", "ESP@Ceuta,Melilla"],
            "caesariensis": ["DZA|north 33.5"],
            "numidia": ["DZA=El Tarf,Tébessa,Souk Ahras,Annaba,Skikda,Batna,Khenchela,Guelma,Constantine,Mila,Oum el Bouaghi,Jijel", "DZA=Biskra,El Oued|north 33.5"],
            "africa": ["TUN|north 33.2"],
            "tripolitania": ["TUN|south 33.2", "LBY=Ghadamis,An Nuqat al Khams,Misratah,Al Marqab,Tajura' wa an Nawahi al Arba,Az Zawiyah,Al Jifarah,Mizdah,Surt"],
            "cyrenaica": ["LBY=Al Butnan,Ajdabiya,Al Qubbah,Al Jabal al Akhdar,Al Marj,Benghazi"],
            "aegyptus": ["EGY"],
            "arabia-petraea": ["EGY=Janub Sina',Shamal Sina'", "JOR"],
            "judaea": ["ISR", "PSX"],
            "syria": ["LBN", "SYR"],
            "mesopotamia": ["SYR=Hasaka (Al Haksa),Ar Raqqah,Dayr Az Zawr", "TUR=Sanliurfa,Mardin,Diyarbakir,Batman,Siirt,Sirnak", "IRQ=Ninawa,Dihok,Arbil"],
            "cyprus": ["CYP", "CYN"],
            "asia-minor": ["TUR=Çanakkale,Balikesir,Izmir,Aydin,Mugla,Manisa,Usak,Kütahya,Denizli,Afyonkarahisar,Eskisehir"],
            "bithynia": ["TUR=Bursa,Yalova,Kocaeli,Sakarya,Bilecik,Bolu,Düzce,Zinguldak,Bartın,Karabük,Kastamonu,Sinop", "TUR=Istanbul|east 29.03"],
            "lycia": ["TUR=Antalya,Burdur,Isparta"],
            "galatia": ["TUR=Ankara,Çankiri,Konya,Kinkkale,Aksaray,Karaman,Çorum,Yozgat,Kirsehir"],
            "cilicia": ["TUR=Mersin,Adana,Osmaniye,Hatay,Gaziantep,Kilis"],
            "cappadocia": ["TUR=Kayseri,Nevsehir,Nigde,Sivas,Malatya,K. Maras,Adiyaman,Tokat,Amasya,Samsun,Ordu,Giresun,Trabzon,Gümüshane,Erzincan"],
            "armenia": ["ARM", "TUR"],
        },
        "sea": [
            ("tingitana", "baetica"), ("caesariensis", "baetica"),
            ("sardinia-corsica", "italia"), ("sardinia-corsica", "sicilia"), ("sardinia-corsica", "narbonensis"),
            ("sicilia", "magna-graecia"), ("sicilia", "africa"),
            ("magna-graecia", "roman-macedonia"), ("creta", "roman-achaea"), ("creta", "cyrenaica"),
            ("cyprus", "syria"), ("cyprus", "cilicia"), ("roman-achaea", "asia-minor"),
            ("italia", "dalmatia"),
        ],
    },
    "nearEast": {
        "era": "ancient",
        "bbox": (17, 26, 58, 47),
        "crop": (0.0, 0.04, 0.97, 0.97),
        "regions": {
            "illyria": ["ALB", "MNE", "BIH", "KOS", "HRV:HR-13,HR-15,HR-17,HR-19"],
            "triballi": ["SRB", "BGR:BG-05,BG-12,BG-06,BG-23,BG-22,BG-14,BG-10"],
            "getae": ["ROU:RO-CT,RO-TL,RO-TR,RO-GR,RO-IF,RO-B,RO-CL,RO-IL,RO-BR,RO-DJ,RO-OT", "BGR"],
            "odrysian-thrace": ["BGR:BG-01,BG-16,BG-13,BG-21,BG-26,BG-09,BG-24,BG-20,BG-28,BG-02", "TUR=Edirne,Kirklareli,Tekirdag", "TUR=Istanbul|west 29.03", "GRC=Anatoliki Makedonia kai Thraki"],
            "macedon": ["MKD", "GRC=Dytiki Makedonia,Kentriki Makedonia,Ayion Oros"],
            "thessaly": ["GRC=Thessalia"],
            "epirus": ["GRC=Ipeiros,Ionioi Nisoi"],
            "hellas": ["GRC=Stereá Elláda,Attiki"],
            "peloponnese": ["GRC=Peloponnisos,Dytiki Ellada"],
            "crete": ["GRC=Kriti"],
            "ionia": ["TUR=Izmir,Aydin", "GRC=Voreio Aigaio"],
            "caria": ["TUR=Mugla,Denizli", "GRC=Notio Aigaio"],
            "mysia": ["TUR=Çanakkale,Balikesir"],
            "lydia": ["TUR=Manisa,Usak,Kütahya"],
            "bithynia": ["TUR=Bursa,Yalova,Kocaeli,Sakarya,Bilecik,Bolu,Düzce,Zinguldak", "TUR=Istanbul|east 29.03"],
            "lycia": ["TUR=Antalya,Burdur,Isparta"],
            "phrygia": ["TUR=Afyonkarahisar,Eskisehir,Ankara,Konya,Aksaray,Karaman,Kinkkale"],
            "paphlagonia": ["TUR=Bartın,Karabük,Kastamonu,Sinop,Çankiri,Çorum"],
            "cappadocia": ["TUR=Kayseri,Nevsehir,Nigde,Sivas,Malatya,K. Maras,Adiyaman,Yozgat,Kirsehir"],
            "pontus": ["TUR=Tokat,Amasya,Samsun,Ordu,Giresun,Trabzon,Gümüshane,Rize,Bayburt"],
            "cilicia": ["TUR=Mersin,Adana,Osmaniye"],
            "armenia": ["ARM", "TUR"],
            "colchis": ["GEO"],
            "caucasian-albania": ["AZE", "GEO=Kakheti,Kvemo Kartli,Tbilisi,Mtskheta-Mtianeti"],
            "cyprus": ["CYP", "CYN"],
            "phoenicia": ["LBN", "SYR=Tartus,Lattakia"],
            "aram": ["SYR", "TUR=Hatay,Gaziantep,Kilis"],
            "judah": ["ISR", "PSX"],
            "nabataea": ["JOR", "EGY=Janub Sina',Shamal Sina'"],
            "lower-egypt": ["EGY|north 29.2"],
            "upper-egypt": ["EGY|south 29.2"],
            "arabia": ["SAU|north 27", "KWT"],
            "assyria": ["IRQ=Ninawa,Dihok,Arbil,At-Ta'mim,Sala ad-Din,As-Sulaymaniyah", "SYR=Hasaka (Al Haksa),Dayr Az Zawr,Ar Raqqah", "TUR=Sanliurfa,Mardin,Diyarbakir,Batman,Siirt,Sirnak"],
            "babylonia": ["IRQ"],
            "elam": ["IRN=Khuzestan,Ilam,Lorestan"],
            "atropatene": ["IRN=West Azarbaijan,East Azarbaijan,Ardebil,Kordestan,Zanjan"],
            "media": ["IRN=Hamadan,Kermanshah,Markazi,Qazvin,Qom,Tehran,Alborz,Esfahan,Chahar Mahall and Bakhtiari"],
            "hyrcania": ["IRN=Gilan,Mazandaran,Golestan"],
            "persis": ["IRN=Fars,Bushehr,Kohgiluyeh and Buyer Ahmad,Yazd"],
            "parthia": ["IRN=Semnan"],
        },
        "sea": [
            ("crete", "peloponnese"), ("crete", "caria"), ("hellas", "ionia"),
            ("cyprus", "cilicia"), ("cyprus", "phoenicia"), ("crete", "lower-egypt"),
        ],
    },
    "greece": {
        "era": "ancient",
        "bbox": (19, 34.6, 29.3, 42.2),
        "regions": {
            "laconia": ["GRM=Sparta,East Mani,Elafonisos,Evrotas,Monemvasia,Kythira,South Kynouria"],
            "messenia": ["GRM=Kalamata,Messini,Oichalia,Pylos-Nestoras,Trifylia,West Mani"],
            "arcadia": ["GRM=Gortynia,Megalopolis,Tripoli"],
            "elis": ["GRM=Andritsaina-Krestena,Olympia,Zacharo,Andravida-Kyllini,Ilida,Pineios,Pyrgos"],
            "achaea": ["GRM=Aigialeia,Erymanthos,Kalavryta,Patras,West Achaea"],
            "argolis": ["GRM=Argos-Mykines,Epidaurus,Ermionida,Nafplio,North Kynouria,Troizinia-Methana,Poros,Spetses,Ydra"],
            "corinth": ["GRM=Corinth,Loutraki-Agioi Theodoroi,Nemea,Sikyona,Velo-Vocha,Xylokastro-Evrostina"],
            "attica": ["GRM"],
            "boeotia": ["GRM=Aliartos,Livadeia,Orchomenus,Tanagra,Thebes"],
            "phocis": ["GRM=Delphi,Dorida,Amfikleia-Elateia,Distomo-Arachova-Antikyra,Lokroi,Molos-Agios Konstantinos"],
            "euboea": ["GRM=Chalcis,Dirfys-Messapia,Eretria,Istiaia-Aidipsos,Karystos,Kymi-Aliveri,Mantoudi-Limni-Agia Anna,Skyros"],
            "aetolia": ["GRM=Agrinio,Nafpaktia,Thermo,Missolonghi,Karpenisi,Agrafa"],
            "acarnania": ["GRM=Aktio-Vonitsa,Xiromero,Amfilochia,Lefkada,Meganisi"],
            "phthiotis": ["GRM=Lamia,Makrakomi,Stylida,Domokos,Almyros,Farsala"],
            "magnesia": ["GRM=Volos,South Pelion,Zagora-Mouresi,Rigas Feraios,Agia,Skiathos,Skopelos,Alonnisos"],
            "thessaly": ["GRM=Argithea,Elassona,Farkadona,Karditsa,Kileler,Lake Plastiras,Larissa,Meteora,Mouzaki,Palamas,Pyli,Sofades,Tempi,Trikala,Tyrnavos"],
            "molossia": ["GRM=Ioannina,Dodoni,Zagori,Konitsa,Metsovo,North Tzoumerka,Central Tzoumerka,Pogoni,Zitsa,Georgios Karaiskakis"],
            "thesprotia": ["GRM=Filiates,Igoumenitsa,Parga,Preveza,Souli,Ziros,Arta,Nikolaos Skoufas"],
            "corcyra": ["GRM=Corfu,Paxos"],
            "cephallenia": ["GRM=Cephalonia,Ithaca,Zakynthos"],
            "upper-macedonia": ["GRM=Amyntaio,Deskati,Eordaia,Florina,Grevena,Kastoria,Kozani,Nestorio,Orestida,Prespes,Servia-Velventos,Voio"],
            "pella": ["GRM=Alexandria,Almopia,Edessa,Naousa,Paionia,Pella,Skydra,Veria,Chalkidona,Delta,Pydna - Kolindros,Katerini,Dion-Olympus,Kilkis"],
            "chalcidice": ["GRM=Aristotelis,Kassandra,Nea Propontida,Polygyros,Sithonia,Mount Anthos,Thermaikos,Thermi,Kalamaria,Thessaloniki,Pylaia-Chortiatis,Lagkadas,Volvi,Neapoli-Sykies,Oraiokastro,Pavlos Melas,Kordelio-Evosmos,Ampelokipoi-Menemeni"],
            "edonis": ["GRM=Amphipolis,Emmanouil Pappas,Irakleia,Nea Zichni,Serres,Sintiki,Visaltia,Doxatou,Dramas,Kato Nevrokopiou,Kavalas,Pangeou,Paranestiou,Prosotsanis,Nestou,Thassou"],
            "abdera": ["GRM=Alexandroupolis,Arrianon,Avdiron,Didymoteichou,Iasmou,Komotinis,Maronias-Sapon,Mykis,Orestiadas,Samothrakis,Soufliou,Topirou,Xanthis"],
            "byzantium-city": ["TUR=Edirne,Tekirdag,Kirklareli", "TUR=Istanbul|west 29.03"],
            "illyria": ["ALB"],
            "paeonia": ["MKD"],
            "maedi": ["BGR:BG-01,BG-21,BG-09,BG-26,BG-13"],
            "troad": ["TUR=Çanakkale"],
            "mysia": ["TUR=Balikesir,Bursa"],
            "lydia": ["TUR=Manisa,Usak,Kütahya"],
            "ionia": ["TUR=Izmir"],
            "caria": ["TUR=Aydin,Mugla,Denizli"],
            "lesbos": ["GRM=Lesbos,Lemnos,Agios Efstratios"],
            "chios": ["GRM=Chios,Psara,Oinousses"],
            "samos": ["GRM=Samos,Ikaria,Fournoi Korseon,Agathonisi,Patmos,Leipsoi"],
            "delos": ["GRM=Andros,Tinos,Syros,Mikonos,Kea,Kithnos,Serifos"],
            "naxos": ["GRM=Naxos and Lesser Cyclades,Paros,Antiparos,Amorgos,Iiton,Santorini,Anafi,Sikinos,Folegandros,Milos,Kimolos,Sifnos,Astypalaia"],
            "rhodes": ["GRM=Rhodes,Symi,Halki,Tilos,Karpathos,Kasos,Nisyros,Kos,Kalymnos,Leros,Kastellorizo"],
            "cydonia": ["GRM=Chania,Rethymno,Agios Vasileios,Amari,Apokoronas,Gavdos,Kantanos-Selino,Kissamos,Mylopotamos,Platanias,Sfakia"],
            "knossos": ["GRM=Agios Nikolaos,Archanes-Asterousia,Faistos,Gortyn,Heraklion,Hersonissos,Ierapetra,Lasithi Plateau,Malevizi,Minoa Pediada,Sitia,Viannos"],
        },
        "sea": [
            ("corcyra", "thesprotia"), ("cephallenia", "acarnania"), ("cephallenia", "elis"),
            ("achaea", "aetolia"), ("euboea", "magnesia"), ("delos", "euboea"), ("delos", "attica"),
            ("delos", "naxos"), ("naxos", "knossos"), ("cydonia", "laconia"), ("samos", "ionia"),
            ("samos", "delos"), ("chios", "ionia"), ("chios", "lesbos"), ("lesbos", "troad"),
            ("rhodes", "caria"), ("rhodes", "knossos"), ("lesbos", "chalcidice"),
        ],
    },
    "punicWars": {
        "era": "ancient",
        "bbox": (-10, 31, 19.5, 47),
        "crop": (0.0, 0.03, 1.0, 1.0),
        "regions": {
            "gallaeci": ["ESP@Galicia", "PRT@Norte", "PRT@Norte, Centro"],
            "cantabri": ["ESP@Asturias,Cantabria,País Vasco", "ESP=León"],
            "vaccaei": ["ESP@Castilla y León,La Rioja"],
            "lusitani": ["PRT"],
            "vettones": ["ESP@Extremadura", "ESP=Salamanca,Ávila"],
            "carpetani": ["ESP@Madrid", "ESP=Toledo"],
            "celtiberi": ["ESP=Soria,Guadalajara,Cuenca,Zaragoza,Teruel"],
            "ilergetes": ["ESP@Cataluña,Foral de Navarra", "ESP=Huesca", "AND"],
            "saguntum": ["ESP=Valencia,Castellón"],
            "carthago-nova": ["ESP=Alicante,Murcia"],
            "oretani": ["ESP=Ciudad Real,Jaén,Albacete"],
            "bastetani": ["ESP=Granada,Almería,Málaga"],
            "gades": ["ESP@Andalucía", "GIB"],
            "baleares": ["ESP@Islas Baleares"],
            "aquitani": ["FRA@Nouvelle-Aquitaine"],
            "volcae": ["FRA@Occitanie"],
            "massalia": ["FRA@Provence-Alpes-Côte-d'Azur", "MCO"],
            "allobroges": ["FRA=Drôme,Isère,Ardèche,Savoie,Haute-Savoie,Ain,Rhône,Loire", "CHE"],
            "arverni": ["FRA@Auvergne-Rhône-Alpes"],
            "liguria": ["ITA@Liguria", "ITA=Cuneo,Asti,Alessandria"],
            "insubres": ["ITA@Valle d'Aosta,Piemonte,Lombardia"],
            "veneti": ["ITA@Veneto,Friuli-Venezia Giulia,Trentino-Alto Adige"],
            "boii": ["ITA@Emilia-Romagna", "SMR"],
            "etruria": ["ITA@Toscana", "ITA=Viterbo"],
            "umbria": ["ITA@Umbria,Marche"],
            "latium": ["ITA@Lazio", "VAT"],
            "samnium": ["ITA@Abruzzo,Molise", "ITA=Benevento,Avellino"],
            "campania": ["ITA@Campania"],
            "apulia": ["ITA@Apulia"],
            "bruttium": ["ITA@Calabria,Basilicata"],
            "syracuse": ["ITA=Messina,Catania,Siracusa,Ragusa,Enna", "MLT"],
            "lilybaeum": ["ITA=Trapani,Palermo,Agrigento,Caltanissetta"],
            "sardinia": ["ITA@Sardegna"],
            "corsica": ["FRA@Corse"],
            "illyrians": ["HRV", "SVN", "BIH", "MNE"],
            "carthage": ["TUN=Nabeul,Ben Arous (Tunis Sud),Tunis,Manubah,Bizerte,Béja,Jendouba,Siliana,Zaghouan,Le Kef"],
            "byzacium": ["TUN"],
            "massylii": ["DZA=El Tarf,Tébessa,Souk Ahras,Annaba,Skikda,Batna,Khenchela,Guelma,Constantine,Mila,Oum el Bouaghi,Jijel,Sétif"],
            "masaesyli": ["DZA=Béjaïa,Tizi Ouzou,Boumerdès,Alger,Tipaza,Chlef,Mostaganem,Oran,Aïn Témouchent,Bordj Bou Arréridj,Bouira,Blida,Tissemsilt,Aïn Defla,Relizane,Saïda,Sidi Bel Abbès,Mascara,Médéa,Tiaret,Tlemcen,M'Sila"],
            "gaetuli": ["DZA|north 32"],
            "mauri": ["MAR=Tanger - Tétouan,Taza - Al Hoceima - Taounate,Gharb - Chrarda - Béni Hssen,Rabat - Salé - Zemmour - Zaer,Chaouia - Ouardigha,Grand Casablanca,Doukkala - Abda,Fès - Boulemane,Tadla - Azilal,Meknès - Tafilalet,Oriental", "ESP@Ceuta,Melilla"],
        },
        "sea": [
            ("mauri", "gades"), ("carthago-nova", "masaesyli"), ("baleares", "saguntum"), ("baleares", "ilergetes"),
            ("corsica", "sardinia"), ("corsica", "liguria"), ("sardinia", "latium"), ("sardinia", "carthage"),
            ("sardinia", "baleares"), ("lilybaeum", "carthage"), ("lilybaeum", "sardinia"), ("syracuse", "bruttium"),
            ("syracuse", "byzacium"), ("apulia", "illyrians"),
        ],
    },
    "europe1914": {
        "era": "worldWar1",
        "bbox": (-11, 34, 46, 71),
        "crop": (0.0, 0.17, 0.985, 1.0),
        "regions": {
            "ireland": ["IRL", "GBR@Northern Ireland"],
            "scotland": ["GBR@Eastern,South Western,Highlands and Islands,North Eastern"],
            "england": ["GBR", "IMN"],
            "portugal": ["PRT"],
            "spain": ["ESP"],
            "northern-france": ["FRA"],
            "southern-france": ["FRA@Nouvelle-Aquitaine,Occitanie,Auvergne-Rhône-Alpes,Provence-Alpes-Côte-d'Azur,Corse"],
            "belgium": ["BEL", "LUX"],
            "netherlands": ["NLD"],
            "switzerland": ["CHE", "LIE"],
            "alsace-lorraine": ["FRA=Moselle,Bas-Rhin,Haute-Rhin"],
            "rhineland": ["DEU=Nordrhein-Westfalen,Hessen,Rheinland-Pfalz,Saarland"],
            "hanover": ["DEU=Niedersachsen,Schleswig-Holstein,Hamburg,Bremen"],
            "bavaria": ["DEU=Bayern,Baden-Württemberg"],
            "saxony": ["DEU=Sachsen,Thüringen,Sachsen-Anhalt"],
            "brandenburg": ["DEU=Brandenburg,Berlin,Mecklenburg-Vorpommern", "POL=West Pomeranian,Lubusz"],
            "posen-silesia": ["POL=Greater Poland,Kuyavian-Pomeranian,Lower Silesian,Opole,Silesian"],
            "east-prussia": ["POL=Warmian-Masurian,Pomeranian", "RUS=Kaliningrad"],
            "austria": ["AUT", "SVN", "ITA@Trentino-Alto Adige"],
            "bohemia": ["CZE"],
            "hungary": ["HUN", "SVK", "UKR=Transcarpathia", "SRB:RS-01,RS-05,RS-06,RS-03,RS-02,RS-04,RS-07"],
            "transylvania": ["ROU:RO-SM,RO-AR,RO-BH,RO-TM,RO-CS,RO-MM,RO-CJ,RO-BN,RO-SJ,RO-HD,RO-CV,RO-BV,RO-SB,RO-MS,RO-HR,RO-AB"],
            "austrian-galicia": ["POL=Lesser Poland,Subcarpathian", "UKR=L'viv,Ternopil',Ivano-Frankivs'k,Chernivtsi"],
            "croatia": ["HRV"],
            "bosnia": ["BIH"],
            "northern-italy": ["ITA"],
            "southern-italy": ["ITA@Abruzzo,Molise,Apulia,Basilicata,Calabria,Campania,Lazio,Sicily"],
            "sardinia": ["ITA@Sardegna"],
            "serbia": ["SRB", "KOS", "MKD"],
            "albania": ["ALB", "MNE"],
            "greece": ["GRC"],
            "bulgaria": ["BGR"],
            "romania": ["ROU"],
            "denmark": ["DNK"],
            "norway": ["NOR"],
            "sweden": ["SWE"],
            "finland": ["FIN"],
            "russian-poland": ["POL"],
            "baltic-provinces": ["EST", "LVA", "LTU"],
            "belarus": ["BLR"],
            "petrograd": ["RUS=Pskov,Novgorod,Leningrad,City of St. Petersburg,Karelia,Vologda,Arkhangel'sk"],
            "moscow": ["RUS=Smolensk,Bryansk,Kaluga,Tula,Orel,Kursk,Tver',Moskovskaya,Moskva,Vladimir,Yaroslavl',Kostroma,Ivanovo,Ryazan',Lipetsk,Tambov,Nizhegorod,Belgorod,Voronezh"],
            "kiev": ["UKR"],
            "odessa": ["UKR=Odessa,Mykolayiv,Kherson,Zaporizhzhya", "RUS=Crimea,Sevastopol", "MDA"],
            "constantinople": ["TUR=Edirne,Kirklareli,Tekirdag,Istanbul,Çanakkale,Kocaeli,Yalova,Bursa,Balikesir,Sakarya,Bilecik"],
            "anatolia": ["TUR"],
        },
        "sea": [
            ("ireland", "scotland"), ("ireland", "england"),
            ("england", "northern-france"), ("england", "belgium"),
            ("scotland", "norway"), ("denmark", "norway"), ("denmark", "sweden"),
            ("finland", "baltic-provinces"),
            ("sardinia", "southern-france"), ("sardinia", "southern-italy"),
            ("southern-italy", "albania"), ("greece", "anatolia"),
            ("odessa", "constantinople"),
        ],
    },
    "westernFront": {
        "era": "worldWar1",
        "bbox": (0, 46.9, 9.2, 51.6),
        "regions": {
            "kent": ["GBR=Kent,Medway,East Sussex"],
            "flanders": ["BEL=West Flanders,East Flanders"],
            "antwerp": ["BEL=Antwerp,Limburg"],
            "brussels": ["BEL=Brussels,Flemish Brabant,Walloon Brabant"],
            "mons": ["BEL=Hainaut"],
            "namur": ["BEL=Namur"],
            "liege": ["BEL=Liege"],
            "belgian-ardennes": ["BEL=Luxembourg"],
            "luxembourg": ["LUX"],
            "artois": ["FRA=Pas-de-Calais"],
            "lille": ["FRA=Nord"],
            "somme": ["FRA=Somme"],
            "aisne": ["FRA=Aisne"],
            "compiegne": ["FRA=Oise"],
            "rouen": ["FRA=Seine-Maritime,Eure"],
            "paris": ["FRA@Île-de-France"],
            "meaux": ["FRA=Seien-et-Marne"],
            "sedan": ["FRA=Ardennes"],
            "champagne": ["FRA=Marne"],
            "troyes": ["FRA=Aube"],
            "chaumont": ["FRA=Haute-Marne"],
            "verdun": ["FRA=Meuse"],
            "nancy": ["FRA=Meurthe-et-Moselle"],
            "metz": ["FRA=Moselle"],
            "vosges": ["FRA=Vosges"],
            "strasbourg": ["FRA=Bas-Rhin"],
            "mulhouse": ["FRA=Haute-Rhin"],
            "belfort": ["FRA=Territoire de Belfort,Haute-Saône,Doubs"],
            "dijon": ["FRA=Côte-d'Or"],
            "auxerre": ["FRA=Yonne"],
            "orleans": ["FRA=Loiret"],
            "chartres": ["FRA=Eure-et-Loir"],
            "saar": ["DEU=Saarland"],
            "palatinate": ["DEU=Rheinland-Pfalz|south 49.85"],
            "koblenz": ["DEU=Rheinland-Pfalz|north 49.85"],
            "cologne": ["DEU=Nordrhein-Westfalen"],
            "frankfurt": ["DEU=Hessen"],
            "baden": ["DEU=Baden-Württemberg"],
        },
        "sea": [("kent", "artois"), ("kent", "flanders")],
    },
    "balkanFront": {
        "era": "worldWar1",
        "bbox": (15, 34.8, 30.2, 47.6),
        "regions": {
            "croatia": ["HRV"],
            "dalmatia": ["HRV:HR-13,HR-15,HR-17,HR-19"],
            "bosnia": ["BIH"],
            "vojvodina": ["SRB:RS-01,RS-05,RS-06,RS-07", "HRV:HR-16,HR-14"],
            "banat": ["SRB:RS-03,RS-02,RS-04", "ROU:RO-TM,RO-CS,RO-AR"],
            "transylvania": ["ROU:RO-SM,RO-BH,RO-MM,RO-CJ,RO-BN,RO-SJ,RO-HD,RO-CV,RO-BV,RO-SB,RO-MS,RO-HR,RO-AB"],
            "belgrade": ["SRB:RS-00,RS-10,RS-11,RS-08,RS-09"],
            "kragujevac": ["SRB:RS-12,RS-13,RS-16,RS-17,RS-18,RS-19"],
            "nish": ["SRB"],
            "montenegro": ["MNE"],
            "kosovo": ["KOS"],
            "scutari": ["ALB=Shkodër,Kukës,Lezhë,Dibër"],
            "durazzo": ["ALB=Durrës,Tiranë,Elbasan"],
            "valona": ["ALB=Vlorë,Fier,Berat,Gjirokastër,Korçë"],
            "skopje": ["MKD@Skopje,Greater Skopje,Polog,Northeastern", "MKD=Skopje,Tetovo,Tearce,Jegunovce,Vrapcište,Staro Nagoričane"],
            "vardar": ["MKD"],
            "monastir": ["MKD@Pelagonia,Southwestern", "MKD=Mogila,Oslomej,Drugovo,Plasnica"],
            "doiran": ["MKD@Southeastern", "MKD=Strumitsa,Gevgelija,Bosilovo"],
            "epirus": ["GRC=Ipeiros,Ionioi Nisoi"],
            "florina": ["GRC=Dytiki Makedonia"],
            "thessalonica": ["GRC=Kentriki Makedonia,Ayion Oros"],
            "kavala": ["GRC=Anatoliki Makedonia kai Thraki|west 24.75"],
            "western-thrace": ["GRC=Anatoliki Makedonia kai Thraki|east 24.75"],
            "thessaly": ["GRC=Thessalia"],
            "athens": ["GRC=Stereá Elláda,Attiki"],
            "peloponnese": ["GRC=Peloponnisos,Dytiki Ellada"],
            "crete": ["GRC=Kriti"],
            "lemnos": ["GRC=Voreio Aigaio"],
            "vidin": ["BGR:BG-05,BG-12,BG-06"],
            "pleven": ["BGR:BG-15,BG-11"],
            "tarnovo": ["BGR:BG-04,BG-07,BG-18,BG-17"],
            "sofia": ["BGR:BG-22,BG-23,BG-14,BG-10"],
            "pirin": ["BGR:BG-01"],
            "plovdiv": ["BGR:BG-16,BG-13,BG-21"],
            "stara-zagora": ["BGR"],
            "burgas": ["BGR:BG-02,BG-28,BG-20"],
            "varna": ["BGR:BG-03,BG-27,BG-25"],
            "tutrakan": ["BGR:BG-19,BG-08"],
            "oltenia": ["ROU:RO-DJ,RO-GJ,RO-MH,RO-VL,RO-OT"],
            "bucharest": ["ROU:RO-B,RO-IF,RO-GR,RO-TR,RO-AG,RO-DB,RO-PH,RO-BR,RO-IL,RO-CL,RO-BZ"],
            "dobruja": ["ROU:RO-CT,RO-TL"],
            "moldavia": ["ROU"],
            "adrianople": ["TUR=Edirne,Kirklareli"],
            "constantinople": ["TUR=Istanbul,Tekirdag"],
            "gallipoli": ["TUR=Çanakkale"],
        },
        "sea": [
            ("crete", "peloponnese"), ("lemnos", "gallipoli"), ("lemnos", "thessalonica"),
            ("athens", "lemnos"),
        ],
    },
    "ottomanFronts": {
        "era": "worldWar1",
        "bbox": (25.5, 21, 51, 43.6),
        "regions": {
            "constantinople": ["TUR=Istanbul,Tekirdag,Edirne,Kirklareli"],
            "gallipoli": ["TUR=Çanakkale,Balikesir"],
            "smyrna": ["TUR=Izmir,Manisa,Aydin,Usak"],
            "bursa": ["TUR=Bursa,Yalova,Kocaeli,Sakarya,Bilecik,Kütahya,Düzce"],
            "antalya": ["TUR=Antalya,Burdur,Isparta,Mugla,Denizli"],
            "angora": ["TUR=Ankara,Eskisehir,Kinkkale,Kirsehir,Yozgat,Çankiri,Çorum"],
            "konya": ["TUR=Konya,Karaman,Aksaray,Nigde,Afyonkarahisar,Nevsehir"],
            "kastamonu": ["TUR=Kastamonu,Sinop,Bartın,Karabük,Zinguldak,Bolu"],
            "sivas": ["TUR"],
            "samsun": ["TUR=Samsun,Ordu,Amasya,Tokat"],
            "trebizond": ["TUR=Trabzon,Giresun,Rize,Gümüshane"],
            "adana": ["TUR=Mersin,Adana,Osmaniye"],
            "erzurum": ["TUR=Erzurum,Erzincan,Bayburt,Tunceli"],
            "bitlis": ["TUR=Mus,Bitlis,Bingöl,Siirt,Batman"],
            "van": ["TUR=Van,Hakkari,Agri,Sirnak"],
            "diyarbakir": ["TUR=Diyarbakir,Mardin,Elazig,Sanliurfa"],
            "kars": ["TUR=Kars,Ardahan,Artvin,Iğdir", "GEO=Ajaria"],
            "tiflis": ["GEO"],
            "yerevan": ["ARM"],
            "baku": ["AZE"],
            "tabriz": ["IRN=West Azarbaijan,East Azarbaijan,Ardebil"],
            "cyprus": ["CYP", "CYN"],
            "aleppo": ["SYR=Aleppo,Idlib,Lattakia,Ar Raqqah", "TUR=Hatay,Gaziantep,Kilis"],
            "damascus": ["SYR"],
            "deir-ez-zor": ["SYR=Dayr Az Zawr,Hasaka (Al Haksa)"],
            "beirut": ["LBN", "SYR=Tartus"],
            "jerusalem": ["ISR", "PSX"],
            "transjordan": ["JOR"],
            "sinai": ["EGY=Shamal Sina',Janub Sina'"],
            "cairo": ["EGY|north 27.5"],
            "luxor": ["EGY|south 27.5"],
            "hejaz": ["SAU=Tabuk,Al Madinah"],
            "mecca": ["SAU=Makkah,Al Bahah"],
            "nejd": ["SAU=Ha'il,Al Quassim,Ar Riyad"],
            "northern-arabia": ["SAU=Al Jawf,Al Hudud ash Shamaliyah"],
            "al-hasa": ["SAU=Ash Sharqiyah"],
            "mosul": ["IRQ=Ninawa,Dihok,Arbil,At-Ta'mim,As-Sulaymaniyah"],
            "baghdad": ["IRQ"],
            "kut": ["IRQ=Wasit,Maysan"],
            "basra": ["IRQ=Al-Basrah,Dhi-Qar,Al-Muthannia", "KWT"],
            "luristan": ["IRN=Kermanshah,Kordestan,Hamadan,Lorestan,Ilam"],
            "abadan": ["IRN=Khuzestan"],
        },
        "sea": [("cyprus", "adana"), ("cyprus", "beirut"), ("hejaz", "luxor")],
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
    const = re.sub("([A-Z])", r"_\1", name).upper()
    lines = [
        "// Generated by app/scripts/gen_historic_maps.py. Do not edit.",
        "// Borders: Natural Earth 1:10m admin-1 (public domain)" + (", geoBoundaries (CC0)." if name == "greece" else "."),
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
    with open(os.path.join(out, MAPS[name]["era"], f"{name}.ts"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    points = sum(len(p) // 2 for ps in m["shapes"].values() for p in ps)
    print(f"{name}: {len(m['shapes'])} regions, {m['size']}, {points} points")


def generate(job):
    name, features, out = job
    m = build(name, MAPS[name], features)
    write(name, m, out)


def main():
    provinces, municipalities, out = sys.argv[1:4]
    with open(provinces, encoding="utf-8") as f:
        raw = json.load(f)["features"]
    with open(municipalities, encoding="utf-8") as f:
        for x in json.load(f)["features"]:
            x["properties"] = {"adm0_a3": "GRM", "name": x["properties"]["shapeName"], "region": None, "iso_3166_2": None}
            raw.append(x)
    for spec in MAPS.values():
        os.makedirs(os.path.join(out, spec["era"]), exist_ok=True)
    jobs = []
    for name in sys.argv[4:] or MAPS:
        spec = MAPS[name]
        countries = {parse(s)[0] for ss in spec["regions"].values() for s in ss}
        own = [x for x in raw if x["properties"]["adm0_a3"] in countries]
        jobs.append((name, [(x["properties"], shapely.make_valid(shape(x["geometry"]))) for x in own], out))
    with ProcessPoolExecutor() as pool:
        list(pool.map(generate, jobs))


if __name__ == "__main__":
    main()
