#!/usr/bin/env python3
"""
bake-roads.py — The corridor's streets, for the traffic in /lab/ciudad.

Takes the OpenStreetMap ways inside the LiDAR tile grid (Overpass JSON), cuts
them into a graph of edges between junctions, puts each vertex on the LiDAR
ground, and writes `public/data/city/roads.bin` in the tiles' own wire
layout: a uint32 header length, a JSON header, then a gzip payload.

    python3 scripts/bake-roads.py --fetch /tmp/osm      # download, then bake
    python3 scripts/bake-roads.py roads.json metrobus.json

Payload (little-endian, after gunzip):
    edges   E × { uint16 a, uint16 b, uint8 cls, uint8 flags, uint16 n }
    points  P × { uint16 x, uint16 y, int16 z }
with x,y quantised over the header's `bbox` (metres from `origin`, the first
flight station) and z in decimetres above the header's `ground`. Edge classes
and flag bits are listed in the header, so the reader never guesses.

Ground: the tiles carry the LiDAR *surface* (ground + canopy), so a street
under Reforma's trees reads 15 m too high at its centreline. Each vertex
takes the lowest post within ±2 cells (a 15 m window), bounded to 4 m under
the window's median so a sunken lane next door cannot pull it down. Bridges
and viaducts (layer ≥ 1) take the median instead: the deck is the surface.
Tunnels are left out; nothing would be seen moving in them.

Data © OpenStreetMap contributors, ODbL. Needs pyproj.
"""
from __future__ import annotations

import gzip
import json
import math
import struct
import sys
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median

from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[1]
CITY = ROOT / "public" / "data" / "city"
OUT = CITY / "roads.bin"

CLASSES = ["major", "minor", "walk", "cycle"]
CLASS_OF = {
    "motorway": 0, "trunk": 0, "primary": 0,
    "motorway_link": 0, "trunk_link": 0, "primary_link": 0,
    "secondary": 1, "tertiary": 1, "unclassified": 1, "residential": 1,
    "living_street": 1, "secondary_link": 1, "tertiary_link": 1,
    "busway": 1, "bus_guideway": 1,
    "footway": 2, "pedestrian": 2, "path": 2, "steps": 2,
    "cycleway": 3,
}
FLAGS = {"oneway": 1, "bus": 2, "bridge": 4, "nofoot": 8, "link": 16, "busonly": 32}
ONEWAY_BY_DEFAULT = {"motorway", "motorway_link", "trunk_link"}

HIGHWAYS = "|".join(sorted(CLASS_OF))
OVERPASS = "https://overpass-api.de/api/interpreter"


def overpass(query: str, dest: Path) -> dict:
    if dest.exists():
        return json.loads(dest.read_text())
    body = urllib.parse.urlencode({"data": query}).encode()
    req = urllib.request.Request(OVERPASS, body, {"User-Agent": "alberthiggs.com lab/ciudad bake"})
    with urllib.request.urlopen(req, timeout=300) as res:
        raw = res.read()
    dest.write_bytes(raw)
    return json.loads(raw)


def fetch(cache: Path, bbox: tuple[float, float, float, float]) -> tuple[dict, dict]:
    cache.mkdir(parents=True, exist_ok=True)
    s, w, n, e = bbox
    box = f"{s:.6f},{w:.6f},{n:.6f},{e:.6f}"
    roads = overpass(
        f'[out:json][timeout:180];way["highway"~"^({HIGHWAYS})$"]({box});out body geom;',
        cache / "roads.json",
    )
    metrobus = overpass(
        f'[out:json][timeout:180];rel["route"="bus"]["network"~"Metrob",i]({box});way(r)({box});out ids;',
        cache / "metrobus.json",
    )
    return roads, metrobus


