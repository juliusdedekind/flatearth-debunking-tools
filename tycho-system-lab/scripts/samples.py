"""Fetch independent DE441 geometric checks. Run only to refresh fixtures."""
import json
from pathlib import Path
from urllib.request import urlopen

samples = {}
for body in (1, 2, 4, 10, 301, 399):
    url = (f'https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND={body}'
           '&OBJ_DATA=NO&EPHEM_TYPE=VECTORS&CENTER=500%400&REF_PLANE=ECLIPTIC'
           '&REF_SYSTEM=ICRF&TIME_TYPE=TDB&OUT_UNITS=KM-S&VEC_CORR=NONE'
           '&VEC_TABLE=2&CSV_FORMAT=YES&TLIST=2460492.5%2C2460691.5%2C2460757.25%2C2460857.5')
    with urlopen(url, timeout=60) as response:
        raw = response.read().decode()
    assert raw.count("source: DE441") == 2 and "Ecliptic of J2000.0" in raw, raw[:1300]
    lines = raw.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()
    assert len(lines) == 4
    samples[body] = dict(query=url, source="DE441", rows=[
        [float(x) for i,x in enumerate(line.split(',')[:8]) if i!=1] for line in lines])
Path('tests/horizons.json').write_text(json.dumps(samples, indent=2)+'\n',newline='\n')
