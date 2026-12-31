# Lake laser simulator — product requirements

**Does seeing a laser beyond the geometric horizon prove that Earth is flat?**

The simulator's purpose is to help readers test a proposed counterexample
to Earth's curvature. The argument is that curved water would block a
long-distance laser, yet observers saw the light. The proposed conclusion
is that the water has no curvature and therefore Earth is flat.

Show exactly where that argument needs evidence. Grant the reported sighting
and, for the strongest version of the test, assume the camera received light
directly from the intended source. **Does that establish a straight path?**
Let readers test that inference in the offline app by changing one assumption
at a time. Keep the sighting fixed and make each result reproducible.

One well-established counterexample can refute a universal prediction. Ask
readers to distinguish “no straight ray clears the water” from “no light
from this source could reach the camera under the conditions of this run.”
The second claim requires independent limits on possible paths. Show which
limits the experiment actually established.

Distinguish the broader flat-Earth argument from each team's stated claim.
The [FECORE report](docs/source/FECORE-experiment-description-Final-version.pdf#page=105)
concludes that the two lakes lack detectable convexity and challenges WGS84
(pp. 105–108). FECORE did calculate refraction. Test whether its correction
justifies ruling out a path over curved water. Show the source's wording and
scope for each run. The lab's smooth sphere is a simplified comparison.
A local observation alone cannot establish the global shape of Earth.

## The first minute

1. **Open M6, IJsselmeer.** Ask “How could the camera see the laser if the
   water was in the way?” Show the reported sighting (FECORE p. 85), the
   route map, the 2.92 m source, the 1.50 m camera and the 40.143 km range.
2. **Could a straight ray connect them?** Show matched sphere and plane
   cross-sections. On the sphere, the straight line between instruments lies
   29.407 m below water at midpoint. On the plane it clears the water.
   Mark the first obstruction. Draw any continuation through water as a
   dashed construction line.
3. **Must a direct ray be straight?** Keep the sphere and both stations.
   Choose **Try a bent path**. Show the straight construction alongside a
   hypothetical ray that clears the water and reaches the same camera. Mark
   its closest approach. Show how the required aim changes. The published
   record lacks a complete air profile and a calibrated launch elevation.
4. **What would the sighting rule out?** At these heights a direct sighting
   conflicts with a smooth sphere **and straight light together**. The
   sighting alone cannot isolate surface curvature. The example shows how
   another path is geometrically possible. It cannot tell us which path
   occurred that night.
   Offer **Check the method** and **Reset run** without opening advanced controls.

## Check the method

For each run, put the team's claim beside the observation it relies on.
Let readers select a step in the argument to highlight the relevant ray,
measurement or missing input. Show the source page or timestamp, the
assumption being tested, the numerical effect and what evidence would settle
the question. Use these examples where the records support them.

| Inference to test | What the reader can do | Where the inference breaks down |
| --- | --- | --- |
| Seeing the source establishes a straight ray. | Compare straight and bent paths with the same endpoints. Inspect the minimum clearance and required aim. | A direct ray can bend continuously in air. Source identification gives no measurement of its intervening path. |
| Finding the light establishes level aim. | Choose **Test a fixed aim**, then **Launch level** with refraction off. In M6 the ray crosses the far station at 129.388 m above water on the sphere and 2.920 m on the plane. Both miss the camera. | FECORE describes fine-tuning by phone (pp. 13–15). Acquiring the target does not measure launch elevation. Check for independent alignment and pointing logs. |
| The reported refraction correction bounds all possible bending. | Compare M6's reported 0.064 mm maximum (p. 92) with the locations and heights of the weather readings. Vary the vertical profile while keeping the available readings fixed. | FECORE used endpoint data (pp. 23, 48). A single interface calculation cannot bound accumulated bending through an unmeasured vertical gradient along the route. |
| The camera height measures the beam center. | Compare a single ray with a beam of explicitly assumed width. Mark the camera aperture and beam axis separately. | A camera can receive off-axis light. A calibrated spot profile would locate the center. Beam spread alone cannot send a straight ray through water. |
| Seeing light in both directions rules out bending. | Reverse a clear path through the same stationary air, then inspect UT-N and UT-S separately. | Light can retrace a curved path. The two reports lack synchronized angular measurements. Keep both sources and times distinct. |

**Show which issues matter.** Unknown aim prevents reconstructing a specific
launch. It cannot rescue a blocked straight line between two fixed points.
For M5, changing the disputed camera height changes the shortfall by 0.75 m
but leaves the straight path blocked on the
sphere. Say so. Separate errors that change a prediction from uncertainties
that prevent a conclusion. Do not assign a hypothetical argument to a team
without a source.

**What would make this a stronger test?** Show which independent measurements
would narrow the predictions, including surveyed heights, synchronized launch
and arrival angles, and air profiles at several heights and distances. Compare
the same observable under both models over evidence-supported uncertainty
ranges. If both fit, the observation cannot distinguish them. If neither
fits, flag the mismatch. If only one fits, state which alternative conflicts
with the data and under what assumptions. If the necessary bounds are missing,
say what remains unknown. Never count a fitted example as field evidence.

## What the comparison holds fixed

Use one result table with **sphere / plane** rows and **straight / selected
refraction** columns. Select any two cells for synchronized inspection.
Keep surface distance, equipment heights, wavelength, air inputs and receiver
geometry fixed. Use smooth, opaque water. On the sphere, up is radial and
distance follows the arc of a 6,371,000 m radius sphere. On the plane, up is
parallel everywhere and the same distance runs along a straight baseline.
WGS84 supplies station separation and bearings only. The map locates stations.

| Reader's question | Fixed input | Result |
| --- | --- | --- |
| Can a ray connect the stations? | Source and camera positions | Required launch and apparent arrival elevations for each clear path found, minimum clearance and its location |
| Where would this beam go? | Source position, pitch above local level and azimuth offset from the route | First water contact or signed vertical and lateral miss at the receiver plane, plus overlap for a specified aperture |
| How sensitive is the result? | All but one named input | Sweep height, aim, divergence or one layer parameter. Mark transitions, unresolved intervals and distinct paths. |

For a connection, solve for aim separately in each cell and label it **required**.
For a fixed launch, label it **assumed** unless a source establishes it. Define
arrival as the direction the camera looks back toward the source, relative to
its own horizontal. A path can exist outside the emitted beam or the camera's
field of view. Keep path clearance, beam overlap and recorded detection separate.
Offer **Use this aim** to copy one solution into a fixed launch across all four
cells. Keep elevations positive above level. Compute in SI units and radians,
convert at input and display boundaries and round only for presentation.

## Field records and provenance

Build presets from [observations](docs/derived/Laser_Observations.csv) and
[stations](docs/derived/Laser_Stations.kml). Validate identifiers, endpoint order, units
and coordinates at build time. Use the [second edition](docs/derived/FECORE_and_Utah_Laser_Field_Records.pdf)
for corrections and the [evidence review](docs/derived/Lake_Laser_Evidence_Review.pdf)
for checks. Link each disputed value to the [FECORE report](docs/source/FECORE-experiment-description-Final-version.pdf)
or [Utah footage](https://www.youtube.com/watch?v=ZsnmX0XRNTk&t=263s) by page or time.

- Offer M1–M7 and UT-N/UT-S as nine records on six routes. M6 and M7 share
  geometry but differ in time and weather. Utah is one evening with two
  emitters. The GPS photo time dates a location fix. Keep the 2016 precursor
  and undated controller points out of the numbered runs.
- Default to WGS84 range and narrative heights. Offer reported range and
  both receiver heights for M3 (1.20 / 1.10 m) and M5 (1.60 / 0.85 m).
  Flag M1's 131.09° published heading beside 48.856° true. Preserve Utah's
  approximate 5 ft label. Use heights above water, never KML altitude zero.
- Tag values **reported**, **derived**, **assumed** or **unknown** in the UI
  and exports. Editing creates a working copy with a visible list of changes.
  Keep blanks unknown. Recompute predictions independently of the CSV's
  calculated columns and FECORE's page 112 estimates.
- Keep water temperature, air readings, weather charts and calculation inputs
  distinct. For example, M6's 9.0 and 8.3 °C chart values come from different
  towns. They cannot define a vertical gradient. Show the p. 88 display/caption
  conflict separately. Never fit a profile automatically to a reported sighting.

## Methods to retain and improve

Use Walter Bislin's [explanation](https://walter.bislins.ch/bloge/index.asp?page=Simulation+of+Atmospheric+Refraction)
and [source](https://walter.bislins.ch/bloge/index.asp?page=Source+Code%3A+Refraction+Simulator)
as method references. Credit them in the app. Implement the equations independently.

| Bislin's approach | Requirement for the lake experiments |
| --- | --- |
| Camera rays traced backward through curved segments to scene targets | Retain the reverse view for apparent direction. Trace a forward 3D bundle from the emitter and check matching rays in reverse through the same stationary air. |
| Surface coordinates for targets and physical coordinates for rays | Locate rigs by distance, height and lateral offset. Integrate in an orthonormal physical frame. Transform back for local heights and angles. Exaggerate only the display. |
| Observer and target profiles, interpolated refraction coefficients | Keep a **Bislin reference** option. For the main physical model, interpolate atmospheric state first and include horizontal as well as vertical index gradients. |
| Segment length set by distance/count or manual step | Adapt steps to local error, thin layers and grazing water. Resolve contacts and turning points inside a step, including a tangent without a sign change. |
| Two displays, profile plots and saved scenes | Link scales, cursor and physical inputs. Show which assumption differs, the numerical change and how to restore the comparison. |

### Air and light

- **Reference check.** Following Bislin's equation 1 and `RayCurvature`,
  use `k = 503 P/T² (0.0343 + dT/dh) cos(θ)` with hPa, kelvin, K/m and
  local elevation θ. Interpolate the two horizontal-ray coefficients by
  distance before the angular correction. Positive bends downward. Divide by
  the fixed 6,371,000 m reference length in both geometries. This checks
  the approximation, without promising pixel parity with his renderer.
- **Physical model.** Offer [standard air](https://ntrs.nasa.gov/citations/19770009539),
  editable layers and one or two shore profiles. Accept air temperature and
  relative humidity by height, plus station pressure at a named height.
  Derive pressure hydrostatically. Distinguish sea-level pressure from local
  pressure. Use shape-preserving interpolation vertically and linear blending
  along the route at equal height above water. Assume lateral uniformity.
  Plot the input points over the interpolated curves. Limit calculations to the
  documented valid range of the lake profiles. An 85 km atmosphere adds no
  useful coverage to these near-water experiments.
- Compute [Ciddor phase index](https://doi.org/10.1364/AO.35.001566) from
  vacuum wavelength, local pressure, temperature, humidity and documented CO₂.
  Apply the [ray equation, Eq. 3](https://amt.copernicus.org/articles/7/4117/2014/amt-7-4117-2014.pdf#page=2)
  `d(n u)/ds = ∇n` for unit direction `u` and path length `s`. Only the
  transverse gradient bends the ray. Do not apply a second cosine or curvature
  correction. Display signed downward curvature in m⁻¹ and its dimensionless
  equivalent k using the same reference length on both surfaces.
- **How much bending would suffice?** For the sphere, show the CSV's
  small-angle grazing estimate `k ≈ 1 − (√(2Ra) + √(2Rb))² / D²` for heights
  a, b and surface range D. M6 gives 0.931953. This assumes constant bending
  and free aim. A local k above this threshold cannot establish a clear path.
- **Try a bent path** uses an illustrative circular arc of constant downward
  curvature `k / (6,371,000 m)`. Let readers vary k through the grazing
  threshold. Use 0.95 for M6 to illustrate a value just above that threshold.
  Solve for the short arc between the instruments with free aim explicitly
  selected. Stop a blocked ray at first contact. Label this a geometry
  example throughout, including exports. Keep it separate from the atmospheric
  solver. Whether the actual air could produce such bending is a further
  question. Let readers switch to air profiles to test particular conditions.
- Search a disclosed angular range for multiple paths, including near folds.
  Show bounds, resolution and residuals. Distinguish **blocked**, **missed**,
  **no path found in range** and **unresolved**. Stop at water or model limits.
  Withhold downstream impact values for a stopped ray. Invalid profiles must
  identify the offending field and keep the last valid result clearly marked.

### Beam and camera

FECORE lists 445 nm and 1–2 W for blue. The 0.08 mrad entry is for green
(p. 114). All nine measured divergences are blank. Ben's product link applies
only to UT-N. Require explicit assumptions for missing inputs to dependent
calculations. Straight-line geometry stays available without them.

Offer an ideal ray and a sampled beam with aperture, wavelength, aim, separate
horizontal and vertical full-angle divergences and a stated width convention.
Show the surviving footprint on a scaled virtual board and mark the camera
aperture. Label any Gaussian weighting and power assumptions. Power and bloom
cannot change a trajectory. Keep the beam envelope schematic.

**Beyond the first release** — calibrated irradiance, atmospheric scattering,
diffraction, turbulence, beam expanders, equipment catalogs and photographic
detection predictions need separate models and validation. Allow side-by-side
reference images. Gate quantitative overlays on provenance, time, lens scale,
orientation and independent registration with uncertainty.

## Ease of use and interface design

A first-time visitor should be able to point to the step between “we saw
the light” and “the water must be flat” that needs independent evidence.

### Start with the question

- Open directly on the M6 comparison. Show the reported sighting, the active
  question and both predictions together. Offer an optional walkthrough of
  [the first minute](#the-first-minute) that readers can skip or replay.
- Keep **What was observed?**, **What was assumed?** and **What follows?**
  together. Update the explanation when an input changes. Link each assumption
  to its control and show what stays fixed. Label hypothetical paths directly
  on the plot and keep those labels in exported images.
- Show lake, direction and available local time alongside each run ID. For
  Utah, show “evening, exact time unknown.” Use explicit choices
  such as **Find a path to the camera** and **Test a fixed aim**. Show which
  value the simulator solves for and which values stay fixed.
- Keep common actions beside the result. Put detailed optics, air profiles
  and equations under **Inspect assumptions**. Summarize active overrides
  even when collapsed. Explain terms like *divergence* in place and let
  readers inspect a value's source without losing their comparison.

### Make changes easy to see and undo

- Pair sliders with labeled numeric inputs and units. Allow precise keyboard
  entry. When a value changes, show the previous and current result together.
  For M5, choosing the lower camera height should show that the straight-ray
  shortfall on the sphere increased by 0.75 m. The reported sighting stays the same.
- Keep the last valid result labeled while recalculating. Explain errors
  beside the field, preserve other edits and offer a correction. When
  divergence is unknown, say “Enter an assumed divergence to estimate
  the spot size.” Leave the straight-ray comparison available.
- Provide **Undo**, **Reset view** and **Reset run**. Resetting the view only
  restores framing. Resetting the run restores its original inputs. Make a
  reset reversible and preserve edits when switching away and back.

### Make comparisons readable

- Give both models equal visual weight, matched scales and direct labels.
  Use text and line patterns as well as color. For the M6 level test, say
  **127.888 m above the camera** on the sphere and **1.420 m above the
  camera** on the plane. Label the camera height and water datum separately.
- Link a movable range marker to height, clearance, temperature, gradient,
  pressure, index and bending plots. Label the geometric horizon, local
  level, first hit and vertical exaggeration. Offer true scale and a data
  table. Provide synchronized 3D orbit, source, receiver and impact views
  with rigs, water and a scale grid. Link zoom by default. Keep view controls
  separate from laser aim.
- On phones, stack plots or switch between named models at the same range.
  Keep both results visible and controls reachable without horizontal page
  scrolling. Target [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). Provide
  visible focus, keyboard navigation, touch targets, reduced motion and
  alternatives to dragging and hovering. Announce settled results and errors
  to screen readers without moving focus or announcing every slider step.

## Proposed stack and delivery

- Use strict TypeScript, native HTML controls and SVG plots. Keep the solver
  independent of the renderer. Native controls replace the custom panel library
  and expose labels and keyboard behavior directly. Types help distinguish
  units and missing values at the cost of a build step.
- Use [Three.js with WebGL 2](https://threejs.org/docs/pages/WebGLRenderer.html)
  for 3D. It adds download size and GPU requirements but avoids maintaining
  custom orbit controls, scene transforms and camera projections.
  Keep analysis and exports working without GPU support. WebGPU is optional.
- Run deterministic double-precision physics in a bundled worker with a
  cooperative fallback. Cancel stale work. Render every view from one versioned
  result. Use camera-relative GPU coordinates. Mark previews and export only
  settled results. Evaluate [Ship Horizon Lab's air model](../ship-horizon-experiments/src/air.js)
  and [tests](../ship-horizon-experiments/tests/physics.test.js) for reuse.
  Its fixed 633 nm and height-only profile need extending here.
- Deliver one HTML file opening offline via `file://`. Bundle scripts, data,
  assets and notices with [esbuild](https://esbuild.github.io/content-types/#typescript).
  Lock dependencies, type-check separately and document the build. Only
  external references require a connection.
- Save versioned JSON with run ID, dataset and solver versions, source choices,
  overrides, units, search settings and view state. Support local round trips,
  a compact URL fragment without local files, CSV samples and labeled PNG.
  Reject invalid imports without replacing the current comparison.

## Acceptance checks

These are release criteria. Numerical precision does not imply field accuracy.

| Check | Expected result |
| --- | --- |
| First use | Give a new reader M6 without coaching. They can show why the straight path is blocked on the sphere, identify the assumption needed to infer flatness and explain why a simulated bent path cannot establish the night's actual conditions. |
| Bent path | For M6 with free aim, k = 0.90 gives a water strike. At k = 0.95 the short arc has a minimum clearance of 0.549 m about 24.579 km from the source. Check against independent circle geometry. Switching back to straight light restores the obstruction and leaves the sighting intact. |
| Method review | For each run, trace a conclusion back to a cited observation and an explicit assumption. Changing an assumption updates the prediction and explanation together. A missing measurement or incomplete search never becomes a verdict on Earth's shape. |
| Recovery | Change M5's camera height, reframe the view and reset the view. The height stays edited. Switch runs and return, then reset the run and undo. The edited height and its prediction return together. |
| Accessible comparison | Using only the keyboard and a screen reader, switch models, inspect a value's source and correct an invalid input. Both predictions and their units remain identifiable. Repeat by touch without dragging or hovering. |
| Geometry | Reproduce all nine CSV baselines to stored rounding using full station coordinates. For M6, distinguish the 89.454 m receiver shortfall from the midpoint gap and the level launch height `(R + 2.92) / cos(D/R) − R`, with surface distance D in metres. |
| Conflicting evidence | Switching M5 from 1.60 to 0.85 m raises straight-ray shortfall from 10.924 to 11.674 m. The reported sighting remains unchanged. |
| Matched aim | Solve the M6 straight connection on the plane. **Use this aim** must hit the plane's camera and pass 126.468 m above the sphere's camera with refraction off. Use the unrounded pitch `atan((b − a)/D)`. Swapping panels cannot alter the launch. |
| Air | Bislin's horizontal reference at 1013.25 hPa, 288.15 K and −0.0065 K/m gives k ≈ 0.170644. Match dry and saturated [NIST Table 1](https://emtoolbox.nist.gov/Wavelength/Documentation.asp) at 633 nm within half the last printed decimal. For standard dry air at 15 °C, 101325 Pa and 450 ppm CO₂, [NIST A32](https://emtoolbox.nist.gov/wavelength/EquationA32.asp) at 0.445 µm gives n ≈ 1.000280721. |
| Solver | Check uniform index, both bending signs, the flat limit, grazing contact, missed apertures, multiple paths and reciprocity. Halve ray and profile steps and refine angle sampling. Require agreement to displayed precision on reference cases or flag unresolved results. |
| Browser | Repeat M6 offline on desktop and at 320 px width with touch, keyboard, reduced motion and WebGL both enabled and disabled. Zoom, exaggeration, viewport swaps and JSON reload preserve predictions. Chart, table and export agree. |
| Responsiveness | While a beam sweep runs, change the run twice, then reset. Controls must remain usable. Only the last selection may update the final plots, readouts and export. |
