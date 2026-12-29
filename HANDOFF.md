# Developer handoff

Read this file on the branch you are continuing, alongside [AGENTS.md](AGENTS.md)
and the [developer workflow](README.md#switching-developers). Start with
`git status --short --branch`, `git log -10 --oneline --decorate` and
`git log -1 --oneline -- HANDOFF.md`. Check the commits since the recorded
base and inspect staged, unstaged and untracked work. If this note is stale,
use the branch history, code and tests to establish what actually shipped.

## Current baseline

Reviewed 2026-12-29 UTC on `feature/tycho-system-lab` at base `a7e82f1`. Fetch to
check for newer remote work. The [catalog](README.md#tools) lists 13 independent
browser tools. The [build table](AGENTS.md#current-tools-and-commands)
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

### Tycho System Lab · complete

2026-12-29 UTC on `feature/tycho-system-lab`, based on `origin/main` at
`a7e82f1`. The new [offline lab](tycho-system-lab/Tycho_System_Lab.html)
and [reproduction notes](tycho-system-lab/README.md) accompany its sources,
data and tests in `tycho-system-lab/`. The root catalog and build table now
include it. Existing lab sources and downloads are unchanged. Earth Orbit
Lab's separate camera work remains on `feature/earth-orbit-camera-controls`
at `82fb9b5`.

The matched planetary comparison uses JPL DE442s geometric positions.
The stellar model uses Earth relative to the solar system barycenter.
Changing the view is independent of the two switches that remove motion
terms. Bradley and Wettzell observations and Hipparcos fits stay fixed.
The Newtonian trial tests an added force law. Keep the Hipparcos
noncommercial license with the HTML.

From `tycho-system-lab/`, `npm run check` passed all nine tests on Node.js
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
