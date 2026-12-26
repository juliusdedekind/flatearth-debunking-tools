# Celestial Motion Lab

Can one rotating sky above a north-centered disk reproduce a globe's star trails at different places and times? Compare two models with the same star catalog, clock, and camera settings.

Save [Celestial_Motion_Lab.html](Celestial_Motion_Lab.html) and open it in a recent browser with JavaScript and Canvas 2D. It runs offline from `file://` without a server, installation, account, or dedicated graphics hardware. External links and optional downloads require a connection.

The lab opens with a finished **Four-hour exposure** in Cape Town. Select **Start exposure** to replay it in about 20 seconds at 1×. **Pause** stops the clock, **Reset to start** rewinds it, and the step buttons move by 1% of the interval.

Both panels show predictions. The **Gleason disk** assumes a common vertical, straight light rays, and a rotating firmament. The **Globe prediction** uses a local vertical that varies by site and catalog directions corrected for the date. A map alone specifies neither light paths nor the direction of up. The [La Silla photograph](#observation) is a separate observation for visual comparison.

[Repeat the experiments](#two-experiments-to-repeat) · [Export measurements](#export-or-reload-an-experiment) · [Check the math](#geometry-and-clocks) · [Find the sources](#evidence-credits-and-reproducibility) · [Build and verify](#build-and-verify)

## Two experiments to repeat

### 1. Does the Southern Cross hold its shape?

Measure the angle between Acrux and Gacrux in the Southern Cross (Crux). Their Hipparcos catalog numbers (HIP) are 60718 and 61084. Keep the camera and observer fixed as you advance the clock.

1. In **Experiment**, select **Cape Town sketch**. Leave the conventional dome uncalibrated. The **Southern Cross** preset uses a different, four-hour interval.
2. Select **Show constellation changes**. Find the **Acrux ↔ Gacrux** graph and the **Current** column. The close-ups have separate centers and a common angular scale.
3. Select **Reset to start**. Read the angles at the start, midpoint, and end using the **Exposure progress** slider. In Chromium, focus the slider and press Home for the start, Page Up five times for the midpoint, and End for the finish.
4. To check the results in a *comma-separated values (CSV)* file, open **Export / load** and select **Measurements · CSV**. Compare the two columns ending in `separation_deg` at `fraction` values `0`, `0.5`, and `1`.

Check the **Local mean sidereal** clock against the table. The sketch spans two hours of *local mean sidereal time (LMST)*. In *Coordinated Universal Time (UTC)*, the interval crosses midnight.

| Progress | Cape Town LMST | UTC in 2026 | Gleason disk | Globe prediction |
| --- | --- | --- | ---: | ---: |
| 0% | 12:00 | March 21, 22:48:27.149 | 7.031816° | 6.010619° |
| 50% | 13:00 | March 21, 23:48:17.320 | 7.629475° | 6.010619° |
| 100% | 14:00 | March 22, 00:48:07.490 | 6.403034° | 6.010620° |

The disk separation grows and then shrinks. The stars stay a fixed distance apart on the rigid dome, but the observer sees them from a changing angle. Switch **Lens** to **Equidistant fisheye**. The trails change shape while the graph stays the same because the lab measures directions before lens projection.

The globe separation changes by about +0.00000042° from start to end. This small difference includes time-dependent corrections and falls below the accuracy of the absolute directions. The lab subtracts before rounding. That's why **Change** shows +0.000000° even though the last digit of **Current** changes.

### 2. Can a fitted sky travel?

Match the disk sky to the globe prediction once. Then vary the site or time while keeping the initial positions and rotation fixed.

1. In **Experiment**, select **Challenge mode**. Keep **Cape Town**, **Hemisphere**, and the default rotation. The clock starts at 20:00 UTC on March 21, 2026.
2. Select **Match & lock sky** to open **Firmament & challenge**, then **Match sky at start**. The lab places 31,707 stars on the hemisphere. The remaining 29,994 are below the starting globe horizon. This setup has zero misses and zero degenerate rays.
3. Select **Lock configuration** to switch to **Multi-observer**. Open **Validation · Model-to-model differences** and check the three rows at 20:00 UTC.
4. Move **Exposure progress** to 50% (22:00 UTC) and check all three sites again. Select **Return to fit** to restore the original site and instant.

The fit considers all 61,701 catalog entries. Validation applies the visual magnitude limit (V ≤ 5.6 here). Smaller V values indicate brighter stars. The photograph plays no part in either calculation.

For each **Shared** star at or above both horizons, the lab measures the angle between its two predicted directions. The *root mean square (RMS)* of those angles appears under **Angular RMS**. **Missing** counts stars visible only on the globe. **Extra** counts stars visible only on the disk.

| UTC | Site | Angular RMS | Shared | Missing | Extra |
| --- | --- | ---: | ---: | ---: | ---: |
| 20:00 | Cape Town | 0.00000° | 1,707 | 0 | 0 |
| 20:00 | Sydney | 105.12514° | 785 | 848 | 922 |
| 20:00 | Ushuaia | 87.93288° | 1,289 | 478 | 418 |
| 22:00 | Cape Town | 49.73976° | 1,475 | 202 | 232 |
| 22:00 | Sydney | 120.12031° | 705 | 903 | 1,002 |
| 22:00 | Ushuaia | 75.30169° | 1,405 | 332 | 302 |

Read the counts alongside the RMS. The shared set changes with time and location. Stars below Cape Town's horizon at the fit have no disk position and can count as missing elsewhere or later.

The match in Cape Town at 20:00 is built into the fit. The other rows test this particular placement and rotation at other sites or times. To inspect the conventional model without losing the fit, select **Compare uncalibrated preset**, then **Return to fitted model**.

## Recreate the six views in the sketch

Select **Cape Town sketch** again to restore its settings. It places the observer at 33.92584° S, 18.42322° E, facing true south (azimuth 180°) at 34° elevation and 0° roll, with refraction off.

| View | What to do |
| --- | --- |
| Globe prediction | At the end of the exposure, find the south celestial pole label in **Globe prediction**. |
| Physical firmament | In **Gleason disk**, follow the trail labeled **Acrux**. |
| Perspective | **Show perspective** starts on. Drag the diagram or use the arrow keys. The square, diamond, and circle mark the start, midpoint, and end. |
| Catalog grid | Select **Show catalog grid**. The lines are spaced 15° apart in mean coordinates at the starting epoch. |
| Constellation changes | Select **Show constellation changes**. To restore the Acrux and Gacrux pair without changing the interval, select **Southern Cross** in **Inspect a star**. |
| Motion arrows | Select **Equidistant fisheye** and **Show motion arrows**. Arrows mark quarters of the elapsed time for bright and tracked stars. |

You can combine the layers. **Hide all** also hides tracking labels and moving markers on long trails. **Restore** brings back the previous combination.

The sketch uses a 14 mm rectilinear lens and a virtual sensor 25.211313 mm tall with a width-to-height ratio of 1.8. Its vertical field of view is 84°, given by `2 atan(sensor height / (2 × focal length))`. Changing the focal length or sensor height resets the virtual crop. Changing the lens projection alone preserves it.

The [original sketch](star-trail-modes.png) illustrates the layout. Its example angles differ from the [catalog predictions](#1-does-the-southern-cross-hold-its-shape). The drawing plays no role in calculations, tests, or the standalone file.

## Other controls

### Set the site, time, and camera

Select **Observer** to choose a site. For coordinates, select **Custom site** or open **Tripod & time** and use the map or numeric fields. Each move recomputes the exposure for a stationary tripod. **Now** sets the start from your computer's clock in UTC. The cameras share the same settings. Selecting another preset resets the experiment, including any fit.

**Four-hour exposure** runs from March 21, 2026, at 20:00 UTC to March 22 at 00:00 UTC. Both cameras face true south at 34° elevation and 0° roll with a 14 mm rectilinear lens, a 24 mm sensor height, and V ≤ 5.6. The [U.S. Naval Observatory's approximate Sun calculation](https://aa.usno.navy.mil/faq/sun_approx) gives solar altitudes from −56.60° to −37.45° at one-minute intervals in Cape Town. All samples are below the [−18° astronomical twilight boundary](https://aa.usno.navy.mil/faq/RST_defs). This check establishes solar darkness only.

With reduced motion enabled, the lab waits for you to start playback and updates the display less often. The clock advances at the selected speed. Your browser controls access to **Fullscreen**.

### Track Sigma Octantis

In **Southern trails**, select **Show perspective**. Read the **Mid** row for Sigma Octantis (HIP 104382). At 20:30 UTC on September 21, 2026, the disk predicts 1.824° altitude and the globe predicts 35.077°. At the end, the star is still above the disk horizon but outside the rectilinear frame. Try both lenses or move **Observer radius** from center to rim.

This preset runs from 18:30 to 22:30 UTC with V ≤ 6.2, the opening tripod, equal disk and dome radii, and no refraction. Mint tracks identify stars with declination ≤ −85° at catalog epoch J1991.25.

### Check meridian crossings

In **Meridian crossing**, select each transit button and step forward or backward. Each button finds the first crossing where the local east component changes sign. At Cape Town, the globe predicts two southern crossings on opposite sides of the celestial pole.

| Star | Disk crossing | Globe crossing |
| --- | --- | --- |
| HIP 58484 | South at 18.30° | South at 45.56° |
| HIP 122 | North at 3.87°, outside the frame | South at 20.85° |

Positive horizontal speed points toward increasing azimuth. Arrow lengths are illustrative. The lab disables the button if it finds no crossing, the disk star is stationary, or the observer is at a pole.

### Inspect a star or change the view

In **Inspect a star**, enter a listed name, a catalog number, or `HIP 60718`, then select **Find star**. You can also select a plotted point or trail. To change the measured pair, turn on **Show constellation changes** and select **Use selection as first star** or **Use as second star**. The Crux close-ups keep showing the Southern Cross.

| View | What changes |
| --- | --- |
| **Astrophotography** | Trails accumulate from the start to the current instant. Changing the camera redraws the exposure. |
| **Planetarium** | Positions are instantaneous. Use the altitude and azimuth grid, cardinal directions, and Crux and Orion guides. The **zenith** label marks 90° altitude when in frame. Panning and zooming change the linked cameras. |
| **External 3D view** | Rotate the diagrams to inspect the axes, field of view, and rays, including paths behind the surface. The globe's shell at 1.55 globe radii illustrates directions. Parallel rays start at each observer. Rotating the disk also rotates the perspective inset and leaves the tripod fixed. |
| **Multi-observer** | Three stationary tripods show the same UTC instant in Cape Town, Sydney, and Ushuaia. Changing **Observer** changes the primary site for measurements and exports. The three displayed sites stay fixed. |

In **Planetarium**, **External 3D view**, or the perspective inset, drag to move the view. For keyboard control, focus the view and press the arrow keys. Scroll or press + or − to zoom. You can select an orbit or a Crux star in the diagrams.

In **Multi-observer**, **Realistic visibility · approximate daylight** fades stars as the globe Sun rises from −18° to 0°. Both models use the same solar altitude. The filter stays on when you change views and applies the current sunlight to the entire accumulated image. Select **Use geometry only** to turn it off. Separate local nights would require different UTC instants.

### Export or reload an experiment

Open **Export / load**. Image exports always use the primary observer's two exposure cameras. To reproduce the experiment later, save the settings in *JavaScript Object Notation (JSON)*.

| Control | Contents |
| --- | --- |
| **High-resolution PNG · 3840 px** | Both cameras at the current exposure fraction in one 3,840-pixel-wide image. |
| **Time-lapse · 24 PNGs in ZIP** | An archive of cumulative frames from 1/24 through 24/24 of the full exposure. |
| **Measurements · CSV** | `celestial.csv` contains 121 equally spaced samples and the exact current fraction if it falls between samples. The graph includes the same current sample. |
| **Save experiment · JSON** | `celestial.json` stores the catalog version, both clocks, site, camera, progress, layers, seed, star numbers, groups, configuration, fitted points, and unmatched stars. |
| **Load experiment** | Select a saved lab JSON file. The lab checks the catalog version, identifiers, and fitted coordinates. If the file is incompatible, the current settings stay in place. |

Each CSV row gives UTC, LMST, and the primary site's coordinates. `HIP` identifies the star used for altitude and azimuth. `pair_HIP_1` and `pair_HIP_2` identify the pair used for separation, change since the start, and the two geometric horizon flags. Those flags ignore the camera frame and brightness limit. Angles retain their calculation precision. Blank fields indicate undefined or inactive values, such as refracted altitude when refraction is off. The exports exclude the comparison photograph.

## Geometry and clocks

### Disk

The [disk model](src/model.js) measures lengths in units of one map radius *R*. One degree of latitude spans *R*/180 along a radius. Scaling the map and the firmament together leaves unit sightlines unchanged.

#### Locate the observer

Longitude λ increases eastward. The +X axis points along the Greenwich radius, +Y toward 90° E, and +Z up. For latitude φ in degrees, the stationary observer's position in map radii is `O = (90−φ)/180 × (cos λ, sin λ, 0)`. East is tangent toward increasing λ. North points radially inward.

At either geographic pole, true bearing is undefined. Longitude chooses a reference meridian for the diagram. On the disk, the South Pole corresponds to the entire rim, so longitude also chooses a specific point on that rim.

#### Place and rotate the stars

Use each star's mean *right ascension (RA)* α and *declination (Dec)* δ at the start of the exposure. Let *A* be the base radius and *H* the apex height. Express *Greenwich mean sidereal time (GMST)* as an angle. The conventional hemisphere halves each star's angular distance from the north celestial pole.

```text
t = (90° − δ) / 2
a = α − GMST(start)
r = A sin t
S₀ = (r cos a, r sin a, height(r))
```

The initial westward phase from the observer's outward radius is `λ − a = LMST − α`, with LMST expressed as an angle. The north celestial pole lies at the apex. Polaris retains its offset. At δ = −90°, RA is undefined and different approaches give different rim points. The grid stops short of that limit.

| Initial surface | Height at radius r, 0 ≤ r ≤ A |
| --- | --- |
| Conventional or experimental hemisphere | √(A²−r²), with A = R initially |
| Upper ellipsoid | H √(1−r²/A²) |
| Paraboloid | H (1−r²/A²) |
| Finite horizontal plane | H |

The lab uses right-handed Rodrigues rotation about axis *n* through pivot *P*. After elapsed time Δt at signed angular rate ω, the star is at `S = P + Rot(n, ωΔt)(S₀ − P)`. Positive rotation about +Z runs from +X toward +Y. The default is one negative turn per mean sidereal day.

The observer sees the straight ray `normalize(S − O)`. Moving the observer leaves the orbit unchanged. A star can move off the initial surface. The renderer clips stars below ground. If the star and observer coincide, the direction is undefined.

#### Change or fit the firmament

- In **Experimental firmament**, *A* and *H* determine the apex curvature. **Variable stellar distances** lets you place a selected star at an absolute distance from the center along its initial radial vector. Other stars retain their surface positions.
- **Independent rotation group** takes a list of HIP numbers. Those stars have their own rate and direction around the same axis and pivot. The catalog grid depicts the main group before individual overrides. Changing **Disk hypothesis** starts fresh. **Reset experimental settings** restores conventional parameters.
- **Match sky at start** converts each globe ray at or above the horizon from local east, north, and up into disk coordinates. It takes the nearest positive intersection on the upper surface within its footprint. The solver sorts the quadratic roots or solves a linear equation for a plane. Parallel rays, zero-distance-only contacts, and misses stay unmatched. The fitted positions take precedence over distance overrides. The catalog grid is unavailable for this discrete set of points.
- **Lock configuration** freezes the starting time and physics. After unlocking, changing the start, geometry, or rotation clears the fit. You must match again to create a new fit. Changing the site, exposure duration, playback speed, lens, layers, or viewport never refits the sky.

### Globe

The [astronomy code](src/astronomy.js) converts each catalog direction into a local sightline.

1. Start with *International Celestial Reference System (ICRS)* coordinates at epoch J1991.25. Add the east and north components of proper motion multiplied by the elapsed Julian years, then normalize. The catalog RA component already includes cos δ. Both models use these positions in the mean frame of the starting date.
2. Apply the *International Astronomical Union (IAU)* 2006 Fukushima–Williams frame bias and precession. For the globe, include annual parallax for positive catalog parallaxes, first-order annual aberration, and the 77-term IAU 2000B nutation model.
3. Rotate into Earth-fixed coordinates by the negative *Greenwich apparent sidereal time (GAST)* angle. Resolve the direction into local east, north, and up. Altitude measures the angle above the local horizontal. Azimuth increases clockwise from true north and is undefined at the zenith and nadir.

The implementation adapts `pfw06`, `obl06`, `nut00b`, `era00`, and `gmst06` from [Essential Routines for Fundamental Astronomy (ERFA) 2.0.1](https://github.com/liberfa/erfa/tree/v2.0.1/src), derived from the IAU's [Standards of Fundamental Astronomy](https://www.iausofa.org/current-software). The standalone file includes the [ERFA license and disclaimer](assets/ERFA-LICENSE.txt).

The lab uses the approximate Sun to estimate Earth's orbital velocity direction and a circular parallax baseline of one *astronomical unit (AU)*. The aberration coefficient of 20.5 arcseconds comes from the ratio of orbital speed to light speed, `2π AU / (365.25 days × c)`, using [ERFA constants](https://github.com/liberfa/erfa/blob/v2.0.1/src/erfam.h). The lab interpolates and renormalizes slowly changing celestial vectors over each exposure. It omits radial velocity, perspective acceleration, diurnal parallax and aberration, light deflection, polar motion, and observer height.

#### Time and reference algorithms

- The lab records UTC to milliseconds without leap-second labels. It sets *Universal Time 1 (UT1)*, which tracks Earth rotation, equal to UTC. For start dates from 2017 through 2050, it fixes *Terrestrial Time (TT)* minus UTC at [32.184 s](https://github.com/liberfa/erfa/blob/v2.0.1/src/erfam.h) + [37 s](https://datacenter.iers.org/data/html/bulletinc-072.html). It uses no live Earth-orientation data or future leap seconds. A 1 s UT1 error rotates the sky by about 15 arcseconds.
- At each instant, the lab evaluates Earth rotation and approximates GAST as `GMST06 + Δψ cos ε`. GMST06 is the IAU 2006 expression for GMST. The lab interpolates the correction `Δψ cos ε` between endpoints, where Δψ is nutation in longitude and ε is obliquity.
- The disk's 86,164.0905 s period follows from the J2000 GMST06 slope, `86400 / (1.00273781191135448 + 4612.156534 / 1296000 / 36525)`. The sketch finds the first 12:00 LMST after UTC midnight on March 21 and the following 14:00 LMST. It corrects the sidereal-day estimate against GMST06 to millisecond precision.

### What the numbers mean

For unit directions *u* and *v*, the lab converts `atan2(|u × v|, u · v)` to degrees before refraction or lens projection. The meaning depends on which directions you compare.

| Readout | Directions compared | Which stars count |
| --- | --- | --- |
| **Constellation changes** | Two stars in the same model | The selected pair, even outside the frame or below the horizon. The Crux close-ups mark below-horizon directions with open circles and omit unavailable directions. |
| **Angular RMS** | One star in both models | For each site, compute `sqrt(mean(angle²))` over shared stars within the magnitude limit. An empty shared set gives an undefined RMS. Framing, weather, and daylight do not affect the counts. |

**Axis rate** describes physical rotation. **Star speed** estimates the selected star's angular speed across the local sky over a centered one-second interval. The pole rotation sense assumes an upright observer facing the visible pole. At the globe's equator both celestial poles lie on the horizon.

Even a rigid shell can appear to rotate at different rates away from the disk axis. For a disk star with unit sightline *u* and world velocity *v*, the lab computes `du/dt = (v − u(u · v)) / |S − O|`. **Disk motion residual** reports the RMS size of the difference from the main group's uniform rotation `ω × u` over all visible disk stars, in degrees per hour. Here ω is the angular velocity vector. With default rotation and the observer at the disk center, the residual is zero to numerical precision.

### Image formation and limits

The [renderer](src/photo.js) draws the exposure separately from the geometric measurements.

- For focal length *f* and angle θ from the camera axis, the rectilinear image radius is `f tan θ` and the equidistant radius is `f θ` with θ in radians. Both lenses use the front hemisphere and crop to the sensor.
- The renderer samples each exposure in at least two base intervals, with at most about 1.5° of axis rotation per interval. It subdivides intervals near rapid motion and clipping boundaries, then integrates time per projected length on a 900 × 500 virtual sensor. Brief appearances can be missed near grazing contacts, near-coincident paths, or extreme zoom.
- Catalog flux is `10^(−0.4 V)`. Time per projected length, **ISO**, and the inverse square of the f-number feed a shared inverse hyperbolic sine tone curve. Trails add together. The color index B−V selects one of eight blue-to-amber colors using `floor(4.3 (B−V+0.31))` clipped to 0–7. Missing color is neutral.
- Moving markers, seeded grain, bloom, extinction, scintillation, light pollution, and the low ridge are illustrative. **Milky Way density** smooths projected counts of the same magnitude-limited stars at sampled times. It adds no stars and cannot recover unresolved Galactic structure or dust.
- **Refraction** adds `cos(h)/(sin(h)+1/34)` arcminutes for geometric altitude *h* from 0° to 90°. This illustration interpolates between the [average horizon value of 34′](https://aa.usno.navy.mil/faq/RST_defs) and zero at zenith. It gives no result below the horizon and assumes no measured atmospheric profile. **Geometric baseline** disables the optional effects and daylight filter.

The fixed sampling grid and seed make replay independent of animation frame count. Antialiasing, fonts, and image encoding can vary by browser. Higher magnitude limits, 24-hour exposures, and fast rotations require more processing time and memory.

## Evidence, credits and reproducibility

### Observation

The [European Southern Observatory (ESO) photograph *Into the vortex*, potw2150a](https://www.eso.org/public/images/potw2150a/) shows star trails at La Silla, Chile. Zdeněk Bardon ([bardon.cz](https://bardon.cz/))/ESO provided the photo under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [ESO's terms](https://www.eso.org/public/outreach/copyright/). The lab embeds the [screen JPEG](https://cdn.eso.org/images/screen/potw2150a.jpg) byte-for-byte with its metadata.

ESO published the image on December 13, 2021. Neither the release date nor the file timestamps establish the capture time. The duration, pointing, and lens are also unknown. You can compare the curvature and possible centers of the arcs. A still alone cannot reveal the direction of motion or synchronize the photograph with a simulation.

**Import photo** accepts local JPEG, PNG, and WebP files. You can enlarge, remove, or replace the image. Select **ESO photo** to restore the original. The lab never uploads the image or uses its pixels or metadata in calculations.

### Catalog

The lab uses the European Space Agency (ESA) publication *The Hipparcos and Tycho Catalogues* (1997, ESA SP-1200). The Centre de données astronomiques de Strasbourg (CDS) distributes the data through [VizieR I/239/hip_main](https://vizier.cds.unistra.fr/cgi-bin/VizieR?-source=I%2F239%2Fhip_main). The [catalog ReadMe](assets/Hipparcos-ReadMe.txt) specifies [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/). Preserve the attribution and noncommercial terms when sharing the extract or standalone HTML.

The [catalog manifest](assets/catalog.json) records the source and derived SHA-256 checksums, retrieval date, rejection counts, and identifiers with missing positions. The December 25, 2026, download from the [Harvard VizieR mirror](https://vizier.cfa.harvard.edu/ftp/cats/I/239/hip_main.dat) contained 118,218 unique HIP numbers. One record lacked V, 56,489 were fainter than V = 8.5, and 27 remaining records lacked usable positions.

The extract retains 61,701 stars, including 30,467 at nonnegative declination and 31,234 south of the celestial equator. Of those, 72 lack color and 868 have nonpositive parallax. All have parallax and proper motion fields. The magnitude cutoff limits download size and carries no completeness guarantee.

The [preparation script](scripts/catalog.cjs) sorts by V, then HIP number, and writes 36-byte little-endian records. It reads the original ICRS degree columns H8 and H9, without a J2000 propagation step or Gaia supplement. See the [ESA field descriptions](https://hipparcos-tools.cosmos.esa.int/pstex/sect2_01.pdf), [NASA archive field mapping](https://heasarc.gsfc.nasa.gov/W3Browse/all/hipparcos.html), and [original test rows](tests/original.json).

| Field | Storage | Units and scale |
| --- | --- | --- |
| HIP number | `uint32` | Catalog identifier |
| RA, Dec | Two `float64` values | Degrees |
| Proper motions μα\* and μδ, and parallax | Three `int32` values | Milliarcseconds (mas) per year for motion and mas for parallax, each multiplied by 100 |
| V and B−V | Two `int16` values | Magnitudes multiplied by 100 and 1,000, respectively |

The minimum signed integer marks missing values. An unknown motion component contributes no propagation and stays flagged. Catalog parallax never sets firmament distance.

### Names and sites

The star names and HIP numbers follow [Stellarium's modern sky culture](https://github.com/Stellarium/stellarium/blob/master/skycultures/modern/index.json) and the [IAU star name list](https://www.iau.org/static/science/scientific_bodies/working_groups/280/WGSN_bulletin2.pdf). Sigma Octantis is also called Polaris Australis. Crux uses HIP 60718, 61084, 62434, 59747, and 60260. The lab defines its own guide segments.

The **Observer** menu groups cities by continent. The coordinates in [astronomy.js](src/astronomy.js) use degrees north and east as positive values. The cities come from [GeoNames cities15000](https://download.geonames.org/export/dump/readme.txt) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

| Region | GeoNames records |
| --- | --- |
| Africa | [Cairo](https://www.geonames.org/360630), [Cape Town](https://www.geonames.org/3369157), [Nairobi](https://www.geonames.org/184745) |
| Asia | [Beijing](https://www.geonames.org/1816670), [Mumbai](https://www.geonames.org/1275339), [Singapore](https://www.geonames.org/1880252), [Tokyo](https://www.geonames.org/1850147) |
| Europe | [London](https://www.geonames.org/2643743), [Reykjavík](https://www.geonames.org/3413829) |
| North America | [Los Angeles](https://www.geonames.org/5368361), [Mexico City](https://www.geonames.org/3530597), [New York City](https://www.geonames.org/5128581) |
| Oceania | [Auckland](https://www.geonames.org/2193733), [Sydney](https://www.geonames.org/2147714) |
| South America | [Quito](https://www.geonames.org/3652462), [Rio de Janeiro](https://www.geonames.org/3451190), [Ushuaia](https://www.geonames.org/3833367) |

[ESO's La Silla facility coordinates](https://www.eso.org/sci/facilities/lasilla/site/aboutls.html) are 29°15′ S, 70°44′ W. The menu also offers both poles, the equator at the Greenwich meridian, and **Custom site**. If a saved experiment's coordinates don't match a preset, the lab keeps the coordinates and displays **Custom site**.

### Map

The [Natural Earth I shaded relief and water map](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-1/) is in the [public domain](https://www.naturalearthdata.com/about/terms-of-use/). The build embeds the existing color-adjusted 4096 × 2048 JPEG from Facing South unchanged. The diagrams sample a 1024 × 512 copy. The texture has no effect on the calculations.

## Build and verify

Run these commands from `celestial-motion-lab` in a repository checkout. Use Node.js 22 or newer. Routine builds use built-in modules and local files, including [Facing South's map](../looking-south-problem/assets/natural-earth.jpg). No package installation or network connection is required.

### Check the existing download

The [model tests](tests/model.test.cjs) compare the existing HTML with an in-memory build without overwriting the file. They also check the credits, catalog, clocks, geometry, fits, and exports.

```sh
node --test tests/model.test.cjs
```

### Rebuild after source changes

Edit the [template](src/index.html), [styles](src/styles.css), or [JavaScript sources](src/). To regenerate `Celestial_Motion_Lab.html` and run the model tests, use the combined check.

```sh
npm run check
```

The [build script](scripts/build.cjs) verifies the catalog, map, and photo hashes, embeds the assets and license notices, and syntax-checks the assembled JavaScript. If an asset check fails, check the named file against the expected version before rebuilding.

### Run the optional browser tests

Use Python 3.11 or newer. If Playwright and Chromium are missing, install them in your Python environment with an internet connection.

```sh
python -m pip install playwright
python -m playwright install chromium
```

Run the [browser tests](tests/browser.py) against the existing HTML.

```sh
npm run browser
```

Chromium opens the local file offline. The suite checks for network requests and console errors and tests both lenses, all 16 layer combinations, star selection, transfer of a locked fit, photo independence, invalid inputs, and all four exports. It also covers touch, narrow screens, and reduced motion. The separate [review script](tests/review.py) saves desktop and mobile screenshots in the Windows temporary directory.

### Refresh the reference data only when needed

These commands replace generated data and test fixtures. Keep the original inputs outside the repository. Download the pinned [Hipparcos source file](https://vizier.cfa.harvard.edu/ftp/cats/I/239/hip_main.dat) and [ERFA 2.0.1 nutation source](https://raw.githubusercontent.com/liberfa/erfa/v2.0.1/src/nut00b.c). Install the pinned Python binding for ERFA to regenerate the independent reference values.

```sh
python -m pip install pyerfa==2.0.1.5
```

Use the same Hipparcos file for the catalog and reference generators.

```sh
node scripts/catalog.cjs "HIP_FILE"
python scripts/references.py "HIP_FILE"
node scripts/nutation.cjs "NUTATION_FILE"
npm run check
```

Replace `HIP_FILE` with the path to `hip_main.dat` and `NUTATION_FILE` with the path to `nut00b.c`. Without a filename, the catalog script fetches the pinned source directly. It rejects changed or incomplete input before writing. Review the field mapping, checksum, and version before adopting a new release.

### Interpret the accuracy checks

The [fixture generator](scripts/references.py) uses PyERFA 2.0.1.5 and ERFA 2.0.1. It reads the original columns, converts μα\* to the RA coordinate rate, propagates to J2000 with `pmsafe`, and computes directions with `atco13`. It sets UT1 − UTC, polar motion, radial velocity, observer height, and pressure to zero. A separate GMST06 bisection brackets the sketch times across midnight.

The [42 reference directions](tests/reference.json) cover Cape Town, Sydney, and a custom Northern Hemisphere site at 04:12 UTC on September 12, 2020, and 20:00 UTC on March 21, 2026. The seven stars are Polaris, Sigma Octantis, Sirius, Acrux, Gacrux, Rigel, and Betelgeuse. The maximum residual is 0.588″ and the RMS is 0.387″.

| Test | Tolerance | Reason |
| --- | --- | --- |
| Reference directions | 1″ | Allows about 0.35″ for circular orbital speed, up to 0.32″ for omitted observer velocity, and a margin for other approximations at these samples. |
| Globe directions one sidereal day apart | 0.0003° | Allows about 1″ for daily changes in aberration, parallax, precession, and nutation. |
| Sketch LMST | 0.0000002 h | Allows for millisecond UTC rounding. |

These are regression bounds for the tested settings. They do not cover arbitrary fields near the Sun or unknown UT1. The tests also check pair separation independently with the chord formula `2 asin(|u − v| / 2)` and allow for floating-point roundoff in vector identities.
