# Facing South

Can three observers facing south point toward the same distant star? **Facing South** lets you compare the sightlines from Cape Town, Ushuaia, and Sydney as a North Pole–centered Gleason disk wraps into a globe.

**Run the model** by extracting the workspace ZIP and opening [Facing_South.html](Facing_South.html) in a browser. The file contains the map, controls, and rendering code. It runs offline without a server or package installation.

## Try the comparison

1. Select **Pause** to hold the rotation phase constant. Select **Globe** and **Local angles**.
2. Read **Max separation** beside **Observers**. The three yellow vectors point in the same direction, so the separation is 0.0°.
3. Drag **Surface** toward **Gleason disk**. Each city keeps its globe-based azimuth and elevation, but the arrows fan out as the local horizons change orientation.
4. Switch to **Star direction**. Now every yellow arrow stays parallel to the same star direction. On the disk the arrows point below the ground. Return to **Globe** to see the star above all three local horizons.

![Local angles on the disk and globe at the same rotation phase](assets/sightlines.jpg)

At the initial rotation phase, the widest pair is Cape Town and Sydney, separated by **100.2°** on the disk. That value changes slightly during rotation. The display measures angles between three-dimensional directions. Camera tilt can make their projected lengths look different.

## Reading the display

| Visual or control | Meaning |
| --- | --- |
| Turquoise arrow | Local true south, tangent to the surface at the observer |
| Yellow arrow | The direction selected under **What stays fixed?** |
| Dashed arrow | A ray hidden from the camera or pointing below the local horizon |
| Elevation | Angle above or below the local horizontal |
| Azimuth | Bearing clockwise from local north. Due south is 180°. |
| City label or observer row | Pause and focus on that city. Select it again to return to Auto. |
| Auto, Pole, Side, South | Camera presets. Pole looks down on the disk or toward the globe’s South Pole. |
| Drag, pinch, scroll | Orbit by dragging. Pinch or scroll to zoom. |
| Speed button | Cycle through 1×, 2×, 4×, 0.25×, and 0.5×. At 1× one turn takes 60 seconds. |

With the animation focused, use the arrow keys to orbit, **Space** to pause or resume, **+** and **−** to zoom, and **Home** to restore the view. If the device requests reduced motion, playback starts paused and endpoint changes happen immediately.

## What the comparison establishes

A map projection specifies where to draw locations. Predicting a sky from a physical disk requires additional assumptions. This experiment gives the disk a shared upward normal along the north rotation axis, keeps the star fixed in space, and treats light rays as straight. Under those assumptions, the disk cannot preserve both the globe’s local angles and a single distant star direction.

**Star direction** treats Sigma Octantis as effectively infinitely distant. The three sightlines are parallel to the precision shown. The model uses J2000 right ascension 21h 08m 46.864s and declination −88° 57′ 23.398″. The star lies about 1.04° from the south celestial pole, so its bearing can differ slightly from due south.

**Local angles** calculates the star’s direction on the globe at the current rotation phase. The model resolves it into east, south, and up components at each city, then transfers those components to the corresponding frame on the displayed surface. The model calculates these angles from the globe geometry. With rotation paused, they remain constant throughout the morph.

The slider controls a family of spherical caps. At 0%, distance from the disk center is proportional to colatitude. At 100%, the rim closes at the South Pole. The renderer rescales the model to fit. The intermediate shapes are illustrations. The model omits refraction, terrain occlusion, precession, local weather, and real-time tracking. A positive elevation indicates geometric visibility only.

## Edit and rebuild

Open [Facing-South.code-workspace](Facing-South.code-workspace) in VS Code or open the extracted folder in any editor. Use Node.js 18 or newer for the build and tests. Both use built-in modules. Run these commands in the project folder.

```sh
node scripts/build.cjs
node --test tests/model.test.cjs
```

Alternatively, run `npm run check` for both steps. VS Code also offers **Build offline animation** and **Test model and offline build** under **Tasks**. The build replaces the generated HTML. Make edits in the source files and reload the HTML after rebuilding.

| Path | What to edit |
| --- | --- |
| [src/geometry.js](src/geometry.js) | Coordinates, star position, observer frames, surface geometry, and camera projection |
| [src/renderer.js](src/renderer.js) | Relief sampling, grid, observer figures, arrows, and label placement |
| [src/controls.js](src/controls.js) | Playback, slider, camera controls, and observer readouts |
| [src/index.template.html](src/index.template.html) and [src/styles.css](src/styles.css) | Layout, help text, and responsive styling |
| [assets/natural-earth.jpg](assets/natural-earth.jpg) | Color-adjusted 4096 × 2048 relief texture. Use a 2:1 equirectangular JPEG with a power-of-two width, north at the top, and the seam at 180° longitude. |
| [scripts/build.cjs](scripts/build.cjs) | Assembly of the standalone file |
| [tests/model.test.cjs](tests/model.test.cjs) | Geometry, coordinate recovery, and build checks |

To move an observer, edit its entry in `cities`. Latitudes south and longitudes west are negative. Update the corresponding location credit in the HTML template. The current labels, test expectations, and summary counts assume three southern observers.

## Verify a change

The tests check the polar projection, perpendicular local axes, elevation against an independent spherical astronomy formula at 24 rotation phases, angular agreement on the globe, texture registration, and the embedded JPEG. For a visual check, pause the rotation and repeat the four steps above. On the globe, switching vector modes should preserve every elevation and azimuth. On the disk, **Star direction** should show about −89.0° elevation at every site.

## Data and credits

- [Natural Earth I with shaded relief and water](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-1/) supplies the 1:50 million map texture. The included image was downsampled and color adjusted.
- The [Leventhal Map & Education Center](https://www.leventhalmap.org/digital-exhibitions/bending-lines/power-belief/3.1.3/) describes the 1892 Gleason map.
- [TheSkyLive](https://theskylive.com/sky/stars/polaris-australis-sigma-octantis-star) lists the J2000 position of Sigma Octantis.
- GeoNames supplies the locations for [Cape Town, South Africa](https://www.geonames.org/3369157), [Ushuaia, Argentina](https://www.geonames.org/3833367), and [Sydney, Australia](https://www.geonames.org/2147714).
