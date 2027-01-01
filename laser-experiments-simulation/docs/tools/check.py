"""Check the archived transcriptions and published arithmetic. No app dependencies."""
import csv
from datetime import datetime, timedelta
from math import asin, atan2, cos, radians, sin, sqrt, tan
from pathlib import Path
from xml.etree import ElementTree as ET

import pymupdf
from geographiclib.geodesic import Geodesic

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "derived"
R = 6371000
G = Geodesic.WGS84
# Independent visual transcription of the six rows of FECORE slide 112, in mm.
TABLE = [
    [4570, 3520, 18180, 40210, 12504, 90810, 90810],
    [.029, -.026, .18, .439, .16, 2.17, 2.17],
    [-.119, -.119, 0, 0, 0, 0, 0],
    [0, .235, -.329, -.494, -.0117, -.064, -.131],
    [4569.91, 3520.09, 18179.85, 40209.95, 12504.15, 90812.11, 90812.04],
    [129, -129, 233, 306, 260, 562, 562],
]
# Camera and laser heights from the narratives, with both Utah values approximate.
HEIGHTS = [(1.5, 1.6), (2.2, 1.6), (2.85, 1.2), (2.85, .85), (2.92, 1.6),
           (2.92, 1.5), (2.92, 1.5), (1.524, 1.524), (1.524, 1.524)]
PAGES = [31, 31, 60, 71, 82, 93, 103]


def horizon(height):
    return R * atan2(sqrt(height * (2 * R + height)), R)


def limit(a, b, distance):
    return 1 - 2 * R * (sqrt(a) + sqrt(b)) ** 2 / distance ** 2


def audit():
    if not __debug__:
        raise RuntimeError("Checks need Python assertions enabled")
    pins, lines = {}, {}
    for mark in ET.parse(DATA / "Laser_Stations.kml").findall(".//{*}Placemark"):
        label = mark.findtext("{*}name").split()[0]
        coords = []
        for xyz in mark.findtext(".//{*}coordinates").split():
            lon, lat, z = map(float, xyz.split(","))
            assert z == 0
            coords.append((lat, lon))
        group = pins if mark.find("{*}Point") is not None else lines
        assert label not in group
        group[label] = coords[0] if group is pins else coords
    assert len(pins) == 13 and len(lines) == 6
    with (DATA / "Laser_Observations.csv").open(encoding="utf-8-sig", newline="") as src:
        reader = csv.DictReader(src)
        rows = list(reader)
        assert len(set(reader.fieldnames)) == len(reader.fieldnames) == 74
    ids = [f"M{i}" for i in range(1, 8)] + ["UT-N", "UT-S"]
    assert [r["observation"] for r in rows] == ids
    with pymupdf.open(DATA / "FECORE_and_Utah_Laser_Field_Records.pdf") as records:
        maps = {tuple(map(float, u.split("query=")[1].split(",")))
                for link in records[1].get_links() if "query=" in (u := link.get("uri", ""))}
    with pymupdf.open(ROOT / "source" / "FECORE-experiment-description-Final-version.pdf") as doc:
        pages = [p.get_text().replace(" ", "") for p in doc]
    active = set()
    for i, row in enumerate(rows):
        assert None not in row and None not in row.values()
        name = ids[i]

        def check(field, value, decimals=3):
            assert abs(float(row[field]) - value) <= .50001 * 10 ** -decimals, (
                name, field, row[field], value)

        ends = []
        for key in ("source", "observer"):
            ref = row[key + "_id"]
            active.add(ref)
            ends.extend(pins[ref])
            for axis, value in zip(("latitude", "longitude"), pins[ref]):
                field = key + "_" + axis + "_deg"
                assert float(row[field]) == value
                if i < 7:
                    assert row[field] in pages[PAGES[i] - 1]
        inv = G.Inverse(*ends)
        D = inv["s12"]
        check("wgs84_geodesic_m", D)
        check("wgs84_initial_deg_true", inv["azi1"] % 360, 6)
        reported = float(row["reported_distance"]) * (1000 if i < 7 else 1609.344)
        check("reported_distance_m", reported, 5)
        check("wgs84_minus_reported_m", D - reported)
        a, b = HEIGHTS[i]
        assert (float(row["source_height_m"]), float(row["observer_height_narrative_m"])) == (a, b)
        angle = (D - horizon(a)) / R
        far = 2 * R * sin(angle / 2) ** 2 / cos(angle)
        mid = R - 2 * (R + a) * (R + b) * cos(D / (2 * R)) / (2 * R + a + b)
        check("combined_horizons_sphere_m", horizon(a) + horizon(b))
        check("min_far_height_sphere_m", far)
        check("far_shortfall_sphere_m", far - b)
        check("midpoint_obstruction_sphere_m", mid)
        check("minimum_constant_k_approx", limit(a, b, D), 6)
        assert not row["measured_divergence_mrad"]
        print(f"{name:4} {D:10.3f} m   shortfall {far-b:7.3f} m   k {limit(a,b,D):.6f}")
        if name in lines:
            line = G.InverseLine(*ends)
            for j, pt in enumerate(lines[name]):
                pos = line.Position(D * j / (len(lines[name]) - 1))
                assert G.Inverse(*pt, pos["lat2"], pos["lon2"])["s12"] < .001
        if i >= 7:
            assert not row["run_time_local"] and not row["run_utc_if_civil_time"]
            assert row["utah_south_location_photo_utc"] == "2021-01-17T01:14:29Z"
            continue
        local = datetime.fromisoformat(row["date_local"] + "T" + row["run_time_local"])
        utc = local - timedelta(hours=1 if i < 2 else 2)
        assert utc.strftime("%Y-%m-%dT%H:%MZ") == row["run_utc_if_civil_time"]
        alt = float(row["observer_height_summary_m"])
        assert alt == {2: 1.1, 4: .85}.get(i, b)
        if b != alt:
            check("narrative_vs_summary_shortfall_using_alt_height_m", far - alt)
            check("alt_k_threshold", limit(a, alt, D), 6)
        vals = [float(row["FECORE_p112_" + k + "_mm"]) for k in
                ("sphere", "wgs84", "msl", "refraction", "expected", "geoid_difference")]
        assert vals == [series[i] for series in TABLE]
        assert abs(sum(vals[:4]) - vals[4]) <= .005001
        if i:
            theta = radians(float(row["single_interface_input_angle_deg"]))
            ratio = float(row["FECORE_index1"]) / float(row["FECORE_index2"])
            mm = 1000 * reported * tan(asin(ratio * sin(theta)) - theta)
            check("unit_check_single_interface_only_mm", mm, 9)
    assert set(pins) - active == {"C0", "C1", "C2", "P"}
    assert all(pins[ref] in maps for ref in active)
    assert set(lines) == {"M1", "M3", "M4", "M5", "M6", "UT-N"}
    assert sum(map(len, lines.values())) == 318
    print("9 rows, 74 columns, 9 active pins, 6 lines, 318 vertices, 42 slide cells OK")


if __name__ == "__main__":
    audit()
