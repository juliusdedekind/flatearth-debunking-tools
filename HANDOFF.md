# Developer handoff

Read this file on the branch you are continuing, alongside [AGENTS.md](AGENTS.md)
and the [developer workflow](README.md#switching-developers). Start with
`git status --short --branch`, `git log -10 --oneline --decorate` and
`git log -1 --oneline -- HANDOFF.md`. Check the commits since the recorded
base and inspect staged, unstaged and untracked work. If this note is stale,
use the branch history, code and tests to establish what actually shipped.

## Current baseline

Reviewed 2026-12-29 UTC on `main` at base `cf77133`. Fetch to
check for newer remote work. The [catalog](README.md#tools) lists 12 independent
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

### Earth Orbit Lab · camera controls planned

2026-12-29 UTC on `feature/earth-orbit-camera-controls`, based on `a7e82f1`.
The [orbit and distance plan](earth-orbit-lab/CAMERA_CONTROLS_PLAN.md)
is ready for implementation. Ctrl-click selects a target, left-drag orbits
it and the wheel changes observer distance. Follow is the default, with
Aim only available. Keep the two cameras independent and preserve the
experiment when changing the viewpoint.

This checkpoint adds the plan and this entry only. All 20 existing tests
passed with `npm test` in `earth-orbit-lab/` on Node.js 24.15.0. The HTML
and source files are unchanged. The build and browser suite were skipped
for this documentation change. No known blocker prevents starting work.

Start with [target selection](earth-orbit-lab/CAMERA_CONTROLS_PLAN.md#1-select-a-target-without-changing-the-experiment).
Verify that selecting the marker or object at launch preserves the release
and that ordinary clicks still set the site. The plan includes the remaining
checks and the offline build commands.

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
