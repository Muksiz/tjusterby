#!/usr/bin/env python3
"""Turn OpenStreetMap data into the game's maps: Borgå/Porvoo and its surroundings (src/mapdata.js), and
Lovisa/Loviisa further east (src/mapdata-lovisa.js).

    python3 scripts/osm-import.py [main|lovisa]            # fetch from Overpass (cached in scripts/.osm-cache*.json)
    python3 scripts/osm-import.py [main|lovisa] --refetch  # fetch again

Needs shapely. Writes water (sea, lakes, the wide part of the rivers), farmland, the built-up areas, rivers and the
main roads (and for Lovisa the old Lahti-Lovisa railway), all in map units: x east, z south, about 44 units per km,
the same frame the hand-placed things in src/data.js and src/data-lovisa.js use. Both maps are boards of the same
size (BOARD), each in its own frame.
Map data © OpenStreetMap contributors, ODbL.
"""
import json, math, os, sys, time, urllib.parse, urllib.request
from shapely.geometry import LineString, Polygon, MultiPolygon, box, Point
from shapely.ops import unary_union, polygonize, linemerge

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP = next((a for a in sys.argv[1:] if not a.startswith('-')), 'main')
# each map: its projection origin (LAT0, LON0 and the shift OX, OZ into the board's frame), the area fetched (S, W, N, E,
# a little wider than the board), and where it is cached and written
MAPS = {
    'main': dict(LAT0=60.432, LON0=25.40, OX=20, OZ=70, bbox=(60.23, 25.36, 60.46, 25.92), cache='.osm-cache.json', out='mapdata.js', rail=False),
    # Lovisa: the board's north-west corner at 60.52°N, 25.952°E; the town is a little right of the middle
    'lovisa': dict(LAT0=60.52, LON0=25.952, OX=80, OZ=80, bbox=(60.30, 25.93, 60.54, 26.47), cache='.osm-cache-lovisa.json', out='mapdata-lovisa.js', rail=True),
}
if MAP not in MAPS: sys.exit(f'unknown map {MAP}: one of {", ".join(MAPS)}')
M: dict = MAPS[MAP]
CACHE = os.path.join(ROOT, 'scripts', M['cache'])
OUT = os.path.join(ROOT, 'src', M['out'])

# projection: equirectangular around 60.36°N, 44 units per km, shifted to the game's frame
LAT0, LON0, K, OX, OZ = M['LAT0'], M['LON0'], 44.0, M['OX'], M['OZ']
KLAT, KLON = 111.2, 111.32 * math.cos(math.radians(60.36))
def P(lat, lon): return ((lon - LON0) * KLON * K - OX, (LAT0 - lat) * KLAT * K - OZ)

S, W, N, E = M['bbox']
BOARD = box(-80, -80, 1120, 880)           # must match BOARD in src/world/geo.js
CLIP = BOARD.buffer(24, join_style='mitre')       # a margin so distance fields are right at the edge

RAIL_Q = f'\n  way["railway"="rail"]({S},{W},{N},{E});' if M['rail'] else ''
QUERY = f"""[out:json][timeout:180];
(
  way["natural"="coastline"]({S},{W},{N},{E});
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"]({S},{W},{N},{E});
  way["waterway"="river"]({S},{W},{N},{E});
  way["natural"="water"]({S},{W},{N},{E});
  relation["natural"="water"]({S},{W},{N},{E});
  way["landuse"~"^(industrial|residential|farmland)$"]({S},{W},{N},{E});
  relation["landuse"~"^(industrial|residential)$"]({S},{W},{N},{E});{RAIL_Q}
);
out geom tags;"""
SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']