class Tiles:
    """The LiDAR surface grids, decoded on demand."""

    def __init__(self, index: dict):
        self.index = index
        self.cache: dict[tuple[int, int], tuple[dict, list[float]]] = {}

    def tile(self, tx: int, ty: int):
        key = (tx, ty)
        if key not in self.cache:
            buf = (CITY / f"t_{tx}_{ty}.bin").read_bytes()
            (hl,) = struct.unpack_from("<I", buf, 0)
            header = json.loads(buf[4 : 4 + hl])
            raw = gzip.decompress(buf[4 + hl :])
            cells = header["gw"] * header["gw"]
            u16 = struct.unpack_from(f"<{cells}H", raw, 0)
            span = (header["zhi"] - header["zlo"]) / 65535
            self.cache[key] = (header, [header["zlo"] + v * span for v in u16])
        return self.cache[key]

    def ground(self, x: float, y: float, bridge: bool) -> float | None:
        ix = self.index
        tx = int((x - ix["x0"]) // ix["tile"])
        ty = int((ix["y1"] - y) // ix["tile"])
        if not (0 <= tx < ix["nx"] and 0 <= ty < ix["ny"]):
            return None
        header, heights = self.tile(tx, ty)
        gw, grid = header["gw"], header["grid"]
        c = int((x - header["x0"]) / grid)
        r = int((header["y1"] - y) / grid)
        c = min(max(c, 0), gw - 1)
        r = min(max(r, 0), gw - 1)
        rad = 1 if bridge else 2
        window = [
            heights[rr * gw + cc]
            for rr in range(max(0, r - rad), min(gw, r + rad + 1))
            for cc in range(max(0, c - rad), min(gw, c + rad + 1))
        ]
        med = median(window)
        return med if bridge else max(min(window), med - 4.0)


def bake(roads: dict, metrobus: dict) -> None:
    index = json.loads((CITY / "index.json").read_text())
    origin = index["flight"]["stations"][0]
    ground_ref = index["flight"]["ground"]
    x_lo, x_hi = index["x0"], index["x0"] + index["nx"] * index["tile"]
    y_lo, y_hi = index["y1"] - index["ny"] * index["tile"], index["y1"]
    to_utm = Transformer.from_crs("EPSG:4326", index["crs"], always_xy=True)
    tiles = Tiles(index)
    bus_ways = {e["id"] for e in metrobus.get("elements", []) if e["type"] == "way"}

    ways = []
    for el in roads["elements"]:
        if el["type"] != "way":
            continue
        tags = el.get("tags", {})
        hw = tags.get("highway")
        if hw not in CLASS_OF:
            continue
        if tags.get("tunnel") in ("yes", "building_passage") or tags.get("layer", "0").lstrip("-").isdigit() and int(tags.get("layer", "0")) < 0:
            continue
        ways.append((el, tags, hw))

    use = Counter(n for el, _, _ in ways for n in el["nodes"])

    edges = []  # (a_id, b_id, cls, flags, [(x, y, z), ...])
    inside = lambda x, y: x_lo <= x < x_hi and y_lo <= y < y_hi
    cut = 0

    for el, tags, hw in ways:
        cls = CLASS_OF[hw]
        flags = 0
        oneway = tags.get("oneway", "yes" if hw in ONEWAY_BY_DEFAULT else "no")
        reverse = oneway in ("-1", "reverse")
        if cls in (0, 1, 3) and (oneway in ("yes", "true", "1") or reverse):
            flags |= FLAGS["oneway"]
        if el["id"] in bus_ways or hw in ("busway", "bus_guideway"):
            flags |= FLAGS["bus"]
        if hw in ("busway", "bus_guideway"):
            flags |= FLAGS["busonly"]
        if tags.get("bridge") not in (None, "no"):
            flags |= FLAGS["bridge"]
        if tags.get("foot") == "no" or tags.get("sidewalk") in ("no", "none", "separate") or hw in ("motorway", "motorway_link", "trunk", "trunk_link"):
            flags |= FLAGS["nofoot"]
        if hw.endswith("_link"):
            flags |= FLAGS["link"]

        node_ids = el["nodes"]
        coords = [to_utm.transform(g["lon"], g["lat"]) for g in el["geometry"]]
        if reverse:
            node_ids, coords = node_ids[::-1], coords[::-1]
        bridge = bool(flags & FLAGS["bridge"])

        # Split at junctions (nodes other ways touch) and at the grid's edge.
        run_ids: list = []
        run_pts: list = []

        def flush():
            nonlocal run_ids, run_pts
            if len(run_pts) >= 2:
                edges.append((run_ids[0], run_ids[-1], cls, flags, run_pts))
            run_ids, run_pts = [], []

        for i, (nid, (x, y)) in enumerate(zip(node_ids, coords)):
            if not inside(x, y):
                if run_pts:
                    cut += 1
                    # close the run on a node of its own: nothing continues outside
                    run_ids[-1] = ("cut", el["id"], i)
                flush()
                continue
            z = tiles.ground(x, y, bridge)
            if z is None:
                flush()
                continue
            run_ids.append(nid)
            run_pts.append((x, y, z))
            if use[nid] > 1 and len(run_pts) >= 2 and i < len(node_ids) - 1:
                edges.append((run_ids[0], nid, cls, flags, run_pts))
                run_ids, run_pts = [nid], [(x, y, z)]
        flush()

    # Compact node ids and drop degenerate edges.
    node_index: dict = {}
    def nid_of(key):
        if key not in node_index:
            node_index[key] = len(node_index)
        return node_index[key]

    packed = []
    km = Counter()
    for a, b, cls, flags, pts in edges:
        length = sum(math.dist(pts[i][:2], pts[i + 1][:2]) for i in range(len(pts) - 1))
        if length < 0.5:
            continue
        packed.append((nid_of(a), nid_of(b), cls, flags, pts))
        km[CLASSES[cls]] += length / 1000
    if len(node_index) >= 65536:
        sys.exit(f"too many nodes for uint16: {len(node_index)}")

    xs = [p[0] - origin[0] for e in packed for p in e[4]]
    ys = [p[1] - origin[1] for e in packed for p in e[4]]
    bbox = [math.floor(min(xs)), math.floor(min(ys)), math.ceil(max(xs)), math.ceil(max(ys))]
    sx = 65535 / (bbox[2] - bbox[0])
    sy = 65535 / (bbox[3] - bbox[1])

    body = bytearray()
    for a, b, cls, flags, pts in packed:
        body += struct.pack("<HHBBH", a, b, cls, flags, len(pts))
    npts = 0
    for _, _, _, _, pts in packed:
        for x, y, z in pts:
            qx = round((x - origin[0] - bbox[0]) * sx)
            qy = round((y - origin[1] - bbox[1]) * sy)
            qz = round((z - ground_ref) * 10)
            body += struct.pack("<HHh", qx, qy, max(-32768, min(32767, qz)))
            npts += 1

    header = {
        "v": 1,
        "crs": index["crs"],
        "origin": origin,
        "ground": ground_ref,
        "bbox": bbox,
        "nodes": len(node_index),
        "edges": len(packed),
        "points": npts,
        "classes": CLASSES,
        "flags": FLAGS,
        "km": {k: round(v, 2) for k, v in sorted(km.items())},
        "source": "OpenStreetMap contributors (ODbL), via Overpass; ground from the INEGI LiDAR tiles",
    }
    hdr = json.dumps(header, separators=(",", ":")).encode()
    gz = gzip.compress(bytes(body), 9)
    OUT.write_bytes(struct.pack("<I", len(hdr)) + hdr + gz)

    per_class = Counter(CLASSES[e[2]] for e in packed)
    bus = sum(1 for e in packed if e[3] & FLAGS["bus"])
    print(f"wrote {OUT.relative_to(ROOT)}: {OUT.stat().st_size / 1024:.0f} KB "
          f"({len(hdr)} B header, {len(body) / 1024:.0f} KB raw)")
    print(f"edges {len(packed)} {dict(per_class)} · bus {bus} · nodes {len(node_index)} "
          f"· points {npts} · cut at the grid's edge {cut}")
    print("km", header["km"], "bbox", bbox)


def main(argv: list[str]) -> None:
    if len(argv) >= 2 and argv[0] == "--fetch":
        index = json.loads((CITY / "index.json").read_text())
        inv = Transformer.from_crs(index["crs"], "EPSG:4326", always_xy=True)
        pad = 200
        corners = [
            inv.transform(x, y)
            for x in (index["x0"] - pad, index["x0"] + index["nx"] * index["tile"] + pad)
            for y in (index["y1"] - index["ny"] * index["tile"] - pad, index["y1"] + pad)
        ]
        lons, lats = zip(*corners)
        roads, metrobus = fetch(Path(argv[1]), (min(lats), min(lons), max(lats), max(lons)))
    elif len(argv) == 2:
        roads = json.loads(Path(argv[0]).read_text())
        metrobus = json.loads(Path(argv[1]).read_text())
    else:
        sys.exit(__doc__)
    bake(roads, metrobus)


if __name__ == "__main__":
    main(sys.argv[1:])
