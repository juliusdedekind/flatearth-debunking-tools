# Rocket Launch Simulator — Staged Implementation Plan

[Project specification](rocket-orbit-app.md) · [Repository overview](../README.md)

Build one Kennedy Space Center launch that branches into three missions. The first playable build ends with a rocket stuck in the dome. The core release adds the second collision and a verified orbit. The remaining stages turn those missions into a comparison and teaching tool.

**Scope decision.** This plan follows sections 4 and 5 of the Markdown specification. The stuck rocket burns through its remaining fuel. Neither impact causes leaks, rain or flooding. The launchpad water suppression system is still part of liftoff.

## Implementation status

The [offline simulator](index.html) implements all ten stages. See the [README](README.md) for operating instructions, measurements, reference data and test commands. The checkboxes track implementation. Browser checks used desktop, tablet and phone viewport sizes in Chromium. Physical phone and tablet performance remains unverified.

## Milestones

| Stage | Deliverable | Requires | Specification |
| --- | --- | --- | --- |
| 1 | Browser app and model selection | — | §§1–2, 15–16 |
| 2 | Shared Florida countdown and launch | 1 | §§3, 7–9 |
| 3 | **First playable mission** · Straight up | 2 | §§4, 14 |
| 4 | Curved flight, explosion and impact replay | 3 | §§5, 14 |
| 5 | Calculated globe ascent and staging | 2 | §§6, 15 |
| 6 | **All three missions playable** · Verified orbit | 4, 5 | §§6, 8, 14 |
| 7 | Complete flight controls, cameras and telemetry | 6 | §§7–9, 14 |
| 8 | Side-by-side comparison and guided explanations | 7 | §§10–11, 15 |
| 9 | Cinematic visuals, sound and performance tuning | 8 | §§2–6, 12–13, 16–17 |
| 10 | **Release** · Tested build and repository integration | 9 | §§1–17 |

Work in order for a single development track. Stage 5 can start as soon as the shared launch works. Check off tasks as they land and run each stage's acceptance checks before marking it complete.

## Stage 1 — Choose a world

- [x] Follow the neighboring tools' project layout with `src/`, `assets/`, `scripts/` and `tests/`. Provide `npm run build` and `npm test`. Target a static `index.html` with local assets for offline use.
- [x] Start with Three.js and WebGL 2. Separate simulation state, rendering and controls. Use SI units, a fixed simulation step and a camera-relative origin so the same scene can show the launchpad and an entire world.
- [x] Create rotatable previews of the polar disk with ice wall, transparent dome, local Sun and Moon, and the rotating globe. Mark Florida on both. Offer two flat Earth paths and one globe mission.
- [x] Label the dome scenarios as fictional satire and the globe as a physics simulation. Reserve an information panel for assumptions, limitations and sources.

**Acceptance check** — Open the build offline, rotate both previews, select each of the three valid missions and return to the menu. An unsupported browser gets a readable diagnostic.

## Stage 2 — Launch from Kennedy Space Center

- [x] Build one reusable two-stage rocket, Florida coastline, pad, tower, retractable supports, tanks and buildings. Use simple models first so the flight can be tested early.
- [x] Implement a shared sequence from T−10 through venting, ignition, water suppression, support release, liftoff and initial vertical ascent. Trigger smoke, exhaust, sound and camera cues from mission events.
- [x] Add start, pause, resume, restart and menu controls, launchpad and chase cameras, and basic time, altitude and velocity readouts.
- [x] Record mission settings, timed events and periodic state snapshots for replay. Keep each mission's clock independent of rendering speed.

**Acceptance check** — Run all three launches to the first maneuver. Compare countdown timing, liftoff cues and initial local motion. Pause at ignition and restart after liftoff without duplicate events, sound or leftover exhaust.

## Stage 3 — Fly straight up and get stuck

- [x] Define the fictional dome's shape, height and thickness. Calculate the rocket nose's first contact with the inner surface, including between simulation steps. Increase dome visibility on approach.
- [x] Keep the rocket vertical. Stop it with approximately half its length embedded. Lock its position while the engines strain, the body shakes, cracks spread and fragments fall. Shut down at fuel exhaustion.
- [x] Pull back to reveal the full disk, then allow free inspection. Show **Mission failed — Rocket stuck in firmament** with the engine, rocket, dome, velocity and insertion fields from section 14.

**Acceptance check** — The intact rocket remains embedded through shutdown and inspection. Both velocity components read zero. Replay reproduces the same position. Restart clears the fractures. There is no explosion, fall, full penetration or water breach.

## Stage 4 — Curve into the firmament

- [x] Pitch downrange over the Atlantic and approach horizontal flight. Choose dome and guidance defaults that intersect the descending dome while preserving the straight-up outcome.
- [x] Use the stage 3 contact calculation to capture impact time, speed, angle and position. Destroy the rocket on contact. Show crumpling, flash, explosion, shockwave, fractures, smoke and falling debris. Leave a visible scar on the intact dome.
- [x] Replay the impact in slow motion from multiple angles. Pull back to the incomplete trajectory and show **Mission failed — Firmament collision** with measured impact speed, maximum altitude and distance traveled.

**Acceptance check** — At 0.25×, 1× and 100×, the nose hits the same location within one simulation step. The explosion fires once per run. Replay preserves the original statistics. Repeat stage 3 to catch changes to shared dome behavior.

