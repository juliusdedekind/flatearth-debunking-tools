# Earth Orbit Lab implementation plan

Build a realistic, true-scale view of Earth orbiting the Sun. A reader should be able to watch Earth turn, inspect its Sun-relative velocity and acceleration, then change one assumption and reproduce the result.

**Release status · 2026-12-27 UTC.** All ten stages passed. [Open the standalone lab](Earth_Orbit_Lab.html) or see the [README](README.md) for experiments, source hashes, assumptions, validation results and rebuild instructions.

The final renderer uses Canvas 2D with camera-relative sphere intersections, a NASA texture and a numerical null-ray table. This keeps the offline file usable without WebGL. The tradeoff is CPU load at high resolution, especially with two lensed views. The 1997 sky is bundled. The 2007 edition remains a local import because redistribution terms are unconfirmed.

Verification used a clean npm install, the Node test suite and the generated file alone in offline Chromium. Desktop, tablet and phone sizes, including touch and pinch, were emulated. Physical mobile devices, other browsers and screen readers remain untested. Shared inputs and existing tool predictions are unchanged.

## Start here

Read [AGENTS.md](../AGENTS.md) and run `git status --short` before editing. The planning checkout was `4ff079a`. Check for newer work, then start at the first incomplete stage. Check off a stage once its acceptance checks pass. Record any remaining limits so another session can resume.

The first useful result is a working **offline reference orbit** with a close-up, an inset and verified vectors. The complete tool also includes experiments with speed, spin, a released object, the star field, relativity, adjustable mass and lensing. Keep the reference available throughout.

## What the reader sees

- Open a standalone HTML file from `file://`, with no installation, server, account or network. Support all calendar years from 2000 through 2100.
- Start beside the rotating Earth. Keep the probe at a fixed distance and direction from Earth's center in nonrotating axes. Show the whole orbit in a synchronized inset. Each view has its own camera, field of view and zoom. Readers can swap the views or hide the inset.
- Point the velocity arrow along Earth's motion and label its speed in km/s. Show a second arrow for acceleration in m/s². Label the reference frame, direction, magnitude and arrow scale. The probe can keep Earth centered while the vectors still describe motion relative to the Sun.
- Provide separate controls for playback rate, physical orbital speed, spin period and central mass. Offer a date and time, pause, reset and a repeatable starting state. Distinguish the dated reference, the fixed path and free motion in the interface.
- Let readers choose a surface point, compare the spin and orbit vectors, and release a separate object. Let them select stars for distances. Give special relativity and gravitational lensing independent switches.

## Suggested structure and reuse

Keep the new tool in `earth-orbit-lab/`. A practical layout is `src/`, `assets/`, `scripts/`, `tests/`, a README and a generated `Earth_Orbit_Lab.html`. Keep physical calculations separate from the renderer. One simulation clock drives one state per instant. Both views, numerical readouts, traces and any exports consume that state. Give each observer a separate elapsed clock.

| Existing work | Reuse | Important difference |
| --- | --- | --- |
| [Launch Lab](../rocket-orbit-app/README.md) | [Offline build](../rocket-orbit-app/scripts/build.js), [camera gestures](../rocket-orbit-app/src/main.js) and [3D rendering](../rocket-orbit-app/src/view.js) | Anchor zoom at the pointer or pinch midpoint. Preserve precision across planetary and orbital distances. |
| [Celestial Motion Lab](../celestial-motion-lab/README.md) | [Catalog metadata](../celestial-motion-lab/assets/catalog.json), [catalog preparation](../celestial-motion-lab/scripts/catalog.cjs) and [astronomy routines](../celestial-motion-lab/src/astronomy.js) | Replace its approximate solar motion and narrow time assumptions. Apply observer aberration only once. |
| [Gravity Lab](../gravity-lab/README.md) | [Clock, field and stationary shadow checks](../gravity-lab/physics.js) | Hover acceleration, orbital acceleration and a free-fall accelerometer reading are distinct. Add calculations for trajectories and background light paths. |
| [Lunar Parallax](../flat-earth-moon-face/README.md) | [Earth texture](../flat-earth-moon-face/assets/earth.jpg) | Credit [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/). Identify the August 2004 image as illustrative for other dates. |

