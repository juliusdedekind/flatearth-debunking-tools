# Horizon Dip

[Open the offline demo](Horizon_Dip.html) in a browser with H.264 playback. The single HTML file contains the two original photographs, the 20.7-second excerpt, the synchronized readings, the Earth texture, the simulated scenery and the typeface. It runs locally without a server. Only the optional reference links need an internet connection.

## Does the horizon rise to eye level?

Start with **Still 2**. At 39,969 ft the photographer used Dioptra, a digital theodolite, to measure horizon dip. With the center crosshair on the apparent horizon through haze, the right scale reads −3.6°. This gives a dip of 3.6°. The computed geometric sea horizon lies 3.54° below eye level.

Switch to **Still 1**. The apparent horizon lies below eye level (the astronomical horizon), marked by 0° on the right scale. The crosshair points 1.0° above eye level. The camera pointed 4.6° higher, while the 40 ft difference in altitude changed the predicted dip by less than 0.002°. The right scale always gives the camera elevation. It gives a horizon sighting only when the photographer aims at the horizon. The left scale shows roll and is excluded from the calculation.

| Source on 30 October 2024 | UTC | Height above sea level | Azimuth | Camera elevation | Predicted horizon |
| --- | --- | ---: | ---: | ---: | ---: |
| [Video start](assets/dioptra.mp4) | 13:38:01 | 26,416 ft | 104° | +1.1° | −2.88° |
| [Still 1](assets/14-01-55.png) | 14:01:55 | 40,009 ft | 115° | +1.0° | −3.54° |
| [Still 2](assets/14-02-30.png) | 14:02:30 | 39,969 ft | 114° | −3.6° | −3.54° |

The photographer reports level flight at constant cruising speed for the stills. Dioptra uses the phone’s accelerometer to estimate down. Eye level, also called the astronomical horizon, is perpendicular to the local vertical. Aircraft acceleration, calibration, atmospheric refraction, haze and intervening clouds all affect the comparison. The displayed values differ by 0.06°, less than the 0.1° display step. This comparison cannot establish the accuracy of the phone or identify the geometric sea horizon through haze.

## Explore the model

- Select **Video**, then play, pause or drag the time control. The earlier recording has its own position, altitude and orientation. It starts muted. Switching to Simulation pauses the clip and preserves the playhead.
- Scroll or pinch over Earth, click **+** and **−**, or select **Focus on aircraft**. The aircraft marker also accepts a click. From 4× to 64× the stars fade into a daylight sky. This illustrative transition follows zoom and has no effect on the predicted dip. **Whole Earth** restores the overview. With the globe focused, use +, −, Home or End.
- In **Simulation**, set 10,000 ft, select **Aim at horizon**, then change the height to 40,000 ft. The camera stays at −1.77° while the predicted horizon falls to −3.54°. **Level** returns the camera to 0°. Drag vertically to tilt, or focus the simulated view and use the arrow keys. Shift makes finer adjustments.
- Select **Geometric dip** for the tangent triangle and the current prediction. Select **Radius from 3.6° dip** on Still 2 to use the measured dip, try a different value and see how the estimate changes. **How it works** explains the instrument, the experiment and its limitations.

## Geometry

The model uses a sphere of radius R = 6,371 km. A ray from the observer tangent to the sphere meets a radius at a right angle. The central angle equals the dip δ below the observer’s local horizontal.

Select **Still 2**, then **Geometric dip** to follow the calculation. Convert the altitude to kilometres before adding it to the radius. One foot equals 0.3048 metres, and 1,000 metres equal 1 kilometre.

```text
cos δ = R / (R + h)
δ = arccos(R / (R + h))
predicted elevation = −δ
```

1. Multiply 39,969 ft by 0.3048 m/ft to get 12,182.5512 m.
2. Divide by 1,000 to get h = 12.1825512 km.
3. Calculate arccos(6,371 / (6,371 + 12.1825512)) in radian mode to get about 0.06179233 radians.
4. Multiply by 180/π to get a dip of about 3.54°. In degree mode, skip this conversion.

The horizon lies below eye level, so **Predicted horizon** shows −3.54°. The calculation uses unrounded values, straight rays and a spherical sea surface. It excludes refraction, terrain and Earth’s oblateness.

### Estimating the radius independently

Solving the same triangle for the radius takes only altitude and a positive dip below the astronomical horizon. Still 2 supplies the observed dip of 3.6° from the right scale.

```text
R = h cos δ / (1 − cos δ)
  = 12.1825512 × cos(3.6°) / (1 − cos(3.6°))
  ≈ 6,162 km
```