## Stage 5 — Calculate the globe ascent

- [x] Select a public two-stage launch profile and document its data sources, estimated parameters and comparison tolerances. Record reference milestones for time, altitude, speed, acceleration and staging.
- [x] Model Earth rotation, altitude-dependent gravity, pressure and density, air-relative drag, thrust, fuel use, changing mass and thrust-to-weight ratio. Distinguish air-relative, ground-relative and inertial velocities.
- [x] Guide the rocket through vertical climb, pitch and gravity turn. Track Max Q, first-stage cutoff, separation, second-stage ignition, fairing release, horizontal acceleration and final cutoff.
- [x] Drive the globe view and telemetry from the calculated state. Show curvature, thinning atmosphere, darkening sky and expanding exhaust as altitude increases.

**Acceptance check** — Compare an automated flight log against the documented reference milestones. Check mass and fuel accounting, stage order and Max Q. Repeat with a smaller time step to quantify numerical drift. Record discrepancies before tuning guidance.

## Stage 6 — Verify orbital insertion

- [x] Compute the predicted orbit, apogee, perigee, inclination and period from inertial position and velocity. Target the specification's approximate 200–400 km low Earth orbit and 7.7–7.8 km/s speed.
- [x] Require a bound orbit with perigee and apogee in the target altitude band for the default mission. Verify an unpowered revolution in automated tests. Include a high-altitude flight with insufficient horizontal speed as a failure case.
- [x] Show **Mission success — Stable orbit achieved** only after the orbital checks pass. Display the calculated results and trajectory, keep Earth rotating and allow accelerated coasting. Explain a missed insertion if the checks fail.
- [x] Give all three results screens actions for replay, another scenario, result comparison and return to menu. Keep the final scene available for inspection.

**Acceptance check** — Complete all three default missions from the menu. The successful spacecraft completes a full orbit with engines off. The suborbital test never earns a success banner. Each result agrees with the recorded flight.

## Stage 7 — Finish the flight controls and dashboard

- [x] Complete all 11 camera modes in section 7, with smooth transitions and mouse, keyboard and touch navigation. Define what the onboard and engine cameras follow when the rocket is destroyed.
- [x] Implement every shared and model-specific field in section 8. Label units and velocity frames. Distinguish predictions from measured results and mark unavailable values clearly.
- [x] Complete section 9 controls, including full launch and impact replay, 0.25×–100× speed, fullscreen and toggles for trajectories, telemetry, sound and explanations.
- [x] Add optional controls for dome height, thickness, transparency and strength, launch angle, turn altitude and field of view. Provide a reset to the tested defaults.

**Acceptance check** — Switch views during staging, impact and orbit. Pause, seek through replay and change speed without changing recorded outcomes. Hide the dashboard, restore defaults and verify all three missions again.

## Stage 8 — Compare and explain

- [x] Pair either dome mission with the globe. Synchronize countdown and liftoff. Allow cameras and playback speeds to be linked or independent. Keep the globe running after the other mission ends.
- [x] Compare trajectories, altitude, velocity, horizontal acceleration, curvature, atmosphere and outcomes. Show each pane's elapsed time when the clocks differ.
- [x] Map all section 11 topics to flight events. Show optional force and velocity vectors, local axes, atmospheric layers and predicted paths. Use orbital coast to explain continued gravity and apparent weightlessness.
- [x] Complete the information panel with calculation methods, fictional parameters, reference links and limitations for both worlds.

**Acceptance check** — Run both pairings. Pause one pane, change its camera and rejoin synchronized playback. Confirm each result matches its solo run. Turning explanations and overlays off leaves an unobstructed flight.

## Stage 9 — Finish the cinematic experience

- [x] Replace early models with detailed rocket and pad assets, satellite imagery, terrain, oceans, clouds, atmospheric scattering, realistic lighting, shadows and exposure. Record asset licenses and credits.
- [x] Refine exhaust, smoke, heat haze, vibration, bloom, motion blur, glass reflections and refraction, fractures, deformation, sparks, shockwaves and simulated debris.
- [x] Mix countdown, mission control, engines, staging and impact sounds with independent volume controls. Fade external sound as the atmosphere thins and silence it in vacuum while retaining radio audio.
- [x] Add Low, Medium, High and Ultra presets. Tune level of detail, texture loading and GPU particles using measured frame times and memory use in solo and split-screen runs.

**Acceptance check** — Review launch, both impacts and orbital coast at each preset. Record performance on representative desktop, tablet and phone hardware. Lower settings must preserve the flight calculations and readable outcomes.

## Stage 10 — Test and release

- [x] Automate the three default outcomes, failed insertion, high-speed contact, restart, replay and both comparison pairings. Test the built app with networking disabled.
- [x] Check desktop and mobile layouts, touch gestures, keyboard focus, fullscreen, resizing and repeated launches. Verify labels, units, source links and accessibility of controls.
- [x] Write a local README with launch, rebuild and test instructions, example comparisons, model assumptions, limitations and credits. Add the finished tool to the repository overview and verify neighboring tools still open.

**Release check** — From a clean build, open the app offline and complete all three missions and both comparisons. Record test results, supported devices and remaining limitations in the README. Confirm the original specification and existing tools remain intact.
