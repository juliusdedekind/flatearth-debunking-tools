# Build Celestial Motion Lab

Implement and verify a complete, standalone, offline web app in `celestial-motion-lab/` in this repository. Work through the build, tests, browser review and documentation in this run. Start by reading the root `AGENTS.md`, running `git status --short` and reviewing the Facing South README, geometry, build and tests. Preserve existing work. Keep this prompt as the project brief.

## Visual reference

Inspect [star-trail-modes.png](star-trail-modes.png) before designing the interface. Use its six panels as a guide to layout, styling and interactions. Keep the two sky views prominent. Use consistent colors for corresponding stars, sightlines and time markers, with labels or shapes so the comparison also works without color. The lower panels illustrate controls that can be combined in the live views.

Treat the sketch as a visual design reference only. Calculate every stellar position, trajectory, angular separation and projected distortion independently from the catalog and the selected model. Never trace the image, hardcode its results, tune the geometry to resemble it or use its pixels or printed numbers as test expectations. Keep it out of the runtime, calibration, observation panel and numerical validation. Explain any visible differences caused by the full catalog, epoch or rendering settings.

## The experiment

Can one rotating sky over a North Pole-centered Gleason disk reproduce the star trails recorded by stationary cameras at different latitudes and longitudes? Let the visitor try. Show exactly which assumptions each experiment tests. A map projection supplies coordinates. The stellar arrangement, motion, local vertical and light paths are separate physical assumptions.

Open on **Cape Town, facing true south, camera elevated 34°, four-hour exposure**. Choose and document a UTC start with four dark hours there. Use a wide rectilinear lens that includes the horizon and sky above the pole. Show two large, synchronized photographic views labeled **Gleason disk** and **Globe prediction**. Give the visitor a clear **Start exposure** button, a scrubber and an immediate preview of the finished trails. Play four simulated hours in about 20 seconds by default. Show moving star heads so the direction of motion is visible. Offer a clean long-exposure image without markers.

Provide a third panel labeled **Observation · Visual comparison only**. Keep the photograph fixed as the simulations run. Show its own site and credit even when the visitor changes the simulated location. Flag a different site explicitly. Let visitors compare how the trails curve and whether they appear to share a center.

## How to use the ESO photograph

