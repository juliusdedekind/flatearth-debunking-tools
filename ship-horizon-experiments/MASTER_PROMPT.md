# Build Ships over the Horizon

Implement a photorealistic, interactive 3D experiment in the `flatearth-debunking-tools` workspace. A reader should be able to watch a ship recede, pause on the last visible part of its hull, raise the camera, and see what comes back into view. Let the reader repeat the same instant with four physical models and compare each prediction with real footage.

Build the working tool, run its checks and document the results. Work through the phases below in order, making routine engineering choices locally. Keep a usable, tested build at each stage where practical. Complete the simulator even if historical evidence for a particular sighting runs out.

## What a reader should be able to do

1. **Follow three ships.** Start three ships close to one observer. Watch them depart at the same speed along three different bearings, each through its own timestamped camera. Switch to a single optical view of the group without changing the experiment.
2. **Isolate one effect.** Pause, change observer height, switch refraction on or off, or change the sea geometry. Keep all other inputs fixed. See which parts of the ship are physically hidden, which are too small to resolve and which have lost contrast.
3. **Test a recording.** Load the Hope Cove preset or another local photo or video. Align the view once, compare the predictions with the same pixels, inspect the assumptions and reproduce the comparison later.

Address competing claims respectfully. Give each model the same evidence and let the calculation determine what the reader sees. Explain what a result can establish and where the inputs leave several explanations possible.

## Phase 1 — Inspect the workspace and choose the renderer

Start at the repository root. Read `AGENTS.md` and run `git status --short` before editing. Protect existing changes and untracked media. Read the relevant READMEs, build scripts, sources and tests.

| Workspace reference | What to inspect |
| --- | --- |
| `airplane-horizon-dip/` | Height, local level, tilt, Aim at horizon, signed angles, playback and frame timing. Its 2D views switch between observation and simulation. Build the calibrated overlay as a new feature. |
| `rocket-orbit-app/` | Three.js, WebGL 2, multiple viewports, graphics quality, offline bundling, licenses and browser tests. |
| `angular-sun-size/` | Sensor formats, camera presets, angular projection and aspect ratio tests. Its Canon SX740 HS is a different camera from the SX60 HS used at Hope Cove. |
| `ship-horizon-experiments/observations/` | Inspect every available note, image and video. Inventory the originals, metadata, timestamps, provenance and usage rights. Check for additional observation folders. |

Build in `ship-horizon-experiments/`. Preserve its `observations/` directory and this prompt. Deliver a standalone `Ship_Horizon_Lab.html` that opens through `file://` with the network disabled, without a server or installation. Keep original observation files external and selectable locally. Bundle the simulator, example configurations, models, materials, fonts and licenses. Keep runtime use independent of online research services.

Prefer Three.js with WebGL 2 and a build tool such as esbuild if they serve the experiment. An equivalent browser stack is welcome. Explain the choice, browser coverage, download size, licensing and maintenance cost. Keep calculations independent of the rendering library. Separate scenario state and time, geometry, atmospheric optics, vessels, cameras, rendering, media alignment and the interface. Avoid unrelated migrations.

## Phase 2 — Build and verify the physical model

Use metres, seconds and radians internally. Label display units, including knots, kilometres or nautical miles where useful. Round only for display. Define azimuth clockwise from true north and elevation positive above the observer’s local horizontal. Let the reader adjust the lens height above the local water surface, from near the waterline to a high overlook. Specify the point on the ship used for range. Use distance along the mean sea surface for the experiment. Label slant range separately if shown.

Use two independent switches. Show the active combination in every comparison.

| Surface and local vertical | Straight light | Refracted light |
| --- | --- | --- |
| Sphere with radial up | Trace straight lines against a sphere. | Trace through concentric layers above the same sphere. |
| Horizontal plane with parallel verticals | Use rectilinear perspective over a plane. | Trace through horizontal layers above the plane. |

