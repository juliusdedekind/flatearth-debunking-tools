# Laser experiments handoff

1 January 2027 UTC · `docs/handoff-review` · base `869d680`

**Implementation merged. Human review remains open.** The [lab](Laser_Experiments.html)
and [plan](PLAN.md) landed in `245d797` and reached `main` in `869d680`.
See the [implementation archive](../docs/handoffs/2027-01-01.md) for the
checks against the merged code.

## Remaining acceptance checks

1. Give M6 to a new reader without showing the [walkthrough](README.md#repeat-the-opening-experiment).
   Ask them what blocks the straight ray, what they would have to assume
   to conclude the water was flat and what the illustrative arc can establish.
2. Using a keyboard and screen reader, inspect M5's source, switch models,
   select the 0.85 m camera height and correct an invalid air profile. Check
   that both predictions and their units can be identified. Repeat on a
   physical touch screen without dragging or hovering.

Record the outcomes under the [acceptance checks](PRODUCT_REQUIREMENTS.md#acceptance-checks)
for **First use** and **Accessible comparison**.
The [latest checks](README.md#verification-and-open-checks) covered keyboard
navigation, emulated touch and hardware WebGL 2. The reader and device
sessions above are still needed.

## Resume from Git

Follow the [repository checklist](../AGENTS.md) and
[branch workflow](../README.md#switching-developers). Verify that
`git log -1 -- laser-experiments-simulation/Laser_Experiments.html` from
the repository root shows `245d797` or a reviewed successor. Preserve the
evidence archive and unrelated local work.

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
Inter with licenses. The download is 789,582 bytes, solver 1.0.0, dataset
`94c8aabcf471`. The [catalog](../README.md#tools) and [build table](../AGENTS.md#current-tools-and-commands)
now include Lake Laser Lab. No other tool or research file was regenerated.

The original Windows checks on 31 December 2026 passed.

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