The original proposal used Three.js, WebGL 2 and esbuild. The release uses esbuild for packaging and the browser's Canvas 2D API for both views. Keep required data and licenses inside the download. Show useful guidance if the browser cannot create the renderer.

## Stages and acceptance checks

The numbers give a suggested build order. See the checklist for progress. Use independent reference values for tests, keep full precision internally and round only for display. The rounded examples below are checks of scale. Derive numerical tolerances from reference precision, time conversion and convergence tests.

### 1. Verify the reference orbit

- [x] Pin a dated [JPL DE442s kernel](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/) and record its checksum, [coverage](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de442s.mrg), [constants](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de442_tech-comments.txt) and extraction procedure. Bundle just the relevant intervals, including boundary records. The estimated orbit payload is 5.9 MB after text encoding, excluding graphics and stars.
- [x] Use geometric positions at the same instant. With JPL target/center IDs, calculate Earth relative to Sun as `(399/3) + (3/0) − (10/0)`. This follows Earth's center and retains its motion around the Earth–Moon barycenter. Differentiate the [same polynomial records](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html#Type%202:%20Chebyshev%20(position%20only)) for velocity and acceleration. Label solar gravity alone separately from the full relative acceleration.
- [x] Use consistent nonrotating axes, double precision and explicit units. Convert [UTC to JPL ephemeris time](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/time.html) using versioned time data. Document assumptions about future leap seconds and Earth orientation. Stop at date limits without silently extrapolating.

