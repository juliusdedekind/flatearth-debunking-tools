# Hope Cove · a conditional reconstruction

**The recording does not determine the track, the camera's angular scale or the air along the path.** It shows the shape of a large vessel above a moving foreground sea. A trial can be checked against those pixels. Differences under one registration cannot by themselves identify the surface or the ship.

## Repeat the comparison

1. Open [Ship Horizon Lab](Ship_Horizon_Lab.html) offline. Choose **Hope Cove**. The camera is locked and the simulated ship is stationary. The trial runs without the movie.
2. Choose the MP4 below from `observations/` in a browser with H.264 decoding. Wait for **Clip 00:16:42.001 · PTS**. T+ is a separate simulation clock with no known mapping to capture time. A browser without presentation callbacks marks its time approximate.
3. Check **Original**, then **Overlay** at 50%, **Split**, and **Side by side**. In **Alignment**, read the predicted pixel rows. Switch **Sphere / Plane** and **Straight light / Refracted** without unlocking. Each uses the same original pixels and calibration. The mast pick and observed water edge never follow a calculated tangent.
4. Save a JSON run. To repeat, use **Open** and relink the original by filename and size. Check the hash independently if provenance matters. Recall saved shots after unlocking. A shot stores one timestamp, camera and registration. It does not interpolate through a cut.
5. Under **Voyage**, vary the range. For a *different calibration trial*, also unlock, enter that same distance in Alignment and recalibrate the 766 px span. Lock again before comparing models. Changing only Voyage deliberately leaves the optical settings fixed.

## Evidence inventory

