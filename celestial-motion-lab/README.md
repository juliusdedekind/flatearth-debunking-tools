# Celestial Motion Lab

[Open the standalone lab](Celestial_Motion_Lab.html) in a recent browser with JavaScript and Canvas 2D. You can save just the HTML and open it from `file://`. No server, network, GPU, installation or account is required. External credit links and optional reference-data refreshes use the internet.

**Can one rotating sky over a north-centered disk predict the trails seen from different places?** Keep the same catalog, clock and camera settings, change the physical model and inspect the sightlines. The map supplies coordinates. The choice of vertical, stellar positions, motion and light paths makes a physical prediction possible.

The opening frame previews **2026-03-21 20:00 through March 22 00:00 UTC**, Cape Town, true south, elevation 34°, roll 0°, rectilinear 14 mm, 24 mm sensor height, V ≤ 5.6. The [USNO approximate Sun](https://aa.usno.navy.mil/faq/sun_approx) has geometric altitude −56.60° to −37.45° at one-minute samples throughout, safely below the [−18° astronomical twilight boundary](https://aa.usno.navy.mil/faq/RST_defs). This establishes solar darkness only. Start exposure takes about 20 seconds at 1×. Pause, drag the scrubber or step by 1% of the interval. Reset returns to the first instant. **Now** records the computer clock in UTC.

## Two experiments to repeat

### 1. Does the Southern Cross hold its shape?

1. Choose **Cape Town sketch** and **Show constellation changes**. Leave the dome uncalibrated. The starting pair is Acrux and Gacrux. Scrub to the start, halfway point and end. Check the CSV under **Export / load**.
2. The close-ups have their own centers and a common angular scale. Changing the exposure lens leaves the graph unchanged. The pairs of unit directions give the following angles in degrees.

| Cape Town LMST | UTC, 2026 | Gleason disk | Globe prediction |
| --- | --- | ---: | ---: |
| 12:00 | Mar 21 22:48:27.149 | 7.031816 | 6.010619 |
| 13:00 | Mar 21 23:48:17.320 | 7.629475 | 6.010619 |
| 14:00 | Mar 22 00:48:07.490 | 6.403034 | 6.010620 |

The disk angle first grows and then shrinks. The physical distance between those stars stays fixed on the rigid shell. The observer sees that distance from a changing perspective. The globe angle changes by about +0.00000042° in this calculation. That tiny change includes the approximate time-dependent astrometric corrections and lies below the accuracy of the absolute directions. Display digits help reproduce the computation.

### 2. Can a fitted sky travel?

1. Select **Challenge mode**, keep the default hemisphere and Cape Town, then use **Match & lock sky** to open the controls. Select **Match sky at start**, then **Lock configuration**. This uses the four-hour opening interval. The ray cast places 31,707 stars and records 29,994 below the starting globe horizon. There are zero misses or degenerate rays in this setup.
2. Open **Validation** at the initial instant. With V ≤ 5.6 the expected **model-to-model differences** are below. Play forward to 50%, then return with **Return to fit**. **Compare uncalibrated preset** temporarily switches to the conventional model and retains the fit.

| Site at 20:00 UTC | Shared | Disk missing | Disk extra | Angular RMS | RMS at 22:00 UTC |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cape Town | 1,707 | 0 | 0 | 0.00000° | 49.73976° |
| Sydney | 785 | 848 | 922 | 105.12514° | 120.12031° |
| Ushuaia | 1,289 | 478 | 418 | 87.93288° | 75.30169° |

The initial Cape Town agreement is imposed. The other rows test that particular frozen set of points and motion. IDs excluded at calibration can contribute to later missing counts. The photograph supplies no constraint or score. These results concern the stated hypotheses only.

## Recreate the six views in the sketch

Load **Cape Town sketch**. The observer is at −33.92584°, +18.42322°. The framing uses true azimuth 180°, elevation 34°, roll 0°, refraction off and a virtual sensor 25.211313 mm tall at 14 mm. Its 1.8 aspect gives an 84° rectilinear vertical field through `2 atan(height / (2 focal length))`. Changing focal length or sensor restores the nominal sensor dimensions. Selecting fisheye changes only projection.

| Sketch view | Action |
| --- | --- |
| Globe prediction | Inspect the right camera at the end. The south celestial pole is marked when in frame. |
| Physical firmament | Inspect the left camera. Follow the gold Acrux track. |
| Perspective | The inset starts enabled. Rotate by dragging. Square, diamond and circle identify start, midpoint and end. |
| Catalog grid | Enable **Show catalog grid** and scrub to the end. Lines are spaced 15° in mean coordinates at the initial epoch. |
| Constellation changes | Enable that layer or press **Southern Cross** in the inspector. Read the two start/current rows. |
| Motion arrows | Select **Equidistant fisheye** and enable **Show motion arrows**. Arrows mark elapsed quarters for bright and tracked stars. |

Combine any layers. **Hide all** also removes tracking labels and moving heads from long exposures. **Restore** returns the combination. The brief's drawing is a design reference only. Real HIP positions, the date, the limiting magnitude, clipping, aspect ratio, lens and exposure model determine star density, curvature, placement and measured angles. The reference drawing is absent from the calculations, tests and download.

## Other controls

- **Southern trails** uses 2026-09-21 18:30–22:30 UTC, V ≤ 6.2, the opening tripod, equal disk and dome radii and no refraction. The interval brings HIP 104382 through the south-facing disk field. Mint identifies stars with J1991.25 declination ≤ −85°. Lock, scrub halfway, toggle perspective, then try both lenses. At Cape Town Sigma Octantis is at **1.824°** on the disk and **35.077°** on the globe at midpoint. It leaves the rectilinear disk frame by the end while still above the geometric horizon. Drag the observer radius from center to rim. Each position recomputes the exposure for a stationary camera. Projection can bend a trace without changing a single measured angle.
- **Meridian crossing** starts near transit. Jump to each first sign-changing crossing of local east zero and step either way. On the globe HIP 58484 reaches south at 45.56° and HIP 122 at 20.85°, on opposite sides of the pole. On the conventional disk the first crosses south at 18.30°, the second north at 3.87°, outside this camera. Signed horizontal speed means the component toward increasing azimuth. Arrows indicate direction with illustrative lengths. A stationary, polar or unavailable crossing has no jump target.
- **Planetarium** shows instantaneous positions, cardinal directions, altitude and azimuth lines, and Crux and Orion guides. The yellow **zenith** label marks 90° altitude where the azimuth lines meet. Drag or use arrow keys to pan. Scroll or use +/− for zoom. Search by a listed name, HIP number or `HIP 60718`, or click a point or trail. **External 3D view** and the perspective inset use independent orbit/zoom controls. Pick a plotted orbit or Crux star. Transparent diagrams show axes, tripod frustum and rays, including paths hidden by the body. The globe's 1.55-radius shell is a direction guide. Its parallel rays start at the observer.
- **Multi-observer** uses one UTC and three simultaneous stationary tripods. The optional daylight approximation applies the same globe Sun to both views. It fades stars between −18° and 0° and leaves annotations as guides. The illumination setting follows view changes. Comparing separate local nights would require different UTCs. The map, site menu and numeric coordinates set the primary observer. The three simultaneous sites stay fixed.
- **Tripod & time** links both cameras. Camera changes redraw the whole exposure. In the planetarium they change the current pointing. Reduced-motion mode waits for user playback and presents fewer animation updates. The clock still advances at the selected speed. Fullscreen requires browser permission.
- **Export / load** offers the two exposure cameras as a 3840-pixel-wide PNG or 24 cumulative PNGs in a ZIP, sampled from 1/24 through 24/24. CSV holds 121 evenly spaced samples plus the exact current fraction if different. It includes UTC, LMST, site, selected HIP directions, tracked IDs, pair angles, signed changes and geometric horizon flags. Undefined numbers are blank. CSV angles are unrounded. The graph inserts the same current sample. JSON carries catalog version, both clocks, camera, sites, IDs, group membership, exposure fraction, layers, seed, configuration, fit points and rejected IDs. Reload checks IDs and fitted coordinates. Local photos stay outside the experiment.

## Geometry and clocks

### Disk

All lengths use one map radius R, so one degree of latitude spans R/180 along a radius. A common rescaling of the map and firmament cancels in each unit sightline. Longitude λ is east-positive, +X is the Greenwich radius, +Y is 90° E, +Z is up. At latitude φ in degrees, the stationary position is `(90−φ)/180 × (cos λ, sin λ, 0)`. East is tangent toward increasing λ, north is radially inward. At either geographic pole, longitude specifies a reference meridian for rendering and true bearing is undefined. The South Pole corresponds to an entire rim. The selected longitude chooses one representative.

For mean-of-start equatorial coordinates α, δ, set `t = (90°−δ)/2`, disk azimuth `a = α−GMST(start)`, and cylindrical radius `r = A sin t` for base radius A. Thus the westward phase from the outward radius is `λ−a = LMST−α` with LMST in angle units. The apex holds the north celestial pole. Polaris retains its offset under this mapping. The limit at −90° depends on RA, which is undefined there. The grid ends short of this singularity.

| Initial surface | Height at radius r, 0 ≤ r ≤ A |
| --- | --- |
| Conventional or experimental hemisphere | √(A²−r²), with A = R initially |
| Upper ellipsoid | H √(1−r²/A²) |
| Paraboloid | H (1−r²/A²) |
| Finite horizontal plane | H |

A and H determine the displayed apex curvature. The experimental distance field assigns an absolute distance from the map center to the selected HIP along its initial radial vector. Unassigned stars keep the surface placement. Membership in a second rotation group is an explicit list of HIPs with independent rate and direction around the same world axis. The grid depicts the main group before discrete overrides. Changing hypothesis starts fresh. Experimental reset restores conventional parameters.

Using right-handed Rodrigues rotation, a point advances as `S = P + Rot(n,ωΔt)(S₀−P)`. Positive turns run from +X to +Y about +Z. The default is negative one turn per mean sidereal day. The observer O sees `normalize(S−O)` along a straight ray. Surface crossings are allowed. Below-ground stars disappear from the photograph, and coincident points have no direction. No observer parameter enters a star's orbit.

**Match sky at start** transforms each above-horizon globe ray from local east/north/up into disk coordinates at the chosen site and solves for the nearest positive intersection. Quadratic roots are sorted and checked against the upper surface and footprint. The plane uses a linear solve. Parallel, zero-distance-only and missing intersections stay unmatched. The fit supersedes distance overrides. A fit supplies discrete positions only, so its catalog grid is unavailable. Lock freezes epoch and physics. Editing unlocked geometry, motion or epoch clears the fit and requires an explicit new one. Changing exposure length, speed, site, lens, overlays or viewport never fits new points.

### Globe

1. Decode ICRS coordinates at **J1991.25**. Add elapsed Julian years times the east/north tangent-vector proper motion and normalize. The RA rate already contains cos δ. The disk initializes from these positions rotated into mean coordinates of the reference date.
2. The globe uses IAU 2006 Fukushima–Williams bias/precession, 77-term IAU 2000B nutation and GAST approximated by GMST06 + Δψ cos ε. The implementation adapts [ERFA 2.0.1](https://github.com/liberfa/erfa/tree/v2.0.1/src) routines `pfw06`, `obl06`, `nut00b`, `era00` and `gmst06` derived from [IAU SOFA](https://www.iausofa.org/current-software). [ERFA license and disclaimer](assets/ERFA-LICENSE.txt) are embedded. The disk's 86,164.0905 s period follows from the J2000 GMST06 slope, `86400 / (1.00273781191135448 + 4612.156534 / 1296000 / 36525)`. The sketch solves for the first LMST 12 h after UTC midnight, then the next 14 h, correcting the sidereal-day estimate against GMST06 to millisecond precision.
3. UTC uses milliseconds without leap-second labels. UT1 = UTC, with no live Earth-orientation data. From 2017 the lab fixes TT − UTC at [32.184 s](https://github.com/liberfa/erfa/blob/v2.0.1/src/erfam.h) + [37 s](https://datacenter.iers.org/data/html/bulletinc-072.html). Future leap seconds through the 2050 input limit are unknown to the lab. A 1 s UT1 error would rotate the sky about 15 arcseconds.
4. The approximate Sun supplies a circular one-AU parallax baseline and velocity direction. Only positive parallax enters the globe correction. First-order annual aberration uses 20.5 arcseconds, the rounded ratio of circular orbital speed to light speed, `2π AU / (365.25 days × c)`, with [ERFA constants](https://github.com/liberfa/erfa/blob/v2.0.1/src/erfam.h). The model neglects radial velocity, perspective acceleration, diurnal parallax and aberration, light deflection, polar motion and observer height. Within one exposure it interpolates and renormalizes slow celestial vectors and interpolates the equation of the equinoxes. Earth rotation is evaluated at each instant.
5. Rotate by negative apparent sidereal angle into Earth-fixed space. Resolve into local east, north, up. Altitude is the angle above the local horizontal and azimuth increases clockwise from true north. At zenith and nadir azimuth is undefined. A geometric direction can exist below the horizon. Crux close-ups retain those directions as open circles and omit missing ones.

### What the numbers mean

Separation is `atan2(|u × v|, u · v)` converted to degrees before refraction or lens projection. Only above-horizon directions in both models enter `sqrt(mean(separation²))` for a given site and magnitude cut. Visibility counts are independent of framing, weather and daylight. Validation separates the physical axis rate from the selected star's angular speed across the sky, estimated with a centered one-second interval. Pole senses refer to an upright observer looking toward the visible pole. The equator places both poles on the horizon.

An off-axis tripod generally sees different apparent rates even when the shell is rigid. For each visible disk star the lab differentiates its unit sightline using `du/dt = (v−u(u·v))/|S−O|`, with v the world velocity. It reports the RMS angular-speed residual relative to the main group's uniform rotation `ω × u`. This residual is zero to numerical precision for the default observer at the disk center. It diagnoses the proposed rotation and imposes no circular fit on a photograph.

### Image formation and limits

- Rectilinear radius is `f tan θ`, equidistant radius is `f θ` for angle θ off the camera axis. Both stop at the front hemisphere and crop to the sensor. Exposure tracks have at least two time intervals and at most about 1.5° of axis rotation per base interval. Segments are recursively refined at rapid projected motion and clipping boundaries, then drawn continuously. The renderer integrates time per projected length in short stretches on a 900 × 500 virtual sensor. Near grazing contacts, very fast near-coincident paths or extreme zoom, finite sampling can miss brief appearances. Angular measurements use the full direction calculation.
- Catalog flux is `10^(−0.4 V)`. Dwell, ISO and inverse aperture squared feed a shared asinh tone curve and additive trails. The eight blue-to-amber swatches use `floor(4.3 (B−V+0.31))` clipped to 0–7. Missing color is neutral. Moving heads, seeded grain, optional bloom, extinction, scintillation, light pollution and the low ridge are illustrative. The diffuse Milky Way proxy smooths projected star counts at sampled times using the same magnitude threshold and model. It has no independent point sources or role in measurements. It cannot recover unresolved Galactic structure or dust.
- The optional refraction demonstration adds `cos(h)/(sin(h)+1/34)` arcminutes for geometric h from 0° to 90°. This softened tangent law is an illustrative interpolation anchored to [USNO's average 34′ horizon value](https://aa.usno.navy.mil/faq/RST_defs) and zero at zenith. It makes no prediction below the horizon. No pressure, temperature or atmospheric profile is inferred. **Geometric baseline** disables these effects. The visibility filter uses the current Sun even for the accumulated image, so it is best inspected in instantaneous multi-observer mode.
- The fixed sampling grid and seed make scrubbing and replay reproducible without relying on frame count. Canvas antialiasing, fonts and PNG encoding can vary across browsers. High limiting magnitudes, 24-hour exposures and fast rotations increase CPU time and memory use. Wait for the redraw after changing them.

## Evidence, credits and reproducibility

**Catalog.** ESA 1997, *The Hipparcos and Tycho Catalogues*, ESA SP-1200, [CDS VizieR I/239/hip_main](https://vizier.cds.unistra.fr/cgi-bin/VizieR?-source=I%2F239%2Fhip_main). The [CDS ReadMe](assets/Hipparcos-ReadMe.txt) specifies [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/). Preserve this attribution and the noncommercial terms when sharing the extract or standalone HTML. See the [ESA field descriptions](https://hipparcos-tools.cosmos.esa.int/pstex/sect2_01.pdf) and [NASA HEASARC mapping](https://heasarc.gsfc.nasa.gov/W3Browse/all/hipparcos.html). Numeric H8/H9 are the original ICRS degree columns. No J2000-propagated catalog or Gaia supplement is used.

[Catalog manifest](assets/catalog.json) records the source and derived SHA-256 checksums, retrieval date, rejection counts and missing-position IDs. The 2026-12-25 download from the [Harvard VizieR mirror](https://vizier.cfa.harvard.edu/ftp/cats/I/239/hip_main.dat) contained 118,218 unique HIPs. One lacked V, 56,489 exceeded 8.5, and 27 remaining entries lacked usable positions. The 61,701 retained records include 30,467 at nonnegative declination and 31,234 south. There are 72 missing colors, 868 nonpositive parallaxes and no missing parallaxes or motions in this extract. The cutoff controls download size and implies no completeness guarantee.

The [preparation script](scripts/catalog.cjs) sorts by V then HIP and writes 36-byte little-endian records. HIP is uint32, RA and Dec are float64 degrees. μα*, μδ in mas/year and parallax in mas are int32 scaled by 100. V and B−V are int16 scaled by 100 and 1,000. The minimum signed integer marks missing values. Unknown motion components contribute no propagation in that component and remain flagged. Parallax never sets firmament distance. The script rejects changed checksums or truncated input before writing. The [test rows](tests/original.json) preserve original field text.

**Names and sites.** Individual HIP/name identifications were checked against [Stellarium's modern sky culture](https://github.com/Stellarium/stellarium/blob/master/skycultures/modern/index.json) and the [IAU star name list](https://www.iau.org/static/science/scientific_bodies/working_groups/280/WGSN_bulletin2.pdf). Sigma Octantis is HIP 104382, also called Polaris Australis. Crux uses HIP 60718, 61084, 62434, 59747 and 60260. The simple guide segments are defined locally.

The **Observer** menu groups cities by continent. Coordinates in [astronomy.js](src/astronomy.js) are latitude and longitude in degrees, positive north and east, from [GeoNames cities15000](https://download.geonames.org/export/dump/readme.txt) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

| Region | GeoNames records |
| --- | --- |
| Africa | [Cairo](https://www.geonames.org/360630), [Cape Town](https://www.geonames.org/3369157), [Nairobi](https://www.geonames.org/184745) |
| Asia | [Beijing](https://www.geonames.org/1816670), [Mumbai](https://www.geonames.org/1275339), [Singapore](https://www.geonames.org/1880252), [Tokyo](https://www.geonames.org/1850147) |
| Europe | [London](https://www.geonames.org/2643743), [Reykjavík](https://www.geonames.org/3413829) |
| North America | [Los Angeles](https://www.geonames.org/5368361), [Mexico City](https://www.geonames.org/3530597), [New York City](https://www.geonames.org/5128581) |
| Oceania | [Auckland](https://www.geonames.org/2193733), [Sydney](https://www.geonames.org/2147714) |
| South America | [Quito](https://www.geonames.org/3652462), [Rio de Janeiro](https://www.geonames.org/3451190), [Ushuaia](https://www.geonames.org/3833367) |

The independent [ESO La Silla facility coordinates](https://www.eso.org/sci/facilities/lasilla/site/aboutls.html) are 29°15′ S, 70°44′ W. The menu also offers both poles, the equator at the Greenwich meridian and **Custom site**. Older experiments saved at [Celina, Texas](https://www.geonames.org/postal-codes/4246644/US-75009-celina.html) load as **Custom site** with their original coordinates.

**Map.** Made with [Natural Earth I shaded relief and water](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-1/), [public domain](https://www.naturalearthdata.com/about/terms-of-use/). The build reads Facing South's existing color-adjusted 4096 × 2048 JPEG unchanged. Runtime samples a 1024 × 512 copy on each illustrated surface. The map has no effect on the star calculations.

**Observation.** [*Into the vortex*, potw2150a](https://www.eso.org/public/images/potw2150a/), Zdeněk Bardon ([bardon.cz](https://bardon.cz/))/ESO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) under [ESO's terms](https://www.eso.org/public/outreach/copyright/). The downloaded [screen JPEG](https://cdn.eso.org/images/screen/potw2150a.jpg) is embedded byte-for-byte with metadata intact. ESO identifies the site as La Silla and published the image on 13 December 2021. The listed release date and file timestamps do not establish capture UTC. Precise exposure duration, pointing and lens remain unknown. The viewer invites a visual comparison of curvature and possible centers. It cannot determine direction of motion or synchronize a still to the models. The numerical code never reads photo pixels or metadata. **Import photo** accepts local JPEG, PNG or WebP files. Remove or replace the image at any time. No upload occurs.

## Build and verify

Run from this folder with Node.js 22 or newer. The build uses built-in modules. It validates asset hashes, embeds the catalog, licenses, images, CSS and scripts, and syntax-checks the assembled JavaScript. Canvas 2D works without WebGL and avoids a runtime package or remote service. The tradeoff is CPU rendering for large exposures. Edit [the template](src/index.html), [styles](src/styles.css) and the JavaScript in [src](src/) and regenerate the HTML.

```sh
npm run check
```

The optional end-to-end suite requires Python 3.11+, Playwright and Chromium. Installation needs a connection. The browser then runs offline with requests and console errors monitored.

```sh
python -m pip install playwright
python -m playwright install chromium
npm run browser
```

[Browser tests](tests/browser.py) exercise both lenses, 16 layer states, star picking, challenge transfer, photo independence, controls, touch and reduced motion, mobile widths, invalid inputs and all four exports. [Review script](tests/review.py) writes desktop and mobile screenshots to the system temporary directory on Windows. [Node tests](tests/model.test.cjs) include original catalog records, the independent chord formula, polar and projection limits, simultaneous observers, fit coverage, rigid geometry and time checks.

For an **optional data refresh** download the exact [hip_main.dat](https://vizier.cfa.harvard.edu/ftp/cats/I/239/hip_main.dat) outside the repository. A new catalog release requires reviewing the mapping, checksum and version. The preparation command without a filename fetches the pinned source directly. To regenerate reference fixtures install PyERFA and pass the original file. To regenerate the nutation coefficients pass ERFA's [v2.0.1 nut00b.c](https://raw.githubusercontent.com/liberfa/erfa/v2.0.1/src/nut00b.c). Routine builds never download data.

```sh
node scripts/catalog.cjs /path/to/hip_main.dat
python -m pip install pyerfa==2.0.1.5
python scripts/references.py /path/to/hip_main.dat
node scripts/nutation.cjs /path/to/nut00b.c
npm run check
```

[Independent fixtures](tests/reference.json) use PyERFA 2.0.1.5 / ERFA 2.0.1. The [generator](scripts/references.py) reads the original rows, converts μα* to coordinate rate, uses `pmsafe` to J2000 and full `atco13` with zero DUT1, polar motion, radial velocity, height and pressure. GMST06 bisection independently brackets the sketch times across midnight. The 42 direction checks span Cape Town, Celina and Sydney at 2020-09-12 04:12 and 2026-03-21 20:00 UTC, using Polaris, Sigma Octantis, Sirius, Acrux, Gacrux, Rigel and Betelgeuse. Maximum residual is **0.588″**, RMS **0.387″**. The 1″ test bound allows about 0.35″ from circular orbital speed, up to 0.32″ from omitted observer velocity and margin for the other approximations at these samples. This is a regression bound for matched settings. It does not cover arbitrary near-Sun fields or unknown UT1. The 0.0003° sidereal-repeat test allows about 1″ for real daily changes in aberration, parallax, precession and nutation. The LMST tolerance of 0.0000002 h allows millisecond UTC rounding. Pure vector identities use floating-point roundoff tolerances.
