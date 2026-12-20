# Four Cities

Open [Four_Cities.html](Four_Cities.html) in a browser. This single file contains the map, geometry and controls. You can copy it anywhere and run it offline.

Can a plane preserve all six distances between Sydney, London, Buenos Aires and Johannesburg? This interactive demonstration adapts [Dark Star’s Four Cities problem](https://flatearthinsanity.blogspot.com/2018/03/simple-proof-of-globe-distances-between.html) and uses the [Facing South](../looking-south-problem/README.md) relief map.

![Globe with all six surface routes and Buenos Aires to Johannesburg selected](assets/four-cities.jpg)

## Try the experiment

1. Start in **Five fixed distances**. The six globe distances are the reference values. Select the gold Buenos Aires–Johannesburg line or its row, then expand **Calculation**.
2. Move **Curvature** toward **Flat plane** or choose **Flatten**. Watch the route shorten while the five other lengths remain fixed. Labels show kilometres and the signed change from the globe (Δ).
3. At the flat end, find where the two teal circles cross. Those are the only two places that satisfy the distances from Sydney and London to Johannesburg. Neither lies on the gold circle around Buenos Aires. Toggle **Circles** to isolate the routes.
4. Switch to **Gleason map** at the same slider position. Here each city stays on the world map. All six lengths can change, and the same route is now longer than on the globe.

| Buenos Aires to Johannesburg | Length | Change from globe |
| --- | ---: | ---: |
| Globe | 8,096 km | 0 km |
| Plane, solid marker | 2,459 km | −5,637 km |
| Plane, hollow marker | 13,066 km | +4,970 km |
| Gleason disk | 18,367 km | +10,271 km |

The first three cities form a triangle fixed by its three side lengths. Translating, rotating or reflecting the whole triangle preserves both possible distances to the fourth city. This rules out an exact planar fit for these six reference lengths regardless of the map projection. The Gleason demonstration separately shows distortion on one particular map.

## Controls

- Drag to orbit. Pinch, scroll or use **+** and **−** to zoom. The reset icon restores the camera while preserving the experiment.
- Focus the scene and use the arrow keys, **+**, **−** or **Home**. Focus the slider for fine adjustments with the arrow keys. **Home** on the slider chooses the globe and **End** chooses the plane.
- Select a route by its line, distance label or list entry. Turn off **All distances** for a clearer view of the selected pair. Dashed sections indicate the far side of the curved surface. On the flat construction, dashed lines connect the alternate Johannesburg position.
- Expand **Calculation** for the positions of both endpoints, the formula, the numeric substitution and the discrepancy. The selected route stays active when you switch modes. With reduced motion enabled, endpoint changes are immediate.
- Check **Debug mode** to see the 3D straight-line distance for all six pairs. Select a route to see its chord as a dotted purple line. The calculation uses the current XYZ positions and the Euclidean distance `√((X₂ − X₁)² + (Y₂ − Y₁)² + (Z₂ − Z₁)²)`. On a flat plane, the chord and surface distance agree. The orange Δ always compares the surface distance with the original globe distance.

## Measurements

The reference sphere has [Earth’s equatorial radius](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) of 6,378.137 km. The model ignores elevation and flattening at the poles. Its predictions come from geographic coordinates. They are not independent observations of real travel distances.

GeoNames supplies the city centres. South and west are negative.

| City | Latitude | Longitude |
| --- | ---: | ---: |
| [Sydney](https://www.geonames.org/2147714/sydney.html) | −33.86785 | 151.20732 |
| [London](https://www.geonames.org/2643743/london.html) | 51.50853 | −0.12574 |
| [Buenos Aires](https://www.geonames.org/3435910/buenos-aires.html) | −34.61315 | −58.37723 |
| [Johannesburg](https://www.geonames.org/993800/johannesburg.html) | −26.20227 | 28.04363 |

The slider fraction `k` is relative inverse radius. At 100% the model is a full globe. For positive `k` the sphere has radius `R = 6378.137 / k` km, with a constant distance of `π × 6378.137` km from the cap centre to the rim. The zero endpoint uses the exact planar limit.

- **Five fixed distances** centres the cap on Sydney and solves two triangles sharing the Sydney–London side. The textured globe fades to a grid because the other markers now follow the distance constraints.
- **Gleason map** centres the cap on the North Pole and keeps the original radial distance along each meridian. This produces the North Pole–centred azimuthal equidistant projection at the flat endpoint.
- **Curved surfaces** use [great-circle distance from vectors](https://www.movable-type.co.uk/scripts/latlong-vectors.html). For positions A and B relative to the sphere centre, the length is `R × atan2(‖A × B‖, A · B)`. A straight line through the sphere would measure a chord. The displayed XYZ axes follow the initial globe frame with X at Greenwich on the equator, Y at 90° east and Z at the North Pole.
- **Flat surfaces** use `√(ΔX² + ΔY² + ΔZ²)`. In the geometric construction, Sydney is at the origin with London on the positive X axis. On the Gleason disk, the North Pole is at the origin and the Greenwich meridian follows positive X.
- **Rounding** happens after subtraction. A displayed difference may be 1 km away from the difference of the rounded labels. The source article's rounded targets differ from the computed targets by up to 1 km when displayed.

## Build and verify

Use Node.js 18 or later in this directory. No dependency installation is required.

```sh
npm run check
```

This rebuilds the standalone HTML and runs the tests. You can also run `node scripts/build.cjs` and `node --test tests/model.test.cjs tests/view.test.cjs` separately. Edit the source files rather than the generated HTML.

| File | Purpose |
| --- | --- |
| [src/geometry.js](src/geometry.js) | City coordinates, spherical triangles, surface routes and planar intersections |
| [src/camera.js](src/camera.js) | Orthographic projection, framing and occlusion |
| [src/surface.js](src/surface.js) | Relief sampling, lighting and background |
| [src/renderer.js](src/renderer.js) | Lines, markers, label placement and picking |
| [src/controls.js](src/controls.js) | Slider, mode, navigation and calculations |
| [src/index.template.html](src/index.template.html) and [src/styles.css](src/styles.css) | Layout, help and responsive presentation |
| [scripts/build.cjs](scripts/build.cjs) | Embeds the existing [Natural Earth relief](../looking-south-problem/assets/natural-earth.jpg), JavaScript and CSS |
| [tests/model.test.cjs](tests/model.test.cjs) and [tests/view.test.cjs](tests/view.test.cjs) | Independent distance checks, full slider sweep, camera checks and offline packaging |

The build reads the original [Natural Earth I shaded relief](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-1/) image processed for Facing South. Keep the sibling folder available for rebuilding. Only the generated HTML is needed to run the tool.