There is one observations directory with two files. Neither grants redistribution rights in its contents. No original frames, sound, movie or notes are embedded. The public [Gosport Flyer posting](https://www.youtube.com/watch?v=UySV0UeGfjU) has the matching title and identification lead. The local copy is the evidence examined here. Identity with a specific online encoding has not been established.

| File | SHA-256 of local bytes |
| --- | --- |
| `Large vessel over the horizon viewed from Hope Cove 20220704.mp4` | `d1e12f4bd3b6d62f202e72fdcd6cf6dd321389be5e26d9687e5dd45f99b2fec8` |
| `Large_vessel_over_the_horizon_notes.txt` | `c4806859f34e4ea5a5041290f6e1b2f11032ed71f58c133a9bb189ca8952704c` |

The 227,092,593-byte MP4 is 1280 × 720 progressive AVC High, BT.709, square pixels, with stereo AAC at 44.1 kHz. Video starts at zero, lasts 1095.861433 s, has 32,843 frames and a 1/30,000 s time base. Average and nominal rates are 30,000/1,001 fps. Audio/container duration is 1095.981859 s. The notes name Serif MoviePlus X6. The video track is stamped 2025-02-27 08:29:26 UTC, audio 08:28:07 UTC that day, container 2026-12-27 15:31:04 UTC. Filesystem dates reflect this checkout. These timestamps do not authenticate original acquisition. The filename suggests 4 July 2022. An actual local time that July would be [BST, UTC+1](https://www.gov.uk/when-do-the-clocks-change). No reliable time of day or recoverable edit list mapping to capture time was found.

### Shot review and independent picks

I sampled across the entire clip at 12-second intervals, then extracted native frames and closer sequences. Times here are elapsed, approximate except the selected PTS. These are inspection windows, not asserted cut boundaries.

| Time | Visible evidence |
| --- | --- |
| 00:06, 00:18, 00:30 | The large ship starts small near the right edge, then the view tightens and crops it. A fast small craft crosses in front. |
| 00:54–08:18 | Mainly the fast boat, sailboats and coastline. Multiple pans and changes of framing. |
| 08:36 and 08:42 | The stern and then the bow are cropped in different frames. Round aerial covers, raised aft bridge, paired uprights and a forward crane are visible. |
| 09:42–15:17 | Other craft, rock, coast and pans. At 15:12 the white feature is clipped on the right. It is better centered shortly afterwards. |
| 16:36–16:55 | Sea, a tight ship view, a rapid widening through 16:42, then a wide harbour view. The breakwater and beach become visible. |
| 17:06, 17:18, final minute | Ship again, tighter aft detail, then a ramp, boats and beach. No surveyed position or scale bar is visible. |

At **PTS 1002.001 s**, frame index 30,030 counting from zero, read the full uncropped image from the top left. The faint forward extent is near x = 310 and the aft edge near 1076. The more distinct forward structure begins around 365. I used **766 px** for the full span, with a plausible shortening of roughly 55 px if the faint feature is unrelated. The mast top is near (795, 224), the top of the bridge near row 278 and the water edge near row 355 at the ship. I allow ±5 px, ±8 px and ±5 px respectively for manual identification, blur and waves. These are reading allowances, not statistical confidence intervals. The lower visible boundary cannot be identified with a loaded waterline. I did not count submerged pixels.

### Which ship and where?

The notes attribute the suggestion to Michael Fraughton. The [Norwegian Armed Forces](https://www.forsvaret.no/aktuelt-og-presse/presse/pressemeldinger/pressemelding-viktig-milepael-for-knm-maud) give 183 m length, 25.9 m beam and 8.9 m draught. The layout is consistent with a replenishment ship. A different fleet auxiliary with similar rigs, or a foreshortened merchant vessel, cannot be excluded by this silhouette alone. There is no legible hull number in the examined frames.

Two Warship TV listings describe Maud in [Plymouth Sound](https://www.youtube.com/watch?v=bfuyoh1DI1Q) and [entering Devonport](https://www.youtube.com/watch?v=thT--04f5Fs) on 4 July 2022, mentioning 2045. They are from one publisher. They support a regional lead, without establishing an observation time, position offshore or a time zone for that movement. I found no dated naval movement record or free historical fix joining this frame to that vessel. [VesselFinder](https://www.vesselfinder.com/vessels/details/9703916) identifies a search candidate, IMO 9703916. Its [historical reports](https://www.vesselfinder.com/historical-ais-data) are a separate service. No purchase or login was made. [Defra's anonymised lines](https://environment.data.gov.uk/dataset/ffb7d2d8-2e13-487c-a17f-7abc0f116d50) cannot supply a named 2022 position. No inference of absence follows from missing AIS.

### Height on one datum

The notes give 50.244956° N, 3.859356° W. The end sequence agrees qualitatively with the beach and slipway geography in the [South Huish parish material](https://www.southhams.gov.uk/sites/default/files/2024-10/South%20Huish%20Draft%20Plan.pdf). The exact tripod location and lens above ground are unknown.

I treated the reported pin as ETRS89 for [OSTN15](https://docs.os.uk/more-than-maps/a-guide-to-coordinate-systems-in-great-britain/from-one-coordinate-system-to-another-geodetic-transformations/national-grid-transformation-ostn15-etrs89-osgb36), giving approximately E 267522, N 39986 m. The containing [EA 1 m DTM](https://environment.data.gov.uk/dataset/13787b9a-26a4-4775-8523-806d13af58fc) cell gives **3.097 m ODN**. Cell centers within 1, 3 and 5 m span 2.96–3.21, 2.71–5.31 and 2.61–7.48 m ODN. This is a steep location. The source survey RMSE of 0.15 m does not include pin error, the WGS84 epoch assumption, resampling, wall edges, beach change or observer position. The 2022 composite draws from 2000–April 2022 surveys. © Environment Agency copyright and/or database right 2022. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

[BODC Devonport](https://www.bodc.ac.uk/data/documents/nodb/277301/) is about 26.91 km from the pin at 300.79°. Its chart datum lies 3.22 m below ODN. Convert a station reading in metres above ACD to ODN by subtracting 3.22. The site history lists 15-minute sampling and 99% completeness in 2022. A [processed ERDDAP query](https://erddap.bodc.ac.uk/erddap/info/DEV_ukcff_9203_001/index.html) for 4 July returned zero matching rows. A wider April–August request only returned April. I could not establish a contemporaneous local tide. Even a station reading needs an allowance for tidal phase, coastal setup and local height differences. Each 0.5 m water-level error changes lens height by 0.5 m in the opposite direction. At 20 km the straight sphere hides about 12.8 m at 4.1 m eye height and 11.2 m at 5.1 m. There is no basis here for assigning a 0.5 m station-transfer error bar.

The trial uses **H = ground ODN + lens above ground − water ODN = 3.1 + 1.5 − 0 = 4.6 m**. Try 2–7 m as sensitivity cases. Neither endpoint is a measured bound.

### Marine air

The [MIDAS Open catalogue](https://catalogue.ceda.ac.uk/uuid/99173f6a802147aeba430d96d2bb3099/) describes hourly observations. I did not obtain a MIDAS profile. I checked [NOAA's Integrated Surface Database](https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database) for [Mountbatten, WMO 03827](https://www.metoffice.gov.uk/binaries/content/assets/metofficegovuk/pdf/data/uk_synop_station_list_-_wmo_numbered_stations.pdf). The 2022 ISD file labels the site 50.35° N, 4.1167° W, 27 m. The later Met Office list gives 50.35493° N, 4.12097° W, 50 m. I did not reconcile station heights or transfer station temperature hydrostatically to the water. The 24 hourly reports on 4 July range from 9.2 to 18.6 °C, with sea-level pressure 1023.5–1025.9 hPa. At 20:00 UTC the reported temperature, dew point and sea-level pressure are 15.7 °C, 9.9 °C and 1024.4 hPa.

[Copernicus regional L4](https://data.marine.copernicus.eu/product/SST_ATL_SST_L4_REP_OBSERVATIONS_010_026/description) describes a daily 0.05° product near 20 cm depth. No Copernicus pixel was used. I extracted the [NOAA OISST v2.1 daily grid](https://www.ncei.noaa.gov/products/optimum-interpolation-sst) instead. At 50.125° N, 4.125° W and 3.875° W on 4 July the 0.25° cells give 15.56 and 15.52 °C with product error fields 0.13 °C. The corresponding northern cells are masked. Grid error excludes uncertainty in using an offshore daily average for local surface skin temperature.

**Air profile → 4 July · regional trial** copies the first marine cell, assumes the 20 UTC air temperature at 2 m and uses 68% RH, approximately the ratio of saturation pressures at the quoted dew point and temperature. Choice of hour is illustrative. Under those assumptions, the sphere's refracted center loss falls from about 8.04 m to 0.04 m. This extreme sensitivity to near-surface structure is why the preset keeps the generic reference profile separate.

### Landmark and lens

[Canon's SX60 HS specifications](https://id.canon/en/support/6200220500) give 3.8–247 mm actual and 21–1365 mm equivalent. [Movie recording can enlarge the subject for stabilization](https://ph.canon/en/support/8202184600). Digital zoom, editing, distance and foreshortening add further degeneracies. The movie has no verified per-shot optical settings. A broadside 183 m ship subtending 766 px at 20 km would require a pixel focal length of 83,716 px and about **0.876° horizontal**. At the same hypothetical range, the roughly 310 px opening span implies about 2.16°. The tight shots truncate the vessel. Their field of view is unresolved. Never apply the selected shot's fit throughout the clip.

The notes' Penlee coordinates convert to 50.319222° N, 4.189167° W, **24.85 km at 289.54°** on the reference sphere. A [property record from the house](https://www.secludedcornwall.co.uk/) and [postcode listing](https://www.doogal.co.uk/ShowMap?postcode=PL10+1LB) independently support the site's existence. The white feature alone does not establish identity, surveyed dimensions, or a shared zoom and pan with the ship. I used it only as a coastal reference.

## Parameter ledger

Labels describe the preset before any user edits. Uncertainties are unknown unless quantified above.

| Quantity | Status | Source and method |
| --- | --- | --- |
| Pin, reported camera, editor | Observed in notes | Coordinates and names above, no verified EXIF |
| Clip dimensions, PTS, rate and pixel picks | Observed | Local stream, full frame, manual picks |
| Day and identity | Assumed | Filename and commenter lead, regional corroboration only |
| Capture time, ship position, speed, heading, optical setting, tide, local weather | Unknown | No synchronized measurements |
| Terrain, vessel length, beam and reference draught | Independent reference | DTM and Norwegian Armed Forces, conditional on pin and identification |
| Lens 1.5 m above ground, sea at 0 m ODN | Assumed | Height sensitivity example |
| Eye 4.6 m | Derived | Datum arithmetic above |
| Range 20 km, track bearing 270°, relative heading −90° | Assumed | Broadside with bow left. Bearing is a display choice. Static pose, no fabricated track |
| Freeboard 10 m, bridge roof 28 m, mast 42 m | Assumed | Illustrative auxiliary geometry, no authenticated air draft |
| Span 766 px, right 53 px, down 0 px, roll +0.58°, pitch −0.07°, pan 0° | Fitted | Approximate endpoint midpoint, water-edge slope and visual registration around the upper bridge. Mast and water-edge row withheld from explicit alignment constraints. No independent level |
| Focal 247 mm and SX60 projection | Assumed | One convenient optical endpoint to express the fitted angular scale |
| Additional crop 1.65847× | Derived | Fit to span, range and sensor width. Includes unresolved capture or editing effects |
| T sea and T at 2 m both 15 °C, 1013.25 hPa, RH 70%, lapse 6.5 K/km, base 6 m, thickness 10 m, ΔT 0 K | Assumed | Generic lab profile. 633 nm and 450 ppm are calculation conventions |
| Lighting, waves, haze, 50% opacity, 50% split, clock at zero and inactive departure controls | Assumed | Display and software defaults, no historical interpretation |

## Test on the same pixels

Rows increase downwards. The horizon column is the predicted tangent at the ship bearing. The sea-edge pick is from the video alone. A missing aft-deck ray means obstruction at the modeled landmark. It does not prove the identity of a visible horizontal line.

| Model | Hidden at center | Mast row | Mast minus observed | Bridge row | Aft deck row | Horizon row |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sphere, straight | 11.959 m | 233.6 | +9.6 | 292.2 | hidden | 358.3 |
| Sphere, refracted | 8.038 m | 211.7 | −12.3 | 270.0 | 345.1 | 348.2 |
| Plane, straight | 0 m | 102.2 | −121.8 | 160.8 | 239.0 | none |
| Plane, refracted | 0 m | 80.4 | −143.6 | 138.9 | 216.9 | profile dependent |

The two spherical trials put the mast closer under this registration. That comparison has strong dependence on fitted aim. **0.1° of unknown pitch moves the image about 146 px**, much larger than the mast reading allowance. A 5 m mast-height change moves it about 21 px. At fixed span, 15 and 25 km require crops of 1.244× and 2.073× respectively. Straight sphere mast rows become 201.7 and 281.9, with 4.23 and 23.61 m hidden. The straight plane still predicts the whole mean-sea waterline. Checking that prediction requires an independently located waterline and evidence about waves, contrast and resolution. This frame offers neither a measured local horizontal nor an independent distance. The model differences are experimentally useful but do not support a calibrated historical verdict.

## Reproduce the measurements

From this directory in PowerShell, use FFmpeg/ffprobe and an ignored scratch directory. Do not redistribute extracted frames. No color, stabilization, rescaling or geometric correction was applied to the native inspection frame. The contact sheets are for navigation only.

```powershell
New-Item -ItemType Directory -Force .test-output
$clip = (Get-ChildItem observations/*.mp4).FullName
Get-FileHash observations/*
ffprobe -v error -show_streams -show_format $clip
ffprobe -v error -select_streams v -show_entries frame=best_effort_timestamp_time -read_intervals "1001%1002.06" -of csv=p=0 $clip
ffmpeg -i $clip -vf "fps=1/12,scale=248:-2,tile=5x6" -fps_mode passthrough .test-output/sheet%d.jpg
ffmpeg -ss 1002 -i $clip -frames:v 1 -q:v 1 .test-output/pick.jpg
ffmpeg -ss 905 -i $clip -vf "fps=2,scale=232:-2,tile=5x5" -frames:v 1 .test-output/coast.jpg
ffmpeg -ss 996 -i $clip -vf "fps=1,scale=232:-2,tile=5x4" -frames:v 1 .test-output/zoom.jpg
```

Optional online source audit, separate from the build. These commands download reference data only. Reruns depend on the providers retaining their public endpoints.

```powershell
Copy-Item scripts/terrain.mjs,scripts/sst.mjs .test-output
Set-Location .test-output
npm install --prefix . geotiff@3.0.5 proj4@2.23.1 h5wasm@0.11.1
curl.exe -fSL "https://cdn.proj.org/uk_os_OSTN15_NTv2_OSGBtoETRS.tif" -o grid.tif
curl.exe -fSL "https://environment.data.gov.uk/spatialdata/lidar-composite-digital-terrain-model-dtm-1m/wcs?request=GetCoverage&service=WCS&version=2.0.1&coverageId=13787b9a-26a4-4775-8523-806d13af58fc__Lidar_Composite_Elevation_DTM_1m&subset=E(267500,267540)&subset=N(39964,40004)&format=image/tiff" -o height.tif
node terrain.mjs
curl.exe -fSL "https://www.ncei.noaa.gov/data/sea-surface-temperature-optimum-interpolation/v2.1/access/avhrr/202207/oisst-avhrr-v02r01.20220704.nc" -o sea.nc
node sst.mjs
curl.exe -fSL "https://noaa-global-hourly-pds.s3.amazonaws.com/2022/03827099999.csv" -o 03827099999.csv
Import-Csv 03827099999.csv | Where-Object DATE -like "2022-07-04*" | Select-Object DATE,TMP,DEW,SLP,WND
Get-FileHash grid.tif,height.tif,sea.nc,03827099999.csv
Set-Location ..
```

Audit hashes in that order

```text
5d6ed64d2119952c4c559fa1fccbc594b6520fc3ec3ef2fc10be13202c4384fa
1aab30af240846ddff9d319aa9894ab06c370deb45b2953ae05ceb8b3f0d31e4
2d7176c012db8aebeb26efe5b1d6a177c181d72815e3743400fccd8ab17b8999
7e596fb2cc208c09dbc7596d19efb4705e3f6232e3cd1ee6139878c1a56f97d3
```
