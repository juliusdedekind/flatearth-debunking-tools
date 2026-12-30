# Earth Orbit Lab

Use Earth Orbit Lab to see what happens when you change Earth’s orbital speed. You can hold the path fixed and calculate the acceleration it requires, then launch Earth at the same speed and let gravity determine the path.

Save [Earth Orbit Lab (HTML, 12.26 MB)](Earth_Orbit_Lab.html) and open the file in a browser with JavaScript and Canvas 2D. The lab works offline without a server, account, or installation. The file includes the orbit data, star catalog, Earth image, and font. If you share it, keep the [Hipparcos attribution and noncommercial license](#sky-data-and-notices) with it.

[Change orbital speed](#change-earths-orbital-speed) · [Run other experiments](#try-it) · [Move the cameras](#reading-and-moving-the-cameras) · [Check the equations](#numerical-models) · [Build and test the lab](#build-and-test-the-lab)

## Change Earth’s orbital speed

**Launch speed** appears when you choose **Fixed path** or **Free motion** in **Orbit**. The default **Dated reference** gets Earth’s speed from the selected date. **Playback** controls how fast the simulation clock advances.

### Double the speed on a circular path

1. Select **Reset**. The lab pauses at January 4, 2025, 13:28 Coordinated Universal Time (UTC).
2. In **Orbit**, set **Trajectory** to **Fixed path · constant speed**.
3. Set **Starting geometry** to **1 AU circular benchmark**. Leave **Central body** set to **Star** and **Solar masses** set to `1`. One astronomical unit (AU) is 149,597,870.7 km.
4. Under **Launch speed · km/s**, select **1×**. Compare **Required |a|** with **Gravity available**.
5. Select **2×**. Check the same two values again.

| Launch speed | Required acceleration (m/s²) | Gravity available (m/s²) | Extra inward acceleration (m/s²) |
| --- | ---: | ---: | ---: |
| 1× (29.785 km/s) | 0.0059301 | 0.0059301 | ≈ 0 |
| 2× (59.569 km/s) | 0.0237203 | 0.0059301 | 0.0177903 |

At a fixed radius `r`, the acceleration required for a circle is `v²/r`. Doubling the speed quadruples that acceleration. Gravity stays the same because you kept the mass and distance fixed. At **1×**, rounding in the calculation can leave a tiny value for **Extra |Δa|**.

### Let gravity determine the path

1. With **2×** still selected, change **Trajectory** to **Free motion · gravity**. The trial restarts at the same position, heading, and launch speed. The lab reports **Escape · outward**.
2. Set **Playback** to **604,800×**. Select **Advance by one playback second** once to advance one simulated week.
3. Check **Center distance**. Earth is now **1.02149 AU** from the star. Select **Swap views** to inspect the departure from the original circle.

The launch speed exceeds the escape speed, which is √2 times the Newtonian circular speed at this radius. In free motion, **Local speed** is the speed a stationary observer at Earth’s location would measure. The **Velocity** meter uses the coordinates of the orbit diagram. These speeds can differ, especially near a black hole.

### Choose a custom speed or repeat a trial

Enter a value in **Launch speed · km/s** and press Tab to apply it. Both modes accept zero. **Fixed path** accepts speeds up to the speed of light, `c = 299792.458 km/s`. **Free motion** requires a speed below *c*.

| To do this | Use this control |
| --- | --- |
| Repeat the launch with the current settings | Select **Restart**. Changes to the launch speed or central mass also restart the trial at its original date. |
| Choose a new baseline speed | Change **Starting geometry**. **1×** uses the speed on the selected date for **DE442s at launch date**, or the Newtonian circular speed for one solar mass for the 1 AU benchmark. |
| Start at a different time | Edit **Date & time · UTC** or select **Now**. The trial starts at the new time and returns to the baseline speed. |
| Return to the predicted orbit at the launch date | Set **Trajectory** to **Dated reference · JPL**. |
| Restore the example date, cameras, and spin | Select **Reset**. Any imported star catalog stays active until you restore the original or close the page. |

## Try it

Each experiment starts with **Reset** so you can reproduce the results with playback paused. When you first open the lab, it uses your computer’s clock and starts playback at **3,600×** unless you’ve enabled reduced motion.

### Check Earth’s motion on a specific date

1. Select **Reset** and read the three meters. At January 4, 2025, 13:28 UTC, Earth’s speed is **30.293 km/s**, its acceleration is **0.006151 m/s²**, and its distance from the Sun is **0.98333 AU**.
2. In **Orbit**, expand **ICRF components** to inspect the position, velocity, and acceleration along the three nonrotating axes of the International Celestial Reference Frame (ICRF).
3. Compare the acceleration meter with **Solar gravity only**, which reads **0.0061329 m/s²**.

The dated values are predictions from the Jet Propulsion Laboratory (JPL) DE442s ephemeris, a record of calculated positions over time. The full acceleration includes Earth’s motion around the shared center of mass of Earth and the Moon and the effects of other bodies. To find the residual acceleration, subtract the gravity vector from the full acceleration vector before taking the magnitude.

To check playback, advance 10 times at **1×**. Select **Reset**, set **Playback** to **10×**, and advance once. Both runs reach 13:28:10 UTC with the same position, velocity, and acceleration.

### Release an object from the equator

1. Select **Reset**, open **Surface**, and leave **Latitude** at `0` degrees. If the marker is on the far side of Earth, change **Longitude** to bring it into view.
2. Select **Sidereal**, then **Release object**. The lab reports **Ground contact**.
3. Select **75 min**, then **Release object** again. Changing the spin period or location clears the previous release.
4. Set **Playback** to **600×** and select **Advance by one playback second** once.

After 10 simulated minutes, the lab reports **Airborne** and a height of **438.820 km**. The marker keeps turning with Earth. The object starts with the marker’s full velocity and receives no extra push.

To check the effect of latitude, enter `90` or `-90`. The spin acceleration falls to zero at either pole. If **Release object** is unavailable, check the explanation in **Surface** or return to the [dated reference](#check-earths-motion-on-a-specific-date).

### Watch the same release from two positions

1. Reset. In **Surface**, set latitude to `0` and longitude to `-60` (60° west). Select **75 min** and **Release object**.
2. Ctrl-click the overlapping points and choose **White object**. On a touchscreen, choose **Camera → Orbit target → Object**. Leave **Tracking** on **Follow**. The probe starts **23,325.241 km** from the object.
3. Advance one playback second at **600×**. The distance stays fixed while the probe travels with the object. With playback paused, **Shift-drag** right. The object moves left in the image. Scroll forward to approach it, then **Ctrl-drag** to orbit it at the new distance. The lens stays at **41°**. Inspect the Earth-relative coordinates in **Camera → Set position · km**.
4. Repeat from Reset with the same site, release and playback step. Before advancing, choose **Aim only** and keep the **Earth · nonrotating** position lock. The probe turns to face the moving object. Its Earth-relative coordinates stay fixed and the distance to the object changes.

Both runs give **Airborne** and **438.820 km** above Earth after ten simulated minutes. Compare the height in **Surface** with the distance in the camera label. The measurements use different origins.

### Compare a circular path with a light pulse

1. Select **Reset**. In **Orbit**, choose **Fixed path · constant speed** and **1 AU circular benchmark**.
2. Select **c**, then **+1 AU / c**. The outward pulse travels 1 AU in about 499.005 seconds.
3. Select **Restart**, then **+1 lap**. After 3,135.34 seconds, the hypothetical Earth returns to the launch point. Light has traveled 2π AU straight outward.

This illustration uses a single external clock in flat spacetime. A massive body cannot travel at *c*. At that speed, the lab keeps the diagram visible and marks the moving clock and the corresponding observer’s sky as undefined.

### Compare two clocks at 80% of the speed of light

1. Select **Reset**. In **Orbit**, choose **Fixed path · constant speed** and **1 AU circular benchmark**.
2. In **Launch speed · km/s**, enter `239833.9664` and press Tab.
3. In **Sky**, turn on **Special relativity**.
4. Set **Playback** to **60×** and select **Advance by one playback second** once.

**Probe clock** reads **36 s**. **Orbit clock** reads **60 s**. The probe travels with Earth at 0.8c, while the overview camera stays fixed relative to the central body. Turn off **Special relativity** to compare the static clock rates at the same instant.

### Test circular orbits near a black hole

1. Select **Reset**. In **Orbit**, set **Trajectory** to **Free motion · gravity**.
2. Select **ISCO at 1 AU**. The lab places the innermost stable circular orbit (ISCO) at 1 AU by setting the black hole’s mass to about 16,885,112 solar masses. Check that **Local speed** is 149,896.229 km/s, or 0.5c.
3. Expand **Gravity & clocks**. **Earth dτ/dt** is about 0.7071. For each second on a distant clock, about 0.7071 seconds pass on a clock moving with Earth.
4. In **Solar masses**, enter `12000000`, then select **Circular speed**. The lab reports **Stable circle**. Repeat with `20000000` to get **Unstable circle**.

An exact circular solution stays circular even when unstable. Change the launch speed slightly to see how the orbit responds. To test capture, select **ISCO at 1 AU** again, enter `0` for **Launch speed**, and advance once at **86,400×**. The calculation stops just outside the horizon.

### Identify both images of Sirius

1. Select **Reset** and open **Sky**. If you imported a catalog, expand **Catalog & local corrections** and select **Restore 1997** to reproduce the values below.
2. Select **Sirius lens experiment**. This starts a new black hole trial with the main camera stationary at three Schwarzschild radii. The shadow spans **90°**.
3. Select either outlined image. Both identify Sirius by its Hipparcos catalog number, **HIP 32349**. The catalog gives a parallax of **379.21 ± 1.58 milliarcseconds (mas)**. The lab estimates a distance of **8.60 ± 0.04 light-years**.
4. Turn **Gravitational lensing** off and on. The image positions change while the selected star, catalog distance, and trajectory stay the same.

You can also enter `32349` in **HIP number** and choose **Select** or **Aim**. If **Main view** reports **Outside or blocked**, try **Aim** or move the camera to see around a foreground body. **Special relativity** has no motion effect on the stationary camera in this example.

## Reading and moving the cameras

### Quick camera

Use the shortcuts directly in either view. The Earth probe starts aimed at Earth and the Orbit overview at the central body. Try scrolling immediately after **Reset**. The probe’s distance from Earth changes while the lens stays at **41°**.

| Gesture | What changes |
| --- | --- |
| **Ctrl-click** | Select Earth, its locator ring, the central body, the pink marker or the white object. Choose one if the points overlap. |
| **Shift-drag** left or right | Move the camera sideways in a straight line. The viewing direction stays fixed, so the target moves across the image. Vertical motion has no effect. |
| **Ctrl-drag** | Face the selected target and orbit it at a fixed distance. With no selection, start on a single target to select and orbit it. Otherwise the camera orbits the body it’s aimed at, defaulting to Earth for the probe and the central body for Orbit. |
| **Scroll** | Move toward the target or back away along the line to it, even after moving sideways. Scrolling uses the aimed body until you select a target. In free aim with no target, scrolling zooms at the pointer. |

The green **Probe** dot in **Orbit** shows the probe camera’s projected position. Near Earth the two positions can fall within the same pixel. Only the label is offset. Select **Camera → L3** to see the dot move to the opposite side of the Sun. If you see **Probe off screen**, widen the Orbit view or reset that camera. A plain click on the globe changes the site and clears the release. Catalog stars have separate identification and aiming controls in **Sky**.

### Tracking and advanced controls

Initially the probe keeps a fixed offset from Earth in nonrotating axes and the overview stays fixed relative to the central body. Both views share one simulated instant. Each keeps its own position, aim, lens, target, tracking mode and clock, even while hidden. Neither starts with an explicit orbit selection.

The label in each active view gives the target, tracking mode and distance in kilometers. For Earth and the central body this is distance to the center. **Follow** travels with the target at the chosen distance. **Aim only** restores the previous position lock at the current location and keeps looking at the moving target. Changing modes leaves the lens and instantaneous position alone.

| Task | Controls |
| --- | --- |
| Edit the other camera | Select **Swap views**, then open **Camera**. Use **Toggle inset** to hide or show the smaller view. |
| Choose a target or mode without Ctrl | Use **Orbit target** and **Tracking** in **Camera**. Swap views to edit the inset. |
| Orbit a selected target | Once selected, a plain drag, one finger or the arrow keys also orbit the target. Horizontal and vertical movements change the viewing direction at fixed distance. |
| Change distance | Press Page Up or Page Down, or use **Move closer** and **Move farther**. Like scrolling, these scale clearance above a body or distance to a point. |
| Stop tracking | Press Escape in the focused view or choose **None**. The current view stays in place. |
| Aim without an orbit target | Drag or press the arrow keys. **Aim at** can keep Earth or the central body in sight without activating orbit controls. |
| Pan the image | Drag with the right mouse button or slide two fingers together. The camera stays in place. |
| Zoom optically | Pinch, use **Zoom in**, **Zoom out**, the `+` and `−` keys, or choose a **Lens** preset. |
| Move the camera | Set **Move step · km**. Focus the view and press W or S for forward or back, A or D for left or right, and Q or E for up or down. |
| Enter a position | Pause, choose **Position lock**, expand **Set position · km**, enter X, Y, and Z, and select **Apply position**. |
| Restore the main view | Select **Reset main camera**. |

Repositioning a camera or changing its motion restarts only that camera’s clock. Aiming, optical zoom, pan and view swaps preserve the clocks. Camera controls leave Earth’s trajectory, site and release unchanged at a given instant.

The [travel checks](src/travel.js) examine the entire drag arc or movement segment. A step that crosses Earth, the central surface or event horizon, the selected point or the 10¹² km travel limit is rejected. Reverse the move or take a shorter step. For example, **Move closer** from 100 km above Earth leaves 90 km of clearance. The distance display includes Earth’s radius. Black hole travel uses the physical horizon even when the apparent shadow is larger.

If Earth blocks a target, the label reports **Behind Earth** and tracking continues. If a release disappears or a playback sample puts the observer inside a body, tracking stops with a message. The camera uses its last safe position if still valid. A fallback position 3 AU above the origin on the ICRF Z axis is available if that position has also become unsafe.

### Interpret the diagram

Earth’s diameter spans about 0.082 pixels when a 1,920-pixel view covers 2 AU. Select the locator ring to aim at Earth. The ring, glow, surface marker, and arrows are visual aids. The arrow scales apply before projection, so a vector pointing toward the camera appears shorter. Use the meters to compare magnitudes.

The renderer subtracts the camera’s position in double precision before projecting the scene. It measures the field of view along the shorter image axis. The Earth image shows August 2004 in every season. The atmosphere and day and night shading are illustrative.

The reference line samples one Julian year near the selected date, within the available date range. In free motion, the trail keeps up to 2,400 sampled positions. Playback can change the spacing between these points.

### View Earth from a Lagrange point

In **Camera**, select **L3**. The Sun blocks Earth. Set **Move step · km** to `3000000` and select **Move right** to see around the Sun.

The **Earth · nonrotating** and **Sun · nonrotating** locks use ICRF axes. **Sun · rotating with Earth** uses the direction from the Sun to Earth, the transverse direction in the orbit plane, and the orbit normal.

The [Sun–Earth Lagrange points](https://science.nasa.gov/solar-system/resources/faq/what-are-lagrange-points/) use the circular restricted three-body model. The presets scale with the current separation and retain the reference mass ratio. Treat them as geometric landmarks when you change the orbit or field. Equilibrium depends on the assumptions of the circular model.

With unit separation and `m = GMₑ/(GM☉ + GMₑ)`, the lab solves the following equation for L1, L2, and L3 in the intervals (0, 1), (1, 2), and (−2, 0), respectively.

```text
x − m − (1 − m)x/|x|³ − m(x − 1)/|x − 1|³ = 0
```

L4 is at (1/2, √3/2, 0), 60° ahead of Earth.

## Numerical models

The lab predicts motion under the assumptions you select. The diagrams show calculated positions. They can't establish which model matches an observation without independent measurements.

### Dated orbit and time

The [reference calculation](src/reference.js) uses the [JPL DE442s ephemeris](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/) to find Earth’s center relative to the Sun’s center at the same instant. In JPL target/center notation, the position in kilometers is `(399/3) + (3/0) − (10/0)`.

- `399/3` gives Earth’s position relative to the Earth–Moon center of mass.
- `3/0` gives that center’s position relative to the solar system’s center of mass.
- `10/0` gives the Sun’s position relative to the same origin.

The lab differentiates the same [type 2 Chebyshev polynomials](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html) for velocity and acceleration. It divides the first derivative by the record’s half-width in seconds and the second derivative by the square of that half-width. The state is geometric. The lab applies no light delay, aberration, or additional force correction to these vectors.

The supported interval runs from `2000-01-01T00:00:00Z` through `2100-12-31T23:59:59.999Z`. The lab stops at the date limit. On the fixed DE442s path, faster travel can exhaust the available path before the simulation clock reaches that limit.

The [NAIF0012 time data](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls) give the difference between International Atomic Time (TAI) and UTC as 32 to 37 seconds over the supported interval. Terrestrial Time (TT) is 32.184 seconds ahead of TAI. The lab iterates the periodic correction from TT to Barycentric Dynamical Time (TDB) three times. It assumes no additional leap seconds after January 1, 2017. The browser clock skips explicit `23:59:60` labels. Trial dates count nominal seconds from launch.

For the globe, the lab approximates Earth rotation time (UT1) with UTC and uses the [initial rotation angle at J2000](https://github.com/liberfa/erfa/blob/master/src/era00.c). The fixed J2000 north pole and the JPL orbit plane determine the tilt. The display omits polar motion, precession, nutation, and variations in day length.

### Constants and units

The experiments use [JPL’s astrodynamic parameters](https://ssd.jpl.nasa.gov/astro_par.html). The gravitational parameter `GM` is the product of the gravitational constant and the body’s mass.

| Quantity | Value |
| --- | ---: |
| Astronomical unit | 149,597,870.7 km |
| Speed of light in vacuum, *c* | 299,792.458 km/s |
| Day | 86,400 s |
| Julian year | 365.25 days |
| Mean sidereal day | 86,164.09054 s |
| Sun’s gravitational parameter, GM☉ | 132,712,440,041.27942 km³/s² |
| Earth’s gravitational parameter, GMₑ | 398,600.435507 km³/s² |
| [Earth’s equatorial radius](https://ssd.jpl.nasa.gov/planets/phys_par.html), R | 6,378.1366 km |
| [Nominal solar radius](https://arxiv.org/abs/1510.07674) | 695,700 km |

The dated predictions already incorporate the [DE442 constants](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de442_tech-comments.txt), including GM☉ = 132,712,440,041.253311 km³/s² and GMₑ = 398,600.435544 km³/s². The lab uses the equatorial radius for the entire spherical Earth. Every modeled star keeps the nominal solar radius when you change its mass. The lab omits stellar structure.

### Fixed path

For the circular benchmark, start with `v = √(GM☉/r)` at `r = 1 AU`. The result is 29.784692 km/s. At that speed, `v²/r` gives 0.005930084 m/s². At twice that speed, the circle requires 0.023720334 m/s², about 0.01779025 m/s² more than gravity supplies.

On a general curve, the relevant radius is the **local radius of curvature**. The [fixed path calculation](src/trial.js) advances the reference time parameter λ along the curve at `dλ/dt = v/|v_ref(λ)|`, where *v* is the chosen speed. It removes the tangential component of the reference acceleration and multiplies the remaining vector by `(v/|v_ref|)²`. Subtracting the central gravity vector gives the extra acceleration required to maintain that motion.

The fixed path is a kinematic illustration. The light pulse and moving clocks use flat spacetime even when you enable the lensing overlay. You can check the light travel times with `1 AU/c = 499.004784 s` and `2π AU/c = 3135.339526 s`.

### Surface motion and contact

The surface marker is a distance `ρ = R cos(latitude)` from the rotation axis. For a steady period *T*, its acceleration toward the axis is `(2π/T)²ρ`. At the equator, the mean sidereal period gives 0.033916 m/s². Halving the period quadruples that acceleration. You can set **Minutes per turn** from `1` to `4320`. Changing the period preserves the current orientation and starts a new steady rotation without modeling spin-up.

For ordinary speeds and weak gravity, the lab adds the spin and orbital vectors in the same nonrotating frame. If **q** is the marker’s displacement from Earth’s center and **ω** is the angular velocity, the spin terms are `ω × q` for velocity and `ω × (ω × q)` for acceleration. The total describes the marker’s motion. Apparent weight depends on the local support force.

At the equator, the outward support force reaches zero when `(2π/T)²R = GMₑ/R²`. Solving for the period gives `T = 2π√(R³/GMₑ) = 84.489056 min`. This is the contact threshold for an ideal sphere. It doesn't predict when a planet would break apart.

The [release model](src/surface.js) follows the object relative to Earth’s translating center. The external acceleration common to both cancels. Ground contact supplies support and static friction. Above local circular speed, release occurs at the closest point of the orbit. The universal Kepler equation gives the subsequent elliptical, parabolic, or hyperbolic motion. A returning object sticks on contact. The calculation omits air, deformation, differential external forces, rolling, and sliding.

The lab disables release if any of these conditions apply.

- The fixed path requires more than 10⁻¹⁰ km/s² of extra acceleration.
- The estimated radial tide exceeds 1% of Earth’s surface gravity.
- The launch speed, center speed, or local spin speed exceeds 0.01c.
- The central field satisfies `GM/(rc²) > 10⁻⁴`.

These limits describe where the lab uses the approximation. In fast or strong-field trials, the lab reports local spin separately from coordinate acceleration. The tidal estimate `2GM R/r³` gives a scale for disruption. [Actual tidal effects depend on the body and trajectory](https://arxiv.org/abs/1611.03036).

### Free motion and capture

The [free motion calculation](src/relativity.js) treats Earth’s center as a test particle in the [Schwarzschild exterior](https://arxiv.org/abs/1903.12486) of a nonrotating body. The diagram plots the areal radius *r* and orbital angle φ in a plane. The meters show changes with respect to a distant clock’s coordinate time *t*. A freely falling accelerometer reads zero even when the coordinate velocity changes.

Let `μ = GM`, `rₛ = 2μ/c²`, and `f = 1 − rₛ/r`. A stationary observer at launch measures the radial and transverse velocity components `vᵣ` and `vₜ`. For launch speed *v*, the Lorentz factor is `γ = 1/√(1 − v²/c²)`. The conserved energy per unit rest energy is `E = γ√f`, and the angular momentum per unit mass is `L = γrvₜ`.

The solver tracks proper time τ on a clock moving with Earth and radial velocity `u = dr/dτ`. It starts with `u = E vᵣ` and uses these equations.

```text
dτ/dt = f/E
dr/dτ = u
du/dτ = −μ/r² + (L²/r³)(1 − 1.5 rₛ/r)
dφ/dτ = L/r²
```

The local circular speed is `√(μ/(r − rₛ))`. At the [innermost stable circular orbit](https://ocw.mit.edu/courses/8-033-relativity-fall-2006/5dae4a0c2d69b367951ddea5e17a2cea_schwarzschild.pdf), `r = 3rₛ`, so the local speed is 0.5c and `dτ/dt = 1/√2`. Bound energy alone doesn't rule out capture.

The fourth-order Runge–Kutta solver chooses steps in coordinate time based on the trajectory. It shortens them near the horizon and uses a separate partial step to display intermediate times. It bisects the first crossing of a stellar surface or the capture cutoff at `1.000001 rₛ`. The cutoff keeps the calculation outside the horizon, which the particle approaches only asymptotically in coordinate time. A 30,000-step limit stops an overlong advance.

### Camera clocks and the apparent sky

Each camera’s [velocity calculation](src/observer.js) accounts for the rotation of its axes and any change in the scale of a Lagrange preset. To find local speeds, divide the radial coordinate speed by *f* and the transverse coordinate speed by √*f*. The static clock rate is √*f*. Turning on **Special relativity** gives the moving rate `√f/γ`. The dated reference uses an illustrative solar field for the clocks without changing the JPL trajectory.

When following the marker or an object in contact, the offset **d** rotates with Earth. The observer velocity is the target velocity plus **ω** × **d**. An airborne object carries a fixed offset in nonrotating axes. On return, rotation resumes from that offset without a position jump. Drag speed contributes no velocity. The clocks and apparent sky use the same observer state.

To check the [flight velocity](src/surface.js), take **u** along the launch radius and **w** along the initial surface velocity. With eccentricity *e*, true anomaly *ν* and semilatus rectum *p* = R(1 + *e*), the orbit has radius *r* = *p*/(1 + *e* cos *ν*). Differentiating **q** = *r*(cos *ν* **u** + sin *ν* **w**) with *r*² d*ν*/dt = √(GMₑ *p*) gives √(GMₑ/*p*)[−sin *ν* **u** + (*e* + cos *ν*) **w**]. Add Earth’s center velocity to obtain the object’s velocity in the diagram.

The lab integrates both rates with the trapezoidal rule. Samples are at most 6 hours or 0.04 local dynamical times apart, whichever is shorter. A rotating offset limits steps to 0.04 radians of spin. During flight, the step also resolves the object's Earth-relative motion and splits at contact to account for the new observer velocity. These are sampled playback checks. Extremely brief crossings between samples can go undetected. Elapsed time becomes undefined if an update reaches 20,000 samples. Clocks and skies are unavailable inside a body, at or inside the horizon, at local speeds at or above *c*, or when following a marker whose spin is only a local estimate.

For a direction **n** toward a star and a local velocity **β** in units of *c*, the [relativistic frequency ratio](https://www.fourmilab.ch/etexts/einstein/specrel/www/) is `D = γ(1 + n·β)`. At 0.8c, the ratio is 3 straight ahead and 1/3 directly behind. Aberration moves a star initially perpendicular to the direction of travel to 36.87° from forward.

The lab applies aberration once, after lensing. It approximates color by shifting the catalog’s B−V color index by `−2.5 log₁₀ D` and illustrates brightness with a clipped `D⁴` factor. The display omits spectral response and gravitational frequency shifts.

### Gravitational lensing

For a stationary observer, the [shadow half-angle](https://arxiv.org/abs/1804.04898) satisfies `sin α = (3√3/2)(rₛ/r)√f`. Inside the photon sphere, use the obtuse solution. The shadow spans 90° at `3rₛ` and 180° at `1.5rₛ`. A stellar surface outside the photon sphere blocks rays that graze it.

The [lens calculation](src/lens.js) uses the [light ray equation](https://arxiv.org/abs/1511.06025) `u″ = −u + 1.5u²`. Here `u = rₛ/r`, and the derivatives are with respect to azimuth. The lab traces rays to infinity, directly or through their closest approach. It records the angle swept by each ray in an 800-interval table with more samples near capture.

For a star at angle Φ from the outward radial direction, the lab looks up rays that sweep Φ and 2π − Φ. These give the primary and first secondary images. At exact alignment behind the lens, the lab samples a ring. The shadow and star directions undergo the same transformation for a moving observer.

The lab dims secondary symbols for readability. It omits higher-order images, finite stellar sizes, magnification, arrival-time differences, and bending of the foreground Earth and annotations. At extreme zoom or with a very small lens, you might see interpolation errors or images too close together to distinguish.

## Sky data and notices

### Star positions and distances

The bundled sky contains 61,701 stars through visual magnitude 8.5. **Astrometry** identifies the catalog edition for the selected star. **Simulated UTC** is the date for which the lab calculates the star’s direction.

The lab starts at catalog epoch J1991.25 in the International Celestial Reference System (ICRS). It adds the proper motion in the star’s tangent plane, including the catalog’s cosine factor for declination. For positive parallax, it subtracts the observer’s displacement scaled by parallax, then normalizes the direction. The Sun approximates the solar system’s center of mass. The calculation omits radial velocity, changes in light travel time, binary acceleration, and covariance propagation.

For a parallax *p* in radians and uncertainty σ, the estimated distance from the solar system in light-years is `d = 1 AU/(c × 1 Julian year × p)`. The first-order uncertainty is `d × σ/p`. The lab reports a distance only when the parallax is positive and `0 < σ/p ≤ 0.2`. Otherwise, **Distance** reads **Unavailable**. The bundled sample has 868 nonpositive parallaxes. Even near the 20% cutoff, inverse parallax can give biased estimates. See [Bailer-Jones on estimating distances from parallaxes](https://arxiv.org/abs/1507.02105).

### Import the 2007 Hipparcos reduction

The redistribution terms for [van Leeuwen’s 2007 reduction, I/311](https://vizier.cfa.harvard.edu/ftp/cats/I/311/ReadMe), remain unconfirmed. You can load a local copy for the current session.

1. If you don’t have the file, download the [corrected September 2008 catalog (gzip)](https://vizier.cfa.harvard.edu/ftp/cats/I/311/hip2.dat.gz) while online.
2. In **Sky**, expand **Catalog & local corrections** and select **Import hip2.dat**. Choose `hip2.dat.gz` or the uncompressed fixed-width file `hip2.dat`. If the browser can’t decompress gzip, extract the file first.
3. Check the number of updated stars. The full file from September 15, 2008, matched all 61,701 stars in the sample. For a matched star, **Astrometry** reads **I/311 · 2007**.
4. Optional. Select **Restore 1997** to return to the bundled catalog.

The importer checks field formats and ranges, duplicate identifiers, and agreement of positions within 0.001 radians at the same epoch. It accepts a subset with at least one match. For each match, it replaces the position, proper motion, parallax, and parallax uncertainty together. It keeps the original photometry and all unmatched stars. An invalid import restores the 1997 sky. The file size limit is 40 MB, including after decompression.

### Attribution and licenses

- **Star catalog.** European Space Agency (ESA), *The Hipparcos and Tycho Catalogues*, 1997, ESA SP-1200, via CDS VizieR [I/239](https://vizier.cfa.harvard.edu/ftp/cats/I/239/ReadMe). The lab filters records by magnitude and position availability, repacks selected columns, and joins parallax uncertainties. Keep the attribution and [CC BY-NC 3.0 IGO license](https://creativecommons.org/licenses/by-nc/3.0/igo/) with the extract and standalone HTML. The license limits reuse to noncommercial purposes.
- **Star names.** International Astronomical Union (IAU), Division C Working Group on Star Names, [IAU Catalog of Star Names](https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt), April 4, 2022, CC BY. The lab matches names by Hipparcos number.
- **Earth image.** [NASA Blue Marble with topography and bathymetry](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/), August 2004, from the Lunar Parallax assets.
- **Font.** [Inter](https://rsms.me/inter/) under the [SIL Open Font License](../flat-earth-moon-face/assets/INTER-LICENSE.txt). The HTML includes the license text.

<a id="build-verification-and-data-refresh"></a>

## Build and test the lab

If you only want to run an experiment, open [the standalone HTML file](Earth_Orbit_Lab.html). To change the lab, use a checkout of the repository. Run the commands in this section from the `earth-orbit-lab` directory with Node.js 22.12 or later and npm. See the [implementation checklist](PLAN.md) for the acceptance criteria.

### Build the standalone file

Edit the [page template](src/index.html), [styles](src/style.css), or [JavaScript modules](src/main.js). The template requires a build. Each build replaces `Earth_Orbit_Lab.html`.

Install the version of esbuild pinned in the lockfile, then run the numerical tests and build the lab.

```sh
npm ci
npm run check
```

The first installation typically needs a connection. After installation, the tests and build work offline. A successful build prints the size of the standalone file. To verify it, open the generated file in a browser and [double the orbital speed](#double-the-speed-on-a-circular-path).

- To run only the numerical tests, run `npm test`. You can run them without installing packages.
- To rebuild only the HTML, run `npm run build`. The [build script](scripts/build.js) checks the orbit records, parallax uncertainties, and shared assets from Celestial Motion Lab and Lunar Parallax. If it reports `Check asset`, compare the named file with the [recorded checksums](#file-checksums) and restore the expected version.

The renderer uses Canvas 2D and calculates where each viewing ray meets Earth’s surface. It runs without WebGL, at the cost of more CPU work, especially when both cameras show gravitational lensing. If the browser can’t initialize Canvas 2D, the page displays guidance. If the star catalog fails to load, the orbit remains available.

### Test the offline file in Chromium

Use a Python environment where `python` starts Python 3. If Playwright and Chromium are missing, install them with an internet connection.

```sh
python -m pip install playwright
python -m playwright install chromium
```

Run the [browser suite](tests/browser.py) against the generated HTML.

```sh
python tests/browser.py
```

The suite copies only the HTML to a temporary directory and opens it from a local file URL with networking disabled. It checks playback, circular launches, both Sirius images and the sky switches. Camera checks cover direct translation and orbit, scrolling toward an off-center object, the probe locator at Earth and L3, both modes of the equatorial release, target picking, hidden views, obstruction, travel limits, clock resets and optical zoom. It also checks invalid input, graphics and catalog failures, keyboard focus, pointer controls, emulated touch and pinch, and reduced motion.

Optional. To test a full catalog import, set the `HIP2_FILE` environment variable to the local path of the [corrected catalog](#import-the-2007-hipparcos-reduction) before running the browser suite. The numerical tests use synthetic fixed-width records for import checks.

The quick camera checks ran on Windows with Node.js 24.15.0, Python 3.14.4, Playwright 1.66.1 and headless Chromium 149.0.7827.55. The browser suite used 1440 × 900, 820 × 1024, 390 × 844 and 320 × 720 viewports. Earlier offline checks in Firefox 159 and WebKit 27.2 covered the release, plain orbit drag, mode switch and Escape. The new shortcuts remain unverified in those browsers, on physical touch devices and with assistive technology.

### Independent checks

#### Dated orbit

The [reference tests](tests/reference.test.js) compare the lab with [CSPICE geometric states](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/cspice/spkgeo_c.html) from the same DE442s kernel. The [14 test cases](tests/spice.json) cover dates near perihelion and aphelion, both date limits, leap second changes, and both sides of 4-day and 16-day record boundaries.

| Quantity | Maximum difference | Test limit |
| --- | ---: | ---: |
| Position | 3.10 × 10⁻⁸ km | 4 × 10⁻⁵ km |
| Velocity | 1.08 × 10⁻¹⁴ km/s | 10⁻¹¹ km/s |

These limits allow for a 1 µs difference in time at 31 km/s and 6.2 × 10⁻⁶ km/s², plus floating-point rounding. At the reset instant, the model gives 147,103,686.342 km, 30.292825 km/s, and 0.006151433 m/s² before rounding to the meter precision.

To check acceleration independently, the tests calculate `[v(t + h) − v(t − h)]/(2h)` from CSPICE velocities. The error decreases approximately as *h*² until subtraction noise dominates.

| Half-width *h* (s) | Maximum difference (km/s²) | Test limit (km/s²) |
| ---: | ---: | ---: |
| 3,600 | 1.29 × 10⁻¹² | 2 × 10⁻¹² |
| 600 | 3.58 × 10⁻¹⁴ | 10⁻¹³ |
| 60 | 6.20 × 10⁻¹⁶ | 10⁻¹⁴ |
| 10 | 5.55 × 10⁻¹⁶ | 10⁻¹⁴ |

The [recorded Horizons query and vectors](tests/horizons.txt) use Earth `399`, center `500@10`, ICRF axes, TDB epochs, kilometers and seconds, and `VEC_CORR=NONE`. [JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) returned **DE441**. Across four dates, the two ephemerides differed by 3.16 to 17.08 m in position and up to 3.37 × 10⁻⁹ km/s in velocity. The regression limits of 20 m and 4 × 10⁻⁹ km/s round those maxima upward. This comparison measures agreement between versions. It can’t establish absolute accuracy.

#### Trajectories, stars, and clocks

- **Free motion.** For a launch at the Newtonian circular speed at 1 AU around one solar mass, the [relativistic and Newtonian solutions](tests/gr.test.js) differed by 25.3 m after one day. A fractional speed correction of order `GM/(rc²)` accounts for this scale. In the strong gravity test, halving the step size reduced successive position differences from 7.94 km to 0.505 km to 0.0317 km, consistent with fourth-order convergence. The finest energy residual was 1.21 × 10⁻¹⁴ and the relative angular momentum residual was 2.22 × 10⁻¹⁶.
- **Star positions.** The [catalog tests](tests/catalog.test.js) independently estimate right ascension and declination for HIP 32349 and HIP 71683 at Julian years 2000 and 2100. The tolerance allows for the squared angular displacement omitted by the first-order estimate.
- **Light paths.** An [independent integration over inverse radius](tests/lens.test.js) checked 24 rays. The largest angular difference was 5.38 × 10⁻⁵ radians. The limit of 1.2 × 10⁻⁴ radians allows roughly twice that difference.
- **Repeatability.** The [simulation tests](tests/simulation.test.js) sampled the same 80 simulated days in 24 and 60 frames. Both runs gave identical final vectors, surface state, and camera clocks.
- **Tracking.** The [observer tests](tests/observer.test.js) compare velocity with centered position differences and halve the clock step through flight and return. The 10,000-second release also gives identical camera readings in one step, 24 frames and 60 frames.
- **Clock correction.** In the 1 AU ISCO example the stationary overview is 3 AU from the black hole. Its one-day elapsed time is 86,400 √(8/9) = **81,458.70119 s**. Integrating over the actual differences between timestamps removes the rounding drift in the previous **81,458.70127 s** result.

The tests also cover invalid inputs, polar rotation, ground contact, return, parabolic release, capture, zero mass, invalid observer speeds, and the speed of light. For rounded benchmark values, the tolerance is half a unit in the last displayed place.

<a id="occasional-online-refresh"></a>

## Refresh the reference data

The repository includes the inputs for routine builds. Use these maintenance procedures only to regenerate data or test fixtures. Run the commands from `earth-orbit-lab`. The release inputs were verified on December 27, 2026 (UTC).

### Regenerate the orbit records

The [reference script](scripts/reference.py) replaces the orbit extract, metadata, and test fixtures. It contacts Horizons even if you already have the kernels. Review the resulting changes to the source version and query timestamp.

1. Install the versions used to generate the release data.

   ```sh
   python -m pip install spiceypy==8.4.0 numpy==2.5.5
   ```

2. Generate the records and independent vectors.

   ```sh
   python scripts/reference.py
   ```

3. Check the [record offsets and checksum](assets/records.json), [CSPICE samples](tests/spice.json), and [Horizons response](tests/horizons.txt). Run `npm run check` and `python tests/browser.py`.

The script downloads [de442s.bsp](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de442s.bsp) (February 6, 2025) and [naif0012.tls](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls) (July 14, 2016) into `.cache` or uses existing copies. It verifies both hashes. The [kernel merge record](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de442s.mrg) covers December 26, 1849, through January 22, 2150, in TDB.

The script reads the kernel’s segment summaries and type 2 directories. It copies complete records for `399/3`, `10/0`, and `3/0`, including both boundary records, as little-endian 64-bit floating-point values. If you change kernels, verify the new checksums and review the time constants in [reference.js](src/reference.js).

### Regenerate the star names and uncertainties

The [catalog script](scripts/catalog.js) reads the shared [Hipparcos extract from December 25, 2026](../celestial-motion-lab/assets/catalog.json) and replaces `assets/h16.bin` and `assets/names.json` in Earth Orbit Lab.

1. Download [hip_main.dat](https://vizier.cfa.harvard.edu/ftp/cats/I/239/hip_main.dat) and [IAU-CSN.txt](https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt).
2. Run the script with the two local file paths.

   ```sh
   node scripts/catalog.js "HIPPARCOS_FILE" "STAR_NAMES_FILE"
   ```

   Replace `HIPPARCOS_FILE` with the path to `hip_main.dat` and `STAR_NAMES_FILE` with the path to `IAU-CSN.txt`.
3. Confirm that the script reports 391 names. Check the `h16.bin` checksum, then run `npm run check` and `python tests/browser.py`.

The script verifies the input hashes and joins the H16 parallax uncertainties by HIP number. It writes one unsigned little-endian 16-bit value per shared row, in units of 0.01 mas. The shared extract already contains position (H8 and H9), parallax and proper motion (H11–H13), visual magnitude (V), and color index (B−V).

### File checksums

Use these SHA-256 digests to identify the release files. The optional `hip2.dat.gz` entry identifies the local import tested with the lab.

| File | SHA-256 digest |
| --- | --- |
| `de442s.bsp` | `54d97562a5b094d298b1b8eafa5a2e17e3e010ce85e1a366d07f003ad159323c` |
| `naif0012.tls` | `678e32bdb5a744117a467cd9601cd6b373f0e9bc9bbde1371d5eee39600a039b` |
| `de442s.bin` | `b64a5578cbe0e8b14d16f581b4ac193f42fa90be84b4751c43c5f05867cdb889` |
| `hip_main.dat` | `58ceabb104d647160d9437ce6e513a02a036bb4ad9f8879a5a22fd52943616e0` |
| `hip-v1.bin` | `c11e98dc93773190881685d294e3b1f1b2d2da2e77f3a35dc9871faf511925b3` |
| `h16.bin` | `7077111a0435ab7267ad79183a4b7888bf0a288ff41ec1295061dda71ef939a8` |
| `IAU-CSN.txt` | `84fac0c90f1b19abc491c2793469e0caa7b003ad1bc93a790ca41147010d0eb0` |
| `earth.jpg` | `f76d7b94445e8975a755c849ddaa93ed07b7e01118fb0b7e6bc5546a68c18d5c` |
| `inter.woff2` | `f052ee44c3728dfd23aba8a4567150bc314d23903026fbb6ad089422c2df56af` |
| `hip2.dat.gz` | `8e624f843d4254a9b7c2e8dda8e3158dbe825bf98f6bf3dbbae7f0d0b73d6858` |
