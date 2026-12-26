"""Independent SOFA/ERFA fixtures from original CDS columns. Run from lab folder."""
import sys, json, math, erfa, datetime as dt
from pathlib import Path
from hashlib import sha256

data = Path(sys.argv[1]).read_bytes()
assert sha256(data).hexdigest() == json.loads(Path('assets/catalog.json').read_text())['sourceSHA256']
stars = {}
for line in data.decode('ascii').splitlines():
    f = line.split('|')
    hip = int(f[1])
    if hip in (11767,104382,32349,60718,61084,24436,27989):
        # atco13 needs ICRS J2000 astrometry and *coordinate* rate in RA.
        r,d = map(math.radians, map(float,f[8:10]))
        px,m,n = map(float,f[11:14])
        stars[hip] = erfa.pmsafe(r,d,m*erfa.DMAS2R/math.cos(d),n*erfa.DMAS2R,px/1000,0,
                                   *erfa.epj2jd(1991.25),*erfa.epj2jd(2000.0))
sites = {'Celina, Texas':[33.31032,-96.76732], 'Cape Town':[-33.92584,18.42322], 'Sydney':[-33.86785,151.20732]}
out = dict(pyerfa=erfa.__version__, erfa=erfa.version.erfa_version, sites=sites, method="pmsafe J1991.25 to J2000 then atco13, DUT1=xp=yp=RV=elevation=pressure=0", samples=[])
for utc in ['2020-09-12T04:12:00Z','2026-03-21T20:00:00Z']:
    date=dt.datetime.fromisoformat(utc)
    jd=erfa.dtf2d('UTC',date.year,date.month,date.day,date.hour,date.minute,0.)
    for name,(lat,lon) in sites.items():
        for hip,star in stars.items():
            az,z,*_=erfa.atco13(*star,*jd,0,math.radians(lon),math.radians(lat),0,0,0,0,10,0,.55)
            out['samples'].append(dict(utc=utc,site=name,hip=hip,az=math.degrees(az),alt=90-math.degrees(z)))
def time_at(hour):
    jd=erfa.cal2jd(2026,3,21)
    a,b=0.8,1.2  # bracket late evening and following morning
    for _ in range(55):
        mid=(a+b)/2
        t=erfa.gmst06(jd[0],jd[1]+mid,jd[0],jd[1]+mid+69.184/86400)
        delta=(math.degrees(t)+sites['Cape Town'][1]-15*hour+180)%360-180
        if delta<0: a=mid
        else: b=mid
    return round(dt.datetime(2026,3,21,tzinfo=dt.timezone.utc).timestamp()*1000+mid*86400000)
out['gmst06Sketch']=[time_at(h) for h in (12,14)]
Path('tests/reference.json').write_text(json.dumps(out,indent=2)+'\n')
