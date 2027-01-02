"""Optional cartography refresh. The HTML build uses the checked-in vectors.

© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data
(2021) processed by ESA WorldCover consortium. CC BY 4.0, see README.md.
"""
from contextlib import ExitStack
import json
from pathlib import Path

import certifi
import numpy as np
import rasterio
from rasterio.features import shapes, sieve
from rasterio.merge import merge
from shapely.geometry import shape

BASE = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/"
# West, south, east, north in degrees. Use the 4x or 8x categorical overview.
REGIONS = {
    "Balaton": ((17.7, 46.74, 18.5, 47.16), 4, ["N45E015", "N45E018"]),
    "IJsselmeer": ((3.6, 52.38, 7.05, 53.4), 8, ["N51E003", "N51E006"]),
    "Great Salt Lake": ((-113.6, 40.44, -110.9, 41.42), 8, ["N39W114", "N39W111"]),
}


def outlines(data, code, minimum, tolerance):
    # Drop isolated patches and holes, then simplify in overview pixel units.
    mask = sieve((data == code).astype(np.uint8), size=minimum)
    rings = []
    for geom, _ in shapes(mask, mask=mask):
        polygon = shape(geom).simplify(tolerance)
        for ring in [polygon.exterior, *polygon.interiors]:
            points = list(ring.coords)[:-1]
            rings.append("M" + " ".join(f"{int(x)},{int(y)}" for x, y in points) + "Z")
    return "".join(rings)


def region(bounds, step, tiles):
    with ExitStack() as stack:
        sources = [stack.enter_context(rasterio.open(
            f"{BASE}ESA_WorldCover_10m_2021_v200_{tile}_Map.tif")) for tile in tiles]
        mosaic, transform = merge(sources, bounds=bounds, res=step / 12000)
    data = mosaic[0]
    # The Dutch tile stops classifying open sea offshore in the North Sea.
    if "N51E003" in tiles:
        assert not np.any(data[:, 1560:] == 0)
        data[data == 0] = 80
    assert np.all(data), "Incomplete coverage"
    return dict(west=transform.c, north=transform.f, units=round(1 / transform.a),
                width=data.shape[1], height=data.shape[0],
                trees=outlines(data, 10, 1200, 7),
                built=outlines(data, 50, 240, 5),
                water=outlines(data, 80, 150, 2))


if __name__ == "__main__":
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="2",
                      CURL_CA_BUNDLE=certifi.where()):
        maps = {name: region(*args) for name, args in REGIONS.items()}
    target = Path(__file__).resolve().parents[1] / "assets/worldcover.json"
    target.write_text(json.dumps(maps, indent=2) + "\n", encoding="utf-8", newline="\n")
