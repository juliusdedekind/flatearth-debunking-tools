# Developer handoff

Read this file on the branch you are continuing, alongside [AGENTS.md](AGENTS.md)
and the [developer workflow](README.md#switching-developers). Start with
`git status --short --branch`, `git log -10 --oneline --decorate` and
`git log -1 --oneline -- HANDOFF.md`. Check the commits since the recorded
base and inspect staged, unstaged and untracked work. If this note is stale,
use the branch history, code and tests to establish what actually shipped.

## Current baseline

Reviewed 2026-12-29 UTC on `main`. The checkout was fast-forwarded from
`fa3cb2f` to `d82a89e` before committing the collaboration changes. Fetch to
check for newer remote work. The [catalog](README.md#tools) lists 12 independent
browser tools. The [build table](AGENTS.md#current-tools-and-commands)
maps editable pages to tracked downloads, tests and shared assets.

| Recent commits | Where to continue |
| --- | --- |
| `d82a89e` | [Ship Horizon Lab](ship-horizon-experiments/README.md) added 64× crop zoom, seamless water and live refraction controls. |
| `bc8a902` | [Sunlight & Shadow](crepuscular-rays/README.md#source-and-reproduction) added a standalone viewer and guided flight. The HTML packaging and video rendering steps are separate. |
| `d7c87b7`, `fa3cb2f` | [Ship Horizon Lab](ship-horizon-experiments/README.md) added the Hope Cove recording via Git LFS and the offline comparison. Read the [parameter ledger](ship-horizon-experiments/HOPE_COVE.md#parameter-ledger) before changing the reconstruction. |
| `9fd603b` | [Earth Orbit Lab](earth-orbit-lab/PLAN.md) completed all ten stages. Its [README](earth-orbit-lab/README.md) separates routine builds from reference data refreshes. |
| `1f1af4b`, `bdc8692`, `f5a1a21` | [Launch Lab](rocket-orbit-app/PLAN.md) completed its ten stages and received exhaust and heat shimmer updates. The [verification notes](rocket-orbit-app/README.md#verification-and-device-support) cover device limits. |

## Work in progress

### Gravity Lab · local only at review

Inside `gravity-lab/`, the original checkout had unstaged changes to
`README.md`, `index.html`, `lab.css`, `lab.js`, `tools/test.cjs` and the generated
`gravity-lab.html`. **`tools/browser.cjs` was untracked.** None of these edits
is in `d82a89e`. The last committed Gravity Lab change was `ed8e02e`.
A fresh clone at the baseline cannot resume this work until the owner shares
a branch containing all seven files.

- **Scope.** Animated and static Newtonian-limit derivations, replay,
  black hole demo speed, clock, hover and pressure readouts, reduced motion
  and narrow layouts. The underlying `physics.js` was unchanged.
- **Checks on the local files.** From `gravity-lab/`, `node tools/test.cjs`
  passed with Node.js 24.15.0. With Node Playwright 1.61.0 available,
  `node tools/browser.cjs --chrome` passed offline on both the editable and
  portable pages. In a temporary copy, `node tools/build.mjs` reproduced the
  existing export byte for byte. The original files were left in place.
- **Next action for the owner.** Check for a newer branch with
  `git log --all -5 --oneline -- gravity-lab`. If still local, review the
  seven paths together and preserve them in a separate authorized checkpoint.
  Include the new browser test explicitly. Verify a clean rebuild with
  `node tools/build.mjs`, repeat both checks and record the branch here.
  Keep these changes separate from the repository setup work.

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

## Latest repository work

2026-12-29 · `main` based on `d82a89e` · collaboration setup. Added this
handoff, the session checklist, developer setup and transfer steps, Launch
Lab's missing command row and repository-wide ignore rules. The existing
offline downloads, fixtures, lockfiles and LFS configuration stay in Git.
No application code or exports changed as part of setup.

The Celestial Motion Lab quick check passed all 14 tests. Launch Lab's
`node --test tests/flight.test.js` passed all seven against its existing
download. The Gravity Lab results above apply only to the local edits.
Two temporary clones verified a round trip through a local Git remote,
including the branch name, commit ID and fast-forward update. No hosted
push or second account was involved.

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
