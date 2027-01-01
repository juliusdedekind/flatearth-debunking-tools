# Developer handoff

Read this file on the branch you are continuing, alongside [AGENTS.md](AGENTS.md)
and the [developer workflow](README.md#switching-developers). Start with
`git status --short --branch`, `git log -10 --oneline --decorate` and
`git log -1 --oneline -- HANDOFF.md`. Check the commits since the recorded
base and inspect staged, unstaged and untracked work. If this note is stale,
use the branch history, code and tests to establish what actually shipped.

## Current baseline

2027-01-01 UTC · `docs/handoff-review` · base `869d680` on `origin/main`.
The merge includes Lake Laser Lab and the three Horizon Dip updates.
The [implementation archive](docs/handoffs/2027-01-01.md) covers both
tools, Earth Orbit Lab, Tycho System Lab and Gravity Lab. All five passed
their model and offline browser checks. Builds in a temporary copy matched
the committed HTML byte for byte. Only documentation changed.

## Active work

### Lake Laser Lab · human review open

The [offline lab](laser-experiments-simulation/Laser_Experiments.html)
shipped in `245d797`. The [review notes](laser-experiments-simulation/HANDOFF.md)
record the completed hardware graphics and keyboard checks.

- Give M6 to a new reader without coaching. Can they explain the blocked
  straight path and why a fitted arc cannot tell us how the light traveled?
- With a keyboard and screen reader, then on a physical touch screen,
  inspect the M5 source, switch models, change the camera height and
  recover from an invalid air profile.

Record results against the [acceptance checks](laser-experiments-simulation/PRODUCT_REQUIREMENTS.md#acceptance-checks)
before closing this entry.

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
