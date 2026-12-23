# Solar Angular Diameter

[Open the standalone simulation](index.html) in a modern browser. Only the HTML file is required. It contains the WebGL renderer, relief map, scenery, typeface, controls and equations. It works offline, including from a local file. The source links in **How it works** are optional.

## Try the comparison

1. Leave the observer in New York City. The default Sun is 32 miles across and follows the equator at a height of 3,000 miles.
2. Select **12:00** and then **00:00** on the timeline. The angular diameter drops from 0.446° to 0.182°, a 59.2% decrease. The center stays 17.31° above the horizon even at midnight.
3. Select the location below the map and choose **North Pole**. The Sun stays at the same distance throughout the day and the graph becomes horizontal.
4. Select **Equator · Prime meridian** and set the time to **12:00**. Elevation reaches 90° and azimuth becomes undefined. Change the orbit in **Model settings** to move the Sun away from the zenith.

These are predictions of the stated flat-plane assumptions. The dashed 0.53° reference represents the approximate angular diameter of the real Sun at one astronomical unit. Its value is independent of the simulation.

## Controls

| Action | Control |
| --- | --- |
| Set time | Drag the timeline or graph, or select a time label. Scrubbing pauses playback. |
| Run time | Play or press Space. At 1× a full day takes 60 seconds. Reverse changes direction and starts playback. Reset restores 06:00, normal speed, forward travel and tracking. |
| Move the observer | Drag the blue dot, click the map, or enter coordinates in the location dialog. The Sun keeps its orbital position when the observer moves. |
| Aim the camera | Drag the sky, or focus it and use the arrow keys. Shift-drag or use Q and E to roll. T toggles tracking. The camera menu also has a roll slider and a level view. |
| Select a camera | Use the first dropdown beneath the sky. Select a focal length or zoom in the second dropdown. The slider moves continuously between presets. The − and + buttons step between them. |
| Enter an exact setting | Open the camera icon inside the sky. Enter a focal length in millimeters or an original viewer zoom multiplier. Choose **Original view** to restore the 64° vertical view. |
| Compare lighting | Turn on **Dynamic lighting** beside **Track Sun**. On small screens the switch reads **Lighting**. Switch back at any time without changing the camera, clock or model. |
| Set assumptions | Open **Model settings**. Adjust height from 3,000 to 10,000 miles, diameter from 0.1 to 500 miles and orbital latitude from 23.44° N to 23.44° S. Select a named parallel for an exact setting. |
| Inspect the map | Expand the map for finer placement. Its blue sector indicates camera heading. The black line is the horizontal projection of the sightline. Escape restores the dashboard. |

## Geometry

The map uses a North Pole-centered spherical azimuthal equidistant projection with a radius scale of 6,371 km. At latitude φ and longitude λ in radians the polar radius is R(π/2 − φ). On screen, x = r sin λ and y = r cos λ. North is toward the center. The south polar limit occupies the rim. The selected longitude at the North Pole defines the reference meridian.

Local solar time is Greenwich solar time plus east longitude divided by 15 degrees per hour, modulo 24. The Sun moves west through one full circle per day. Its relative longitude at local time t is (12 − t) × 15°. For observer and orbit radii rₒ and rₛ, horizontal separation ranges from |rₒ − rₛ| at noon to rₒ + rₛ at midnight. These extrema are evaluated analytically.

The 3D center distance is d = √(Δx² + Δy² + h²). The spherical angular diameter is θ = 2 asin(D / (2d)). Elevation is atan2(h, √(Δx² + Δy²)). Azimuth is clockwise from local north.

The renderer projects the tangent cone of the sphere to an ellipse on the image plane. For a centered Sun, the pixel diameter is 2f tan(θ/2), where f is the focal length in pixels. WebGL integrates coverage at the pixel boundary, including for subpixel disks. A software renderer handles browsers without WebGL. A sufficiently small disk can be hard to see on a finite-resolution screen. The reticle is only a locator. The magnified inset has a fixed vertical span of 0.8° and squares of 0.1°. Disks that exceed the grid are clipped.

## Camera presets

Keep **Track Sun** on while changing lenses. Try the **Nikon P1000** at 125× and compare noon with midnight without touching the zoom. The camera stays at the selected focal length as the disk changes size. A disk larger than the frame is cropped. The angular graph, grid, reference and live readings are independent of the camera.

