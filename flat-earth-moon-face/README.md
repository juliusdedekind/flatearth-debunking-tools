# Lunar Parallax

Open [index.html](index.html) in a browser with WebGL 2. The single HTML file includes all code, fonts and surface maps. It works offline with no server or installation.

This is a controlled experiment with a hypothetical Moon above a plane. Each panel looks at the same textured sphere at the same instant. You can change the spin, tilt, altitude, size, orbit and observer positions, then measure which terrain the observers share.

![Dashboard showing the Moon over a polar map with three synchronized views](assets/dashboard.png)

## Try an experiment

1. Choose **Experiments → Equal distances, opposite sides**. Keep **Full illumination** on. Both cameras are 7,500 mi from the center. They measure equal angular diameters.
2. Open **Analysis** and click the observer pair. Its facing points are about **73.74° apart**. The white arc joins the points on the sphere. Rotate the inset and inspect the hatched overlap. Select the pair again to show everyone.
3. Under **Controls**, change the rotation mode or tilt while paused. The landmarks can move across both images. Compare the separation before and after changing the orientation.
4. Raise the Moon and measure the separation again. Switch to **True size** to check how angular diameter changes.
5. Try **Directly beneath the Moon**. The two distances are 6,000 and 10,000 mi. The overhead bearing is undefined. The distant observer measures an elevation of approximately 36.87°.

The other presets start in Dallas, London and Sydney, in Buenos Aires, Cape Town and Perth, or at four points spaced around the edge. Selecting a preset resets the clock, parameters and camera, then pauses. These setups are initial conditions. Moving the Moon leaves observers at the original locations.

## Controls

| Action | How |
| --- | --- |
| Move observers | Drag a pin or its label during playback. Use **Observers** to select a city or type signed coordinates in degrees. South and west are negative. Each observer has a persistent color. |
| Change the camera | Drag the background to orbit. Scroll, pinch or use + and − to zoom. Shift-drag or right-drag to pan. Home restores the overview. Arrow keys rotate a focused map or Moon inspector. |
| Adjust the model | Drag a slider or edit its number and press Enter. Choose **Custom** for a signed rotation rate. Collapse either parameter group by selecting its heading. |
| Change time | Play or pause with the transport button or Space. Drag the timeline within a day. Click the clock to set the day and time. Click the speed multiplier for a slider and number field. At 1× the model advances six minutes per second. The circular arrow resets the entire experiment. |
| Compare terrain | Select **Layers** for the lunar grid and landmarks. Select an observer image to enlarge it. Point to a feature for its coordinates and which observers can see it. The north angle is measured clockwise from the top of the panel. |
| Inspect overlap | **Analysis** lists the angle between each pair of directions and the percentage of the whole Moon both can see. Expand the inset to rotate and probe the surface. Colors identify visible caps. Hatched regions belong to multiple observers. |
| Present | Use the fullscreen icon or F. Portrait presentation stacks the map and observer views above the settings. The map also has an independent expand button. Escape closes an enlarged view. |
| Verify a run | In **Model & math**, expand the derivations or use **Save data (.json)**. The file records unrounded parameters, sites, coordinate frames, measurements and pair comparisons for the current instant. |

## Measurements and assumptions