def fetch():
    body = urllib.parse.urlencode({'data': QUERY}).encode()
    wait = 5
    for _ in range(7):
        for url in SERVERS:
            try:
                req = urllib.request.Request(url, body, {'User-Agent': 'tjusterby-map-import/1.0'})
                data = urllib.request.urlopen(req, timeout=240).read()
                if data[:1] == b'{':
                    return json.loads(data)
            except Exception as e:
                print('overpass:', url, e, file=sys.stderr)
        time.sleep(wait); wait *= 2
    sys.exit('Overpass did not answer')

if '--refetch' in sys.argv or not os.path.exists(CACHE):
    json.dump(fetch(), open(CACHE, 'w'))
els = json.load(open(CACHE))['elements']
T = lambda g: [P(p['lat'], p['lon']) for p in g if p]
tags = lambda e: e.get('tags', {})

def area_geoms(e):
    """Polygons of a closed way or a multipolygon relation."""
    if e['type'] == 'way':
        g = T(e.get('geometry', []))
        return [Polygon(g).buffer(0)] if len(g) > 3 and g[0] == g[-1] else []
    outer = [LineString(T(m['geometry'])) for m in e.get('members', []) if m.get('role') == 'outer' and len(m.get('geometry', [])) > 1]
    inner = [LineString(T(m['geometry'])) for m in e.get('members', []) if m.get('role') == 'inner' and len(m.get('geometry', [])) > 1]
    o = unary_union(list(polygonize(linemerge(outer)))) if outer else Polygon()
    i = unary_union(list(polygonize(linemerge(inner)))) if inner else Polygon()
    return [o.difference(i)]

def parts(g):
    return [] if g.is_empty else list(g.geoms) if hasattr(g, 'geoms') else [g]

# ---------- sea from the coastline: land is on the left of every coastline way ----------
(_x0, _z1), (_x1, _z0) = P(S + .0005, W + .0005), P(N - .0005, E - .0005)
DATA = box(_x0, _z0, _x1, _z1)
coast = [LineString(T(e['geometry'])) for e in els if tags(e).get('natural') == 'coastline' and len(e.get('geometry', [])) > 1]
segs = [(c.coords[i], c.coords[i + 1]) for c in coast for i in range(len(c.coords) - 1)]
def is_sea(pt):
    best, cross = 1e18, 0
    for a, b in segs:
        dx, dz = b[0] - a[0], b[1] - a[1]; l = dx * dx + dz * dz
        t = max(0, min(1, ((pt.x - a[0]) * dx + (pt.y - a[1]) * dz) / l)) if l else 0
        d = (pt.x - a[0] - t * dx) ** 2 + (pt.y - a[1] - t * dz) ** 2
        if d < best - 1e-9: best, cross = d, dx * (pt.y - a[1]) - dz * (pt.x - a[0])
    return cross > 0  # z points south, so "right of the way" has a positive cross product
faces = [f for f in polygonize(unary_union(coast + [DATA.exterior])) if f.area > .5 and f.intersects(CLIP)]
sea = unary_union([f for f in faces if is_sea(f.representative_point())])

lakes = []
for e in els:
    if tags(e).get('natural') == 'water':
        lakes += [p for p in area_geoms(e) if p.area > 60 or tags(e).get('water') == 'river']
water = unary_union([sea] + lakes).intersection(CLIP)
# drop channels narrower than ~4 units (rivers are drawn from their centre lines), small islets and ponds
water = water.buffer(-2, join_style='round').buffer(2, join_style='round')
def tidy(poly, min_hole, min_area):
    out = []
    for p in parts(poly):
        if p.area < min_area: continue
        out.append(Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area >= min_hole]))
    return unary_union(out)
water = tidy(water, 250, 50).simplify(.9, preserve_topology=True)

# ---------- land use ----------
def landuse(kind, near=None):
    ps = [p for e in els if tags(e).get('landuse') == kind for p in area_geoms(e)]
    u = unary_union(ps).intersection(CLIP)
    return u
