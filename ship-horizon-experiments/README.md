# Ship Horizon Lab

[Open the standalone experiment](Ship_Horizon_Lab.html) · [Editable sources](src/) · [Hope Cove investigation](HOPE_COVE.md)

Download the HTML and open it directly in a WebGL 2 browser. Use hardware acceleration if available. No server, installation, login or connection is needed to run it. The optional links, development install and research downloads need a connection. Recordings stay on the device and outside the roughly 704 kB HTML. For the local Hope Cove MP4 use a browser with H.264 support.

## First experiment

1. The paused opening view shows a container ship, a cruise ship and a tanker. Each starts 1,000 m away, at bearings 085°, 090° and 095°. Under **Voyage**, choose **Three identical ships** to copy the selected vessel, initially the cruise ship. Leave speed at 10 m/s, eye height at 2 m and the reference air unchanged.
2. Start playback or choose **Go to 20 km**. Each view should read **T+00:31:40.000**. Pause, click **Level** and **Max lens**, then **Aim at horizon** on the straight sphere. The one-shot adjustment sets pitch to −0.0454°. Try **Crop zoom → 4×** to enlarge the hull at the horizon, then return to **1×** for a wider comparison. Choose **Scene → Clear reference** to remove haze and cosmetic water.
3. Under **Visibility**, switch the surface and light independently. The comparison table updates together when paused. Check all four combinations again at 20 m without re-aiming. The center column test is independent of bearing, camera and vessel. A landmark at the near stern can clear the sea before a farther bow at the same height.
4. Replace one vessel with the sailboat. At 2 m on the straight sphere its 1.35 m aft deck and 2.1 m cabin are hidden. The 21.31 m mast still has a ray, though the slender rigging can fall below pixel resolution. Raising the lens to 20 m exposes the cabin. Zoom alone cannot restore a blocked ray.
5. Use **Group view** for the fourth, wider camera. **Fit all three** recenters it and chooses the longest supported setting for the common enclosing frame. All cameras hold their aim, including after height or model changes. At extreme zoom use Level or adjust pitch to find a ship outside the view.

| Mean-sea model | Hidden at 20 km, eye 2 m | Hidden at 20 km, eye 20 m |
| --- | ---: | ---: |
| Sphere, straight | 17.545 m | 1.279 m |
| Sphere, refracted with reference air | 12.779 m | 0.292 m |
| Plane, straight | 0 m | 0 m |
| Plane, refracted with reference air | 0 m | 0 m |

These are thin vertical targets at midships. The **Open sea** probe reports the fate of a launch direction without the ships. The diagram uses the same profile and launch solutions, with a small-angle quadratic sea for drawing. **True scale** uses equal metres per pixel. The diagram exaggeration, wind, optical settings and display resolution do not change these predictions.

## Controls and interpretation

- Drag a view or focus it and use arrow keys. Shift gives smaller keyboard steps. Space toggles play when the page or a view has focus. Step buttons advance one simulation second, the slider seeks and pauses, and **↺** returns to zero. **Reset run** restores defaults and releases the local recording. The lab starts paused and does not require animation. Narrow displays stack the views.
- The clock uses elapsed seconds, independent of frame count. Speed multipliers affect only elapsed time. The run ends after two simulated hours or at 60 km. The repeatable sea and cloud phases use that same clock. Each frame is stamped from one sample. The table compares the other models on pause to spare work during playback.
- **Voyage** edits bearing, separation, dimensions and loading. Surface range is measured to midships on the mean waterline. The center travels on its initial great circle or straight planar ray, with the bow along the outward tangent. All three ranges equal `d₀ + vt`. The plan is oriented with the central bearing up. A separating-axis test checks full length-by-beam envelopes, with a small 0.01% allowance for local geometry. Starting too close blocks playback. The conservative minimum can exceed what tapered bows strictly require.
- **Single ship** takes the current departure range on entry and provides manual range and heading. Bow offset is clockwise from the outward track. −90° puts the bow left. **Recordings** also uses a static manual pose. Both use the center vessel and have separate cameras. Shared model, air, vessel and scene edits persist when switching views. The group has its own lens. The three departure lenses can be linked while their aim remains individually adjustable.
- **Visibility** reports heights above mean sea and signed launch elevations for the selected vessel. Clear means a ray passes the sea test. The first actual triangle can be part of the ship in front of the named station. **No direct ray** means no sampled path reaches that station. Multiple rows and arrows describe separate upright and inverted images. Center intervals describe the vertical from water to mast, including empty space. A single obscured height is suppressed when there are multiple branches.
- The transverse 1 m readout uses `f_pixels / d` near field center. The two-pixel flag is a sampling guide. Real diffraction, sensor processing and motion blur are unmodeled. Haze scales illustrative contrast by `exp(−0.000046 × strength × d)`. It is an adjustable display assumption, independent of atmospheric bending. Water is a smooth opaque datum. The animated slopes, wakes and foam never obscure a measured ray.

