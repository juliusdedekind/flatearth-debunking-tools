# Earth Orbit Lab · Orbit and distance controls

**Implemented · 2026-12-29 UTC. Updated for quick camera controls · 2026-12-30 UTC.**
This follow-up to the [completed lab plan](PLAN.md)
starts from the planning checkpoint `00da936`. See the [camera controls](README.md#reading-and-moving-the-cameras),
[two-viewpoint experiment](README.md#watch-the-same-release-from-two-positions)
and [developer handoff](../HANDOFF.md) for verification and coverage limits.

Let readers inspect a target from any accessible direction. Moving the observer
changes what it sees and can change its clock rate. At the same simulated
instant, Earth's trajectory, the release site and the object's flight stay
the same.

## Agreed controls

| Action | Result in the view under the pointer |
| --- | --- |
| Ctrl + left-click | Select Earth, the central body (Sun, trial star or black hole), the surface marker or the released object. |
| Shift + drag | Move the camera left or right with fixed optical axes. Retain the target for scrolling or orbiting. |
| Ctrl + drag | Orbit the selection at fixed distance. Without a selection, use a single target under the pointer or the view’s current aim. |
| Plain drag | Orbit a selected target or turn to aim when nothing is selected. |
| Move without pressing a button | Leave the observer alone. The reader can reach the controls without disturbing the view. |
| Scroll with a target or an aimed body | Move closer or farther along the line to that point, even when it is off-center. Keep the lens setting unchanged. |

**Follow is the default.** Between manual adjustments, the observer travels
with the selected target at the chosen distance. **Aim only** keeps the
observer's position lock and turns the camera toward the target. The distance
can then change during playback. For example, an Earth-locked observer can
watch an airborne object move away, or switch to Follow to travel alongside it.

Keep the Probe and Overview independent, including when swapped or hidden.
Catalog stars remain available for identification and aiming. Their distances
are outside the lab's travel range or unavailable.

## Implementation checklist

### 1. Select a target without changing the experiment

- [x] Give each view its own explicit selection and tracking mode. The initial
  camera aim sets the initial scroll direction. Selecting a catalog star in
  Sky leaves the orbit selection alone.
  Show the target name, observer distance with units and mode in that view.
- [x] In [camera.js](src/camera.js) and [main.js](src/main.js), distinguish a
  Ctrl-click from a drag, cancellation or multi-touch gesture. Record the
  visible target on press and confirm on click. A miss must leave the previous
  selection intact. Never pass a Ctrl-click through to the ordinary Earth
  click that changes the site and clears the release.
- [x] In [view.js](src/view.js), match visible targets, including Earth's
  locator ring and the central disk or shadow. Offer a choice when the pink
  marker and white object coincide. Draw and pick an unobstructed airborne
  object even when Earth's center is behind the camera.

**Check.** With playback paused, select in either view and swap views.
Confirm the observer position, lens, release, star selection and other
camera remain intact. A plain Earth click still sets the site.

### 2. Move the observer and preserve the lens

- [x] Rotate the observer's offset from the target using both drag axes.
  Preserve its length and aim back at the target. Keep rotation continuous
  from the top-down Overview and across poles. Use each view's optical center.
- [x] Scroll forward to approach and backward to retreat. Scale each step by
  clearance above a body or distance to a point. For example, at 100 km above
  Earth, a 10% approach step would leave 90 km of clearance. This illustrates
  the scaling, leaving sensitivity to testing.
- [x] Validate the whole arc or line of travel. Stop before entering Earth,
  the central surface or event horizon, passing through a point target or
  exceeding the existing 10¹² km limit from the center. Use physical radii.
  Explain a limit and allow reversal. A rejected move preserves the clock.
- [x] Project the probe camera’s position into Orbit. Offset the label when
  the probe is too close to Earth to resolve at the current scale.
- [x] Escape clears tracking in the focused view and preserves the current
  viewpoint. In free aim the wheel zooms at the pointer.
  Keep right drag for pan and the lens controls, +/− and pinch for
  optical zoom. Provide keyboard access to target and mode controls.

**Check.** In [camera tests](tests/camera.test.js), compare a quarter turn
with a known perpendicular offset. Verify distance and field of view, reverse
the move and test a blocked path with a valid endpoint. Scrolling should
change distance at fixed bearing. Optical zoom should keep the same position.

### 3. Track motion and keep the clocks consistent

- [x] Resolve the target at each simulated instant. Reuse the Earth and
  central body locks. Follow a surface marker with an offset that rotates
  with Earth. Follow an airborne object at a fixed offset in nonrotating
  axes. Account for ground contact and return.
- [x] Extend [surface.js](src/surface.js) to provide the released object's
  velocity as well as position and status. Use the same state for rendering,
  the [apparent sky](src/sky.js) and intermediate [clock samples](src/observer.js).
  Include rotation of the observer's offset when applicable. Mouse speed
  contributes no physical velocity. Preserve undefined observer readings
  where the model does not support them.
- [x] Switch modes at the current position and lens setting. Restore the
  prior lock at that position in Aim only. Restart only the affected clock
  after manual repositioning or a change in its motion model. Keep it running
  through normal playback, aiming, zooming and view swaps.
- [x] Keep the target selected if Earth temporarily obscures it and indicate
  the obstruction. If the release disappears or following would put the
  observer inside a body, stop tracking at a valid position and explain why.

**Check.** Compare velocity with centered differences of position away from
contact transitions. Verify clock convergence with finer time steps that
resolve surface rotation and flight. Repeat at 24 and 60 frames per second.
Cover ground contact, return, release removal and switching modes without
a jump. Extend the [surface](tests/surface.test.js), [observer](tests/observer.test.js)
and [simulation](tests/simulation.test.js) tests.

### 4. Verify the offline experience

1. Repeat the [equatorial release](README.md#release-an-object-from-the-equator).
   Reset, choose a visible equatorial site, select **75 min** and release.
   Ctrl-click the overlapping points and choose the white object.
2. With **Follow** active, set playback to **600×** and advance one playback
   second. The release should still report **Airborne** and **438.820 km**
   after ten simulated minutes. Drag and scroll while paused. Check that
   observer coordinates change while the release height and lens stay fixed.
3. Repeat from the same site with **Aim only** and the Earth position lock.
   Verify the camera turns as the object separates. Compare both runs at the
   same simulated instant. Verify Escape, reset, view swaps and ordinary zoom.

Update the controls and guide in [index.html](src/index.html), the
[styles](src/style.css) and the [README](README.md). Extend the
[browser checks](tests/browser.py) for mouse, keyboard, touch and pinch,
narrow screens and reduced motion. Check that target labels remain readable
in the inset. Preserve the standalone `file://` workflow.

Run the [documented checks](README.md#build-and-test-the-lab) inside
`earth-orbit-lab/` with Node.js 22.12+ and Python Playwright with Chromium.

```sh
npm ci
npm run check
python tests/browser.py
```

Commit the regenerated [Earth_Orbit_Lab.html](Earth_Orbit_Lab.html) with
the implementation, tests, documentation and updated handoff when authorized.
Record any untested devices or browsers.
