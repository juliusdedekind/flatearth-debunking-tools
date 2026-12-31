# Laser experiments handoff

31 December 2026 UTC · `docs/laser-simulator-requirements` · base `153d5a1`

**Pass 1 is complete. The next session is Pass 2, planning only.**
The research was committed in `153d5a1`. There is no `PLAN.md`, app source,
build script, simulator test suite or HTML export yet. Keep the plan and
implementation in separate passes.

## Resume from Git

1. Follow the [repository checklist](../AGENTS.md) and
   [branch workflow](../README.md#switching-developers). Fetch origin and
   continue on `docs/laser-simulator-requirements`. For a first checkout use
   `git switch --track origin/docs/laser-simulator-requirements`. For an
   existing clean checkout switch to the branch and run `git pull --ff-only`.
   Check `git status --short --branch` and the latest commits. The research
   commit is a reference point. Use the branch tip so later handoffs travel
   with the evidence.
2. Read the [gap analysis](docs/GAP_ANALYSIS.md) before the
   [requirements](PRODUCT_REQUIREMENTS.md). Use the [evidence index](docs/README.md)
   to locate the sources behind a disputed value. The 2016 debate is context.
   The nine comparison records are M1–M7, UT-N and UT-S.
3. From `laser-experiments-simulation`, run `python docs/tools/check.py`
   with [PyMuPDF and GeographicLib](docs/README.md#reproduction). This handoff
   rechecked nine rows, 74 columns, nine active pins, six lines, 318 vertices
   and 42 summary cells successfully. This verifies the archived data. No app
   build or regeneration of the PDF conversions is needed to start planning.

## Pass 2

**Session instruction**

> Write `laser-experiments-simulation/PLAN.md` from the completed gap analysis
> and product requirements. Show how a reader can test the proposed
> counterexample while keeping the reported sighting fixed. Cover the evidence,
> modeling choices, user interaction, implementation order and verification.
> Update both handoffs and stop before writing simulator code.

The plan is ready for implementation when another developer can answer these questions.

- Which comparisons are in scope and which are deferred? For each comparison,
  identify the run, source page or timestamp, reported observation, unknowns,
  inputs held fixed, assumption varied, predicted quantity and independent check.
  Label fitted or illustrative inputs. Historical pointing and route weather
  can stay unknown without delaying the work.
- How does [the M6 walkthrough](PRODUCT_REQUIREMENTS.md#the-first-minute)
  distinguish solving for an aim from testing the same launch on both surfaces?
  Explain the difference between the 29.407 m midpoint obstruction, 89.454 m
  receiver shortfall and 129.388 m far height for a level launch. Include
  the M5 height conflict and separate Utah directions.
- Which of [Bislin's methods](PRODUCT_REQUIREMENTS.md#methods-to-retain-and-improve)
  carry over, what changes and how will accuracy be checked? Record decisions
  about the [proposed stack and offline delivery](PRODUCT_REQUIREMENTS.md#proposed-stack-and-delivery),
  accessible controls, data provenance, exports and behavior when a calculation
  cannot resolve a path.
- What is the first implementable step? For each step specify the expected
  output, dependencies and how to verify it. Map the
  [acceptance checks](PRODUCT_REQUIREMENTS.md#acceptance-checks) to the
  steps, including numerical tolerances, manual checks and offline browser tests.

At the end of Pass 2, link the completed plan from here and the
[root handoff](../HANDOFF.md). Record unresolved decisions and the first
step to execute. Follow the repository's commit and push instructions when
authorized. Give the next developer the branch and commit containing the plan.

## Pass 3

**Session instruction for a later implementation request**

> Resume from the branch and commit containing the completed laser simulator
> plan. Read both handoffs, the plan, gap analysis and requirements. Implement
> the plan in its recorded order, verify each step and keep reported observations
> independent of model outputs. Deliver and test the standalone offline HTML.

If the plan is missing, check the recorded branch and history before coding.
Use the plan's first unfinished step. Record commands and results at each
checkpoint, including unverified behavior and the next action. Before release,
reproduce the nine geometry baselines and the M6 walkthrough from the exported
file via `file://` with networking disabled. Check keyboard, touch, small screens,
reduced motion, the fallback without WebGL and agreement across plots, tables
and exports. Document the actual build, tests, assumptions and limitations in
the tool README. Update the root catalog, build table and both handoffs when
the tool ships.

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