### Inspect the water

In **Single ship**, set the bearing to 270° in Voyage and use **Aim at horizon**. The old texture crossed its angular wrap here. Check that ripples continue across the middle. Change wind and sun azimuth in Scene, then step forward and back. Returning to the same time reproduces the waves. Compare the readings with **Clear reference**.

The water shader evaluates traveling swells in world coordinates and blends smaller ripples over a continuous circular mapping of the viewing direction. Integer lattice corners are shared across cells. Each frequency fades as the pixel footprint grows. Wind changes slopes and foam, with sky reflection, sun glint and illustrative haze over the distant sea. These are shading effects on a smooth datum. The texture's approximate distance and slopes never enter the ray solver or the ship depth test.

## Compare a recording

Use the picker or drag a local image/video onto the page. Native media decoding preserves the displayed aspect. Unsupported media leave the experiment usable. Try PNG/JPEG, VP8 WebM or an H.264-capable browser. **Forget source** releases the previous file and its shot registrations. **Hope Cove** loads a hypothesis and frame time, then asks for the original. See [the reconstruction](HOPE_COVE.md) for provenance, uncertain inputs, real pixel picks and failed lookups.

Use **Original** to read the source. In **Alignment**, enter offsets in source pixels, positive right and down, and roll, pitch and pan in degrees. Positive roll makes a level line slope down to the right. For a centered known transverse width W at known distance D spanning p pixels, **Calibrate crop** uses `f_pixels = p D / W`. Equivalently the known angle is `2 atan(W/(2D))`. Supply an independent reference in the same shot. The current optical focal length is held fixed. Select a different lens if the needed crop falls outside 1–64×. Pixel offsets translate the rendered frame, so large offsets can reveal unregistered margins.

Enter measured mast and sea-edge rows separately from predictions. The sea-edge comparison uses the predicted tangent at the ship bearing. Use −1 for an unknown pick. The allowance belongs to reading the image alone. **Lock alignment** freezes the transform, camera and picks while model and physical inputs remain editable. Overlay, draggable split, original, prediction and side-by-side preserve the transform. Use **Save shot** for separate registrations across cuts, changing zoom and stabilization. Recall them manually, without transferring a scale across unrelated shots.

The video clock and simulation clock are independent, with no implied offset. Browser presentation timestamps are used where available. Playback-clock fallbacks, newly requested seeks and nominal-fps stepping are approximate until a frame is confirmed. Supply fps from the source for stepping. Variable-rate files can skip or repeat frames. **Save** writes a JSON snapshot with inputs, model results, source notes, media reference, times, picks and shots. **Open** validates the configuration and recomputes the experiment. Relink by matching name and size. Original media are never copied to JSON or uploaded.

## Physical calculation

