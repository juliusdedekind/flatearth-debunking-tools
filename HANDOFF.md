# Developer handoff

Read this file on the branch you are continuing, alongside [AGENTS.md](AGENTS.md)
and the [developer workflow](README.md#switching-developers). Start with
`git status --short --branch`, `git log -10 --oneline --decorate` and
`git log -1 --oneline -- HANDOFF.md`. Check the commits since the recorded
base and inspect staged, unstaged and untracked work. If this note is stale,
use the branch history, code and tests to establish what actually shipped.

## Current baseline

Reviewed 2027-01-01 UTC on `docs/laser-simulator-requirements` at
`245d797` with `origin/main` at `0ed3962`. The [catalog](README.md#tools)
lists 14 independent browser tools. The [build table](AGENTS.md#current-tools-and-commands)
maps editable pages to tracked downloads, tests and shared assets.

| Recent commits | Where to continue |
| --- | --- |
| `cf77133` | Added the developer handoff, session checklist, branch transfer steps and repository ignore rules. |
| `d82a89e` | [Ship Horizon Lab](ship-horizon-experiments/README.md) added 64× crop zoom, seamless water and live refraction controls. |
| `bc8a902` | [Sunlight & Shadow](crepuscular-rays/README.md#source-and-reproduction) added a standalone viewer and guided flight. The HTML packaging and video rendering steps are separate. |
| `d7c87b7`, `fa3cb2f` | [Ship Horizon Lab](ship-horizon-experiments/README.md) added the Hope Cove recording via Git LFS and the offline comparison. Read the [parameter ledger](ship-horizon-experiments/HOPE_COVE.md#parameter-ledger) before changing the reconstruction. |
| `9fd603b` | [Earth Orbit Lab](earth-orbit-lab/PLAN.md) completed all ten stages. Its [README](earth-orbit-lab/README.md) separates routine builds from reference data refreshes. |
| `1f1af4b`, `bdc8692`, `f5a1a21` | [Launch Lab](rocket-orbit-app/PLAN.md) completed its ten stages and received exhaust and heat shimmer updates. The [verification notes](rocket-orbit-app/README.md#verification-and-device-support) cover device limits. |

## Latest repository work

### Lake Laser Lab · offline station map complete

2027-01-01 UTC · `feature/lake-laser-map` · base `869d680` on `origin/main`.
The [map](laser-experiments-simulation/README.md#station-map) fits the two
stations on every record change. The arrow follows the ordered KML route
and uses the WGS84 distance. Coordinates, roles and water-relative heights
come from the field record, independent of edits to the model. The bundled
2021 land cover supplies geographic context only. The lab's sources, tests,
documentation and `Laser_Experiments.html` changed. The evidence archive,
solver and shared assets are unchanged.

From `laser-experiments-simulation/`, `npm ci`, `npm run check` (25 tests,
strict types and byte-identical repeat build), `python docs/tools/check.py`
and `python tests/browser.py` passed. Chromium, Firefox and WebKit passed
offline at 1,440 and 320 px. Chromium also covered emulated pinch and drag,
forced colors and 25 widths. A second extraction reproduced the local vectors.
Verified Google Maps link coordinates offline. Physical touch and screen
reader checks remain open.

To review, select M1, zoom and select M2. The route refits, moves the
laser from Siófok pier to Balatonvilágos and reverses the arrow over the
same 11.904 km. Continue the separate human review below.

### Lake Laser Lab · implementation complete, human review open

2027-01-01 UTC · [PR #4](https://github.com/juliusdedekind/flatearth-debunking-tools/pull/4)
combines `245d797` with `origin/main` at `0ed3962`. Both branches added
entries here. Kept the Lake Laser Lab and Horizon Dip notes together.
All 10 Horizon Dip tests passed. Lake Laser Lab passed the 23 tests,
type check, repeat build, archive verification and offline Chrome runs
at 1,440 and 320 px, including the fallback at 320 px. The rebuilt lab
matched the tracked download. Human review steps appear below.

2026-12-31 UTC on `docs/laser-simulator-requirements`, base `4475d95`.
The [plan](laser-experiments-simulation/PLAN.md), [app](laser-experiments-simulation/Laser_Experiments.html),
tests, build, docs and handoffs are included in this checkpoint.
Use `git log -1 -- laser-experiments-simulation/Laser_Experiments.html`
to identify the latest standalone build on the branch.
See the [tool handoff](laser-experiments-simulation/HANDOFF.md#resume-from-git).

Nine field records keep reported observations separate from straight
connections, illustrative arcs, assumed air and fixed launches. Historical
aim, beam profiles and route weather remain unknown. The 2016 boat run
is separate. The [walkthrough](laser-experiments-simulation/README.md#repeat-the-opening-experiment)
reproduces the M6 comparison. The catalog and build table include the lab.

From `laser-experiments-simulation/`, `npm ci`, `npm run check` and
`python docs/tools/check.py` passed. All 23 automated tests passed and a
repeat build matched the standalone HTML byte for byte. The offline
`python tests/browser.py` checks passed in Chromium, Firefox and WebKit
at 1,440 and 320 px, including the fallback without WebGL or workers.
The archive, other tools and shared assets were unchanged.

Next, observe a new reader using M6 and test a screen reader, physical
touch input and hardware graphics. Record the outcome against the
[acceptance checks](laser-experiments-simulation/PRODUCT_REQUIREMENTS.md#acceptance-checks).

### Horizon Dip · still descriptions complete

2027-01-01 UTC on `horizon-dip-issues`, base `466e135`. Updated the capture
notes, image descriptions, guide and README in `airplane-horizon-dip/`.
Still 1 compares the apparent horizon with the right scale’s 0° mark.
Still 2 measures the dip with Dioptra, a digital theodolite.

All 10 tests passed with `node --test tests/model.test.cjs` in the tool folder.
Rebuilt `Horizon_Dip.html` with `node scripts/build.cjs`. Offline Chrome checks
at 1,440, 375 and 320 px covered keyboard and emulated touch selection, image
descriptions and the guide. Screen reader testing remains open. To review,
switch from Still 1 to Still 2 and compare the crosshair with the 0° mark.

### Horizon Dip · daylight transition complete

2027-01-01 UTC on `horizon-dip-issues`, base `b316390`. In Earth geometry,
`airplane-horizon-dip/src/visuals.js` fades the stars into daylight from
4× to 64× zoom. The sky follows magnification so zooming out reverses
the fade. Updated the tool README and rebuilt `Horizon_Dip.html`.

From `airplane-horizon-dip/`, all 10 tests passed with
`node --test tests/model.test.cjs`, followed by `node scripts/build.cjs`.
Offline Chrome checks covered the fade, return to the overview, keyboard,
emulated touch and reduced motion at desktop and phone widths. Still 2
gave −3.54° throughout. The simulated climb reproduced −1.77° at 10,000 ft
and −3.54° at 40,000 ft. Physical touch remains untested.
To review, step through **+** to 16×, then select **Focus on aircraft**
and **Whole Earth**.

### Horizon Dip · guide complete

2027-01-01 UTC on `horizon-dip-issues`, base `6740314`. The guide in
`airplane-horizon-dip/src/` now works through feet, meters, kilometers,
radians, and degrees for the selected altitude. The README follows Still 2.
The photographer’s −3.6° sighting gives a 3.6° dip. The sphere predicts
an elevation of −3.54°.

From `airplane-horizon-dip/`, all 10 tests passed with
`node --test tests/model.test.cjs`. Ran `node scripts/build.cjs` to rebuild
`Horizon_Dip.html`. Offline Chrome checks passed at 1,440, 375, and 320 px
with keyboard and emulated touch across both stills, video start, the climb,
and simulated altitudes from 0 to 65,000 ft. Physical touch and screen
reader checks remain open. To review, open **Still 2**
and select **Geometric dip**. Check that 39,969 ft converts to 12.1825512 km.

### Earth Orbit Lab · quick camera controls complete

2026-12-30 UTC on `main`, based on `0b80cbb`. Fetch and fast-forward pull
confirmed the clean checkout matched `origin/main` before editing.

The [quick controls](earth-orbit-lab/README.md#quick-camera) extend the
tracking controls from `82fb9b5`. In either view, Shift-drag translates the
eye horizontally without turning. Ctrl-drag orbits a selection or picks a
pivot on first movement. The wheel follows the line to the target, including
after translation. The initial aims are Earth and the central body. Free aim
keeps wheel zoom. Right drag pans. The Camera panel retains the advanced
controls. Orbit projects the current probe position even when both positions
fall inside Earth’s locator ring. The source, guide, README, camera plan,
tests and standalone HTML changed under `earth-orbit-lab/`.

`npm ci` and `npm run check` in `earth-orbit-lab/` passed on Node.js 24.15.0.
All 33 tests passed. A repeat build reproduced `Earth_Orbit_Lab.html` byte
for byte. `tests/browser.py` passed offline in Chromium 149 at four viewport
sizes with the local I/311 import, keyboard, mouse, emulated touch, pinch
and reduced motion. Both tracking modes still gave **438.820 km** at 600 s.
Python used the lab’s existing virtual environment. Captures stayed in
ignored `.test-output/`. Firefox, WebKit, physical touch devices and screen
readers were not tested for this change. Playback collision checks remain
sampled and can miss brief crossings.

For review, open the [download](earth-orbit-lab/Earth_Orbit_Lab.html), reset,
Shift-drag right, scroll toward Earth and Ctrl-drag to orbit. The lens
stays at 41°. Choose Camera → L3 to see the probe opposite Earth in Orbit.

### Tycho System Lab · complete

2026-12-30 UTC on `integration/tycho-system-lab`. Rebased `05c9459` from
`feature/tycho-system-lab` onto `main` at `5c8bd25`, which includes the
Earth Orbit Lab camera controls. Only this handoff conflicted. Both labs
retain their original sources and downloads.

The new [offline lab](tycho-system-lab/Tycho_System_Lab.html)
and [reproduction notes](tycho-system-lab/README.md) accompany its sources,
data and tests in `tycho-system-lab/`. The root catalog and build table now
include it.

The matched planetary comparison uses JPL DE442s geometric positions.
The stellar model uses Earth relative to the solar system barycenter.
Changing the view is independent of the two switches that remove motion
terms. Bradley and Wettzell observations and Hipparcos fits stay fixed.
The Newtonian trial tests an added force law. Keep the Hipparcos
noncommercial license with the HTML.

During the rebase, `npm test` passed in `tycho-system-lab/` (9 tests) and
`earth-orbit-lab/` (30 tests) on Node.js 24.15.0. In an isolated copy of
`tycho-system-lab/`, `npm run check` reproduced the committed HTML byte for
byte and `python tests/browser.py --realtime` passed offline in Chromium
149, including the 60-second tour, narrow views and PNG exports. The rebase
did not refresh the data or rerun Firefox and WebKit.

At the original handoff, `npm run check` passed all nine tests on Node.js
26.15.0, including 24 DE441 Horizons checks. Regenerating the two extracts
from the pinned kernel and catalog rows and rebuilding the HTML reproduced
all three files byte for byte. `python tests/browser.py --realtime` passed
in Chromium 159. The Firefox 159 and WebKit 27.2 runs checked tour steps
without a real-time replay. All three used the isolated local file with
networking disabled at 1440, 820, 390 and 320 px widths, including emulated
touch, reduced motion, portrait and PNG checks. Physical touch devices and
screen readers remain untested.

The supplied plan stays untracked. The kernel cache and test captures stay
ignored.
For review, [repeat the comparison](tycho-system-lab/README.md#repeat-the-comparison)
and check that centering on Earth preserves Mars at 0.644 AU and Sirius
orbital Doppler at +4.64 km/s. Removing annual motion leaves the planetary
range intact and takes orbital Doppler to zero.

### Gravity Lab · complete

2026-12-29 UTC on `main`, based on `cf77133`. The previously local
[Newtonian-limit lesson](gravity-lab/README.md#follow-the-newtonian-limit)
now includes animated and static derivations, replay, adjustable black hole
demo speed and live clock, hover and pressure readouts. The changes affect
`index.html`, `lab.css` and `lab.js` in `gravity-lab/`. The numerical model in
`physics.js` is unchanged.

In a temporary copy of `gravity-lab/`, `node tools/build.mjs` reproduced
`gravity-lab.html` byte for byte. The expanded `node tools/test.cjs` checks
passed with Node.js 24.15.0. The new `node tools/browser.cjs --chrome`
suite passed offline on both pages with Node Playwright 1.61.0, including
keyboard replay, narrow layouts and reduced motion. Other browser engines
and physical touch devices remain unverified.

## Known limitations and follow-up

- [Rainbow Optics](rainbow-optics/README.md#try-these-settings) leaves
  `tertiaryEnabled` off pending presentation revisions. Preserve the default
  until the revised view is tested in the editable and standalone pages.
- The [Hope Cove comparison](ship-horizon-experiments/HOPE_COVE.md) depends on
  assumed registration, ship track and atmospheric conditions. Keep observed
  pixels independent of fitted predictions. The video and notes matched the
  documented SHA-256 values in the reviewed checkout.
- Physical devices, other browser engines and assistive technology have
  coverage gaps. Check each tool's verification notes and record the actual
  devices and browsers exercised when changing its interface.

## How to update this file

Before committing completed changes or pausing for another developer, replace
the relevant status entry using the outline below. Keep independent tasks
separate. Move finished tasks out of active work and prune superseded details
once Git history or the tool README contains them. Use the existing base
commit here. The checkpoint's own hash is available from Git after commit.

```md
### Tool or task · in progress, blocked or complete

- Date (UTC), branch, base commit and owner if assigned
- Goal, changes, affected paths and decisions worth preserving
- Checks run from which folder, results, exports rebuilt and skipped checks
- Blockers, dependencies and any files still local or intentionally excluded
- Next concrete action and how to verify success
```

Include the updated handoff in the same commit as the work it describes.
After an authorized push, verify the remote branch and share its name and
commit ID. If a push is pending, tell the next developer what is still local.
Keep the context reproducible without chat history, credentials or machine paths.
