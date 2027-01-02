# Flat Earth Debunking Tools

A collection of interactive tools and visual aids for examining flat Earth and Moon landing hoax claims through clear, evidence-based demonstrations.

## Tools

| Tool | Description |
| --- | --- |
| [Celestial Motion Lab](celestial-motion-lab/README.md) | Compare catalog star trails on a rotating firmament and a globe, then test one fitted sky from three sites. [Open the offline lab](celestial-motion-lab/Celestial_Motion_Lab.html). |
| [Earth Orbit Lab](earth-orbit-lab/README.md) | Inspect Earth’s dated Sun-relative motion, compare fixed and free launches, follow a released object with independent cameras and explore a lensed star field. [Open the offline lab](earth-orbit-lab/Earth_Orbit_Lab.html). |
| [Facing South](looking-south-problem/README.md) | Compare southern sky sightlines on a Gleason disk and a globe. [Open the offline model](looking-south-problem/Facing_South.html). |
| [Four Cities](four-cities-problem/README.md) | Test whether a plane can preserve all six distances between four cities. [Open the offline model](four-cities-problem/Four_Cities.html). |
| [Solar Angular Diameter](angular-sun-size/README.md) | Compare the Sun’s apparent size over 24 hours in a flat Earth model with the observed 0.53° reference. [Download the offline simulation](https://github.com/juliusdedekind/flatearth-debunking-tools/raw/refs/heads/main/angular-sun-size/index.html). |
| [Rainbow Optics](rainbow-optics/README.md) | Explore the geometry and color order of single and double rainbows. [Open the interactive](rainbow-optics/index.html). |
| [Gravity Lab](gravity-lab/README.md) | Explore the Newtonian limit of general relativity, clock rates, and hover acceleration. Toggle the spacetime curvature heatmap and tidal particle overlays independently. [Open the offline model](gravity-lab/gravity-lab.html). |
| [Horizon Dip](airplane-horizon-dip/README.md) | Compare a window-seat horizon sighting with a spherical Earth, then repeat the experiment at different altitudes. [Open the offline demo](airplane-horizon-dip/Horizon_Dip.html). |
| [Lake Laser Lab](laser-experiments-simulation/README.md) | Map the laser and camera for nine reported sightings on three lakes. Compare a straight connection, an illustrative arc and rays through specified air on a sphere and plane. [Open the offline lab](laser-experiments-simulation/Laser_Experiments.html). |
| [Lunar Parallax](flat-earth-moon-face/README.md) | Test whether observers at different locations on a flat Earth would see the same face of the Moon. [Open the offline simulation](flat-earth-moon-face/index.html). |
| [Launch Lab](rocket-orbit-app/README.md) | Compare two fictional firmament collisions with a calculated orbital launch from Florida. [Open the offline simulator](rocket-orbit-app/index.html). |
| [Ship Horizon Lab](ship-horizon-experiments/README.md) | Follow three ships, compare straight and refracted light over a sphere or plane, and align predictions with local footage. [Open the offline lab](ship-horizon-experiments/Ship_Horizon_Lab.html). |
| [Sunlight & Shadow](crepuscular-rays/README.md) | Follow parallel shafts of sunlight from orbit to the ground. Move around the clouds to see why crepuscular and anticrepuscular rays appear to converge in opposite directions. [Download the offline viewer](https://github.com/juliusdedekind/flatearth-debunking-tools/raw/refs/heads/main/crepuscular-rays/Sunlight%20and%20Shadow.html) or [watch the guided flight](crepuscular-rays/Sunlight%20and%20Shadow%20-%20Guided%20Flight.mp4). |
| [Tycho System Lab](tycho-system-lab/README.md) | Compare matched planetary skies, move the viewpoint to Earth and test annual motion, spin and gravity against independent evidence. [Open the offline lab](tycho-system-lab/Tycho_System_Lab.html). |

More to come.

## Development

Open the repository root in Codex. Start each session with [AGENTS.md](AGENTS.md),
[HANDOFF.md](HANDOFF.md) and the latest commits on the branch you will work on.
These files travel with the code across computers and Codex accounts. Use
the tool links above for experiments, model assumptions, credits and detailed
verification steps.

### Set up a computer

Use your own Git identity, repository access and Codex sign-in. Clone the whole
repository so builds can find sibling tools' assets. With Git and Git Large
File Storage (LFS) installed, run the following for a new checkout.

```sh
git lfs install
git clone https://github.com/juliusdedekind/flatearth-debunking-tools.git
cd flatearth-debunking-tools
git status --short --branch
git log -10 --oneline --decorate
```

Git LFS supplies the separate 227 MB Hope Cove recording. If the clone
contains only a pointer, run `git lfs pull` from the checkout and compare the
file with the [evidence inventory](ship-horizon-experiments/HOPE_COVE.md#evidence-inventory).
Ship Horizon Lab runs without the recording. The optional video comparison
requires the actual file and H.264 playback.

### Build one tool

Each folder is an independent browser app. Most tools combine a page template,
JavaScript, styles and assets into one offline HTML file. Gravity Lab,
Rainbow Optics and Sunlight & Shadow also run from their editable `index.html` with the
surrounding files present. In other tools, `index.html` can be a generated
download. Check the [source, output and command table](AGENTS.md#current-tools-and-commands)
before editing. It also lists shared assets and their consumers.

Use Node.js 22.12+ and npm for the JavaScript builds. Run only the
relevant commands inside each affected folder. There is no root install.
Earth Orbit Lab, Lake Laser Lab, Launch Lab and Ship Horizon Lab use esbuild and locked
dependencies. Their first `npm ci` may need a connection. [Sunlight & Shadow](crepuscular-rays/README.md#source-and-reproduction)
uses Python for packaging and Playwright with Chrome for browser checks.
Some other tools also have optional Python Playwright checks.

For a quick check from the repository root
that leaves the existing download in place, run

```sh
cd celestial-motion-lab
node --test tests/model.test.cjs
cd ..
```

The tests should report zero failures, including the comparison of the
existing HTML with an in-memory build.

### Switching developers

We recommend a short-lived branch for each task. Keep `main` ready to run.
Run these commands from the repository root. Replace `feature/sky-controls`
with the agreed branch name. Let one developer at a time advance that branch.

1. **Check the starting point.** Run `git status --short --branch`,
   `git fetch origin`, `git branch -vv` and `git log -10 --oneline --decorate`.
   Inspect local changes and the handoff. Keep unfinished changes with their
   owner. Use a separate clean checkout if switching would mix work.
2. **Choose the branch.** In a clean checkout, follow the case that applies.
   - For new work, run `git switch main`, `git pull --ff-only origin main`
     and `git switch -c feature/sky-controls`.
   - To take over a pushed branch for the first time, run
     `git switch --track origin/feature/sky-controls`.
   - If the branch already exists locally, run `git switch feature/sky-controls`
     and `git pull --ff-only origin feature/sky-controls`.
3. **Verify the transfer.** Recheck status, recent history, [AGENTS.md](AGENTS.md)
   and [HANDOFF.md](HANDOFF.md) on the selected branch. When resuming, compare
   `git rev-parse HEAD` with the outgoing developer's commit. If the hashes
   differ or a fast-forward fails, inspect the branch history with
   `git log -20 --oneline --graph --decorate --all` and coordinate with the
   owner. Avoid force pushes to shared branches. Rerun the relevant checks
   before resuming.
4. **Leave a checkpoint.** Test the change, update the tool docs as needed
   and refresh the handoff before committing. Stage explicit paths with
   `git add --` followed by the filenames. Review `git diff --cached --stat`,
   `git diff --cached` and `git diff --cached --check`. Use `git commit` to
   record the changes and handoff together. Mark incomplete checkpoints as
   work in progress.
5. **Pass the branch on.** Push with `git push -u origin feature/sky-controls`.
   Confirm the hash from `git rev-parse HEAD` matches
   `git ls-remote origin refs/heads/feature/sky-controls`. Give the next
   developer the branch and hash. For completed work, open a pull request
   into `main` with the checks and limitations. Resolve overlapping handoff
   entries by keeping each active task. Resolve export conflicts by merging
   the sources, then rebuilding and testing the affected tools.

### What belongs in Git

Commit sources, tests, lockfiles, documentation, required assets, licenses,
reference fixtures and the rebuilt standalone downloads together. This includes
[`rainbow-optics/dist/rainbow-optics.html`](rainbow-optics/dist/rainbow-optics.html).
Preserve the existing LFS rules and attribution for observations.

Keep account state, keys, tokens, private recordings and personal paths out
of commits and handoff notes. Use a local credential manager or environment
variables. Share only placeholder values in example files. The root
[ignore rules](.gitignore) cover common local files, installed packages,
caches and test output. Put disposable captures and exported runs in
`.test-output/`. Ignore rules do not protect files already tracked by Git.
Review new paths and staged contents before each commit.