Internal distances are metres, times seconds, angles radians, pressures Pa, temperatures °C converted to kelvin for thermodynamics, humidity percent and lapse K/km. Optics use matching millimetres. One knot is [1852 m per hour](https://nauticalcharts.noaa.gov/publications/docs/distances.pdf#page=57). Azimuth increases clockwise from true north. Elevation is positive above local horizontal. The reference radius **6,371,000 m** follows Horizon Dip by rounding [JPL's 6371.0084 km mean](https://ssd.jpl.nasa.gov/planets/phys_par.html) to a kilometre. The comparison plane is local and has parallel verticals. A map projection supplies neither a vertical nor a light law.

For a sphere, target height h and arc d, the straight launch angle is

```text
atan2(h − H − 2(R+h) sin²(d/(2R)), (R+h) sin(d/R)).
```

On the plane use `atan2(h−H,d)`. There is no finite smooth-plane horizon for straight light. An independent right triangle gives `δ = acos(R/(R+H))`, horizon arc `Rδ`, and hidden height `R(sec(max(0,d/R−δ))−1)`. The implementation evaluates the height of the tangent ray at the requested arc instead. At H = 2 m the straight tangent is 5.048 km away.

### Air and propagation

[air.js](src/air.js) uses the visible **phase** index from [Ciddor 1996](https://doi.org/10.1364/AO.35.001566), checked against [NIST Table 1](https://emtoolbox.nist.gov/Wavelength/Documentation.asp). At 633 nm and 450 ppm CO₂ it combines dry-air and water-vapor refractivities weighted by their component densities relative to the standard states. The implementation uses the exponential saturation pressure over liquid water and enhancement factor in Ciddor, including moist-air compressibility. The validity envelope quoted by NIST is about 300–1690 nm, −40 to 100 °C, 80–120 kPa and 0–100% RH. Subzero modeled levels use a liquid-water extrapolation, without ice or droplets. Excess humidity, nonphysical partial pressure and out-of-range thermodynamic states are rejected.

The default has sea and 2 m air at 15 °C, sea pressure 1013.25 hPa, RH 70%, lapse 6.5 K/km and a zero-amplitude layer starting at 6 m. These are assumptions. For base b, thickness w, change ΔT and lapse L, define

```text
u = clamp((h−b)/w, 0, 1)
B(h) = ΔT u³(10−15u+6u²) − Lh/1000
T(h) = Tsea + B(h) + (Tref−Tsea−B(href)) (1−exp(−h/2))/(1−exp(−href/2))
RH(h) = RH₀ exp(−h/2000)
e(h) = RH(h) × enhancement × saturationPressure / 100
dP/dh = −ρ(T,P,e) g
```

This assumes water anchors air at zero and influences it over 2 m. Two temperatures cannot specify an entire atmosphere. Hydrostatic midpoint integration uses [standard gravity 9.80665 m/s²](https://www.bipm.org/en/committees/cg/cgpm/3-1901/resolution-2) on a 0.05 m grid to 1 km, with cubic Hermite interpolation of log n. The adjustable layer is at least 2 m thick. Height-only models omit lateral fronts, turbulence, wavelength dispersion across the image and time-dependent weather.

[rays.js](src/rays.js) integrates backwards in each vertical section. For datum arc x, curvature c = 1/R or 0 and elevation α relative to the moving local horizontal, the ray equation reduces to

```text
dh/dx = (1+ch) tan α
dα/dx = c + (1+ch) d(log n)/dh
n(h)(1+ch) cos α = constant.
```

This follows from the gradient form of [van der Werf, equations 7–12](https://siebrenvanderwerf.nl/docs/2003_Refraction_AO.pdf) and rotation of the local vertical. No assumed bending fraction or effective radius enters. RK4 steps at most 160 m, reducing the vertical increment near water and the layer. A cubic within-step height and turn check bracket the first water contact. At a unique tangent the conserved quantity fixes launch angle and a substituted integral from the surface gives range. An intervening minimum or upper barrier disables automatic horizon aim. The open-sea probe stops at water, profile exit, vertical/numerical limit or 200 km. Two turns within the same smooth static profile indicate trapping. Background shading in a duct is illustrative. No cut distance is labeled a horizon.

The adaptive launch fan stores height, direction and first sea hit at the shared range. It refines changes of validity, turns, hit distance and midpoint error, retaining the order in launch angle, including folded branches. The plot, readouts, camera and export use the same atmosphere and fan. The GPU interpolates in angle and traverses a bounding volume hierarchy in ship-local coordinates. Rays are straight within the small ship neighborhood after propagation to midships. The analytic models intersect a straight tangent-frame mesh. Landmark stations include longitudinal range and cross-track offsets, with a second-order local height correction for refracted rays. No triangle behind first water contact is shown. A short mathematical extension past water only locates the near-side intersection.

**Limits.** A finite fan can miss exceptionally narrow caustics. The lab flags numerical limits, including exhausting the sample budget. A tangent segment across a 200 m half-hull neglects roughly `|d log n/dh| × 200² / 2` metres of bending, about 0.6 mm at 3×10⁻⁸/m but up to 0.1 m at 5×10⁻⁶/m. Radial variation of sea height under a rigid tangent-frame hull is about 3 mm over 200 m. Close, steep or strongly ducted cases need extra care. Subpixel rigging may disappear. The displayed millimetres support replication and are not a claim of real-world millimetre precision.

### Refraction controls

Open **Air profile**. The preset selector keeps the surface, eye height, camera aim and voyage fixed. **No refraction** selects straight rays and retains the current atmosphere for the other two comparisons. The four named air presets enable refracted light. Drag any of the nine sliders or type a number to trace **Custom refraction** immediately. The slider follows the field and vice versa. Invalid values leave the last valid simulation in place. Surface pressure appears in hPa and is saved in Pa. Use **Save** with the desired profile active to keep its inputs.

For a horizontal launch at height h, the ray equation above gives `dα/dx = (1 − k)/R` on the sphere, where `k = −(R+h) d(log n)/dh`. This dimensionless ratio measures local bending relative to the curvature of a circle at that height. See [Young on critical refraction](https://aty.sdsu.edu/explain/atmos_refr/dip.html). The lab reports k at **2 m** even when the lens moves. It derives k from the profile and traces each ray through the varying index. For the plane the same air applies, with c = 0 in the ray equation.

Use the sphere at 20 km with the eye at 2 m. These synthetic profiles vary only the 2 m temperature from the lab reference. Standard denotes that reference. Sub and Super mean weaker and stronger downward bending there.

| Preset | 2 m air (°C) | k at 2 m | Hidden at center |
| --- | ---: | ---: | ---: |
| No refraction | Ignored | 0 | 17.545 m |
| Standard atmospheric refraction | 15 | 0.1895 | 12.779 m |
| Sub-refraction | 14.95 | 0.0979 | 16.173 m |
| Super-refraction | 15.1 | 0.3726 | 3.867 m |
| Critical refraction | 15.44346672 | 1.0000 | 0.000 m |

To reproduce Critical, vary `temp` between 15 and 15.5 °C in [the reference atmosphere](src/air.js) and bisect until `−(6371000 + 2) × atmosphere({...baseAir, temp}).g(2)` is within 10⁻⁷ of 1. A level ray locally follows the sphere. Small changes in launch or height can produce large deviations at long range. The lab disables horizon aim without a unique tangent. For this profile a coarse angular bracket previously gave a 0.011 m lower bound at 20 km despite a path to the datum. The fan now further subdivides water-contact transitions, yielding 0.000 m. The four reference comparisons above are unchanged.

### Refractive examples

Use Sphere, Refracted, H = 2 m, d = 20 km, Level and Max lens at 1× crop. A broadside cruise ship in Single ship shows more structure. The **Air examples** buttons in Air profile change only the air and preserve the straight/refracted switch. All unlisted inputs are the reference defaults.

| Preset | Changed input | What to check |
| --- | --- | --- |
| Reference | None | Center obstruction about 12.779 m |
| Looming | +0.65 K over 4–19 m | A 40 m point rises from 0.0343° to 0.0490°. The apparent separation of 40 and 55 m contracts from 0.0428° to 0.0413° |
| Inferior mirage | Sea 17 °C | A 55 m point has an inverted lower image near −0.0798° and an upright one near +0.0192° |
| Superior mirage | +3 K over 10–22 m | A 15 m point has three paths near −0.0332°, +0.0197° inverted and +0.0431° upright |

The regional trial is treated separately in [Hope Cove](HOPE_COVE.md). The pictures are generated by the paths through the same mesh. Changing air does not translate or duplicate the model.

## Cameras and scale

**Max lens** selects the longest optical focal length of the current camera. **Crop zoom** offers 1×, 2×, 4×, 8×, 16×, 32× and 64×. Enter intermediate values under **Cameras → Extra crop**. Both controls set the same centered crop, formerly limited to 8×. Choose 1× to remove it. Zoom preserves aim, so center a visible detail before increasing the crop. At extreme settings only part of the ship may be in frame.

The renderer casts rays at the new field of view at full drawing-buffer resolution. Camera rotations are calculated in double precision before upload, with a separate bearing relative to each ship. For fixed optics, doubling crop doubles a projected offset from center. The nominal resampled pixel count cannot recover missing sensor detail or reveal an occluded feature. In Recordings this control changes the prediction's registration, leaves the source alone and respects **Lock alignment**. Saved runs with crops above 8× require the updated HTML.

The field on each axis is `2 atan(active dimension/(2f))`. Compact presets infer the uncropped 4:3 diagonal from the telephoto equivalent and a 36 × 24 mm reference. Published wide-angle equivalents are rounded. The square departure crop takes the central 1:1 area and can be disabled. Otherwise departure views share the middle camera's aspect. Group and single use the chosen sensor aspect. Recordings take the largest centered rectangle matching the media. Additional crop divides both active dimensions exactly once. Nominal resolution assumes resampling after extra crop. The displayed equivalent describes the original lens before crop. CSS sizing and graphics quality affect the rendered pixels only.

| Reference | Optical range, actual mm | Sensor convention and stops |
| --- | --- | --- |
| [Canon PowerShot SX60 HS](https://id.canon/en/support/6200220500) | 3.8–247 | 21–1365 mm equivalent, 4608 × 3456, continuous simulation |
| [Nikon COOLPIX P1000](https://www.nikonusa.com/p/coolpix-p1000/26522/overview) | 4.3–539 | 24–3000 mm equivalent, 4608 × 3456, continuous simulation |
| [Sony α7 III](https://www.sony.com/electronics/support/e-mount-body-ilce-7-series/ilce-7m3/specifications) with [FE 200–600 G](https://www.sony.com/electronics/support/lenses-e-mount-lenses/sel200600g/specifications) | 200–600 | 35.6 × 23.8 mm, nominal 6000 × 4000. Lab samples every 50 mm, a deliberate discrete-stop exercise |
| Custom | 4–1200 | Editable dimensions and width in pixels, continuous |

Fit uses a common bounding envelope over all four models including hull corners, geometric waterline, top, and visible branch extrema. It recenters pan and pitch and zeros roll. After perspective division let mx, my be the maximum absolute slopes. The 5% margin per side gives `f ≤ 0.9 min(w/(2mx),h/(2my))`. Choose that limit or the greatest supported stop below it, subject to lens bounds. This maximizes focal length for the conservative envelope. A tapered silhouette alone might fit at a longer setting. If the widest lens fails, the message reports required fields. The camera, bearings, range and scale are left intact.

## Vessel data

Original procedural meshes, approximate layout and painted surfaces. Length and beam are full nominal dimensions. Draft is positive below the loaded waterline. Freeboard is main deck above that line. Bridge/cabin roof and masthead are heights above water, not additions to freeboard. Changing draft shifts the three exposed heights by the opposite amount. The hull is regenerated, without a hydrostatic loading or stability calculation. All dimensions are metres. **E** indicates estimates, **D** derived quantities. Other entries are published reference values, not measured loads on the day.

| Source / example | Length | Beam | Draft | Freeboard | Bridge | Mast |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Hapag-Lloyd Berlin Express](https://www.hapag-lloyd.com/content/dam/website/downloads/pdf/23291_Broschuere%2BPressekit_HamburgExpress_Class_e_final.pdf#page=5) | 399 | 61 | 16.3 | 16.9 D | 49 E | 59.7 D |
| [MSC Virtuosa](https://www.msccruises.com/int/our-cruises/ships/msc-virtuosa) | 331 | 43 | 8.7 E | 14 E | 55 E | 67 E |
| [Aegean oil tanker capacity plan](https://www.aegean-shipping.com/wp-content/uploads/2020/11/CAPACITY_PLAN_O_20190926-Model-1-3.pdf#page=1) | 249.9 | 44 | 15 | 6.5 D | 33 E | 44 E |
| [US Navy DDG 51 Flight I](https://www.navy.mil/Resources/Fact-Files/Display-FactFiles/Article/2169871/destroyers-ddg-51/) | 153.92 | 18 | 9.3 E | 6 E | 20 E | 38 E |
| [Beneteau Oceanis 46.1](https://www.beneteau.com/en-us/oceanis-2015-2022/oceanis-461) | 14.6 | 4.5 | 1.75 | 1.35 E | 2.1 E | 21.31 |
| [HNoMS Maud hypothesis](https://www.forsvaret.no/aktuelt-og-presse/presse/pressemeldinger/pressemelding-viktig-milepael-for-knm-maud) | 183 | 25.9 | 8.9 | 10 E | 28 E | 42 E |

Berlin uses 33.2 m keel-to-deck and assumes the cited 76 m maximum is measured from keel. The tanker uses 21.5 m molded depth and scantling draft. The sailboat uses minimum draft and published bridge clearance. All rigging, antenna stations, cargo stacks and materials are illustrations. **Reset vessel** restores the table entry.

## Build, verify and extend

Use Node.js 22.12+ and npm. From this folder run

```sh
npm ci
npm run check
```

The lockfile pins Three.js, three-mesh-bvh and esbuild. Three.js provides one WebGL 2 context, shader bindings and geometry utilities. The BVH library supplies accelerated nearest-triangle queries, avoiding a custom ray/triangle engine. Both use MIT licenses. esbuild bundles scripts, shaders and a local copy of Inter under the SIL OFL. Licenses are inside the HTML under **?**. The tradeoffs are a dependency install for authors, shader compatibility testing on upgrades and greater graphics cost than an ordinary perspective mesh. No external data is fetched by the runtime. **Scene → Economy** lowers supersampling and water detail. Graphics errors are reported, and numerical panels can still work without WebGL. Try saving and reopening after a context loss.

For the optional browser checks install Python Playwright and Chromium once. The final command additionally requires installed Chrome and the actual MP4, not a Git LFS pointer.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
python tests/browser.py --chrome --hope
```

The generated color-pattern fixtures contain no user material. To regenerate them with FFmpeg use

```sh
ffmpeg -f lavfi -i testsrc2=size=320x180:rate=10:duration=2 -c:v libvpx -b:v 75k -an tests/fixtures/clock.webm
ffmpeg -i tests/fixtures/clock.webm -frames:v 1 tests/fixtures/frame.png
```

- Edit [scenario.js](src/scenario.js) for tracks, clock and vessel presets. Append the six dimensions and fractional longitudinal mast station, add geometry and materials in [vessels.js](src/vessels.js), update the lettering atlas in [render.js](src/render.js) and [ship.glsl](src/ship.glsl), and test the bounds.
- Add a profile in [cameras.js](src/cameras.js) with actual focal limits, resolution and either physical width/height or a full-diagonal equivalent at maximum zoom. Add stop and aspect tests. Preserve existing indices to keep saved runs usable.
- For another sighting, choose a local file, enter the source and calibration details, register each shot and save JSON. For a built-in preset follow [media.js](src/media.js), document all inputs and rights, and add a relink test. Keep originals outside the build.
- [app.js](src/app.js), [index.html](src/index.html) and [style.css](src/style.css) drive the controls. [ocean.glsl](src/ocean.glsl) handles illustrative sky, glint, filtering, waves and wakes. [scripts/build.js](scripts/build.js) regenerates the single HTML. The research scripts are optional and have separate scratch-directory instructions.

## Verification record

Twelve Node tests cover the independent tangent triangle, plane and flat limits, just-visible and hidden points, NIST dry and saturated values, exponential positive and negative synthetic gradients, constant index, the local critical level, 64× crop projection, conservation, parity, a high close viewpoint, the clock, bearings, fit, invalid inputs, mesh bounds and packaging. NIST at 20 °C gives 1.000271800 dry at 101.325 kPa and 1.000267394 saturated at 100 kPa. The comparison accepts half the last published decimal.

The [independent Cartesian test](tests/physics.test.js) marches in 1 m steps using the numerical derivative of a separately sampled 0.025 m atmosphere. It shares the Ciddor law but uses different coordinates, integration and target crossing. Nine tested rays at 20 km, including folds, gave target residuals below 1.2 mm. Refining the launch table and step cap to 40 m changed their angles by less than 0.4 µrad, about 0.16 native pixel at 3000 mm equivalent and 4608 px width. The sampled invariant tolerance is 10⁻¹¹, allowing integration and interpolation error in a quantity near unity. These are checks of the stated examples, not guaranteed worst-case bounds.

Browser results and performance are recorded below. Automated screenshots or saved runs under `.test-output/` can contain local media and are intentionally ignored.

### Offline browser results

Both Playwright runs passed from `file://`, offline, with HTTP(S) requests treated as failures. The Windows machine reported an Intel Core Ultra 9 275HX. The 1360 × 920 desktop test used Balanced quality, two warm-up seeks and the mean of five additional seeks, each including an animation frame and synchronous pixel readback. These are short measurements of complete redraws, not guaranteed playback rates. The three-camera test changes range and updates all four predictions. The single camera holds range and changes the sea clock.

| Scene | Drawing buffer | Chrome 159.0.8154.113, Intel Graphics D3D11 | Chromium 159.0.8154.6, SwiftShader |
| --- | --- | ---: | ---: |
| Three identical ships near 20 km, daylight | 1878 × 626 | 18.3 ms | 101.0 ms |
| Single broadside cruise ship at 1 km, daylight | 1121 × 840 | 11.6 ms | 270.2 ms |
| Single ship at 20 km, clear reference | 1121 × 840 | 3.8 ms | 80.2 ms |

At 20 km in the clear broadside view, the 247 mm Canon projection predicted mast rows 345.72, 334.08, 276.33 and 264.75 in model-table order. The uppermost detected mast pixels were 346, 334, 276 and 265 on both renderers. The test permits 2.5 pixels for discrete coverage and the finite scanner on top of the mast.

With the 3000 mm equivalent Nikon and 64× crop, the 3 m scanner's near edge is separately resolved. Projecting that edge in the straight sphere case gives row 309.13. Both renderers show row 309, within one pixel for discrete sampling. This check covers a resolved landmark. Strong refraction, small geometry errors and numerical sampling limits can become visible under extreme magnification.

The offline checks also compare exported predictions before and after zoom, exercise all six refraction choices, restore a custom profile and check water continuity across 270°. They verify that advancing the clock changes the water and stepping back restores the same pixel differences.

The tests exercise timestamp synchronization, replay, reverse seeks, height changes, extreme zoom, group fitting, overlap prevention, config restore, a still and known-rate video, alignment lock, split, opacity, missing and corrupt files, touch emulation at 390 × 844, keyboard focus and reduced motion. Chrome also presented the local movie at PTS 1002.001 s. I inspected near, distant, grazing, clear, daylight and inversion images and a sequence at 300×. Separate Chrome checks forced WebGL loss and restoration and disabled WebGL at startup. The warning appeared and the 20 km numerical readings remained available. Physical phones, screen-reader software, other browser engines and other codecs remain unverified.