# join parcels split by ditches and lanes, then drop slivers
farm = landuse('farmland').buffer(5, join_style='mitre').buffer(-5, join_style='mitre').difference(water.buffer(4))
farm = farm.buffer(-2.5, join_style='mitre').buffer(2.5, join_style='mitre')
farm = unary_union([p for p in parts(farm) if p.area > 180]).simplify(2, preserve_topology=True)

def blob(kind, centre, grow, keep_r, tol):
    u = landuse(kind).buffer(grow, join_style='round').buffer(-grow * .8, join_style='round').difference(water)
    c = Point(centre)
    best = max((p for p in parts(u) if p.distance(c) < keep_r), key=lambda p: p.area)
    return Polygon(best.exterior).simplify(tol, preserve_topology=True)

# ---------- lines ----------
def ways(pred):
    return [LineString(T(e['geometry'])) for e in els if 'geometry' in e and len(e['geometry']) > 1 and pred(tags(e))]
def chain(lines, tol=2.5, snap=3.0):
    """The longest route through a road's ways, clipped to the board margin and simplified.
    Ways are joined at ends closer than `snap`, so split carriageways and interchanges still connect."""
    lines = [list(l.coords) for l in lines]
    ends = []
    def node(p):
        for i, q in enumerate(ends):
            if math.dist(p, q) < snap: return i
        ends.append(p); return len(ends) - 1
    adj = {}
    for k, l in enumerate(lines):
        a, b = node(l[0]), node(l[-1]); w = LineString(l).length
        adj.setdefault(a, []).append((b, w, k, False)); adj.setdefault(b, []).append((a, w, k, True))
    def far(src):
        dist, prev, todo = {src: 0}, {}, [src]
        while todo:  # graphs are tiny: a plain label-correcting shortest-path search
            u = todo.pop()
            for v, w, k, rev in adj[u]:
                if dist[u] + w < dist.get(v, 1e18) - 1e-9:
                    dist[v] = dist[u] + w; prev[v] = (u, k, rev); todo.append(v)
        end = max(dist, key=dist.get)
        return dist[end], end, prev, src
    _, end, prev, src = max((far(s) for s in adj), key=lambda r: r[0])
    pts, v = [], end
    while v != src:
        u, k, rev = prev[v]
        piece = lines[k][::-1] if rev else lines[k]  # from u to v
        pts = piece[:-1] + pts if pts else piece
        v = u
    l = LineString(pts).intersection(CLIP)
    l = max(parts(l), key=lambda q: q.length)
    return l.simplify(tol)

def ease(l, r_min=15, dev=15):
    """Take the kinks out of a simplified road: the map draws a smooth curve through every point, so a point where
    the line turns sharply between short segments becomes a hairpin or a tight S. Drop such points (the tightest
    first) as long as the road moves less than `dev` units; real bends, where it would move more, stay."""
    P = list(l.coords)
    def radius(i):  # of the arc that touches both segments at the shorter one's midpoint
        (ax, az), (bx, bz), (cx, cz) = P[i - 1], P[i], P[i + 1]
        u, v = (bx - ax, bz - az), (cx - bx, cz - bz)
        th = math.atan2(abs(u[0] * v[1] - u[1] * v[0]), u[0] * v[0] + u[1] * v[1])
        return math.inf if th < 1e-6 else min(math.hypot(*u), math.hypot(*v)) / 2 / math.tan(th / 2)
    while True:
        tight = [(radius(i), i) for i in range(1, len(P) - 1)]
        tight = [(r, i) for r, i in tight if r < r_min and LineString([P[i - 1], P[i + 1]]).distance(Point(P[i])) < dev]
        if not tight: return LineString(P)
        del P[min(tight)[1]]

def named(*names):
    return lambda t: (t.get('name:sv') or t.get('name')) in names
ref_is = lambda *refs: lambda t: t.get('ref') in refs