**Verify.** Compare held-out dates with [SPICE geometric states](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/cspice/spkgeo_c.html) and [Horizons vectors](https://ssd-api.jpl.nasa.gov/doc/horizons.html). For Horizons use target 399, center `500@10`, ICRF frame axes, TDB epochs, km and seconds, and `VEC_CORR=NONE`. Record which ephemeris Horizons actually returns. Check acceleration against centered differences of independent velocities at several step sizes. Cover perihelion, aphelion, record boundaries, both date limits and an invalid date.

### 2. Deliver the first offline view

- [x] Use stage 1 for the rotating globe, Sun, realistic day and night lighting, axial orientation, orbit track, vector overlays and synchronized inset. Use camera-relative rendering to avoid jitter. Keep physical radii and distances to scale in both views.
- [x] Use a selectable locator ring for a body smaller than a pixel. At 1,920 pixels across 2 AU, Earth's diameter spans about 0.082 pixels. Keep locating marks, arrow lengths and atmospheric effects separate from the physical geometry.
- [x] Embed assets and show the current date when supported. On small screens, allow the overview to sit below the main view. Make numerical values readable independently of arrow color.

**Verify.** Open the generated HTML offline. Pause at a known date. Swap and hide the inset, zoom, and compare 1× with 10× playback at the same simulated instant. Positions, speed, acceleration and the selected point must agree. Faster playback changes how quickly the clock advances.

### 3. Add camera navigation and Lagrange presets

- [x] Support free movement, drag, pan, wheel, pinch, keyboard controls, several field-of-view presets and reset. In a locked position, change the lens and aim without moving the probe. Keep the point under the pointer or pinch midpoint stable.
- [x] Let readers fix an arbitrary position relative to Earth in nonrotating axes, relative to the Sun in nonrotating axes, or in axes rotating with the Sun–Earth line. Keep camera position separate from the target it looks at.
- [x] Offer [Sun–Earth L1, L2, L3 and L4](https://science.nasa.gov/solar-system/resources/faq/what-are-lagrange-points/) in the rotating frame. Document the circular restricted model used to place them. Label geometric reference positions in experiments where equilibrium has no physical meaning.

**Verify.** Start on the night side. A quarter orbit later the Earth-relative offset keeps its original direction, the Sun-relative location stays put, and the rotating offset remains on the night side. Check L4 leads by 60° in the circular model. Preserve the Sun's obstruction of Earth from exact L3 and allow an off-axis move.

### 4. Compare fixed orbit and free motion

- [x] Branch from the same position and direction in both experiments. Keep the JPL reference available for reset. For a fixed path, vary travel speed along the same geometry and compute the required acceleration from the resulting motion. For free motion, change the initial speed and evolve under gravity. Changing the mass or launch conditions should start a clearly labeled new trial.
- [x] Include a simple 1 AU circular benchmark. Report the acceleration required, gravity available and any extra acceleration needed. For a curved path at constant speed use the local radius of curvature. Reserve `v²/r` with Sun distance for circular motion.
- [x] Let the speed control reach exactly c in the fixed-path illustration. Show a hypothetical Earth and an outward light pulse starting together on the same external clock. Keep physical free motion below c. Mark the moving clock and observer sky undefined at c. Keep the light-speed comparison explicitly in flat space.

**Verify.** Using [JPL parameters](https://ssd.jpl.nasa.gov/astro_par.html) and [circular motion](https://imagine.gsfc.nasa.gov/educators/programs/swift/classroom/law_grav_derivation.html), the Sun-only 1 AU case gives about 29.78 km/s and 0.00593 m/s². Doubling the speed quadruples the required circular acceleration. The free launch escapes because its speed exceeds √2 times circular speed. At c, 1 AU takes 499.005 s and the circular lap takes 3,135.34 s. A straight light ray does not follow that circle.

### 5. Track a surface point and release an object

- [x] Let the reader select a location on the rotating globe. Keep a marker at that latitude and longitude. Provide a spin-period slider spanning days, hours and minutes with a reset to the sidereal period. Treat each setting as a steady rotation rate.
- [x] At ordinary speeds, express both vectors in the same nonrotating Sun-relative axes. Show the center's orbital acceleration, the point's acceleration toward the rotation axis and their vector sum. For distance ρ from the axis and period T, the spin magnitude is `(2π/T)²ρ`. Distinguish those values from local support force or apparent weight.
- [x] **Release object** starts a separate object at the marker's position with its full velocity, including rotation. Keep the marker and compare both paths. Handle ground contact, liftoff and return without an artificial kick. Account for the motion of the origin if integrating in Earth-centered coordinates. Explain any neglect of air, tides, friction or deformation.
- [x] Flag spin, tides or imposed accelerations that make a rigid Earth implausible. In strong gravity or at relativistic speeds label the center's coordinate acceleration and the local spin estimate separately. Do not add quantities from different frames. Explain when a physical surface or release model is unavailable.

**Verify.** With [JPL's equatorial radius](https://ssd.jpl.nasa.gov/planets/phys_par.html) of 6,378.1366 km and a spherical test Earth, the present equatorial spin acceleration is about 0.0339 m/s². It vanishes at the poles and quadruples when T halves. The ideal equatorial contact threshold is `2π√(R³/GM)`, about 84.49 minutes. At today's spin a released object remains on the ground. At 75 minutes it lifts away in the ideal example. Planetary breakup is a separate physical question.

### 6. Make Hipparcos stars selectable

- [x] Start with the 61,701 stars through visual magnitude 8.5 in `celestial-motion-lab/assets/hip-v1.bin`. Preserve the [1997 catalog](https://vizier.cfa.harvard.edu/ftp/cats/I/239/ReadMe) attribution and CC BY-NC 3.0 IGO notice. Recover the missing parallax uncertainties from original field H16, joined by HIP number, without modifying the shared extract.
- [x] **Local import chosen.** The [2007 reanalysis](https://gea.esac.esa.int/archive/documentation/GDR1/datamodel/Ch4/hipparcos_newreduction.html) improves many measurements. Its [catalog description](https://vizier.cfa.harvard.edu/ftp/cats/I/311/ReadMe) does not confirm redistribution terms. Bundle revised data only if those terms can be verified. Otherwise let readers import a local corrected I/311 file. Keep the original sky usable if the file is missing or invalid.
- [x] Advance catalog positions from their stated epoch using proper motions and observer position. Keep the edition and simulated date distinct. Pick the star where it is drawn. Give its HIP number, name where available, approximate distance from the solar system in light-years, source and uncertainty. Preserve selection through zoom and camera changes.

**Verify.** Compare a bright star and a high proper-motion star against independent catalog calculations at two dates. Test missing, zero, negative and noisy parallax. The current subset has 868 nonpositive parallaxes. Avoid misleading inverse distances and explain when distance is unavailable. Document the [distance method and quality rule](https://arxiv.org/abs/1507.02105). Test malformed, mismatched and valid imports.

### 7. Add adjustable mass and relativistic trajectories

- [x] Extend stage 4 to adjustable stars and nonrotating black holes. Use a spherical [Schwarzschild exterior](https://arxiv.org/abs/1903.12486) for relativistic free motion. Treat Earth's center as a test mass. State the launch speed's local frame, coordinate time, proper time and viewing assumptions. Do not apply a second gravity correction to JPL's reference.
- [x] Show gravitational clock rates, stable and unstable circular trajectories, the event horizon and escape or capture. Distinguish a stellar surface from a horizon. Handle impacts, near-horizon steps and invalid starting positions explicitly. Avoid placing a stationary observer at or inside a horizon.
- [x] Mark the point-mass limitation and warn about [tidal disruption](https://arxiv.org/abs/1611.03036). Gravity Lab's radial tidal example cannot represent every orbit. A freely falling point reads zero proper acceleration even when its coordinate velocity changes.

**Verify.** In the weak, slow limit recover stage 4. Check conserved energy and angular momentum and convergence as the solver step shrinks. For `rₛ = 2GM/c²`, the [innermost stable circular orbit](https://ocw.mit.edu/courses/8-033-relativity-fall-2006/5dae4a0c2d69b367951ddea5e17a2cea_schwarzschild.pdf#page=9) is at 3rₛ with local speed 0.5c. A central mass of about 16.9 million solar masses puts that boundary at 1 AU.

### 8. Compare moving clocks and the apparent sky

- [x] Add a special relativity toggle for the probe clock, stellar aberration and Doppler shifts. Use each camera's own velocity. A rotating camera offset can have a different speed from Earth's center. Combine local motion with the gravitational clock factor consistently. Keep the selected trajectory unchanged when switching the display.
- [x] Show estimated colors and brightness, with the frequency shift available separately. Preserve the catalog identity and distance. At a geometrically assigned camera speed of c or more, retain an external diagram and mark observer-only quantities unavailable.

**Verify.** In flat space at 0.8c, [special relativity](https://www.fourmilab.ch/etexts/einstein/specrel/www/) gives 36 s on the moving clock per 60 s of reference time. A star initially perpendicular to travel appears 36.87° from forward. The frequency ratio is 3 ahead and 1/3 behind. At zero relative velocity all motion effects vanish.

### 9. Add gravitational lensing independently

- [x] Start with the stationary [black hole shadow](https://arxiv.org/abs/1804.04898), distinct from the event horizon. Use [light deflection](https://arxiv.org/abs/1511.06025) for distant stars, then apply the local observer transformation once. Keep lensing independent from the special relativity switch and the physics clocks.
- [x] Proposed first rendering limit is the primary and first secondary image of each star. Explain omitted higher-order images and handle alignment near a ring. Consider [precomputed deflection tables](https://ebruneton.github.io/black_hole_shader/index.html) for speed. Selecting either image highlights both and resolves to one HIP entry.

**Verify.** A stationary observer at 3rₛ sees a shadow diameter of 90°. At 1.5rₛ it spans 180°. Compare sampled directions with an independent ray calculation. Check zero mass, foreground occlusion, no stars inside the shadow, both images after zoom and all four combinations of the two switches.

### 10. Package and verify the release

- [x] Define and document the build and test commands. The suggested developer workflow is `npm ci`, `npm run check` and an offline browser suite with Playwright and Chromium. The tool has its own package, scripts and tests. Include a lockfile, data preparation instructions, checksums, source dates, licenses and recorded reference fixtures. Separate occasional online data preparation from normal offline use.
- [x] Test the source page if it is a supported workflow and the final HTML copied alone to an empty folder. Block the network. Exercise both views on desktop, tablet and phone sizes, mouse, keyboard, wheel, touch, pinch, reduced motion, visible focus and noncolor vector labels. Check a missing graphics context, catalog failure and out-of-range inputs.
- [x] Repeat the circular launch, equatorial release and lensed-star comparisons from the README. Check equal times across playback rates, camera modes and frame rates. Report numerical errors against the references and any untested devices. Document limitations of approximations and illustrative effects.
- [x] Regenerate the tracked output. Add the tool to the [root catalog](../README.md) and the workflow reference in [AGENTS.md](../AGENTS.md). If shared inputs change, rebuild and test every consumer. Report files changed, checks, assumptions and remaining gaps. For any changed existing prediction, show the old and new values for identical inputs.

**Completion check.** A reader can open the offline file, reproduce a dated Earth–Sun state, compare the two launch modes, release an object and inspect the same star with motion and lensing independently enabled. The displayed values, arrows and explanations agree with the selected model and remain independent of zoom.
