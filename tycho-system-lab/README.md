# Tycho System Lab

[Save the standalone lab](Tycho_System_Lab.html) and open it directly from disk
in a modern browser with JavaScript and Canvas 2D. No server, installation or
network access is needed. Only the source links and optional data refresh use
the internet. Keep the [Hipparcos attribution and noncommercial terms](#data-and-credits)
with the download.

## Repeat the comparison

1. **Reset** pauses at 16 January 2025, 00:00 TDB, near
   [Mars opposition](https://eclipse.gsfc.nasa.gov/SKYCAL/SKYCAL.html?cal=2025).
   The globe inset shows a separate six-hour daily clock. The stellar direction
   is Sirius. The ground instruments start at +30° with the laser normal up.
2. **Peel tracks apart** adds a visual offset. The solid and dashed curves have
   the same calculated values. Undo the offset and **Center view on Earth**.
   Mars stays at **115.90°**, **0.644 AU**, and Venus stays **47.9%** lit.
   The instrument readings below stay fixed as the Sun moves across the view.
3. Select **Remove annual orbital motion**. Under the fixed-star assumptions
   the parallax displacement, aberration and orbital Doppler terms fall from
   **0.245″**, **20.57″** and **+4.64 km/s** to zero. The pendulum and ring
   retain **+7.52°/h** and **+230.5 Hz**. The measured and fitted references
   stay put. Turn the annual motion back on.
4. Select **Remove daily spin**. This time only the terrestrial signals vanish.
   **Modern physics in Earth-centered coordinates** restores both motions and
   leaves Earth at the screen center. The experiments isolate contributions.
   Neither switch constructs a stable orbit.
5. Enlarge **Does Earth spin?** and compare the two 30° presets. At the
   equator the precession period is undefined. Tilt the normal 90° north.
   The ideal ring now gives **+460.943 Hz** at that same latitude.
6. Open **Can gravity produce these orbits?** and choose **Release both bodies**.
   Change the center during the run. In the barycentric view the Sun traces
   a circle with a radius of about 449 km. The inset keeps that view at
   250,000× the main scale. In Earth-centered axes the Sun travels around
   Earth in a year. Both views describe the same pair.

Select any row or press **1–5** to enlarge an experiment. **Overview** or
**Esc** returns. The date slider advances by six hours, the buttons and
**← →** by a day. Drag the Mars plot to scrub its displayed interval.
**Space** plays or pauses the active demonstration when focus is outside
a control. **R** resets. Native controls keep their own keyboard actions.
The date clock runs at 12 days per second, the daily clock at 2 hours per
second and the two-body trial at 32 days per second. The clocks loop
independently. The daily clock illustrates spin without establishing local
civil time or a measured sidereal angle.

**60 s tour** starts a captioned sequence. Pause, seek or replay it. Manual
changes leave the tour. **9:16** places the summary and selected instrument
first, with the remaining controls and notes available by scrolling. **PNG**
saves the current plots, date, assumptions, calculated values and evidence
in a 1600 × 1120 report or 900 × 1600 portrait report. With reduced motion
enabled the frame and track transitions are immediate. Playback always
requires an action.

## What is being tested?

### A matched planetary sky

[Tycho Brahe](https://galileo.library.rice.edu/sci/brahe.html) placed a
stationary spherical Earth inside a daily turning stellar sphere. The Moon
and Sun orbit Earth and the planets orbit the moving Sun. Later proposals
with a spinning Earth have different ground predictions. The right-hand view
borrows the same modern timing and geometry as the left to isolate the
geometric question. No precision claim about historical tables follows.

The [model](src/model.mjs) evaluates positions and velocities in km and km/s.
Each dated state is geometric at one instant of barycentric dynamical time
(TDB). Planetary plots omit light time, aberration, precession, atmospheric
refraction and topocentric corrections in both systems.
In parallel axes, subtract the chosen origin from **every** position.
Earth-to-Mars is always `rMars − rEarth`. The curve unwraps the ecliptic
longitude from atan2(y, x) and finds extrema on the daily grid near
7 December 2024 and 24 February 2025. These dates refer to the geometric
samples. The apparent station times can differ. The chart widens outside
its opposition window to retain both reversals.

For Venus, the vectors from Venus to the Sun and Earth give the angle α.
The fraction lit is `(1 + cos α)/2`. The diameter in radians is
`2 asin(6051.8 km / range)` using the [JPL radius](https://ssd.jpl.nasa.gov/planets/phys_par.html).
The drawings keep the bright limb to the right and use a common angular
scale. The 15° glare label is an illustrative cue, with no visibility model.
[Venus phases and the moons of Jupiter](https://galileo.library.rice.edu/sci/clavius.html)
are compatible with both arrangements. Planets shown are Mercury, Venus,
Earth and Mars. Guides sample roughly a revolution relative to the Sun and
move with its current position. The Earth/Sun guide follows the changing
origin. These guides are distinct from time trails in the translated frame.
The oblique diagrams enlarge bodies and lunar separation. Stars in their
background are illustrative. The north-pole insets isolate daily motion.
Zoom and diagram scales affect only drawing.

Modern dynamics includes mutual gravitation. The Sun moves around the solar
system barycenter. An Earth-centered description subtracts Earth's position,
velocity and acceleration. Stellar coordinates and the light path must be
translated at their respective times, keeping the instrument's motion in the
conversion to observed directions and frequencies. We evaluate observables
in the same physical frame before drawing either view. Attaching the axes to
the ground also rotates them, introducing Coriolis, centrifugal and, for
changing angular velocity, Euler terms. Translation does not affect the
ground's rotation relative to a gyroscope.

### One position, one velocity

The dated mode uses the geocenter relative to the solar system barycenter.
The separate benchmark sets r along +X at day zero and v along +Y, with
a radius of 1 AU and a period of 365.25636 days. Changing this baseline
affects the stellar experiment alone. For the unit direction n toward the
star, use the tangent projection `P(x) = x − n(n·x)`.

| Quantity | First-order calculation | Interpretation |
| --- | --- | --- |
| Parallax | `−P(r in AU) / d in pc` arcseconds | A circular orbit gives 1/d semimajor axis, twice that peak to peak. At ecliptic latitude zero the ellipse becomes a line. |
| Aberration | `P(v) / c` radians | Perpendicular velocity gives the maximum. At the ecliptic pole the circular model gives 20.493″ and no radial component. |
| Orbital Doppler | `u = −v·n`, `Δλ/λ = u/c` | Positive means recession. In the ecliptic the maximum magnitude is 29.785 km/s. The 500 nm rest line and colors are illustrative. |

Select **Circular · 1 AU** and **Ecliptic pole**, then **In the ecliptic**.
Compare the radial speed near one quarter and three quarters of a year. The
same velocity produces the transverse aberration and signed line shift.
The tangent axes point toward increasing longitude and latitude. At a pole,
longitude merely chooses the basis. The parallax magnifier stays at zero
offset to compare distances. The aberration magnifier follows the marker
above 1×. Both have independent scales. Curves sample every two days and
the cursor uses the state at the selected time.

The stellar positions are fixed J1991.25 catalog directions or a custom
direction at 1 pc. Proper motions are listed separately. There is no fit to
the plotted paths, binary evolution, stellar radial motion, diurnal velocity,
instrument offset, gravitational redshift or high-precision light propagation.
A spectrum already corrected to the barycenter has the observer motion
removed. See [Gaia's observer orbit](https://gea.esac.esa.int/archive/documentation/GEDR3/Data_processing/chap_cu3ast/sec_cu3ast_prop/ssec_cu3ast_prop_orbit.html),
[ESA on parallax](https://sci.esa.int/documents/33580/36006/1567260353925-ESA_Gaia_DR2_MediaKit_23042018.pdf#page=12)
and [Wright & Eastman](https://arxiv.org/abs/1409.4774).

### Local spin and gravitational dynamics

The [Foucault rate](https://www-meg.phys.cmu.edu/~schumach/ras_papers/Schumacher_Tarbet_Foucault_0902.1829.pdf)
looking down is clockwise-positive, Ω sin φ. The dial shows the swing plane
after the selected hours. The ring gives `4A(Ω·n̂)/(λP)` Hz for signed normal
n̂, with Ω in rad/s. The ideal square has area 16 m², perimeter 16 m and
assumed wavelength 632.8 nm. A tilt τ toward north gives Ω sin(φ + τ).
The Texas preset is an illustrative 33° N. A horizontal null tests only
the vertical projection. The small trajectory starts northward at 100 m/s.
Integrating the leading eastward Coriolis acceleration 2Ωv sin φ gives
`Ωvt² sin φ` after 10 s. Lateral magnification is labeled. At a pole,
north denotes the limiting local axis. Spin tests alone do not establish
annual motion.

For a one-year circular relative orbit at r = 1 AU, `4π²r/T²` is
0.00593010 m/s². With Earth inertially fixed, Earth alone supplies
`GMₑ/r²` = 1.78109 × 10⁻⁸ m/s² to the Sun, a factor of 332,947 short.
This tests an added Newtonian hypothesis. Tycho supplied no such force law.
The free pair uses `v = √[(GM☉ + GMₑ)/r]` and an exact circular solution
split in inverse mass ratio about a common center. The free period follows
from these parameters, 365.256350 days. Earth-centered acceleration is
`a☉ − aₑ`. The inward magnitudes add. The analytic trial excludes the
Moon, other planets and relativistic terms. It runs separately from the
dated ephemeris and the diagnostic switches.

## Data and credits

- NASA/JPL [DE442s](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/)
  supplies the [local coefficients](assets/de442s.json), extracted 2026-12-29
  UTC. Credit the JPL planetary ephemeris team and NAIF. See [NAIF rules](https://naif.jpl.nasa.gov/naif/rules.html)
  and [SPK type 2](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html).
  The lab embeds data and its own evaluator. [DE442 fit notes](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de442_tech-comments.txt)
  describe the ranging and other observations behind the numerical predictions.
  The evaluator adapts [Earth Orbit Lab](../earth-orbit-lab/src/reference.js).
  It retains the barycentric states before solar subtraction. Earth's state
  is (399/3) + (3/0), the Moon's (301/3) + (3/0). Sun 10, Mercury 1,
  Venus 2 and Mars system barycenter 4 are relative to 0. SPK frame 1
  rotates to the J2000 ecliptic with 84381.448″ obliquity following
  [Horizons](https://ssd.jpl.nasa.gov/horizons/manual.html). The visible
  interval is 1 July 2024 through 2 July 2025 TDB. Extra samples complete
  the orbit guides. JavaScript Date formats a TDB calendar here, with no
  conversion to UTC.
- [JPL constants](https://ssd.jpl.nasa.gov/astro_par.html) give 149,597,870.7 km
  per AU, c = 299,792.458 km/s, 86,400 s/day, 86,164.09054 s/sidereal day,
  365.25636 days/sidereal year, GM☉ = 132,712,440,041.27942 and
  GMₑ = 398,600.435507 km³/s² for the benchmark. The dated kernel uses
  its own parameters.
- ESA, *The Hipparcos and Tycho Catalogues* (1997, SP-1200), CDS VizieR
  [I/239/hip_main](https://vizier.cfa.harvard.edu/ftp/cats/I/239/ReadMe).
  The [two fitted records](assets/hip.json) select HIP 32349 and 71683 from
  [Celestial Motion Lab's original rows](../celestial-motion-lab/tests/original.json).
  H8/H9 are ICRS degrees, H11/H16 parallax and standard error in mas,
  H12/H13 proper motion in mas/year. Distances use simple reciprocal parallax.
  Preserve this attribution and [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/).
  Reuse of the extract and the bundled lab is limited to noncommercial use.
- [Observation records](assets/observations.json) preserve Bradley's 15
  measured γ Draconis declination differences, in arcseconds south of
  the northern extreme. The dates and half-arcsecond entries were
  transcribed from the observation column on [page 656 of his letter](https://upload.wikimedia.org/wikipedia/commons/7/72/Bradley-New_Discovered_Motion_of_the_Fixed_Stars.pdf#page=20).
  These are public-domain historical values in the printed 1727–28 calendar.
  Half an arcsecond is the tabulation interval. No individual uncertainties
  are given. The separate chart uses no model-derived points.
- The same file records [Di Virgilio et al. (2022)](https://doi.org/10.1140/epjc/s10052-022-10798-9),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), Table 1 mean
  Wettzell G beat of 348.516 Hz. The study covers days 99–101 of 2020 and
  121–123 of 2022. No uncertainty is attached to the table mean.
  The Fig. 4 residual standard deviations of 7.73 ± 0.05 and 7.14 ± 0.05 μHz
  are separate statistics. Only published numbers were transcribed.
  See also [TUM](https://www.tum.de/en/news-and-events/all-news/press-releases/details/tum-makes-first-daily-current-measurements-of-changes-in-the-earths-rotation)
  and [Schreiber et al. (2023)](https://doi.org/10.1038/s41566-023-01286-x).
  The lab compares the presence of signals. Different sites, targets,
  epochs and reductions preclude a direct residual here.

## Build and verify

Run inside `tycho-system-lab/` with Node.js 22+ and npm. No package install.
Edit [the template](src/index.html), [styles](src/style.css) and modules in
[src](src/). The [builder](scripts/build.cjs) checks the orbit extract hash,
assembles one script and syntax-checks it. Line endings are normalized to LF.

```sh
npm test
npm run check
```

The first command checks the existing download against an in-memory build.
The second rebuilds it and runs the same [model tests](tests/model.test.mjs).
[Independent Horizons samples](tests/horizons.json) use DE441, 500@0, geometric
vectors, KM-S, J2000 ecliptic and four TDB times per body. Across 24 samples
the largest differences are 0.176283 km and 9.46 × 10⁻⁹ km/s rounded up.
The bounds of 0.18 km and 10⁻⁸ km/s round those maxima outward. This checks
frame consistency and agreement between versions. It cannot determine
absolute accuracy. The two-body second difference uses a one-hour half-step.
Circular truncation is approximately a(ωΔt)²/12 ≈ 2.6 × 10⁻¹⁰ m/s².
The 5 × 10⁻¹⁰ limit allows for floating-point cancellation too.

For [offline browser tests](tests/browser.py), use Python 3.11+ and Playwright.
Install only the missing browser engines. The ordinary check seeks to each
tour stage. The real-time option also plays all 60 seconds.

```sh
python -m pip install playwright
python -m playwright install chromium firefox webkit
python tests/browser.py --realtime
python tests/browser.py --engine firefox
python tests/browser.py --engine webkit
```

The suite copies only the HTML into a temporary directory, disables network
access, checks control independence and evidence stability, and exercises
keyboard, touch emulation, narrow views, reduced motion and both PNG sizes.
Screenshots and exports stay in ignored `.test-output/`. Physical touch
devices and screen readers still need manual checks.

### Optional data refresh

For a deliberate refresh in a complete checkout, download the pinned kernel
to the ignored cache. The [extractor](scripts/refresh.cjs) checks SHA-256
`54d97562a5b094d298b1b8eafa5a2e17e3e010ce85e1a366d07f003ad159323c`
before copying complete records and regenerating both JSON extracts.
The [sample script](scripts/samples.py) records the exact
[Horizons API](https://ssd-api.jpl.nasa.gov/doc/horizons.html) queries and
requires DE441. Review changes before accepting a different data version.

```sh
node -e "require('node:fs').mkdirSync('.cache',{recursive:true})"
curl -fL https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de442s.bsp -o .cache/de442s.bsp
node scripts/refresh.cjs
python scripts/samples.py
npm run check
```

The Bradley and Wettzell numbers are checked against the cited tables by hand.
Preserve the observation columns and units when reviewing them.
