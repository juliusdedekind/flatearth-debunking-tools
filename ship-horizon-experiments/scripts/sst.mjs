// Optional check on two marine cells near the site. See HOPE_COVE.md.
import h5 from 'h5wasm/node'
await h5.ready
const file = new h5.File('sea.nc', 'r')
for (const lon of [355.875, 356.125]) {
  const i = file.get('lat').value.indexOf(50.125),
    j = file.get('lon').value.indexOf(lon)
  for (const key of ['sst', 'err']) {
    const a = file.get(key)
    const val = a.value[i * a.shape.at(-1) + j]
    if (i < 0 || j < 0 || val === -999) throw Error('No data')
    console.log(lon, key, val * a.attrs.scale_factor.value[0] + a.attrs.add_offset.value[0])
  }
}
file.close()
