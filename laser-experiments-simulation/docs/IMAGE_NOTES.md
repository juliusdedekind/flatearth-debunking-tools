# Reading the FECORE slides

[Evidence index](README.md) · [Full deck](markdown/fecore.md) · [Interpretation and corrections](GAP_ANALYSIS.md)

The page images preserve labels in photographs and charts that are absent from the selectable text. These notes index the visual evidence. Numbers below are transcriptions, including inconsistencies.

## Image-only pages

- [20](markdown/fecore.md#page-20) shows Balaton equipment, the waterfront and a green beam at night. It does not identify which blue pointer produced M1 or M2.
- [34](markdown/fecore.md#page-34) shows daytime and night views of the Siófok pier. Its layout helps situate the observation. There is no common vertical control mark across the views.
- [45](markdown/fecore.md#page-45) shows the Dutch control station, mount, shoreline and optics. [74](markdown/fecore.md#page-74) shows the T3 shoreline, operators, a tripod and viewing equipment. Neither photograph supplies a measured optical elevation.
- [118](markdown/fecore.md#page-118) shows a laptop and controller. The lower panel reads as follows. The upper panel shows position counters and a step setting. A dated calibration and conversion to angles are absent.

| Screen label | Local KML ID | Latitude °N | Longitude °E |
|---|---|---:|---:|
| Laser | C0 | 52.7100944 | 5.2959718 |
| Reference | C1 | 52.8851776 | 5.3582677 |
| Target | C2 | 52.8843498 | 5.3566131 |

These are undated controller inputs. C2 is about 1.58 km from T3. The labels C1 and C2 in the 2016 boat discussion refer to other events in another country.

## Tables in images

[Slide 112](markdown/fecore.md#page-112) uses millimeters. Expected height is the signed sum of the first four lines rounded to the precision shown. The last line is separate.

| Quantity | M1 | M2 | M3 | M4 | M5 | M6 | M7 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Sphere | 4570 | 3520 | 18180 | 40210 | 12504 | 90810 | 90810 |
| WGS84 | 0.029 | −0.026 | 0.18 | 0.439 | 0.16 | 2.17 | 2.17 |
| MSL | −0.119 | −0.119 | 0 | 0 | 0 | 0 | 0 |
| Refraction | 0 | 0.235 | −0.329 | −0.494 | −0.0117 | −0.064 | −0.131 |
| Expected | 4569.91 | 3520.09 | 18179.85 | 40209.95 | 12504.15 | 90812.11 | 90812.04 |
| Geoid difference | 129 | −129 | 233 | 306 | 260 | 562 | 562 |

[Slide 113](markdown/fecore.md#page-113) uses inches. This table reproduces the printed values without converting the metric ones again.

| Quantity | M1 | M2 | M3 | M4 | M5 | M6 | M7 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Sphere | 179.92 | 138.58 | 715.75 | 1583.07 | 492.28 | 3575.2 | 3575.2 |
| WGS84 | 0.00114 | −0.001 | 0.00709 | 0.01728 | 0.0063 | 0.08543 | 0.08543 |
| MSL | −0.00469 | −0.004469 | 0 | 0 | 0 | 0 | 0 |
| Refraction | 0 | 0.00925 | −0.01295 | −0.01945 | −0.00046 | −0.0025 | −0.00512 |
| Expected | 179.918 | 138.586 | 715.742 | 1583.069 | 492.289 | 3575.28 | 3575.277 |
| Geoid difference | 5.79 | −5.79 | 9.17 | 12.05 | 10.24 | 22.13 | 22.13 |

## Weather and equipment

The readouts at Enkhuizen and the inputs to FECORE's calculations belong in different columns. Entries show °C / relative humidity in percent. The chart hours are local as transcribed in [Field Records p. 11](markdown/records.md#page-11).

| Run | Caption near water | Caption at 2 m | Chart and hour | Index inputs in printed order |
|---|---|---|---|---|
| M5 | [11.4 / 89](markdown/fecore.md#page-76) | 13.3 / 77 | [00:00, Enkhuizen and Stavoren](markdown/fecore.md#page-80) | [9.8 / 71 and 9.7 / 72](markdown/fecore.md#page-81) |
| M6 | [9.6 / 94](markdown/fecore.md#page-88) | 11.6 / 85 in caption, LCD appears 10.9 / 85 | [02:00, Enkhuizen and Makkum](markdown/fecore.md#page-91) | [9.0 / 79 and 8.3 / 81](markdown/fecore.md#page-92) |
| M7 | [13.0 / 79](markdown/fecore.md#page-97) | 13.9 / 71 | [23:00, Enkhuizen and Makkum](markdown/fecore.md#page-101) | [13.3 / 68 and 11.5 / 69](markdown/fecore.md#page-102) |

The CSV weather page points to the caption for M5–M7. Use the chart column above for wind and pressure provenance. M6 and M7 chart hours precede their reported sightings by 19 and 20 minutes. [M3](markdown/fecore.md#page-56) and [M4](markdown/fecore.md#page-69) have weather charts, and the water chart on [p. 57](markdown/fecore.md#page-57) is labeled Markermeer Midden. [P. 117](markdown/fecore.md#page-117) illustrates sensors without a calibration series. [Pp. 114–116](markdown/fecore.md#page-114) show the equipment inventory, mount and detection board. A photograph of a board does not give a calibrated beam profile for any individual exposure.
