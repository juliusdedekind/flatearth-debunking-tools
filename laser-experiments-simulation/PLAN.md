# Lake laser simulator implementation plan

Pass 2 · 31 December 2026 UTC · `docs/laser-simulator-requirements` · base `4475d95`

[Evidence and gaps](docs/GAP_ANALYSIS.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [First implementation step](#step-1-evidence-and-geometry)

**Does seeing a laser beyond the geometric horizon prove that Earth is flat?**
Grant the strongest version of the observation. Suppose the camera really did
receive light directly from the intended source. What evidence establishes
that it traveled in a straight line?

Keep that reported sighting on screen through every calculation. At the
recorded heights a direct sighting conflicts with the combination of smooth
spherical water and straight light. To exclude the sphere using the sighting,
one would also have to rule out other paths under the conditions of that run.
The records lack the measurements needed to do that. A constructed path
demonstrates a possibility without identifying what happened that night.

## The first minute at IJsselmeer

Open paused on M6 with equal space for the two cross-sections, the route map,
the report and the question “How could the camera see the laser if the water
was in the way?” Make these four steps optional, skippable and replayable.

1. **Read the report.** [FECORE p. 85](docs/markdown/fecore.md#page-85)
   reports seeing blue light at T4 on 22 April 2018 at 02:19 local time.
   Mark Enkhuizen at 2.92 m, Kornwerderzand at 1.50 m, the reported 40.14 km
   and the coordinate distance of 40.143 km. Show which range drives the plot.
2. **Find a path to the camera.** Hold both instruments fixed. Compare the
   straight connections on the sphere and plane. The plane clears. Stop the
   spherical ray at first water contact. Extend the geometry as a dashed
   construction so the reader can inspect the midpoint and the tangent.
3. **Try a bent path.** Keep the sphere and both instruments. Select free aim
   explicitly. Overlay the straight construction and the illustrative short
   circular arc at `k = 0.95`. Mark the change in required launch elevation and
   the minimum clearance of **0.549 m** about **24.579 km** from the source.
   Slide to 0.90 to see a strike. Restore straight light in one action.
4. **What follows?** Ask which assumption changed while the sighting stayed
   fixed. Link the missing elevation log and air profile to **Check the method**.
   Keep **Reset run** and **Test a fixed aim** beside the results.

### Three heights that answer different questions

| M6 quantity | How to construct it | What the number means |
| --- | --- | --- |
| **29.407 m** midpoint obstruction | Intersect the straight endpoint chord with the radial line halfway along the water arc. | Depth below water at that station. The blocked ray stops earlier. |
| **89.454 m** receiver shortfall | Draw a tangent from the source and extend it to the far vertical. | The grazing height there is 90.954 m above water. Subtract the 1.50 m camera height. |
| **129.388 m** level launch height | Fire horizontally at the source with refraction off and read height above water at the far vertical. | The ray passes **127.888 m above the camera**. The plane gives 2.920 m above water, **1.420 m above the camera**. Both miss. |

Now solve the **plane** straight connection. **Use this aim** copies the
unrounded pitch `atan((b − a)/D)` and zero route offset to all four cells.
With straight light it hits the plane camera and passes **126.468 m above**
the sphere camera. Swapping views cannot retarget the laser. Unknown aim
limits reconstruction of the launch. No aim can clear the blocked straight
chord between those fixed endpoints.

## Which observations to load

For every row, pin the report, its source and the team's stated inference.
FECORE argues that convexity was undetectable on the two lakes and challenges
WGS84 on [pp. 105–108](docs/markdown/fecore.md#page-105). It included a
refraction correction. Utah's presenter discusses [hidden height at 04:45](https://www.youtube.com/watch?v=ZsnmX0XRNTk&t=285s)
and [refraction at 11:42](https://www.youtube.com/watch?v=ZsnmX0XRNTk&t=702s).
Distinguish each claim from the broader question of global shape. Attribute
only documented arguments to their authors. The lab tests a local sphere
and plane, with WGS84 used solely for station geometry.

| Run and sighting source | Reported direction and heights above water | What the reader should check |
| --- | --- | --- |
| M1 [p. 24](docs/markdown/fecore.md#page-24) | S → B, 1.50 → 1.60 m. Handheld return signal recorded. | The [published 131.09°](docs/markdown/fecore.md#page-28) differs from 48.856° true. Use the return direction even though the setup table is reversed. |
| M2 [p. 35](docs/markdown/fecore.md#page-35) | B → S, 2.20 → 1.60 m. Mounted blue source seen. | Keep the green light at 13 m separate. Compare [weather](docs/markdown/fecore.md#page-39) with [correction inputs](docs/markdown/fecore.md#page-41). |
| M3 [p. 50](docs/markdown/fecore.md#page-50) | E → T1, 2.85 → 1.20 m. Reference target acquired. | Offer the [1.10 m summary](docs/markdown/fecore.md#page-61) as an alternative. |
| M4 [p. 63](docs/markdown/fecore.md#page-63) | E → T2, 2.85 → 0.85 m. Light seen after retargeting. | Pitch remains unknown. The smooth model omits the unsurveyed bank, channel and reeds. |
| M5 [p. 75](docs/markdown/fecore.md#page-75) | E → T3, 2.92 → 1.60 m. Light seen after earlier haze. | Offer the [0.85 m summary](docs/markdown/fecore.md#page-83). Keep both accounts. |
| M6 [p. 85](docs/markdown/fecore.md#page-85) | E → T4, 2.92 → 1.50 m. Light seen during a search with elevation changes. | Compare the [field account](docs/markdown/records.md#page-10) and temperature evidence below. |
| M7 [p. 96](docs/markdown/fecore.md#page-96) | E → T4, 2.92 → 1.50 m. Later acquisition, intermittent images. | Same geometry 21 h 01 min later. Retain separate weather, time and edits. |
| UT-N [08:46](https://www.youtube.com/watch?v=ZsnmX0XRNTk&t=526s) | N → U. South team reports Ben's signal. Both heights ≈5 ft (1.524 m). | The WORD GX link concerns Ben alone. Actual output, wavelength and width remain unverified. |
| UT-S [06:05](https://www.youtube.com/watch?v=ZsnmX0XRNTk&t=365s) | U → N. Ben reports flashes from Robert's side. Both heights ≈5 ft. | Robert's source is unidentified. Initial misdirection was reported. The [08:17 image](https://www.youtube.com/watch?v=ZsnmX0XRNTk&t=497s) has no calibrated angular scale. |

Use [station names](docs/markdown/review.md#page-2), lake, direction and local
time in the selector. Apply the [Pass 1 corrections](docs/GAP_ANALYSIS.md#reconciliation-and-corrections)
to source notes. Preserve the corrected Siófok longitude from [p. 31](docs/markdown/fecore.md#page-31)
and the dedicated Dutch position tables. Mark UTC conversions as conditional
on CET or CEST. Utah is one evening on 16 January 2021, exact flash times
unknown. [04:19](https://www.youtube.com/watch?v=ZsnmX0XRNTk&t=259s) and
[04:26](https://www.youtube.com/watch?v=ZsnmX0XRNTk&t=266s) locate the phones.
The south timestamp 2021-01-17 01:14:29 UTC dates the location photo only.

Keep [the 2016 boat trial](docs/METABUNK_2016.md) in background reading. Its
event pairing, end fix and beam profile remain unresolved. Exclude its pin P
and the undated C0–C2 controller pins from presets. Incomplete records of
[misses and diffuse sightings](docs/markdown/records.md#page-9) preclude
calculating a detection rate from the nine rows.

## What changes in each comparison

Build one table with sphere and plane rows and straight light and selected
refraction columns. Any two cells can drive linked views. Start with both
straight cells. Label the other column with its specific model and assumptions.
Keep geometry, wavelength, air inputs, receiver and beam settings shared
except for the input being tested. Highlight every difference if two
diagonally opposite cells are chosen.

| Reader action and evidence | Hold fixed | Change and read | Independent check |
| --- | --- | --- | --- |
| Find a path, all nine reports above | Source and camera positions, propagation law | Change surface. Solve separately for every clear path's **required** pitch, apparent arrival, minimum clearance and its location. | Compare the straight cases to the horizon sums and baselines below. Reverse clear paths. |
| Try a bent path, M6 | Sphere and endpoints | Vary illustrative constant k through grazing with aim free. Show first strike or closest approach and required aim. | Use independent circle geometry at 0.90 and 0.95. |
| Test a fixed aim, [FECORE pp. 13–15](docs/markdown/fecore.md#page-13) | One **assumed** launch pitch and azimuth offset, same air and instruments | Compare surfaces. Report first hit or signed vertical and lateral miss and aperture overlap. | Repeat both M6 launch tests above. Check nonzero azimuth on the plane. |
| Select another range, all runs | Heights, direction and light model | Switch between WGS84 and reported length. Update horizons relative to range, shortfall and required angles. | Recalculate from the original km or miles. Utah's 21.03 mi gives 33,844.50432 m. Keep the station map fixed. |
| Select a disputed height, M3 or M5 | Source, range and straight spherical geometry | M3 shortfall changes 17.005 → 17.105 m. M5 changes 10.924 → 11.674 m. Both stay blocked. | The tangent stays put. The shortfall increases by exactly the decrease in camera height, 0.10 or 0.75 m. |
| Inspect FECORE's correction, M2 and M6 | Published readings and correction, same model and launch | Vary one unmeasured layer parameter. Show changes in gradient, bending and path. | Check printed arithmetic separately below. Compare physical rays to uniform and stratified test media. |
| Inspect beam width, M6 [inventory](docs/markdown/fecore.md#page-114) | Axis, receiver aperture, medium and surface | Vary one assumed full angle. Mark surviving rays, board footprint and camera overlap. | For a point source normal to a board in uniform air, width is `2D tan(full angle / 2)`. |
| Reverse a path, Utah | One clear ray, identical stationary air field and wavelength | Exchange endpoints and reverse the arrival direction. Then inspect the two actual reports separately. | Recover the original path in reverse and swap local look angles. The two recordings lack synchronized pointing and air data. |

**Check the method** should highlight the cited observation, the inference
under test, the changed quantity and what independent evidence could test
it. For example, a measured arrival angle with uncertainty could be compared
with both predicted angle ranges using independently surveyed optical heights,
synchronized pointing and temperature, pressure and humidity profiles at
multiple heights and distances. If both models fit, the observation cannot
separate them. If only one fits, identify the conflicting assumptions. If
neither fits, flag a mismatch. If the bounds or search are incomplete, say
what remains unknown. An illustrative sweep supplies no field uncertainty
or confidence level.

### Audit the correction separately

Keep water temperature, local air readings, weather charts and calculation
inputs in separate columns using the [weather crosswalk](docs/IMAGE_NOTES.md#weather-and-equipment).
On [M6 p. 88](docs/markdown/fecore.md#page-88) the display appears to read
10.9 °C while the 2 m caption gives 11.6 °C. The 9.0 and 8.3 °C used on
[p. 92](docs/markdown/fecore.md#page-92) come from different towns on
[p. 91](docs/markdown/fecore.md#page-91). Dividing that difference by a
vertical separation would invent a gradient. Preserve the stated 0.064 mm
downward maximum and the signed −0.064 mm [p. 112 term](docs/IMAGE_NOTES.md#tables-in-images).

For M2–M7 reproduce the [single interface diagnostic](docs/markdown/review.md#page-4)
with reported length and angles converted to radians. M2 gives +0.004097 mm
versus +0.235 mm printed. M1 lacks the index pair. Keep these calculations
outside the propagation model. Neither an interface calculation nor a local
temperature difference bounds bending along the full route. Let readers
compare profiles that agree at specified anchors but differ between them.
Never tune the air to force a sighting.

## Numerical reference

Use metres, seconds and radians internally. Keep original reporting units
alongside conversions. Let `D` be surface distance, `a,b` the optical heights
above smooth opaque water, `R = 6,371,000 m` and `φ = D/R`. The sphere has
radial up. The plane has parallel up and a straight baseline of length `D`.
Define positive elevation above the local horizontal. Arrival is the direction
the camera looks back along the ray, measured at the camera.

### Nine geometry baselines

These are [archived check values](docs/derived/Laser_Observations.csv) at
narrative heights. Compute from full coordinates. Never feed these rounded
outputs into the solver. All nine straight chords meet water on the sphere
and clear it on the plane.

| Run | WGS84 D (m) | Both horizon arcs (m) | Midpoint obstruction (m) | Far grazing height (m) | Shortfall (m) | Approx. k |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| M1 | 11904.355 | 8887.060 | 1.230 | 4.453 | 2.853 | 0.442680 |
| M2 | 11904.355 | 9809.781 | 0.880 | 3.429 | 1.829 | 0.320942 |
| M3 | 21256.657 | 9936.461 | 6.840 | 18.205 | 17.005 | 0.781489 |
| M4 | 28678.358 | 9317.170 | 14.287 | 40.270 | 39.420 | 0.894450 |
| M5 | 18732.209 | 10614.942 | 4.625 | 12.524 | 10.924 | 0.678887 |
| M6 | 40142.667 | 10471.565 | 29.407 | 90.954 | 89.454 | 0.931953 |
| M7 | 40142.667 | 10471.565 | 29.407 | 90.954 | 89.454 | 0.931953 |
| UT-N | 33850.198 | 8813.354 | 20.957 | 68.037 | 66.513 | 0.932211 |
| UT-S | 33850.198 | 8813.354 | 20.957 | 68.037 | 66.513 | 0.932211 |

### Geometry checks independent of the renderer

Use physical Cartesian intersections in the solver. Compare against the
[archive's scalar derivation](docs/markdown/review.md#page-4) and the
following independent constructions in tests.

- The horizon arc is `x(h) = R acos(R/(R+h))`. The grazing receiver height
  is `R(sec(max(0,D−x(a))/R) − 1)` for these ranges. Subtract `b` for the
  signed deficit. Check equality at `D = x(a)+x(b)` and both sides of contact.
- Midpoint obstruction is `R − 2(R+a)(R+b)cos(φ/2)/(2R+a+b)`. This uses
  the halfway **surface angle**. Find minimum clearance separately.
- At zero azimuth offset, a straight launch of pitch `α` crosses the far
  vertical at height `(R+a)cos(α)/cos(φ+α) − R` on the sphere or
  `a + D tan(α)` on the plane, provided it reaches the station. Compare with
  explicit plane intersections. Use stable small-angle forms in production.
- For illustrative curvature `k/R`, the short arc's launch tangent differs
  from the chord angle by `asin(k × chord length / (2R))` upward for positive
  k. Check independently by placing a circle of radius `R/abs(k)` on the
  chord's perpendicular bisector, on the downward side for positive k.
  Test both endpoints and any extrema on the arc along the line of centers.
  Use the first circle/water intersection on the traveled arc. For the plane
  check vertical extrema and line intersections. Handle zero k as straight,
  reject impossible spans and treat tangency as contact.
- Show `k ≈ 1 − 2R(√a + √b)²/D²` as a small-angle estimate for constant
  bending and free aim. Exact contact decides clearance. A local k above
  M6's 0.931953 cannot establish a clear route. M3 and M5 alternative
  heights give 0.788749 and 0.748684 respectively.

### Air, rays and beam

Credit Walter Bislin's [explanation](https://walter.bislins.ch/bloge/index.asp?page=Simulation+of+Atmospheric+Refraction)
and [RayCurvature source](https://walter.bislins.ch/bloge/index.asp?page=Source+Code%3A+Refraction+Simulator)
in the app. Implement the equations independently. Retain his reverse camera
view, surface coordinates for rigs, physical coordinates for rays, linked
profiles and saved comparisons. Add forward tracing, adaptive steps and
independent checks. Keep three distinct alternatives to straight light.

1. **Illustrative arc** uses the geometry above. Label it on every plot and
   export. Switching to air requires a profile choice.
2. **Bislin reference** evaluates `503 P/T² (0.0343 + dT/dh)` at each shore
   at the ray's height with hPa, K and K/m. Interpolate these horizontal
   coefficients by distance, multiply once by the cosine of local elevation,
   then divide by the same reference R on both surfaces. Positive bends down.
3. **Physical air** offers a [standard lower atmosphere](https://ntrs.nasa.gov/citations/19770009539)
   example and editable layers. For each shore interpolate air temperature
   and relative humidity through height samples with shape-preserving cubics.
   Integrate `dP/dh = −ρg` from local station pressure at a specified height.
   Keep chart sea-level pressure separate. Use one column everywhere or blend
   the two atmospheric states linearly at equal height along the route.
   Assume lateral uniformity. Plot the supplied points and interpolated
   curves. Restrict tracing to the shared supported height interval and
   document the numerical and physical bounds. Never silently extrapolate.

Evaluate [Ciddor phase index](https://doi.org/10.1364/AO.35.001566) from
local state, vacuum wavelength and documented CO₂. Use 450 ppm as a labeled
reference assumption. From [Ridolfi and Sgheri, Eq. 3](https://amt.copernicus.org/articles/7/4117/2014/amt-7-4117-2014.pdf#page=2),
advance position along unit direction `u` and use
`du/ds = (∇n − u(u·∇n))/n` for path length `s`. Transform vertical and
along-route derivatives to the physical frame first. This already accounts
for the transverse gradient. Show signed downward curvature in m⁻¹ and its
product with R as k. Keep all visual exaggeration out of the calculation.

The [Ship Horizon air model](../ship-horizon-experiments/src/air.js) fixes
633 nm and varies only with height. Reuse its [test ideas](../ship-horizon-experiments/tests/physics.test.js)
for index, hydrostatics and analytic limits. Keep the new wavelength and
two-shore implementation local to this tool.

**Find paths.** In the route plane, scan a visible, editable pitch interval.
Partition the search at water, model limits and discontinuities. Bracket
zeros of signed camera-height residual only within continuous valid regions.
Refine extrema as well as sign changes to find paired or tangent solutions
near folds. List distinct solutions, bounds, resolution and residuals.
Trace each solution in reverse with the same field in physical space.
Adapt steps to local error and layer thickness. Locate turning points and
the earliest water contact inside steps, including a minimum touching zero.

**Test a launch.** In 3D, use route-relative yaw and pitch, with signed
misses positive up and right facing downrange. At the vertical board through
the camera normal to the local route tangent, compare the surviving footprint
to the aperture. Keep field of view, aperture overlap, path clearance and
recorded detection separate. Start with an ideal ray. For an optional bundle,
sample the emitting aperture and an angular ellipse with explicitly assumed
full horizontal and vertical edge-to-edge angles. Use equal weights and
show sample density. Refine around the receiving aperture and water boundary.
An undersampled footprint cannot rule out overlap. Power and bloom affect
illustration only.

All nine measured divergences are blank. The blue inventory lists 445 nm and
1–2 W. The green 0.08 mrad entry cannot supply a blue width. Require explicit
assumptions for missing inputs only in calculations that need them. Offer
side-by-side local images. Defer quantitative registration until provenance,
time, scale, orientation and independent registration uncertainty are available.
Calibrated irradiance, scattering, diffraction, turbulence, beam expanders,
equipment catalogs and photographic detection predictions are outside this release.

### Results and limits

| Status | What the reader sees |
| --- | --- |
| Clear connection | Required angles and minimum clearance with location for each resolved path. |
| Reached board or missed | Fixed aim, signed offsets and overlap if specified. A miss requires a defined target. |
| Blocked | First water contact, including grazing. Omit every downstream ray and impact value. A dashed geometric construction has its own label. |
| No path found in range | A completed search found no connection within the displayed angular bounds and sampling resolution. |
| Unresolved | A profile limit, exhausted budget, ambiguous contact, missed refinement target or incomplete search limits the answer. Show where, why and which parameter could help. Retain any individually verified paths. |
| Missing or invalid input | Name the field, units and remedy. Preserve other edits, label the last valid result and keep independent calculations available. |

For sensitivity sweeps vary one height, pitch, divergence or layer parameter
at a time. Reuse the same calculation for each sample. Track individual
solutions across the sweep, refine transitions and leave gaps for unresolved
intervals. Never connect samples across different paths or interpolate through
a water strike.

## Implementation order

All paths and proposed commands below are relative to `laser-experiments-simulation/`.
These are Pass 3 deliverables. Each step names its dependencies and maps to
the [release checks](PRODUCT_REQUIREMENTS.md#acceptance-checks).

### Step 1. Evidence and geometry

Start with [the archive check](docs/tools/check.py) and the existing
[reproduction instructions](docs/README.md#reproduction). Create the local
Node project, lock dependencies, enable strict TypeScript and use the Node
test runner on compiled modules. First get M6 from source files to an
independently checked numerical result. Then run the same path for all nine.

- Build a typed extract from the [CSV](docs/derived/Laser_Observations.csv)
  and [KML](docs/derived/Laser_Stations.kml) with a reviewed source index.
  Validate unique IDs, all 74 columns, endpoint order, coordinate strings,
  units, six routes and nine active pins. Reverse route vertices for M2 and
  UT-S. KML altitude zero carries no optical height. Confirm M6/M7 reuse T4.
  Fail the build on missing, duplicated or inconsistent data.
- Use [GeographicLib's JavaScript inverse](https://geographiclib.sourceforge.io/html/js/)
  at build time for WGS84 distances and initial bearings. This adds a build
  dependency and avoids maintaining an ellipsoid solver in the browser.
  Bundle full precision results, route vertices and source metadata.
  Load archived predictions and the 42 FECORE table cells only as references.
- Deliver independent, view-free functions for chord, horizon, fixed launch,
  circle and water contact. Separate records, model inputs and predictions.
  Test zero k, the flat limit, equal heights, grazing, invalid ranges and
  unavailable angles. Include a deliberately reversed endpoint fixture.

**Geometry, Bent path, Conflicting evidence, Matched aim.** Run
`python docs/tools/check.py` and the new `npm test`. Compare every baseline,
bearing, range difference and alternate height to the archive at its defined
precision, including suppressed trailing zeros. Allow half a displayed unit
(0.0005 m, 0.0000005° for true bearings, 0.0000005 for k). Require the
specified rounded results for the M6 walkthrough, including the closest
range within 0.0005 km, and the M3/M5 changes. Check first hit, then restore
straight light and confirm the report is identical.

### Step 2. Atmosphere and propagation

After Step 1, deliver the two air options, profile validation and adaptive
propagation. Keep the illustrative arc available independently.

**Air.** Test these reference values before tracing rays. Tolerances are
half the final printed decimal, independent of field accuracy.

| Reference | Inputs | Expected |
| --- | --- | --- |
| Bislin horizontal | 1013.25 hPa, 288.15 K, −0.0065 K/m | k = 0.170644 |
| [NIST Table 1](https://emtoolbox.nist.gov/Wavelength/Documentation.asp) dry | 633 nm, 20 °C, 101325 Pa, 0% RH | n = 1.000271800 |
| Same table, saturated | 633 nm, 20 °C, 100000 Pa, 100% RH | n = 1.000267394 |
| [NIST A32](https://emtoolbox.nist.gov/wavelength/EquationA32.asp) standard dry air | 0.445 µm, 15 °C, 101325 Pa, 450 ppm CO₂ | n ≈ 1.000280721 |

Check pressure at its anchor, agreement of identical shore profiles and both
gradient components against independent differences of index. Reject
nonmonotone height grids, invalid humidity and pressure or wavelength outside
the supported range. Compare uniform index with Step 1, and a stratified
sphere with the invariant `n(R+h)cos(elevation)`. Test both bending signs.

### Step 3. Connections, bundles and sweeps

With Steps 1–2 available, deliver free and fixed launch modes, 3D beam
sampling, reverse checks, sweep data and per-path results.

**Solver.** Check lateral displacement against `D tan(yaw)` on the plane.
Test clear, occluded and just-missed apertures, a tangent within a step,
and an independently refined layered case with multiple arrivals. Verify
path reversal, including asymmetric shore profiles. Halve maximum ray and
profile steps separately, then halve angular spacing and refine the bundle.
Require stable path count, contact classification and displayed rounding.
For millimetre readouts require endpoint residual and reverse position
error below 0.0005 m. Require angular agreement within half the displayed
unit. When precision or classification fails, report unresolved and preserve
the diagnostic settings. A sampling failure cannot become a negative result.

### Step 4. Reader interface and interaction

Use the Step 3 results in native HTML controls, SVG plots, the offline route
map and accessible data tables. Show **What was observed?**, **What was
assumed?** and **What follows?** together. Tag values as reported, derived,
assumed or unknown in every view and export. Mark fitted and illustrative
cases explicitly. Keep the original record immutable, with a separate
working copy per run, a visible change list and previous/current results.
Group detailed settings under **Inspect assumptions**.

Link a keyboard-operable range marker across height, clearance, temperature,
gradient, pressure, index and bending plots. Show the horizon, local level,
first hit, datum, true scale and exaggeration factor. Pair every slider with
a labeled numeric input and unit. Combine direct labels, patterns and color.
Target WCAG 2.2 AA with visible focus, usable touch targets, alternatives
to dragging and hovering, reduced motion and announcements on settled
results or errors. Keep both numerical predictions visible on narrow screens.

Run double-precision calculations in a bundled worker with a yielding
main-thread fallback. Cancel superseded work. Give each input change a
revision and release only matching, settled results to views and exports.
Label temporary previews and retain the last valid result during updates.

- **First use and Method review.** Without coaching, a reader should point
  to the blocked chord, identify the assumption of straight propagation and
  explain why the arc cannot reconstruct the night. On each run, follow the
  claim to its source, change an assumption and verify that the explanation
  and result update together.
- **Recovery.** Select 0.85 m on M5, reframe and reset the view. The height
  survives. Switch away and back, reset the run and undo. The 0.85 m edit
  and 11.674 m shortfall return together.
- **Accessible comparison and Responsiveness.** Switch models, inspect a
  source and repair an input with keyboard and screen reader, then touch.
  During a beam sweep change runs twice and reset. Repeat without a worker.
  Controls stay usable and only the final selection can publish results.

### Step 5. Views, export and offline delivery

After Step 4, add synchronized orbit, source, receiver and impact views with
rigs, water, a scale grid and linked zoom. Three.js with WebGL 2 provides
camera and scene transforms at the cost of download size and GPU support.
Use camera-relative coordinates for rendering. Keep aim independent of
framing. Fall back to SVG, tables and full analysis and export on GPU loss.

Bundle the page, worker, scripts, data, assets, credits and license notices
into `Laser_Experiments.html` with esbuild. Type-check separately. Instantiate
the worker from bundled text and handle startup failure. The build may
need a connection to install locked packages. Opening the file, exploring
all presets and exporting work offline. Only external references need network
access. Supply source names and page or time locators inside the file.

Save versioned JSON with run, dataset and solver versions, source choices,
overrides, units, model settings, search limits, selected paths and view state.
Recompute on load. Validate schema, ranges and versions before replacing any
state. Offer a compact URL fragment without local media, full precision CSV
samples with units and statuses, and PNG with labels, source, assumptions and
scale. Keep blank quantities distinct from zero. Match all exports to the
same settled revision and exclude private local files from shared settings.

**Browser.** With Python Playwright, open a copy of the single HTML alone
via `file://` with networking disabled. Verify all nine baselines. Repeat M6
and the recovery sequence at desktop and 320 px, including keyboard, touch,
reduced motion, WebGL enabled and disabled and worker failure. Check for
page overflow and unintentional network requests. Zoom, exaggerate, swap
panels, reload JSON and restore a fragment. Compare predictions, source
labels, units and statuses across chart, table, CSV and PNG. Reject malformed
and incompatible imports without losing edits. Test stale export prevention
during the rapid changes from Step 4.

### Step 6. Release audit

After Step 5, document and run the proposed `npm ci`, `npm run check`
(type check, tests, build and reproducibility check) and `python tests/browser.py`.
Repeat the archive check. Inspect the offline file manually and record actual
versions, pass/fail results, human review and untested devices or assistive
technology. Update the tool README with the walkthrough, assumptions, sources,
limitations and reproduction steps. Update the root catalog, build table and
both handoffs with the verified deliverables.

## Outstanding decisions

The historical aim, true beam width, receiver calibration and atmospheric
profiles remain unknown. New observations require a source review and a
versioned dataset update. No field measurement is needed to start Step 1.
Choose the default angular search bounds, layer resolution and sampling
budget in Step 3 using the convergence tests and Step 4 responsiveness
checks. Publish the tested limits with the solver version. If an interactive
preview uses coarser settings, require a verified result before export.