| Camera | Framing | Selected settings |
|---|---|---|
| Original viewer | Fills the panel, 64° vertically at 1× | 1× to 200× |
| [iPhone 16 Pro](https://support.apple.com/en-us/121031) | 4∶3 | 13, 24, 48 and 120 mm equivalent |
| Full frame | 36 × 24 mm | 14 to 3,000 mm |
| [Sony α6700](https://www.sony.com/electronics/support/e-mount-body/ilce-6700/specifications) | 23.3 × 15.5 mm APS-C | 10 to 1,200 mm |
| [Canon PowerShot SX740 HS](https://www.canon-europe.com/media/PowerShot%20SX740%20HS_PR_Spec%20Sheet_EM_Final_tcm13-1705487.pdf) | 4∶3 | 24 to 960 mm equivalent |
| [Nikon COOLPIX P900](https://www.nikonusa.com/p/coolpix-p900/26499/overview) | 4∶3 | 24 to 2,000 mm equivalent |
| [Nikon COOLPIX P1000](https://www.nikonusa.com/p/coolpix-p1000/26522/overview) and [P1100](https://www.nikonusa.com/p/coolpix-p1100/26541/overview) | 4∶3 | 24 to 3,000 mm equivalent |

**FOV** lists horizontal × vertical angles. Each equals 2 atan(sensor dimension / (2 × focal length)). The entire still frame fits inside the panel, with dark margins as necessary. The camera menu shows the focal length in rendering pixels, which depends on panel size and display pixel density.

For phone and compact presets, **mm eq.** denotes 35 mm equivalent focal length. The 4∶3 calculation matches the diagonal angle of a 36 × 24 mm frame. Zoom ratios use 24 mm as 1× and are rounded for display. The full-frame and Sony profiles use actual lens focal lengths. All presets model ideal rectilinear framing. Intermediate focal lengths simulate framing only. Lens distortion, digital image processing, sensor resolution and lens availability are outside the model.

## Dynamic lighting

The original view uses fixed lighting by default. Turn on **Dynamic lighting** and try 06:00, noon and midnight. For a clearer view of the reflection, open the camera menu, select **Level view** and pan across the horizon.

The simulation assumes constant total light output. For a receiver aimed at the Sun, the direct irradiance is proportional to 1/d². The on-screen percentage is 100 × (dₙₒₒₙ/d)². With the default observer and orbit, it is 28.5% at 06:00, 100% at noon and 16.6% at midnight. The denominator changes with the observer or model settings. The renderer always uses the same brightness scale, with direct illumination at 3,000 miles as one unit.

For each point on the plane, horizontal irradiance equals direct irradiance multiplied by sin(elevation), or h/d. The overhead map uses this value for shading. The sky and ocean use the Sun’s direction in the observer’s local frame. Light on a horizontal mirror appears at the same azimuth and the opposite elevation. The water highlights spread around that direction to illustrate reflections from tilted waves.

To see the effect of direction alone, disable **Track Sun**, face north, and compare morning and evening at equal intervals from noon. The same cloud bank catches light on different sides. The renderer estimates cloud relief from the panorama at several scales, then checks the surrounding relief along the direction toward the Sun for soft shadows and backlighting. The camera can pan, tilt and roll independently. The cloud depth is an approximation from one image, so individual shadows are illustrative.

![North-facing views at 04:00 and 20:00 in New York, with the Sun at the same elevation and opposite sides of the central cloud lit](assets/cloud-lighting.png)

Sky color, wave highlights and map shading are illustrative. The display compresses the brightness range. The renderer draws the solar disk separately, with the same projection in both modes. No refraction, extinction, atmospheric scattering, lens distortion or forced sunset is applied. The camera menu can hide the scenery.

## Build and check

Use Node.js 22 or newer. No package installation is needed for the build or the unit tests.

```sh
npm run check
```

This rebuilds `index.html` from `src` and `assets`, then tests the coordinates, clock, extrema, indicators, off-axis tangent rays, subpixel projection and offline assembly. Edit the sources before rebuilding. The generated HTML will be replaced.

## Credits

- [Natural Earth I with shaded relief and water](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-1/) supplies the map. The equirectangular texture was reused from the adjacent Facing South project. [Esri describes the polar projection](https://pro.arcgis.com/en/pro-app/3.5/help/mapping/properties/azimuthal-equidistant.htm).
- The [NASA Sun Fact Sheet](https://radiojove.gsfc.nasa.gov/education/educationalcd/Posters%26Fliers/FactSheets/SunFactSheet.pdf#page=2) gives 1,919 arcseconds at one astronomical unit. The [NASA Earth Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) gives the axial tilt used for the tropical limits.
- [Penn State’s solar resource course](https://courses.ems.psu.edu/eme810/book/export/html/198) explains inverse-square falloff and the horizontal projection of direct irradiance.
- The [ocean panorama](assets/ocean.png) was generated with the built-in image generation tool. The [generation prompt](assets/ocean-prompt.txt) is included. The Sun is drawn separately by the renderer.
- [Inter](https://rsms.me/inter/) is embedded under the [SIL Open Font License](assets/INTER-LICENSE.txt).
