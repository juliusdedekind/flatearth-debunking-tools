# Flat Earth Debunking Tools

Help readers test a claim, inspect the assumptions and reproduce the result.
Address the claim respectfully and let the calculation determine the outcome.
Each tool can choose its own architecture and delivery model.

## Start every session from Git

1. Before editing, run `git status --short --branch`, `git log -10 --oneline --decorate`,
   `git diff --stat` and `git diff --cached --stat`. Inspect relevant diffs and
   untracked files. Protect existing work, including staged files and generated
   downloads. Never silently stash, discard, rebuild over or commit someone else's work.
2. Read the [repository guide](README.md#development) and [current handoff](HANDOFF.md).
   Follow the [branch workflow](README.md#switching-developers) to identify the
   correct branch and compare it with its upstream. After switching or syncing,
   recheck status, recent commits, this file and the handoff on that branch.
3. Read the affected tool's README, build script and tests. Check its recent
   history with `git log -5 --oneline -- path/to/tool`. Reconcile stale notes
   with the actual files and commits. If work mentioned in the handoff is
   missing, locate its branch or contact its owner before recreating it.

## Before committing or handing off

- Update [HANDOFF.md](HANDOFF.md) **before committing completed work** and at
  any unfinished checkpoint. Record the branch, scope, decisions, checks and
  results, gaps and next action using its template. Keep other active entries.
  Update affected READMEs and this guide when their instructions change.
- Check `git status --short` and `git diff --check`. Stage only intended files,
  including the handoff and required exports. Review `git diff --cached` and
  `git diff --cached --check`. Keep credentials, private inputs, account settings
  and disposable results local. See [what belongs in Git](README.md#what-belongs-in-git).
- Commit and push only when authorized. Report the branch, actual commit if
  created, what reached the remote and what remains local. A different account
  cannot recover unpushed work from a chat, stash or another computer's checkout.

## Protect the scientific comparison

- Explain what varies, what stays fixed and what the experiment can establish.
  A map projection alone does not specify how light travels or which way is up.
- Distinguish observations, reference values, model predictions and illustrative
  effects. In Horizon Dip, Still 2 shows a camera elevation of −3.6° aimed at
  the apparent horizon through haze. The sphere predicts −3.54°. Keep the
  recorded value independent of the prediction, even when they disagree.
- Cite primary sources for new data and constants. Preserve original recordings,
  timestamps, attribution and license notices. Document corrections and derived
  assets so another person can reproduce them.
- Respect each tool's units, coordinate frame and precision. Four Cities uses
  6,378.137 km for Earth's radius. Horizon Dip uses 6,371 km. Explain any change
  to these assumptions. Round at display time and label undefined quantities.
- Make numerical predictions independently checkable. Keep readouts, plots and
  exports consistent for the same inputs. Camera zoom, diagram exaggeration
  and decorative effects must leave physical predictions unchanged.

## Choose technology for the task

- Use the existing approach when it serves the task well. Consider libraries,
  frameworks, different languages, shared packages or services when they improve
  accuracy, capability, usability or maintainability. Include the cost of writing
  and maintaining custom code in that comparison.
- Make routine choices locally. A choice in one tool sets no precedent for the
  others. Introduce shared infrastructure when it solves a concrete need across
  tools. Keep unrelated migrations out of feature work.
- Match the explanation to the impact. For a significant dependency or stack
  change, briefly explain what it enables and the main tradeoff, such as
  download size, licensing, deployment or ongoing maintenance. Document setup
  and verification in the affected tool's README.

## Protect documented user workflows

- New tools may run offline, online or both. Describe what users need to run
  each tool and which features require a connection.
- Preserve existing workflows by default. An HTML download advertised as a
  standalone offline tool must open from `file://` without a server, installation
  or network access. It can bundle third-party libraries and use a build toolchain.
- A connected feature can coexist with an offline experiment. For example,
  a live astronomy feed could supplement a bundled example. Record the source,
  time and inputs needed to reproduce a live result, and explain what happens
  when the feed is unavailable.
- If an existing workflow would disappear or start requiring a service,
  describe who is affected and the migration path. Confirm the change with the
  maintainer if the task leaves that decision open.

## Verify and explain the change

- Read the affected tool's README, build instructions and tests. Check
  `git status --short` before editing to protect work in progress.
- For changed calculations, add an independent check and a relevant boundary
  case, such as the flat limit or undefined azimuth at zenith. Justify changed
  expectations or tolerances with a derivation or source.
- Test the affected delivery modes. Repeat a documented experiment and check
  error handling for any new external dependency. For interface changes, check
  relevant screen sizes, input methods and accessibility preferences.
- Keep in-app explanations and README examples in sync. Document how to run,
  verify and interpret new tools, including sources and limitations. Update
  the root README catalog when its entries change.
- Report affected tools, regenerated files, checks run and anything unverified.
  When a prediction changes, show the old and new values for the same inputs
  and explain why.

## Current tools and commands

This reference describes the present checkout. New tools can use different
workflows. Run each row inside its folder, in order. Sunlight & Shadow uses
Python for packaging and browser checks. Earth Orbit Lab, Lake Laser Lab,
Launch Lab and Ship Horizon Lab use Node.js 22.12+ and `npm ci` to restore locked packages. The
remaining builds and core tests need only Node.js 22+ and its bundled npm,
with no package install.

| Folder | Editable page | Generated file | Build and test commands |
| --- | --- | --- | --- |
| `airplane-horizon-dip` | `src/index.html` | `Horizon_Dip.html` | `node --test tests/model.test.cjs` then `node scripts/build.cjs` |
| `angular-sun-size` | `src/index.template.html` | `index.html` | `npm run check` |
| `celestial-motion-lab` | `src/index.html` | `Celestial_Motion_Lab.html` | `npm run check` |
| `crepuscular-rays` | `index.html` | `Sunlight and Shadow.html` | `python tools/package.py` then `python tools/check.py chrome "Sunlight and Shadow.html"` |
| `earth-orbit-lab` | `src/index.html` | `Earth_Orbit_Lab.html` | `npm ci` then `npm run check` |
| `flat-earth-moon-face` | `src/index.template.html` | `index.html` | `npm test` |
| `four-cities-problem` | `src/index.template.html` | `Four_Cities.html` | `npm run check` |
| `gravity-lab` | `index.html` | `gravity-lab.html` | `node tools/build.mjs` then `node tools/test.cjs` |
| `laser-experiments-simulation` | `src/index.html` | `Laser_Experiments.html` | `npm ci` then `npm run check` |
| `looking-south-problem` | `src/index.template.html` | `Facing_South.html` | `npm run check` |
| `rainbow-optics` | `index.html` | `dist/rainbow-optics.html` | `node tests/optics.test.js` then `node scripts/build.js` |
| `rocket-orbit-app` | `src/page.html` | `index.html` | `npm ci` then `npm test` |
| `ship-horizon-experiments` | `src/index.html` | `Ship_Horizon_Lab.html` | `npm ci` then `npm run check` |
| `tycho-system-lab` | `src/index.html` | `Tycho_System_Lab.html` | `npm run check` |

Edit sources and regenerate tracked outputs when their inputs change. Skip
rebuilds for README-only edits. Avoid unrelated line-ending changes in large
exports. Keep this reference current when changing the listed workflows.

For Lunar Parallax, Celestial Motion Lab, Earth Orbit Lab, Lake Laser Lab, Launch Lab, Tycho System Lab and
Ship Horizon Lab, `python tests/browser.py` adds offline browser coverage
when Python Playwright and Chromium are available. In Lake Laser Lab,
`python docs/tools/check.py` checks the archive with PyMuPDF and GeographicLib.
Launch Lab also has
`python tests/graphics.py` for rendering and camera checks.
Tycho System Lab also accepts `python tests/browser.py --realtime` for a full
60-second tour. Its ordinary build uses local extracts. Only its optional
data refresh reads `celestial-motion-lab/tests/original.json`.
In Ship Horizon Lab, `python tests/browser.py --chrome --hope` also checks the external Hope Cove MP4 with installed Chrome.
In Sunlight & Shadow, the browser checks use Python Playwright and installed Chrome. See the tool README for the FFmpeg commands to regenerate the opening and guided flight when their inputs change.

When changing shared assets, rebuild and test every tool that embeds them.

- Four Cities, Horizon Dip and Celestial Motion Lab embed `looking-south-problem/assets/natural-earth.jpg`.
  Verify and update the map checksum in the lab build when replacing it.
- Horizon Dip also embeds `ocean.png`, `inter.woff2` and `INTER-LICENSE.txt` from
  `angular-sun-size/assets/`.
- Earth Orbit Lab embeds `flat-earth-moon-face/assets/earth.jpg`, `inter.woff2`,
  `INTER-LICENSE.txt` and `celestial-motion-lab/assets/hip-v1.bin`. Check the
  build hashes and refresh its HIP uncertainty join when replacing the catalog.
- If Gravity Lab uses `probe-maps.js`, refresh it with `node tools/build.mjs --refresh-maps`
  when updating its Earth and Moon images from `flat-earth-moon-face/assets/`.
  The normal build uses the local copy.
