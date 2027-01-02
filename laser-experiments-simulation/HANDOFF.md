# Laser experiments handoff

## Offline station map · complete

1 January 2027 UTC · `feature/lake-laser-map` · base `869d680`.
See the [map walkthrough](README.md#station-map) and
[repository checkpoint](../HANDOFF.md#lake-laser-lab--offline-station-map-complete).
The rebuilt single file includes the map vectors. The optional
[data refresh](README.md#offline-map-data) is independent of the lab build.
The original field records and solver version remain unchanged.

## Original implementation

31 December 2026 UTC · `docs/laser-simulator-requirements` · base `4475d95`

**Pass 3 implementation is ready for human review.** [Open the lab](Laser_Experiments.html)
or read the [M6 walkthrough](README.md#repeat-the-opening-experiment).
The [Pass 2 plan](PLAN.md), implementation, tests, download, docs and both
handoffs are included in this checkpoint.

## Resume from Git

Follow the [repository checklist](../AGENTS.md) and
[branch workflow](../README.md#switching-developers). The base `4475d95`
predates the plan and implementation. On another machine, verify that
`git log -1 -- laser-experiments-simulation/Laser_Experiments.html` from
the repository root shows the expected build. Preserve the archive and
unrelated local work.

## Pass 2

The [gap analysis](docs/GAP_ANALYSIS.md) and [requirements](PRODUCT_REQUIREMENTS.md)
led to the [six-step plan](PLAN.md#implementation-order). The nine planned
geometry baselines matched the CSV. The 2016 trial remains context. Keep
the reported sighting independent of every change in the model.

## Pass 3

The TypeScript app in [src](src/) compares both surfaces with straight
light and a selected model. The illustrative short arc, Bislin reference
and Ciddor air are separate options. A connection solves for elevation.
**Use this aim** transfers the unrounded solution to a common fixed launch.
The air search starts at 48 intervals across ±0.35° and refines to 96 by
default. See [model and limits](README.md#model-and-limits) for precision,
sampling and the meaning of an unresolved result.

The local build uses [scripts](scripts/), the locked npm packages and the
unchanged CSV and KML. It embeds a worker, Three.js and a local copy of
Inter with licenses. The original download was 789,582 bytes, solver 1.0.0, dataset
`94c8aabcf471`. The [catalog](../README.md#tools) and [build table](../AGENTS.md#current-tools-and-commands)
now include Lake Laser Lab. No other tool or research file was regenerated.

Checks from this directory on Windows passed.

- `npm ci` and `npm run check` on Node 26.15.0 with npm 11.21.3.
  npm warned about the esbuild install script. The locked platform package
  worked without changing account settings. Strict types, 23 data and model
  tests, packaging and byte-for-byte repeat build passed.
- `python docs/tools/check.py` on Python 3.14.11 with PyMuPDF 1.27.2 and
  GeographicLib 2.1 checked nine rows, 74 columns, nine active pins, six
  routes, 318 vertices and 42 slide cells.
- `python tests/browser.py`, then runs with `--engine firefox` and
  `--engine webkit`, on Python 3.15.0 with Playwright 1.65.3. The standalone
  file worked offline at 1,440 and 320 px. Chromium covered 3D and the
  fallback. Firefox and WebKit covered the fallback. Checked the opening
  views, 3D and PNG visually. See [verification coverage](README.md#verification-and-open-checks).
- M6 reproduced the 29.407 m midpoint obstruction, 89.454 m camera shortfall,
  129.388 m level launch and 126.468 m matched-aim miss. At k = 0.95 the
  illustrative arc cleared by 0.549 m at 24.579 km. The M5 alternate height
  survived switching records and reset followed by undo.

**Next review.** Run the [first-use and accessibility checks](PRODUCT_REQUIREMENTS.md#acceptance-checks)
with a new reader, a screen reader and a physical touch device. Hardware
GPU coverage is also open. Record results before claiming those checks.
The [README](README.md#build-and-verify) has the reproduction commands.
New measurements, if recovered, belong in the source review before they
can change a preset.

## Pass 1 evidence to preserve

- [Forum report](docs/METABUNK_2016.md) covers posts 1–1028 across 26 pages.
  Read the exchanges before relying on the moderator's retrospective addition.
  Same-camera EXIF confirms a 211.64 s interval versus 414 s in the alleged
  pairings. The organizer's workbook and full synchronized sequence remain
  unavailable. The preliminary map duplicates three positions.
- [Gap analysis](docs/GAP_ANALYSIS.md) grades the 2016 boat run separately from
  M1–M7 and UT-N/UT-S. It checks Bislin, reconciles the old reviews and records
  missing measurements. Both Utah screen coordinates were confirmed directly.
  The south timestamp is a location photo. Flash times remain unknown.
- [Evidence index](docs/README.md) links all six unchanged inputs, conversions,
  image notes and reproduction commands. All 146 PDF page renders and nine
  geometry rows passed checks, including 318 KML vertices and 42 summary cells.
  No existing browser tool or shared asset changed.

Preserve both disputed heights for M3 and M5 and the M6 thermometer conflict.
Do not infer a historical ray from a geometric threshold. The most useful
new evidence would be the original event/file mapping, synchronized pointing,
calibrated beam profiles and measured vertical atmosphere. Reassess any new
evidence against the record before changing the findings.