The projection is [north-polar azimuthal equidistant](https://pro.arcgis.com/en/pro-app/3.5/help/mapping/properties/azimuthal-equidistant.htm) on a sphere of radius 6,371 km. Only distances from the pole are guaranteed to match spherical surface distances. The simulation treats the resulting plane as physical space, with straight rays, a common upward normal and no atmosphere. The South Pole is represented by the limiting circle. At the North Pole the selected meridian fixes the bearing convention.

Use radians in the equations below. The source model accepts degrees, hours and statute miles. Let φ be latitude, λ east longitude, ρ orbital radius, h altitude of the lunar center, T orbital period, t elapsed hours and a lunar radius. +x points to 90° E, +y to 180°, +z upward.

```text
R = 6371 / 1.609344
r = R(π/2 − φ)
O = (r sin λ, −r cos λ, 0)
θ = 2πt/T
M = (ρ sin θ, −ρ cos θ, h)
d = |M − O|
w = (O − M)/d
B = Rz(π/2) Ry(tilt) Rz(ωt)
b = Bᵀw
```

B is the one rotation from Moon-fixed coordinates into world space. At zero tilt, synchronous rotation keeps the prime meridian facing inward. The rotation rate ω is zero, 2π/T or the chosen rate in radians per hour. Parameter edits recompute the state from the same epoch. The clock is hypothetical model time. A day is 24 h and the orbit can have a different period.

- **Facing point** has latitude asin(bz) and longitude atan2(by, bx). Longitude at a pole is undefined. The separation of two facing points equals the angle between their unit vectors w because B preserves dot products.
- **Orientation** follows the local vertical projected into the image. Zenith uses local north as image up. Roll about the sightline leaves the facing point unchanged.
- **Angular diameter** is 2 asin(a/d). True size uses a shared perspective field starting at 30° and widening as needed to contain every disk. Normalization changes focal length separately to make each projected diameter 88% of its viewing square. In both modes the renderer samples the first ray intersection with the sphere.
- **Visibility** requires n·w ≥ a/d for an outward world-space unit normal n. The finite-distance cap covers (1 − a/d)/2 of the whole sphere. The overlap calculation integrates the spherical lens analytically, with separate containment and disjoint cases. **Model & math** gives the formula.
- **Illumination** is uniform in diagnostic mode. The alternative is a fixed distant Sun with Lambert shading. Visibility ignores lighting. The orthographic overview adds a depth cue at the lunar limb. Its stars and disk edge are illustrative.
- **Parameter limits** are 500–20,000 mi altitude, 1–5,000 mi diameter, 0 to the rounded-down map radius for orbital radius, 1–168 h period, 0–180° tilt, ±360°/h custom spin and 0.1–50× playback. The diameter automatically decreases if it would reach the plane. The overview rings very small Moons to help locate them.

This model predicts what a geometric hypothesis would show. It has no real ephemeris, topographic occlusion, terrain shadows, eclipses or atmospheric refraction. The real Moon exhibits small changes in the visible terrain through [libration](https://science.nasa.gov/moon/moon-phases/).

## Rebuild and verify

With a current Node.js installation, run `npm test`. This rebuilds the standalone HTML and runs dependency-free tests of the geometry, finite-distance perspective, overlap, camera inversion and offline assembly. Use `npm run build` to rebuild alone. Edit the files in `src` before rebuilding. The optional end-to-end test runs with `python tests/browser.py` when Python Playwright and its Chromium browser are installed.

[model.js](src/model.js) contains the geometry. [renderer.js](src/renderer.js) casts rays in WebGL 2 and maps the surface using east-positive longitude and north-up image coordinates. [map.js](src/map.js) projects world positions and inverts the camera for dragging. The [browser test](tests/browser.py) exercises the built HTML with networking disabled.

To repeat the numerical calculation from an exported file saved as `sample.json`, run this from the project directory.

```sh
node -e "const m=require('./src/model.js'),s=require('./sample.json'); console.log(m.solve(s.parameters,s.observers).pairs.map(x=>[x.a.name,x.b.name,x.separation,x.percent]))"
```

The export stores fractions between 0 and 1. Multiply by 100 to compare to the displayed percentages. Missing angles are serialized as null.

## Data and credits

- [NASA Blue Marble, August 2004, with topography and bathymetry](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) supplies the [5,400 × 2,700 Earth image](assets/earth.jpg). The shader computes inverse polar coordinates for every point on the disk.
- [NASA Scientific Visualization Studio, CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/), Ernie Wright and the LRO science teams supply the [2,048 × 1,024 lunar color map](assets/moon.jpg). The full equirectangular texture is centered on longitude zero. The mosaic includes lower-resolution polar imagery. Display contrast is adjusted uniformly for feature recognition.
- The [USGS / IAU Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/) provides lunar landmark coordinates. City presets use approximate city centers.
- [Inter](https://rsms.me/inter/) is distributed under the [SIL Open Font License](assets/INTER-LICENSE.txt).
