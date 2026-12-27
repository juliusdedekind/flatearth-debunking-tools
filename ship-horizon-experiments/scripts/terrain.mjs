// Optional connected investigation only. Run from a scratch directory as
// described in HOPE_COVE.md. The runtime and normal build never read these files.
import { fromFile } from 'geotiff'
import proj4 from 'proj4'

await proj4.nadgrid('ostn.tif', await fromFile('grid.tif')).ready
const [e, n] = proj4(
  'EPSG:4326',
  '+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy +nadgrids=ostn.tif +units=m +no_defs',
  [-3.859356, 50.244956]
)
console.log('OSGB36', e, n)
const img = await (await fromFile('height.tif')).getImage()
if (
  String(img.getBoundingBox()) !== '267500,39964,267540,40004' ||
  img.getWidth() !== 40 ||
  img.getHeight() !== 40
)
  throw Error('Check the terrain subset and projection')
const z = (await img.readRasters())[0]
console.log('ODN m, containing cell', z[40 * Math.floor(40004 - n) + Math.floor(e - 267500)])
for (const radius of [1, 3, 5, 10]) {
  const near = z.filter(
    (_, i) => Math.hypot((i % 40) + 267500.5 - e, 40003.5 - Math.floor(i / 40) - n) <= radius
  )
  console.log(radius, 'm radius', Math.min(...near), Math.max(...near))
}
for (const [lat, lon] of [
  [50 + 19 / 60 + 9.2 / 3600, -4 - 11 / 60 - 21 / 3600],
  [50 + 22 / 60 + 6.2 / 3600, -4 - 11 / 60 - 6.9 / 3600]
]) {
  const rad = Math.PI / 180,
    a = 50.244956 * rad,
    b = lat * rad,
    q = (lon + 3.859356) * rad
  const km = 6371 * Math.acos(Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(q))
  const angle = Math.atan2(
    Math.sin(q) * Math.cos(b),
    Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(q)
  )
  console.log(lat, lon, km, 'km', (360 + angle / rad) % 360, 'degrees')
}
