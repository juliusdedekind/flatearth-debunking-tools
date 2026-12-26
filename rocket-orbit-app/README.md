# Launch Lab

Open [index.html](index.html) in a WebGL 2 browser. The application, Earth map, sky, font and effects are bundled into one offline file. Enable hardware acceleration. No local server is needed.

![Launch Lab showing the Kennedy Space Center pad and launch settings](assets/launch-lab.jpg)

## Try a launch

1. Pick **Flat Earth** or **Globe Earth**. Drag the previews to rotate them. The flat scenarios are fictional satire. The globe runs a numerical flight model.
2. Choose **Straight up** to wedge the rocket in the dome or **Curved ascent** to see the impact and explosion. Neither ending includes flooding. The globe has one orbital ascent.
3. Choose **Launch rocket** for the ten-second countdown. Select a playback rate from 0.25× to 100×. Use **Jump to** on wider screens to visit a mission event, or drag the timeline to pause at a particular time.
4. After a collision, use **Impact** for a quarter-speed replay. **Inspect** closes the summary and enables the free camera. The flag restores the summary.
5. On the globe, watch the upper stage cut off and coast. Switch to **Earth overview** to follow the full orbit. The orange line is flight history, cyan is the model prediction, the white marker is the vehicle and the orange marker is the launch site.

For a controlled comparison, enable **Compare models** before launching. Choose either flat flight path. **Time** and **Cameras** link each pair of controls independently. With time unlinked, pause one flight and let the other continue. Relinking time adopts the globe clock and speed. A completed flat mission holds its final scene while the globe continues. The compact footer follows the first playing mission. **Telemetry** shows both columns.

## Controls

| Control | Action |
| --- | --- |
| Drag or arrow keys with the scene focused | Rotate the camera |
| Shift-drag, right-drag or two-finger drag | Pan the local view |
| Wheel, pinch, + or − | Zoom |
| Camera menu and reset icon | Choose one of 11 views and reset its framing |
| Space with the view focused | Pause or resume |
| Sliders next to Mission setup | Adjust the dome, turn and lens parameters before launching |
| Settings | Change graphics, sound mix, explanations, vectors, paths and telemetry visibility |
| Model guide | Review the assumptions and reference links |
| Setup | Return to the launch configuration |

The launchpad and tracking cameras follow the rocket after it gets far from the pad. When a vehicle breaks apart, its onboard and engine views move outside the debris. Sound effects are synthesized locally. Spoken announcements require a local English speech voice. In linked comparisons the first running pane supplies the sound. The external engine mix fades with atmospheric density on the globe.

## Inspect the exhaust

Launch **Globe Earth** and choose **Engine**. Compare the nine booster jets at 60 and 130 seconds. As the modeled ambient pressure falls, the plume spreads and becomes more transparent. At 152 seconds the booster cuts off. At 163 seconds the upper stage lights its single engine. Switch to **Cinematic** to see the plume from farther away.

[The exhaust renderer](src/exhaust.js) uses the recorded pressure, thrust and mission time. Its colors, dimensions and turbulence are illustrative. The effect does not calculate gas temperatures or feed back into the flight model. Seeking to the same time reproduces the flow. Higher graphics presets sample the plume in more detail. High and Ultra add heat shimmer downstream of the engine bells. At 10 seconds in **Cinematic**, the rocket should stay straight while the exhaust ripples.

## How the flights are calculated

[flight.js](src/flight.js) integrates a point mass with the explicit midpoint method at 0.1 s during ascent and 1 s during coast. The solver records immutable flight samples for playback. Rendering, seeking and time acceleration read from the same records. The flight plane starts at 28.608° N, 80.604° W with an eastward heading. The local eastward component of Earth's rotation supplies initial inertial speed.

For radius `r`, radial speed `u` and inertial tangential speed `v`, the globe model uses

- Radial derivative of speed `du/dt = a_up − μ/r² + v²/r`.
- Tangential derivative `dv/dt = a_east − uv/r`.
- Dynamic pressure `q = ρ |v_air|² / 2` and drag `q Cd A`. The effective drag area is 6.6 m² before fairing release and 3.3 m² afterward.
- Energy per unit mass `E = (u² + v²)/2 − μ/r` and angular momentum per unit mass `H = rv`. The perigee and apogee come from these orbital elements. Insertion requires negative energy and both apsides between 200 and 400 km above the reference sphere.

The vehicle is illustrative. Its initial mass is 557,350 kg, including 391,000 kg of booster propellant and 107,000 kg for the second stage. The first stage develops roughly 7.6–8.2 MN with altitude, the second 981 kN. A scheduled pitch maneuver leads into feedback control of radial speed. The solver stops the second burn at local circular speed and checks the resulting orbit. Initial assumptions include a 6,371 km spherical Earth, an atmosphere rotating with the projected spin of Earth, no wind, and no steering out of the launch plane.