if MAP == 'main':
    borga = blob('residential', P(60.3944, 25.662), 9, 30, 5)
    ref = blob('industrial', P(60.3123, 25.5023), 8, 60, 5)
    ROADS = {
        'e18': chain(ways(lambda t: t.get('highway') == 'motorway' and t.get('ref') == '7')),
        # old Helsinki road (170) from the west into Borgå
        'r0': chain(ways(lambda t: t.get('ref') == '170' and (t.get('name:sv') or '') in ('Nya Borgåvägen', 'Helsingforsvägen', 'Västra Mannerheimleden', 'Mannerheimgatan'))),
        # Tjusterbyvägen: from the 170 north through Tjusterby to Kungsvägen
        'r1': chain(ways(named('Tjusterbyvägen'))),
        # 148 to Sköldvik
        'r2': chain(ways(lambda t: t.get('ref') == '148')),
        # Pellingevägen east (1552), from the Mannerheimgatan bridge through Fredsgatan (partly without a ref)
        'r3': chain(ways(lambda t: t.get('ref') == '1552' or (t.get('highway') and (t.get('name:sv') or t.get('name')) == 'Fredsgatan'))),
        # Lovisavägen (170) north-east
        'r4': chain(ways(lambda t: t.get('ref') == '170' and (t.get('name:sv') or '') == 'Lovisavägen')),
        # Kungsvägen from Tjusterby to Borgå
        'r5': chain(ways(lambda t: t.get('ref') == '1531')),
        # Mäntsälävägen (55) north
        'r6': chain(ways(lambda t: t.get('ref') == '55' and (t.get('name:sv') or '') == 'Mäntsälävägen')),
        # Tolkisvägen (1543) south to Haiko and Tolkis
        'r7': chain(ways(lambda t: t.get('ref') == '1543')),
        # Emsalövägen to Orrby
        'r8': chain(ways(named('Emsalövägen'))),
        # Västra Mannerheimleden (55): from the Kungsporten roundabout under the E18 into Borgå
        'r9': chain(ways(lambda t: t.get('ref') == '55' and named('Västra Mannerheimleden')(t))),
    }
    ROADS = {k: ease(l) for k, l in ROADS.items()}
    RIVERS = {
        'borga': chain(ways(lambda t: t.get('waterway') == 'river' and t.get('name') == 'Porvoonjoki'), tol=2),
        'svartsa': chain(ways(lambda t: t.get('waterway') == 'river' and t.get('name') == 'Mustijoki'), tol=2),
    }
else:
    # Lovisa: the town, and the harbour at Valkom
    town = blob('residential', P(60.457, 26.225), 9, 40, 5)
    harbour = blob('industrial', P(60.418, 26.251), 6, 40, 4)
    ROADS = {
        'e18': chain(ways(lambda t: t.get('highway') == 'motorway' and t.get('ref') == '7')),
        # Stora Strandvägen (170): from Borgå in the west through Lovisa and on east towards Pyttis and Kotka
        'r0': chain(ways(ref_is('170'))),
        # Lappträskvägen (176) north from the town
        'r1': chain(ways(ref_is('176'))),
        # Valkomvägen (178) south to Valkom
        'r2': chain(ways(ref_is('178'))),
        # Skärgårdsvägen and Atomvägen (1583) to the power station on Hästholmen
        'r3': chain(ways(ref_is('1583'))),
        # Pernåvägen (1581) to Pernå kyrkby
        'r4': chain(ways(ref_is('1581'))),
        # Gammelbyvägen and Kabbölevägen (1580), west of Pernåviken
        'r5': chain(ways(ref_is('1580'))),
        # Hardomvägen (1761), north-west
        'r6': chain(ways(ref_is('1761'))),
        # Marbyvägen, east to Marby
        'r7': chain(ways(named('Marbyvägen'))),
        # Skogbyvägen, north to Tessjö
        'r8': chain(ways(named('Skogbyvägen'))),
    }
    ROADS = {k: ease(l) for k, l in ROADS.items()}
    RIVERS = {
        'lovisa': chain(ways(lambda t: t.get('waterway') == 'river' and t.get('name') == 'Loviisanjoki'), tol=2),
        'tessjo': chain(ways(lambda t: t.get('waterway') == 'river' and t.get('name') == 'Taasianjoki'), tol=2),
        'forsby': chain(ways(lambda t: t.get('waterway') == 'river' and t.get('name') == 'Koskenkylänjoki'), tol=2),
    }
    # the old Lahti-Lovisa line, from the north down through the town to the harbour at Valkom (freight only)
    OLD_RAIL = chain(ways(lambda t: t.get('railway') == 'rail' and 'Loviisa' in (t.get('name') or '')), tol=2, snap=4)