Use the Horizon Dip convention `R = 6,371,000 m`. Document the rounding of the [JPL mean radius](https://ssd.jpl.nasa.gov/planets/phys_par.html). Define the flat comparison locally with the same initial bearings and surface distances. A map projection alone specifies neither verticals nor light paths.

Keep clock, vessel dimensions and poses relative to the local sea, ranges, bearings, observer height, camera aim and lens, lighting and atmospheric inputs fixed across model changes. Change only the selected physical assumption. On a flat sea with straight rays there is no finite smooth-sea horizon distance for an elevated observer. Label absent, ambiguous or undefined quantities explicitly. Never use a render cutoff or fog boundary as the physical horizon.

### Derive optical bending from the air

- Build inspectable vertical profiles of air temperature `T(h)`, pressure `P(h)` and water vapour pressure `e(h)`. Expose sea-surface temperature, air temperature and its reference height, surface pressure, humidity, lapse rate and one or more adjustable layers with base, thickness and temperature change. Show how humidity varies with height. Check saturation, units and valid ranges.
- Compute pressure consistently with the chosen temperature and moisture profile, for example by integrating hydrostatic balance. Document how the sea temperature influences the near-surface air and which parts are assumptions. Two temperature readings alone cannot determine the entire gradient. Plot or tabulate the profiles and the resulting index.
- Use a validated visible-light formula such as Ciddor for the phase refractive index `n(h)`. State wavelength, CO₂ concentration and validity limits. Use [NIST’s equations and reference values](https://emtoolbox.nist.gov/Wavelength/Documentation.asp). Use the same profile in both refracted models. Exclude radio refractivity shortcuts, a fixed bending coefficient, effective Earth radii such as `7R/6` and any estimate of refraction from horizon curvature or hull loss.
- Trace rays backwards from camera directions. For position **x**, unit tangent **u** and path length `s`, integrate `dx/ds = u` and `d(n u)/ds = ∇n`, or an equivalent converged Snell solver. Let `h = |x| − R` on the sphere and `h = z` on the plane. Orient the index gradient along the appropriate local up. See [van der Werf, equations 7–12](https://siebrenvanderwerf.nl/docs/2003_Refraction_AO.pdf).
- Resolve grazing intersections, turning points, thin layers and multiple paths. Follow the ray to the first opaque hit or classify escape, trapping or a numerical limit explicitly. Preserve multiple and inverted images when the profile produces them. Demonstrate plausible cases of looming, compression and superior and inferior mirages with documented inputs. Do not paint in a duplicate ship or shift its mesh to imitate refraction.
- Use the same solution for the image, readouts, plots and exported values. An efficient option is a cached table of rays by launch elevation and distance for a horizontally uniform atmosphere. Preserve every branch and depth ordering. Validate interpolation and graphics precision against a higher-accuracy independent calculation near silhouettes and turning rays. Explain where a height-only profile breaks down.

### Establish independent checks before visual polish

For a smooth sphere and straight rays, a tangent makes a right triangle with the radius. For observer height `H` and surface range `d`, use the following independent reference for a thin vertical target at that range.

```text
δ = acos(R / (R + H))
distance to tangent along sea = R δ
β = max(0, d / R − δ)
height hidden above the waterline = R (1 / cos β − 1)
```

At `d = 20,000 m` the hidden height is approximately **17.545 m** from `H = 2 m` and **1.279 m** from `H = 20 m`. On a smooth plane with straight rays it is **0 m** for both heights. These are checks on a vertical target. A real ship’s bow, stern and mast can be at different ranges. Evaluate their actual geometry.

- Check the Ciddor index against NIST Table 1. At 633 nm, 450 ppm CO₂, 20 °C, 101.325 kPa and 0% relative humidity, expect `1.000271800` at the table’s precision. Also test a humid case from that table.
- A constant index must recover the straight-ray solution on each surface. With elevation `α` above the local horizontal, monitor conservation of `n(h) (R + h) cos α` on the sphere and `n(h) cos α` on the plane.
- Test the direction and magnitude of bending independently. In a synthetic plane profile `n(z) = n₀ exp(kz)` a ray launched horizontally has `dα/dx = k` and `z(x) = H − ln(cos(kx))/k` before any surface hit or vertical tangent. Test both signs of `k` and the zero-gradient limit.
- Check grazing, just-visible and just-hidden targets, the limit as curvature tends to zero, and a strong gradient with multiple images. Refine integration steps and sampling until the error is small relative to a pixel at the longest lens. Document error bounds and justify tolerances. Do not tune them to make a sighting agree.

## Phase 3 — Make the three-camera experiment reproducible

**One clock, three departures.** Choose a central bearing `B` and adjustable adjacent spacing `Δ`. Use `B − Δ`, `B` and `B + Δ` modulo 360°. Show the angles on a small plan view. Start each ship’s reference point at the same short, adjustable range `d₀`. Check the entire hull footprints for overlap. If they conflict, show how far out they must start and let the reader adjust the setup.

Move radially away from the observer along great circles on the sphere and straight tracks on the plane. For common surface speed `v` and elapsed simulation time `t` use `d(t) = d₀ + vt`. Align each bow to its course. Allow a separate single-vessel inspection or observation mode with manual range and heading, including broadside and crossing views. Keep the recorded sighting independent of the three-ship motion rule.

Provide play, pause, seek, step, restart and speed multipliers such as 1×, 10×, 60× and 300×. Multipliers advance elapsed time only. Draw every view from one time sample and stamp every frame in each view with elapsed time to milliseconds. Match the timestamp, readouts and imagery after seeks, including backward seeks. Use a repeatable time-based sea state.

**Repeatable first run.** Offer three identical ships and also let each selector pick a different vessel. Try bearings 085°, 090° and 095°, a 1 km start, 10 m/s and a 2 m observer. At `T+00:31:40` each ship should be at 20 km. Pause, compare all four models and repeat at 20 m. The identical ships should have equal predicted obscuration under a shared height-only profile and calm sea, regardless of bearing. Illumination may differ. Then change one vessel and explain which features disappear first.

**Camera controls.** Put the three optical centers at the same observer position and height. Give each a bearing, level reference, pitch, roll, pan and optical zoom. Include Level and a one-shot Aim at horizon when a unique apparent horizon exists. Preserve aim when the reader changes height or model. Keep any tracking mode explicit. A user should be able to compare locked, identical lenses.

Offer at least the [Canon PowerShot SX60 HS](https://id.canon/en/support/6200220500), a [Nikon COOLPIX P1000](https://www.nikonusa.com/p/coolpix-p1000/26522/overview), a documented interchangeable-lens setup and custom optics. Record active sensor dimensions or equivalent-angle convention, aspect ratio, crop, capture resolution, focal range and supported stops. Distinguish actual millimetres from 35 mm equivalent. Never apply crop twice. For a rectilinear lens use `FOV = 2 atan(active sensor dimension / (2f))` on each axis. Preserve framing on resize. Distinguish optical zoom, video crop and display magnification.

**Fit all three.** On request, frame the group with the **longest supported optical focal length** that fits all three vessels. Check both axes, accounting for hull length, beam, superstructure, mastheads, off-axis projection, image aspect and a disclosed margin. Use a common envelope across the compared models so switching models leaves framing fixed. Fit on request and hold that setting for comparison. Expose the selected focal length and horizontal and vertical field of view.

At 5° spacing the outer ship centers span 10° before vessel width. A 6° horizontal view cannot fit them. If even the widest setting fails, show the required field of view and offer a wider lens or the three cameras. Preserve bearings, positions and ship scale. Test wraparound near north, discrete lens stops, exact fit and a case limited by height. Verify that the next longer supported setting would clip a ship unless the lens is already at maximum.

## Phase 4 — Render a convincing maritime scene

Prioritize what a real long-lens observer sees. Use the same full-scale 3D scene in all cameras. Frame the first view around recognizable ships, water and sky, with controls easy to reach and no labels covering the waterline.

- **Vessels.** Include a container ship, oil tanker, cruise ship, naval destroyer and sailboat. Use real named examples or documented classes with sources from operators, builders, navies or registries. Model distinctive bows, sterns, decks, bridges, cargo, masts and rigging, especially the stern view seen on departure. Use licensed meshes or original geometry with physically based materials. Preserve the silhouettes at long range.
- **Dimensions.** Expose length, beam, loaded draft, freeboard, superstructure height and masthead height above water. Define the datum for every value. Keep loading, waterline and air draft consistent. Distinguish published measurements from estimated details. Allow custom dimensions and reset to the sourced vessel. Changes must affect the geometry used for visibility.
- **Ocean and light.** Render wind-driven swells and fine ripples at different scales, Fresnel reflections, a coherent sky and sun direction, shadows, glint, foam, wakes, atmospheric scattering and distance haze. Match the sun, wind and wave motion across views. Filter subpixel detail to avoid glitter and flicker at telephoto settings. Maintain depth precision over tens of kilometres.
- **Scientific controls.** Provide a calm, clear reference view and let readers toggle illustrative effects. Separate mean-sea obstruction from transient wave cover, atmospheric image distortion, contrast loss and resolution. If wave crests physically block rays, report that separately and use the same wave field for rendering and intersection. Keep cosmetic water and haze out of the physical solution.
- **Inspect the result.** Show each ship’s range, bearing, speed, visible landmarks and apparent angular elevations. Identify which rays reach the hull, bridge or mast, and what blocks the rest. Show visible intervals or image branches when one hidden-height value would mislead. Include a compact ray cross-section tied to the current frame. Label any diagram exaggeration and offer true scale.
- **Performance.** Share the rendering context and reusable calculations where practical. Scale reflection quality, shadows and cosmetic detail first on slower devices. Keep timestamps, numerical accuracy and silhouette placement stable. Measure frame times for one and three views and state the device, resolution and quality. Handle unsupported graphics and lost contexts clearly.

## Phase 5 — Compare recordings and reconstruct Hope Cove

### Make alignment auditable

Load local images and videos through a file picker or drag and drop. Keep all media on the device. Show a clear recovery path for missing files, unsupported codecs or missing metadata. Let the simulator run without the clip. Preserve original files, timestamps, authorship and license notices. Document any derived frames, crops, corrections and commands needed to recreate them.

Support frame scrubbing, stepping, a calibrated overlay with opacity control, a draggable split and side-by-side views. Give the reader horizontal and vertical pixel offsets, roll, camera aim, field of view and angular calibration against known landmarks or independently known dimensions and range. Preserve the media aspect ratio. Show original and aligned views, plus reset and lock controls.

Use decoded presentation timestamps where available. Display media time and simulation time separately, with any synchronization offset or time mapping visible. Flag approximate timing. Handle cuts, changing zoom and stabilization by segment. Apply the same alignment to all four predictions. Save the scenario, labeled parameters, source references, frame times and transform in a reusable local configuration. Let the reader relink the original media. Keep saved values consistent with the on-screen readings.

### Conduct a real investigation

Start with `Large vessel over the horizon viewed from Hope Cove 20220704.mp4` and `Large_vessel_over_the_horizon_notes.txt` in `ship-horizon-experiments/observations/`. Inspect the clip itself, including useful frames before and after zooms and cuts. If the files are absent in another checkout, retain the importer and document exactly what could be verified.

| Starting evidence | Investigation |
| --- | --- |
| The notes give 50.244956° N, 3.859356° W. | Verify the viewpoint, terrain height, camera height above ground, local water level and their uncertainties. |
| The filename suggests 4 July 2022. | Check original capture evidence, edits, time zone, daylight saving and conflicting metadata. Keep file creation dates and elapsed clip time separate from capture time. |
| A commenter suggested HNoMS Maud. | Check visible features, published dimensions, contemporaneous records and possible alternatives. Seek independent historical positions, course, speed, bearing and range for the relevant time. |
| The camera is reported as a Canon PowerShot SX60 HS. | Its optical range is 3.8–247 mm, or 21–1,365 mm equivalent. [Canon’s movie guide](https://ph.canon/en/support/8202184600) describes stabilization crop and zoom changes. Establish the effective field of view for each shot. Maximum zoom alone cannot establish the recorded setting. |
| The notes mention the Old Signal House at Penlee Point at clip time 15:12. | Check the landmark independently. Use it for calibration only where the geometry, framing and zoom support that transfer. Use it only as a coastal reference. |

Follow these research leads and look for stronger primary records where needed.

- **Track and dimensions.** Seek accessible historical AIS positions, port records, naval or operator records and dated independent imagery. Check source coverage and identity. [Defra’s anonymised track lines](https://environment.data.gov.uk/dataset/ffb7d2d8-2e13-487c-a17f-7abc0f116d50) cannot establish this vessel’s identity or position in 2022. Missing reports leave gaps.
- **Height and tide.** Check [Environment Agency terrain surveys](https://www.data.gov.uk/dataset/01b3ee39-da3f-47b6-83da-dc98e73a461f/lidar-composite-digital-terrain-model-dtm-1m) and [BODC Devonport tide records](https://www.bodc.ac.uk/data/documents/nodb/277301/). Put ground height and sea level on one vertical datum. Add the lens height above ground and subtract the water level. Quantify the limits of using a nearby tide station.
- **Marine atmosphere.** Check [Met Office MIDAS observations](https://catalogue.ceda.ac.uk/uuid/99173f6a802147aeba430d96d2bb3099/) and [Copernicus sea-surface temperatures](https://data.marine.copernicus.eu/product/SST_ATL_SST_L4_REP_OBSERVATIONS_010_026/description). Record the time, location and resolution of each source. Vary plausible near-water gradients where station data cannot resolve them.

For every preset value, label it **observed**, **independent reference**, **derived**, **fitted**, **assumed** or **unknown**. Give its units, source, method and uncertainty where supportable. Record failed lookups and access restrictions. Use the evidence available to constrain a range of scenarios. Leave unresolved fields editable. Never invent a track, exact camera setting or weather profile.

Calibrate with independent evidence where possible. Reserve features or frames for testing. For instance, use independently documented angular references to establish framing, then predict the position of the visible lower hull and masthead. Compare predicted and observed positions in pixels or angles with uncertainties for each model. Keep the observed horizon independent of the computed horizon. Explain which inputs are confounded, such as distance and zoom. If the footage cannot discriminate between explanations, show why.

Deliver a quick-load **Hope Cove** preset, a documented reconstruction report and a reproducible comparison with the local clip to the extent evidence allows. Keep calibration and assumptions visible even when the fit looks convincing. Bundle only data and assets cleared for redistribution. Leave the original video outside the build.

## Phase 6 — Verify, document and deliver

Run the checks below on the generated file and record results. Fix defects and repeat the affected checks.

- **Numerical tests.** Automate the independent geometry, refractivity and ray checks above. Test all four model combinations, symmetry across bearings, time multipliers, invalid inputs and optical fitting. Compare rendered feature positions with numerical predictions in actual frame pixels.
- **Browser tests.** Open the standalone file offline in a clean browser with network access blocked. Repeat the 20 km experiment. Check camera synchronization, model switching, changing observer height, extreme zoom, seeking, restart and restoring a saved run. Confirm that a settings change cannot silently alter the experimental inputs.
- **Observation tests.** Check a still, a video with known frame times, alignment lock, split and overlay, missing media and a bad file. Repeat the documented Hope Cove comparison when available. Keep automated tests runnable with a small redistributable fixture.
- **Visual and accessibility review.** Inspect screenshots and motion at near, grazing and distant ranges, in calm water, haze and inversion conditions. Check desktop and narrow screens, mouse, touch, keyboard, visible focus, readable contrast, reduced motion and clear text alternatives for essential readings. Make the controls usable while paused.
- **Reproducible build.** Provide editable sources, a lockfile where applicable, local assets and licenses, tests, build scripts and the regenerated HTML. Document exact setup, build and verification commands in the tool README. Include equations, units, limitations, performance measurements, the worked experiment, source records and instructions for adding vessels, cameras and sightings.
- **Repository integration.** Update the root README catalog and the tool command reference in `AGENTS.md` when the tool exists. Rebuild and retest affected consumers if any shared asset changes. Keep existing demos and recordings intact.

Finish with links to the runnable artifact, source, README and reconstruction report. State what passed, what remains uncertain or untested, and any tradeoffs affecting accuracy or usability. Distinguish a working simulator from the strength of evidence for the historical sighting.