Use [ESO's *Into the vortex*](https://www.eso.org/public/images/potw2150a/) by Zdeněk Bardon/ESO as a candidate photograph of La Silla, Chile. Its sole purpose is to show one recorded trail pattern. If included, display the following caption beside the photograph.

> La Silla, Chile · Zdeněk Bardon/ESO. Do the arcs appear to curve around a common point? This still image alone cannot tell us which way the stars moved. The simulations use their own camera and time settings.

- Use the ESO page for the photograph's provenance, documented capture details, credit and reuse terms. Keep ESO's explanation of the pattern separate from what is visible. Never treat the caption's interpretation as a measured result, an assumption of either model or a test expectation.
- Keep the image and its metadata in the observation viewer. Never use them to place stars, texture either simulated sky, tune a model, set camera defaults, calibrate **Match sky at start**, compute validation scores or decide which model fits. Apply the same separation to imported photos.
- If offering a La Silla preset, source its coordinates independently. Label it **Same site** when selected. Leave unknown capture time, exposure, pointing and lens data unknown. Never substitute the publication date for the capture time or imply a synchronized exposure.
- Source the stellar catalog, physical constants and numerical checks independently. Label differences between the disk and globe as **Model-to-model differences**. Agreement with the globe prediction does not measure agreement with this photograph.

## Implement both disk modes and the globe

1. **Conventional firmament** is the default disk hypothesis. Use a north-polar azimuthal equidistant map with documented scale, a common vertical, straight rays and a rigid hemispherical shell centered above the map center with its base on the disk plane. Place the north celestial pole at the apex and Polaris at its catalog offset. For a reproducible initial layout, map polar distance from the north celestial pole linearly from 0–180° onto shell angles of 0–90° from the apex. Use right ascension for angular placement with a stated phase and handedness. Label this as one illustrative mapping. Rotate about the vertical through the North Pole once per sidereal day. Derive apparent directions from the observer to the actual 3D points at every time step.
2. **Experimental firmament** starts with the same settings. Offer hemisphere, ellipsoid, paraboloid and horizontal plane geometries, adjustable dimensions and applicable curvature, fixed surface or variable stellar distances, axis orientation, pivot XYZ, speed, direction and reset. Include an advanced option for independently rotating groups with explicit, persistent star membership. Show units and disable inapplicable controls. Visualize when a tilted or displaced rotation carries stars off the initial surface or below ground. Explain clipping, invalid geometry and unavailable directions. Never silently move a star to make it visible.
3. **Globe** predicts the star field for the selected coordinates and UTC instant. Include a **Now** control that captures and displays a reproducible UTC start time. Use a common clock and catalog throughout. Compute each model's directions before projecting through the lens. Derive trails by sampling those directions over time.

## Build the sky from catalog records

Use the same all-sky list of real stars for both disk modes and the globe. Every rendered point source and trail must resolve to a catalog entry. Never generate random filler stars, trace a photograph or draw constellation shapes independently of their stars. Let each model determine which stars are above its horizon. Do not prefilter the disk's input using globe visibility.

**Offline baseline.** Use ESA's 1997 Hipparcos Main Catalogue, [CDS VizieR I/239/hip_main](https://vizier.cds.unistra.fr/cgi-bin/VizieR?-source=I%2F239%2Fhip_main). Consult the [ESA field descriptions](https://hipparcos-tools.cosmos.esa.int/pstex/sect2_01.pdf) and [NASA HEASARC field mapping](https://heasarc.gsfc.nasa.gov/W3Browse/all/hipparcos.html). The parent catalog has 118,218 entries. Aim to include every usable entry through Johnson V magnitude 8.5 across both hemispheres. Report actual counts and gaps. The cutoff is a download-size choice, not a completeness guarantee.

| VizieR fields | Meaning and use |
| --- | --- |
| `HIP` | Stable Hipparcos number for selection, matching, constellation guides and exports |
| `RAICRS`, `DEICRS` | ICRS right ascension and declination in degrees at J1991.25. Preserve the epoch. Avoid applying proper motion twice to coordinates already propagated to J2000. |
| `pmRA`, `pmDE` | Tangential proper motions in milliarcseconds per year. The RA component already includes cos(declination). Propagate in a tangent basis to avoid pole singularities. |
| `Plx` | Catalog parallax in milliarcseconds. Keep missing or nonpositive values distinct. Never infer a firmament height from parallax. |
| `Vmag`, `B-V` | Johnson apparent V magnitude and color index. Use relative flux proportional to `10^(-0.4 Vmag)` before tone mapping. Document the approximate color conversion and flag neutral rendering for unknown color. |

**Optional deeper coverage.** If needed, supplement with a filtered [ESA Gaia DR3 gaia_source](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_main_source_catalogue/ssec_dm_gaia_source.html) extract. Preserve `source_id` as a decimal string qualified by release, plus `ref_epoch`, `ra`, `dec`, `pmra`, `pmdec`, `parallax`, `phot_g_mean_mag` and `bp_rp`. Crossmatch at a common epoch, retain bright Hipparcos stars and resolve duplicates before rendering. Gaia G and BP-RP differ from Johnson V and B-V. Document and test any conversion and its valid range before combining the samples.

Provide a reproducible catalog preparation script and a locally bundled, versioned extract. Record the query or source file, retrieval date, checksum, units, missing-value handling, filters, rejected rows, attribution and redistribution terms. Check for truncated downloads. Keep catalog refresh separate from routine offline builds. If data are unavailable, report the gap and use only verified records.

## Match the real sky at a given time and place

- Propagate catalog positions to the selected date. For the globe, use a tested transformation consistent with [IAU SOFA](https://www.iausofa.org/current-software), including precession, nutation, Earth rotation and the observer's local east/north/up frame. Document UTC, UT1 and TT handling, offline time-data limits, aberration, parallax and any approximations. Report geometric and refracted angles separately.
- Initialize the disk from the same star identities at the experiment's reference epoch. After initialization, use only the chosen disk motion and optics for its trajectories. Never update them from globe predictions during playback.
- Allow search by catalog ID and sourced star names. Selecting a star or trail shows its ID, original coordinates and epoch, magnitude, color index, available proper motion and parallax, and each model's current altitude, azimuth and visibility. Distinguish unavailable data from measured zero.
- Add an adjustable limiting magnitude bounded by the bundled data. Keep catalog brightness fixed across models before atmospheric and camera effects. Register any diffuse Milky Way layer to each model's star field, avoid duplicate point sources and exclude the layer from numerical comparisons.

## The decisive interaction

Add **Match sky at start** and **Lock configuration**. At one chosen site and UTC instant, cast the globe's above-horizon catalog directions from the disk observer onto the selected surface. Use the nearest valid positive intersection. Record and report misses, degeneracies and coverage. Keep unmatched IDs accounted for. This is an explicit fit to a prediction, never an independent observation.

Freeze the resulting stellar coordinates, IDs, rotation parameters and epoch. Play forward, then switch sites without recalibrating. Let the visitor return to the calibration instant and reproduce the match. Changing the camera, site, playback speed or viewport must never refit the sky. Require an explicit new fit after a geometry change. Offer a comparison against the uncalibrated preset.

In **Challenge mode**, let the visitor tune one location, lock the model, then inspect the other sites. Include an experiment tracking two stars on opposite sides of the southern celestial pole as they cross the meridian. Show instantaneous motion arrows and allow frame stepping. Compute the outcome in both models.

## Show how physical paths become photographic trails

Keep perspective in every physical prediction. In conventional mode the firmament rotates about the vertical axis through the North Pole. Experimental mode uses the configured world-space axis and pivot for each group. Moving an observer must never translate or reorient a rotation axis, reposition stars or trigger a refit. All observers see the same physical trajectories at the same UTC instant.

For a star at initial position `S0`, a fixed point `P` on its rotation axis and group rotation `R(t)` since the reference epoch, compute `S(t) = P + R(t)(S0 - P)` once in world coordinates. For each stationary observer `O`, compute `u(t) = normalize(S(t) - O)`. A coincident point has undefined direction. Apply the local frame, horizon, optional atmosphere and camera projection to the sampled sightlines. Never rotate a skybox about the camera or warp a finished image to simulate perspective.

Provide four independent checkboxes beside the exposure controls in both firmament modes. Allow any combination of available overlays. Turning one off hides only that layer. **Hide all** gives a clean photograph and **Restore** returns to the previous combination. Preserve selection, clock, lock, calibration and numerical results. Save and restore the overlay states and selected catalog IDs in experiment JSON.

- **Show perspective** adds a synchronized 3D inset showing the disk, axis, observer and selected star's physical orbit. Highlight the arc traversed during the exposure. Draw rays from the observer to the start, midpoint and end of that arc. Use matching markers on the photographic trail, with times and apparent elevations. Let the visitor orbit the inset without moving the tripod.
- **Show catalog grid** maps right ascension and declination lines through the same initial placement and motion as the stars wherever the mapping is defined. Show how successive southern declination rings approach the rim under the conventional mapping. At exactly -90 degrees, right ascension is undefined. Flag the singularity instead of inventing a unique point on the rim. Hide the grid with an explanation if a custom fit defines only discrete stars.
- **Show constellation changes** connects the same catalog IDs in each view and plots the change in angular separation of a selected pair since exposure start. Measure angles between unit directions before lens projection or refraction.
- **Show motion arrows** adds direction markers at equal time intervals.

Keep the **Rectilinear** and **Equidistant fisheye** lens selector separate from the overlays. Link the projection across both cameras.

**Synchronized highlighting.** Select a star by name, catalog ID, point, trail or 3D orbit. Use one shared catalog ID to highlight its physical path, observer sightlines, photographic trail and readouts simultaneously across all visible views. Scrubbing moves the current-time marker everywhere. Preserve hidden layers and identify stars that are outside the frame, below the horizon or unmatched. Never move a star into view or change the tripod to complete a highlight.

Add a **Southern trails** preset. Start with the conventional dome radius equal to the disk radius, camera in Cape Town facing south, horizon in frame, and refraction off. Highlight Sigma Octantis and nearby catalog stars by declination. Allow the visitor to drag the observer from the disk center toward the rim, recomputing the entire exposure for a stationary tripod at each chosen site. Preserve the physical sky and UTC interval. Show when a selected star leaves the field or drops below the horizon. Let the calculation reveal whether trails look nearly straight, curved or out of view. Never impose a line shape on southern stars.

## Reproduce the sketch and measure the Southern Cross

Add **Cape Town sketch** as a separate preset. Keep the four-hour opening experiment and **Southern trails** available. Configure the preset as follows.

- Use Cape Town (33.92584° S, 18.42322° E), true azimuth 180°, elevation 34°, zero roll, rectilinear projection and 84° vertical field of view. Use a virtual sensor crop if needed and document the effective lens settings. Disable refraction and use geometric visibility.
- For repeatability, use the first 12:00 local mean sidereal time at Cape Town on 2026-03-21 UTC. End at the following 14:00 local mean sidereal time, two sidereal hours later. Solve for both UTC instants using the documented time model. Display and export both clocks. Preserve the UTC interval if the observer moves.
- Start with the uncalibrated conventional hemisphere, dome radius equal to disk radius and one revolution per sidereal day. At the initial site, measure the star's phase westward from the outward south radius as local sidereal angle minus right ascension, using consistent frames. Store the resulting arrangement in world coordinates. Never recompute the disk phase from a new observer's longitude.
- Select Acrux and enable **Show perspective** initially. Let visitors reproduce the grid, constellation close-ups and fisheye arrows by changing only display controls.

Provide a **Southern Cross** experiment accessible from this preset and other sites. Track Acrux (HIP 60718) and Gacrux (HIP 61084) continuously in both models. Verify the identifiers against the bundled data. Show equal-scale close-ups of Crux at the start and current time, with the pair highlighted. Keep those close-ups independent of the exposure camera.

For each model, compute the geometric separation of unit sightlines `u` and `v` as `atan2(length(cross(u,v)), dot(u,v))`. Plot both series in degrees on shared axes. Show the starting angle, current angle and signed change during playback and scrubbing. Keep the plot, readouts and time-stamped CSV in sync. Flag visibility separately from geometric separation. Leave gaps for undefined directions. Let the measurements establish whether the apparent shape changes.

## Views and controls

- **Astrophotography** links both cameras by local bearing, elevation, roll, sensor size, focal length (14–200 mm), aperture, ISO and exposure (seconds to 24 hours). Provide play, pause, reset, time step, UTC date/time, speed and a direction indicator. Use a fixed tripod during an exposure. Recompute cleanly after input changes.
- **Planetarium** supports free first-person panning, zoom, star selection, constellation guides, cardinal directions, horizon and an angular grid.
- **External 3D view** lets users orbit each model, inspect the textured geography, camera frustum, local axes, transparent shell, rotation axis and selected star sightlines. Highlight the same star across views. Label any distance exaggeration.
- **Multi-observer** synchronizes Cape Town, Sydney and Ushuaia at the same UTC instant with a single shared sky per model. Offer a geometry-only view that ignores daylight and a realistic visibility view with clearly labeled illumination assumptions. Distinguish comparisons made on separate local nights. Include Celina, Texas, the equator, both poles, map selection and numeric coordinates. Handle undefined polar bearings and the disk's nonunique South Pole rim explicitly.

## Photographic and scientific quality

Make the sky the focus. Use a restrained night palette, fine luminous trails, credible relative stellar brightness and color, faint sky background, a stationary silhouetted foreground and a Milky Way registered to the stars. Avoid a static sky texture behind moving stars. Provide optional extinction, scintillation, sensor noise, bloom, light pollution and a documented refraction model with a valid range. Keep geometric and refracted directions separate. Label illustrative effects. Keep a clean geometric baseline available.

Use WebGL where useful. Integrate light over simulated time with sampling fine enough to avoid dotted trails at high zoom. Make results independent of playback frame rate. Use a shared exposure scale and reproducible noise seed. Handle missing graphics capability gracefully. Support keyboard, touch, mouse, reduced motion, readable contrast, mobile stacking and a fullscreen presentation mode.

Provide a collapsible **Validation** panel with pole altitude and bearing, apparent rotation sense, angular speed, angular separation drift for selected pairs, per-site position differences and visibility mismatches. Calculate spherical angular RMS over matched IDs and show the sample size, missing and extra stars. Distinguish rotation rate about an axis from a star's speed across the sky. If there is no unique apparent pole or coherent rotation, report that and show fit residuals where applicable. Do not force circles onto projected trails or substitute zeros for undefined values. Name the two models being compared in the panel and numerical exports.

Export high-resolution PNGs, a time-lapse video or portable frame sequence, CSV measurements and a reloadable JSON experiment with settings, catalog version, calibration and time information. Ensure identical inputs produce consistent readouts, images and exports.

## Evidence and offline delivery

Source and verify the catalog, constants, site coordinates, map and photography. Verify reuse terms for each asset, preserve credits, original metadata and licenses, and document transformations and data preparation. Include local photo import. If redistribution is blocked, provide a source link and import instructions, and report the gap. Never substitute synthetic evidence.

Keep editable sources, bundled assets, tests, build script and README in this folder. Produce `Celestial_Motion_Lab.html` that opens directly via `file://` with networking disabled, without installation or a server. Prefer one `npm run check` command for build and tests. Document dependencies and tradeoffs. Update the root README catalog and the AGENTS.md workflow table when the app works. Avoid unrelated changes.

## Acceptance checks

- Load **Cape Town sketch** and independently verify the two local sidereal times and corresponding UTC instants. Save and reload the experiment. Confirm the four-hour opening scene still works separately. Document how to recreate all six illustrated views in the README.
- Check the **Southern Cross** angles at the start, midpoint and end against an independent calculation from the sightline chord length, `2 asin(min(1, length(u-v)/2))` for unit vectors. Include coincident and opposite directions. Verify plot, readout and CSV agreement. Do not use values from the sketch as fixtures.
- On the conventional dome, exercise all 16 overlay combinations, **Hide all** and **Restore**. Select Acrux from its trail, scrub, then select Gacrux from the 3D view. Confirm matching highlights, unchanged physical predictions and preserved overlay states across lens changes and JSON reload.
- Run the same experiment with the photograph loaded, replaced and unavailable. Assert identical star directions, calibration, validation values and numerical CSV output. Verify that the La Silla photo stays labeled as such when viewing Cape Town and that both simulations work offline without the photo.
- Test catalog decoding against original rows, including missing fields, negative magnitudes, high proper motion and coordinates near a pole. Verify unique IDs, both hemispheres, the magnitude cutoff and that every simulated star and exported track maps to a bundled record.
- Check Polaris, Sigma Octantis, Sirius and stars in Crux and Orion at fixed UTC instants from Celina, Cape Town and Sydney. Compare unrefracted globe directions against an independent calculation such as Stellarium with matching settings. Save reference values, star IDs, site coordinates, timestamps, software version and settings. Report angular residuals and justify tolerances. Include a second date to catch epoch and timing errors.
- Verify pole altitude against absolute latitude, opposite apparent rotation senses when facing the visible poles in an upright image, equatorial horizon behavior, zenith singularities and sidereal repeatability under the stated approximations.
- Check disk projection distances, rigid rotation preserving 3D pair distances, stationary stars at zero speed, reversed motion, and ray hits, tangencies and misses. Independently check a simple off-axis sightline by hand. Verify the conventional and experimental defaults agree.
- Test two simultaneous observers using a synthetic fixture only in tests. After a positive quarter-turn about the Z axis through the origin, a star at `(2,0,1)` moves to `(0,2,1)` for everyone. For observers at `(1,0,0)` and `(-1,0,0)`, the sightlines must be proportional to `(-1,2,1)` and `(1,2,1)` respectively. Move one observer and verify the other sightline, rotation axis and world trajectory are unchanged.
- Repeat **Southern trails** with both lenses. Toggle **Show perspective** while paused midway, then hide it. Verify identical photographic trails, locked state and numerical results. Confirm lens changes leave angular measurements unchanged. Include the experiment and its interpretation in the README.
- Verify the initial fit for every matched star, then prove by test that changing site or time preserves the locked configuration. Test a return to the original site and instant. Verify camera settings and decorative effects leave geometric predictions unchanged.
- Open the generated file offline. Repeat the Cape Town exposure and the three-site challenge. Inspect desktop and mobile layouts, motion preferences, inputs, exports, import round trips and failure states. Check for network dependencies and console errors. Resolve defects found.
- Give the README two short reproducible walkthroughs with actual results, assumptions and limitations. Finish by reporting changed paths, build and test commands, results, artifact size, and any unverified features or missing assets.