This estimate is about 3.3% below the 6,371 km reference. At the same altitude, dips of 3.5° and 3.7° yield about 6,519 km and 5,833 km. These examples illustrate sensitivity to one display step in either direction. They do not give an uncertainty interval.

Still 1 and the video have no confirmed horizon alignment. Enter a dip explicitly in the calculator or try a downward camera angle as a hypothesis. Changing that input leaves the flight record and the model untouched. In Simulation, **Aim at horizon** uses the unrounded geometric angle, so inverting it recovers the model radius. A manual sighting within 0.005° of alignment uses the actual simulated camera angle. Sea level and zero dip do not determine a finite radius.

### View and water rendering

The globe uses an orthographic side view with the observer’s local vertical up and the viewing azimuth left. The marker for the aircraft stays visible even when its height is smaller than a pixel. The ratio of altitude to globe radius remains h/R at each zoom. At high magnification the texture transitions to a smooth sea-level cross section. The scale bar uses the same projection. Only the inset stretches vertical distances by the displayed factor. Its angle labels show the unexaggerated values. The camera ray is amber, the tangent is green and the local horizontal is white.

The simulated window uses a 66° horizontal field of view and a level roll angle. The renderer solves for the apparent boundary of the sphere separately in each column. At center the angular separation of the crosshair from the horizon is camera elevation + δ.

The sea-level panorama gives way to a rendered water surface between 10 and 80 ft. Rays intersect the model sphere. Their range and incidence determine how much surface each screen pixel covers. The renderer fades individual wave scales as they become too small to resolve, leaving broad light reflections, wind patterns and haze at cruising altitude. The scenery is illustrative. It does not reconstruct the flight’s weather, sea state or the phone’s optics.

## Recording and timing

The excerpt preserves the first 20.700 seconds of the supplied `Screen_Recording_20241030_093835_Dioptra.mp4`. The original remains separate. The video and audio streams were copied without re-encoding. Only the excerpt is included here.

[flight.json](assets/flight.json) records changes transcribed from the visible HUD across 1,221 variable-rate video frames. The first item in each row is a presentation timestamp in ticks of 1/90,000 second. The two tracks are independent.

| Track | Rows | Columns after timestamp |
| --- | ---: | --- |
| fixes | 21 | UTC second within 13:38, feet MSL, latitude, longitude |
| attitude | 504 | Azimuth in degrees, signed elevation in tenths of a degree |

Each reading takes effect at its first displayed frame and holds until its replacement. There is no interpolation. Playback uses the decoded video frame timestamp when available and falls back to the browser playback clock. Seeking uses the selected time and reconciles with the displayed frame. For example, the frame at 10.670 s shows 26,500 ft, 104° and −1.9°. At 17.330 s the elevation is +1.9°. The frame beginning at 17.332622… s reads +2.0° at 26,556 ft and 107°.

## Build and check

Run from this folder with a current version of Node.js. No package installation is needed.

```sh
node --test tests/model.test.cjs
node scripts/build.cjs
```

The build reads `assets/` and `src/` and writes `Horizon_Dip.html`. Keep the adjacent `looking-south-problem/assets/natural-earth.jpg` and `angular-sun-size/assets/{ocean.png,inter.woff2,INTER-LICENSE.txt}` available when rebuilding. The finished HTML is self-contained.

The automated tests check the tangent, signed projection across the field of view, look direction, model examples, every lookup boundary and out-of-order seeks. For a browser check, open the HTML offline, compare both stills, scrub across the timestamps above in both directions, play through 20.7 seconds, zoom into the aircraft and try the climb.

## References and credits

- [Al-Biruni and the Size of the Earth](https://thatsmaths.com/2021/06/10/al-biruni-and-the-size-of-the-earth/) explains the tangent geometry. The observer in the aircraft replaces the observer on a peak.
- [Analog Devices AN-1057](https://www.analog.com/en/resources/app-notes/an-1057.html) explains accelerometer tilt sensing and the effects of motion.
- The photographer supplied the Dioptra stills and screen recording. Their HUD is preserved.
- [Natural Earth I](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-1/) supplies the relief texture used by Facing South. The globe adds illustrative clouds.
- The simulation reuses the generated [ocean panorama](../angular-sun-size/assets/ocean.png) from Solar Angular Diameter and embeds [Inter](https://rsms.me/inter/) under the [SIL Open Font License](../angular-sun-size/assets/INTER-LICENSE.txt).