The disk substitutes constant downward acceleration, a stationary atmosphere and a hypothetical elliptical shell. The contact solver bisects the first step where the nose crosses the inner surface. Its local height defaults to 100 km. The straight rocket stops at a depth of 35 m, then uses a compressed eight-second final burn. Debris, glass strength, damage and destruction are illustrative effects. The overview exaggerates the disk's height and downrange distance. The local pad, terrain and clouds are artistic reconstructions.

## Reference checks

The event schedule uses the [April 2020 Falcon 9 Starlink timeline](https://spaceflightnow.com/2020/04/22/timeline-for-falcon-9-launch-of-starlink-satellites-4/). Its first cutoff, separation, restart and fairing events occur 152, 155, 163 and 187 seconds after liftoff. The reference flies northeast to a different inclination. This example flies east for a simpler planar comparison.

| Milestone | Reference | Simulation | Test tolerance |
| --- | ---: | ---: | ---: |
| Max Q | 72 s | 63.8 s | 12 s |
| Second cutoff | 535 s | 520.1 s | 20 s |
| Altitude at 60 s | 8.34 km | 9.57 km | 25% |
| Ground speed at 60 s | 287 m/s | 385 m/s | 40% |
| Acceleration including gravity correction at 60 s | 13.94 m/s² | 19.41 m/s² | 40% |

The last three rows use the [Demo-1 webcast data compiled by Shahar603](https://github.com/shahar603/Telemetry-Data/tree/master/DM-1/JSON). The tests also compare 30 and 120 seconds. These broad tolerances catch scale errors. Different payload, thrust, throttle and guidance assumptions produce appreciable differences, especially near Max Q. This tool is for teaching and visual comparison. It is unsuitable for flight design.

The default insertion gives approximately 7.742 km/s inertial speed at 282 km altitude, 277 km perigee, 293 km apogee and a 90.1-minute period. Halving the integration step changes cutoff by about 0.05 s and the apsides by less than 4 km. The test integrates through the next complete revolution with zero thrust. The 2D drag and guidance models omit lift, weather, oblateness, perturbations and long-term orbital decay.

## Build and test

Use Node.js and npm in this folder. Run `npm ci` to restore locked dependencies. Edit `src/` and use `npm run build` to regenerate the standalone file. `npm test` rebuilds and runs the numerical, event, replay and packaging tests. With Python Playwright and Chromium installed, run `python tests/browser.py` for offline user flows and `python tests/graphics.py` for rendering presets and camera checks. Both save screenshots to the ignored `.test-output/` directory.

## Verification and device support

The clean build passed all seven Node tests and the offline Chromium user-flow checks. The browser checks exercised the three outcomes, replay, restart, 100× playback, both comparison pairs, independent clocks and cameras, and linked playback. The graphics checks cover all four quality levels, all 11 camera choices, fullscreen and the neighboring repository tools.

The following short samples used headless Chromium with SwiftShader on Windows. Each interval averages five consecutive animation frames. The browser reported approximately 36 MiB of JavaScript heap at these checkpoints. This excludes GPU memory and is only a rough sample.

| Viewport | Scene | Quality | Mean frame interval |
| --- | --- | --- | ---: |
| 1220 × 780 | Single launchpad | High | 57 ms |
| 1220 × 780 | Dual ascent | Low | 83 ms |
| 810 × 1080 | Single launchpad | Low | 33 ms |
| 390 × 844 | Single launchpad | Low | 20 ms |

Use a hardware-accelerated desktop browser for the best experience. The smaller layouts were checked with touch-enabled browser emulation. Physical phones and tablets, other browser engines, local speech voices and device-specific performance remain unverified. The cloud layer is procedural and glass refraction, blooming and motion blur use screen-space approximations. Select Low or Medium to skip the extra lens effects.

## Credits

- [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) supplies the satellite mosaic, reused from Lunar Parallax. The sky panorama was generated for this project with OpenAI image generation. Rocket, launchpad, atmospheric effects and audio synthesis are project code.
- [JPL astrodynamic parameters](https://ssd.jpl.nasa.gov/astro_par.html), [NASA Glenn's metric atmosphere](https://www.grc.nasa.gov/www/k-12/airplane/atmosmet.html) and [drag equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/) inform the numerical model. The atmosphere above 50 km uses an exponential continuation.
- [Three.js](https://threejs.org/) and [Lucide](https://lucide.dev/) provide the rendering library and interface icons. Their licenses and the [Inter font license](assets/INTER-LICENSE.txt) are included in the standalone HTML.

See the [specification](rocket-orbit-app.md) and [staged plan](PLAN.md).