# ---------- write ----------
r1 = lambda v: round(v * 2) / 2
def flat(coords): return '[' + ','.join(f'{r1(x):g},{r1(z):g}' for x, z in coords) + ']'
def rings(g):
    out = []
    for p in parts(g):
        out.append(flat(p.exterior.coords[:-1]))
        out += [flat(h.coords[:-1]) for h in p.interiors]
    return out
def line(l): return '[' + ','.join(f'[{r1(x):g},{r1(z):g}]' for x, z in l.coords) + ']'

HEAD = ['// Generated by scripts/osm-import.py from OpenStreetMap data (© OpenStreetMap contributors, ODbL).',
        '// Map units (x east, z south). Do not edit by hand: change the script and run it again.',
        '// Polygons are flat [x0, z0, x1, z1, …] rings; overlapping rings use the even-odd rule.', '']
if MAP == 'main':
    src = HEAD + ['// sea, lakes and the wide part of Borgå å; islands are rings inside the sea',
           'export const WATER = [\n' + ',\n'.join(rings(water)) + ',\n]',
           '// farmland, where fields may go',
           'export const FARM = [\n' + ',\n'.join(rings(farm)) + ',\n]',
           '// the Borgå built-up area and the Sköldvik refinery area',
           'export const BORGA = ' + line(LineString(borga.exterior.coords[:-1])),
           'export const REF = ' + line(LineString(ref.exterior.coords[:-1])),
           'export const RIVERS = {\n' + ''.join(f'  {k}: {line(v)},\n' for k, v in RIVERS.items()) + '}',
           'export const OSM_ROADS = {\n' + ''.join(f'  {k}: {line(v)},\n' for k, v in ROADS.items()) + '}', '']
    areas = f'borga {len(borga.exterior.coords)} ref {len(ref.exterior.coords)}'
else:
    src = HEAD + ['// sea, lakes and the wide part of Lovisaån; islands are rings inside the sea',
           'export const WATER = [\n' + ',\n'.join(rings(water)) + ',\n]',
           '// farmland, where fields may go',
           'export const FARM = [\n' + ',\n'.join(rings(farm)) + ',\n]',
           '// the Lovisa built-up area and the harbour at Valkom',
           'export const TOWN = ' + line(LineString(town.exterior.coords[:-1])),
           'export const HARBOUR = ' + line(LineString(harbour.exterior.coords[:-1])),
           'export const RIVERS = {\n' + ''.join(f'  {k}: {line(v)},\n' for k, v in RIVERS.items()) + '}',
           'export const OSM_ROADS = {\n' + ''.join(f'  {k}: {line(v)},\n' for k, v in ROADS.items()) + '}',
           '// the Lahti-Lovisa railway (freight), north to south',
           'export const OLD_RAIL = ' + line(OLD_RAIL), '']
    areas = f'town {len(town.exterior.coords)} harbour {len(harbour.exterior.coords)}'
open(OUT, 'w').write('\n'.join(src))
print('water rings', len(rings(water)), 'points', sum(len(r.split(',')) // 2 for r in rings(water)))
print('farm rings', len(rings(farm)), areas)
print({k: len(v.coords) for k, v in ROADS.items()}, {k: len(v.coords) for k, v in RIVERS.items()})
print('bytes', os.path.getsize(OUT))
