# Developer handoff

Read this file on the branch you are continuing, alongside [AGENTS.md](AGENTS.md)
and the [developer workflow](README.md#switching-developers). Start with
`git status --short --branch`, `git log -10 --oneline --decorate` and
`git log -1 --oneline -- HANDOFF.md`. Check the commits since the recorded
base and inspect staged, unstaged and untracked work. If this note is stale,
use the branch history, code and tests to establish what actually shipped.

## Current baseline

Reviewed 2026-12-31 UTC on `docs/laser-simulator-requirements` at base
`153d5a1`, matching its upstream after fetch. Pass 1 is on this branch.
`origin/main` was at `6740314`. The [catalog](README.md#tools)
lists 13 independent browser tools. The [build table](AGENTS.md#current-tools-and-commands)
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

### Lake laser simulator · ready for Pass 2 planning

2026-12-31 UTC on `docs/laser-simulator-requirements`, base `153d5a1`.
Continue from the latest remote tip of this branch. Follow the
[checkout and evidence checks](laser-experiments-simulation/HANDOFF.md#resume-from-git)
before starting work. The next deliverable is `laser-experiments-simulation/PLAN.md`.
There is no plan, simulator build or app test suite yet. The
[tool handoff](laser-experiments-simulation/HANDOFF.md) contains separate
instructions for the planning and implementation sessions.

This update changed only the two handoffs. From the tool folder,
`python docs/tools/check.py` passed for all nine rows, six routes and 42
summary cells. All 21 local links in the laser handoff sections resolved.
No application builds or exports were needed.

#### Pass 1 — Research and gap analysis

Read the [organizer debate and 26-page review](laser-experiments-simulation/docs/METABUNK_2016.md)
and [graded gap analysis](laser-experiments-simulation/docs/GAP_ANALYSIS.md).
All four PDFs were preserved and converted. Nine rows and six routes passed
the archive checks. Two 2016 photo timestamps and both Utah location displays
were checked directly. Beam profiles, historical pointing and route weather
remain unresolved. Any newly recovered records belong in the evidence review.

#### Pass 2 — Plan the simulator

Follow the [Pass 2 instructions](laser-experiments-simulation/HANDOFF.md#pass-2).
Start with the gap report and use the [requirements](laser-experiments-simulation/PRODUCT_REQUIREMENTS.md)
as guidance. Finish the plan, record its location and update both handoffs.
Stop before coding. Missing historical measurements remain explicit unknowns
and do not block planning.

#### Pass 3 — Build and verify

When asked to implement, resume from the checkpoint containing the completed
plan and follow the [Pass 3 instructions](laser-experiments-simulation/HANDOFF.md#pass-3).
Keep field observations independent of predictions.
Implement the app, tests and documented delivery modes. Check the numerical
baselines, boundary cases, offline use, accessibility and agreement between
readouts and exports. Deliver the verified build, reproduction instructions
and limitations. Update the tool README, root catalog and build table when
the tool ships.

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
