"""Rebuild records and independent test vectors. Run from earth-orbit-lab."""
import hashlib, json, urllib.request
from pathlib import Path
import spiceypy as sp
import numpy as np

base = 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/'
def kernel(path, checksum):
    file = Path('.cache') / Path(path).name
    file.parent.mkdir(exist_ok=True)
    if not file.exists():
        urllib.request.urlretrieve(base + path, file)
    assert hashlib.sha256(file.read_bytes()).hexdigest() == checksum
    sp.furnsh(str(file))
    return str(file)

bsp = kernel('spk/planets/de442s.bsp','54d97562a5b094d298b1b8eafa5a2e17e3e010ce85e1a366d07f003ad159323c')
kernel('lsk/naif0012.tls','678e32bdb5a744117a467cd9601cd6b373f0e9bc9bbde1371d5eee39600a039b')
start, end = map(sp.str2et, ['2000-01-01T00:00:00','2101-01-01T00:00:00'])
handle = sp.dafopr(bsp)
sp.dafbfs(handle)
meta, chunks, offset = {}, [], 0
while sp.daffna():
    _, (body, center, frame, kind, first, last) = sp.dafus(sp.dafgs(), 2, 6)
    if body not in (399, 3, 10):
        continue
    assert kind == 2 and frame == 1 and center == (3 if body == 399 else 0)
    t, dt, size, count = map(int, sp.dafgda(handle, int(last)-3, int(last)))
    i, j = int((start-t)//dt), int((end-t)//dt)+1
    assert 0 <= i < j <= count
    data = sp.dafgda(handle, int(first)+i*size, int(first)+j*size-1)
    meta[str(body)] = dict(start=t+i*dt, dt=dt, size=size, count=j-i, offset=offset)
    chunks.append(data)
    offset += len(data)
data = np.concatenate(chunks).astype('<f8').tobytes()
Path('assets/de442s.bin').write_bytes(data)
meta['sha256'] = hashlib.sha256(data).hexdigest()
Path('assets/records.json').write_text(json.dumps(meta, indent=2)+'\n', newline='\n')
print(meta)

def state(t):
    return sp.spkgeo(399, t, 'J2000', 10)[0]
def sample(et, utc=None):
    return dict(utc=utc, et=et, state=state(et).tolist(),
                centered={h:((state(et+h)-state(et-h))[3:]/(2*h)).tolist()
                          for h in (3600, 600, 60, 10)})
dates = ['2000-01-01T00:00:00','2008-12-31T23:59:59','2009-01-01T00:00:00',
         '2015-07-01T00:00:00','2025-01-04T13:28:00','2025-07-03T19:55:00',
         '2056-02-29T12:34:56','2100-12-31T23:59:59.999']
samples = [sample(sp.str2et(d), d) for d in dates]
for k in ('399','3'):
    edge = meta[k]['start']+meta[k]['dt']*20
    samples.extend(sample(edge+eps) for eps in (-0.001,0,0.001))
Path('tests/spice.json').write_text(json.dumps(samples, indent=2)+'\n', newline='\n')
url = ('https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=399&OBJ_DATA=NO'
       '&EPHEM_TYPE=VECTORS&CENTER=500%4010&REF_PLANE=FRAME&REF_SYSTEM=ICRF&TIME_TYPE=TDB'
       '&OUT_UNITS=KM-S&VEC_CORR=NONE&VEC_TABLE=2&CSV_FORMAT=YES&TLIST=2451545%2C2460679%2C2460860%2C2488400')
raw = urllib.request.urlopen(url).read().decode().split('$$EOE')[0]
assert raw.count('source: DE441') == 2
Path('tests/horizons.txt').write_text(url+'\n'+raw+'$$EOE\n',newline='\n')
