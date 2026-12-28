# Sunlight & Shadow

Open **Sunlight and Shadow.html** in desktop Chrome or Edge. It contains the photograph, video, 3D scene and controls. It works offline with WebGL 2 and needs no installer. The links in the field guide need a connection.

Choose **Play flight** for the 54-second guided experience. **Explore in 3D** starts beside the observer, facing the Sun.

Choose **Cloud point** and then **Side view** for a broadside view of the parallel shafts. This moves the observer to a radius of 64 km at 615 m above ground. The **Orbit radius** slider and Shift + scroll move you closer or farther while keeping your height and bearing. Pull back to follow the bands farther across the sky.

For a presentation, play **Sunlight and Shadow - Guided Flight.mp4**. This silent, captioned 1080p movie includes the orbital flight, the descent and the turn to the opposite horizon. The HTML viewer lets you move the camera afterward.

## Controls

| Action | Control |
| --- | --- |
| Circle the cloud formation | Mouse wheel or left drag horizontally |
| Change your distance in Cloud point mode | Orbit radius slider or Shift + scroll |
| Raise or lower the observer | Left drag vertically, the arrow buttons, or E and Q |
| Fly relative to the current heading | W, A, S and D. Hold Shift to move faster. |
| Change focus without moving | Cloud point, Sun or Opposite Sun. The shortcuts are 1, 2 and 3. |
| Return to the initial sunward view | R or the target button |
| Pause or resume the tour | Space or the playback button |
| Move through the tour | Drag the timeline |
| Show the field guide | G |
| Full screen | F |
| Hide or show controls | H |
| Return to the photograph | Sunlight & Shadow logo or Escape after closing any open panels |

In the settings menu you can change the live graphics quality, motion speed, captions and photo annotations. Try **Performance** for a slower computer.

## What the scene represents

The opening uses the [NASA Earth Observatory image featured on EarthSky](https://earthsky.org/earth/crepuscular-rays-seen-from-space/). The ISS Expedition 29 crew photographed cloud shadows over India on 18 October 2011. Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center. The [Earth Observatory version](https://science.nasa.gov/earth/earth-observatory/crepuscular-rays-india-76261/) was cropped and enhanced by NASA.

The [ISS029-E-31270 frame record](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?frame=31270&mission=ISS029&roll=E) places the point directly beneath the spacecraft at 24.0° N, 80.8° E. NASA reports a solar azimuth of 256° and elevation of 7° at that point. The record gives no photo center or camera bearing. It cannot establish the exact cloud geometry or the view from a particular place on the ground.

The 3D scene is an illustrative reconstruction with a low inland landscape. The camera starts at a simulated altitude of 374 km and reaches a viewpoint 66 m above the modeled ground. The horizontal bearing away from the Sun is 76°. The true opposite point is below the horizon, so the visible rays approach it without needing to meet in the sky. [NASA explains the perspective effect](https://science.nasa.gov/image-article/apod-2020-march-18-anticrepuscular-rays-over-florida/).

The renderer uses a fixed direction for sunlight and computes light transmission through a 3D volume. Both the illuminated haze and the shadows sample that volume, including when the Sun is behind you. Moving away from a gap can hide a shaft or obscure the Sun. Reset the view to compare both directions from the original location.

## Source and reproduction

The editable version opens from `index.html`. Keep the other source files and the `assets` folder beside it. You can also run `node tools/serve.cjs` for a local preview on port 4173.

- `volume.js` defines the cloud density and light transmission. `sky.js` draws the sky, terrain, cloud volume and haze.
- `renderer.js` prepares the WebGL 2 textures and camera. `flight.js` defines the film path and the live turn.
- `app.js` and `controls.js` handle the timeline, camera movement, focus controls, field guide and settings.
- `python tools/package.py` rebuilds the portable HTML from the current source and assets. It needs only Python's standard library.

For rendering and automated checks, use Python with Playwright, installed desktop Chrome and Edge, and FFmpeg with the libx264 encoder. Run from this folder.

1. `python tools/test.py` captures views from above and beside the clouds and both ground directions.
2. `python tools/film.py --preview` renders a short test covering the handoff and the turn.
3. `python tools/film.py` records the 32-second opening at 1920 × 1080, 30 frames per second. The rest of the guided tour renders in the browser. Rebuild the portable file after changing the video.
4. `python tools/check.py chrome "Sunlight and Shadow.html"` exercises the viewer and saves screenshots under `checks`.
5. `python tools/film.py --demo` exports the full tour as an MP4. The caption text for the movie is in `tools/titles.js`.
6. `python tools/playback.py chrome "Sunlight and Shadow.html"` runs the whole tour offline. `python tools/playback.py msedge` checks the editable version in Edge.
