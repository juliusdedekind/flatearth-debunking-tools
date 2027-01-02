import cover from '../assets/worldcover.json'
import { $, esc, fmt, icon } from './display'
import { rad } from './geometry'
import type { RecordData } from './records'

export const mapCredits = `<p>The arrow follows the station coordinates from the laser to the camera. Its length label gives the WGS84 distance. The light path and the water surface are separate model choices.</p>
<p>North is up. The local projection scales longitude by the cosine of the route’s middle latitude. The scale bar is approximate. The simplified 2021 shoreline can differ from the shore at the time of a sighting.</p>
<h3>Land cover</h3><p>Blue shows water, green shows trees and gray marks built-up areas. We traced and simplified these three classes from <a href="https://doi.org/10.5281/zenodo.7254221" target="_blank" rel="noopener">Zanaga et al., ESA WorldCover 10 m 2021 v200</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>).</p>
<p>© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.</p>`

// Expand the Dutch target codes using the station table in the evidence review, p. 2.
export function stationName(code: string, site: string) {
  if (code === 'T4') return 'Kornwerderzand'
  if (/^T[123]$/.test(code)) return 'IJsselmeer target ' + code[1]
  return site.split(' / ')[0]
}

function stations(r: RecordData) {
  return (['source', 'observer'] as const).map((key, i) => {
    const code = i ? r.to : r.from
    const role = i ? 'Camera' : 'Laser'
    const site = r.source[key + '_site']
    const lat = r.source[key + '_latitude_deg']
    const lon = r.source[key + '_longitude_deg']
    const name = stationName(code, site)
    const height = i ? r.b : r.a
    const alt = +r.source.observer_height_summary_m
    const reported =
      r.source.heights_approximate === 'True' ? '≈ 5 ft (' + height + ' m)' : fmt(height, 2) + ' m'
    const note = i && alt && alt !== height ? ` (narrative) · ${fmt(alt, 2)} m (summary)` : ''
    return {
      code,
      role,
      name,
      info: `<div><b>${role} · ${esc(code.startsWith('T') ? name : site)}</b> · ${reported}${note} above water</div>
        <div class="coordinates"><span>Lat ${lat}°</span> <span>Lon ${lon}°</span></div>
        <a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(lat + ',' + lon)}" target="_blank" rel="noopener noreferrer">Open in Google Maps ${icon('external')}</a> (online)`
    }
  })
}

type Point = { x: number; y: number }
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi))

// Express both the map paths and the survey in the same local, north-up coordinates.
// The midpoint stays fixed when the same route is traversed in the other direction.
export function projection(r: RecordData, width: number, height: number) {
  const layer = cover[r.source.site as keyof typeof cover]
  const f = r.source
  const a = [+f.source_latitude_deg, +f.source_longitude_deg]
  const b = [+f.observer_latitude_deg, +f.observer_longitude_deg]
  const lat = (a[0] + b[0]) / 2,
    lon = (a[1] + b[1]) / 2
  const cosine = Math.cos(lat * rad)
  const scale = Math.min(
    (width - 86) / (Math.abs(a[1] - b[1]) * cosine),
    (height - 96) / Math.abs(a[0] - b[0])
  )
  function project(latitude: number, longitude: number) {
    return { x: (longitude - lon) * cosine * scale, y: (lat - latitude) * scale }
  }
  const origin = project(layer.north, layer.west)
  const dx = (scale * cosine) / layer.units,
    dy = scale / layer.units
  const pins = [a, b].map(([y, x]) => project(y, x))
  const points = [pins[0], ...r.points.slice(1, -1).map(([y, x]) => project(y, x)), pins[1]]
  return { layer, origin, dx, dy, points, pins }
}

export function createMap() {
  const surface = $('mapSurface'),
    pins = [$('laserPin'), $('cameraPin')]
  const plus = $<HTMLButtonElement>('mapIn'),
    minus = $<HTMLButtonElement>('mapOut')
  const touches = new Map<number, Point>()
  let record: RecordData, frame: ReturnType<typeof projection>
  let width: number, height: number, minZoom: number
  let zoom = 1,
    x = 0,
    y = 0
  const screen = (p: Point) => ({ x: x + zoom * p.x, y: y + zoom * p.y })
  function position(el: HTMLElement, p: Point) {
    el.style.left = p.x + 'px'
    el.style.top = p.y + 'px'
  }
  function paint() {
    const { layer, origin, dx, dy, points } = frame
    // Keep the viewport inside the locally available land cover.
    x = clamp(x, width - zoom * (origin.x + dx * layer.width), -zoom * origin.x)
    y = clamp(y, height - zoom * (origin.y + dy * layer.height), -zoom * origin.y)
    const corner = screen(origin)
    $('landCover').setAttribute(
      'transform',
      `translate(${corner.x} ${corner.y}) scale(${dx * zoom} ${dy * zoom})`
    )
    const route = points.map(screen)
    $('mapRoute').setAttribute('points', route.map((p) => p.x + ',' + p.y).join(' '))
    const a = route[0],
      b = route.at(-1)!
    const angle = Math.atan2(b.y - a.y, b.x - a.x)
    $('arrowhead').setAttribute(
      'transform',
      `translate(${b.x} ${b.y}) rotate(${angle / rad}) translate(-21 0)`
    )
    position($('mapDistance'), { x, y })
    const diagonal = Math.abs(b.x - a.x) > 0.5 * Math.abs(b.y - a.y)
    pins.forEach((pin, i) => {
      const p = i ? b : a
      position(pin, p)
      // Don't leave an orphaned name in view after its pin has moved off the map.
      pin.classList.toggle('offscreen', p.x < 0 || p.x > width || p.y < 0 || p.y > height)
      // Put the name outside a diagonal route when there's space. Otherwise
      // shift it vertically away from the incoming arrow.
      const outward = diagonal && Math.min(p.x, width - p.x) > 215
      const left = outward ? p.x < x : p.x > width / 2
      pin.classList.toggle('leftLabel', left)
      pin.style.setProperty('--room', (left ? p.x : width - p.x) - 31 + 'px')
      const lift = (diagonal && !outward) || (width < 380 && zoom < 1)
      pin.style.setProperty('--lift', lift ? (p.y < y ? '-13px' : '13px') : '0px')
    })
    const pxPerKm = (Math.hypot(b.x - a.x, b.y - a.y) * 1000) / record.D
    const km = [20, 10, 5, 2, 1, 0.5, 0.2, 0.1].find((k) => k * pxPerKm <= 75) ?? 0.1
    $('mapScale').textContent = km + ' km'
    $('mapScale').style.width = km * pxPerKm + 'px'
    plus.disabled = zoom >= 8
    minus.disabled = zoom <= minZoom
  }
  function fit() {
    width = surface.clientWidth
    height = surface.clientHeight
    if (!record || !width || !height) return
    frame = projection(record, width, height)
    const { layer, dx, dy } = frame
    minZoom = Math.max(0.75, width / (layer.width * dx), height / (layer.height * dy))
    zoom = 1
    x = width / 2
    y = height / 2
    paint()
  }
  function show(r: RecordData) {
    if (record === r) return
    record = r
    touches.clear()
    const layer = cover[r.source.site as keyof typeof cover]
    for (const key of ['trees', 'built', 'water'] as const) $(key).setAttribute('d', layer[key])
    const distance = fmt(r.D / 1000) + ' km'
    const sites = stations(r)
    $('mapDistance').innerHTML = distance + ' <small>WGS84</small>'
    $('mapDistance').title = 'WGS84 distance from station coordinates'
    surface.setAttribute(
      'aria-label',
      `North up. Laser at ${sites[0].name} to camera at ${sites[1].name}, ${distance} WGS84, bearing ${fmt(r.bearing)}° true`
    )
    function select(index: number) {
      pins.forEach((pin, i) => pin.setAttribute('aria-pressed', String(index === i)))
      $('stationInfo').innerHTML =
        sites[index]?.info ??
        `<b>Select a station</b> for coordinates and height above water.<br>Drag to pan · Scroll or pinch to zoom`
    }
    pins.forEach((pin, i) => {
      const { code, role, name } = sites[i]
      pin.innerHTML = `<span class="pinDot">${icon(i ? 'camera' : 'laser')}</span>
        <span class="pinName"><span>${role} · ${code}</span>${esc(name)}</span>`
      pin.onclick = () => select(pin.getAttribute('aria-pressed') === 'true' ? -1 : i)
      pin.onfocus = () => {
        const p = screen(frame.pins[i])
        if (pin.matches(':focus-visible') && (p.x < 25 || p.x > width - 55 || p.y < 40 || p.y > height - 40))
          fit()
      }
    })
    select(-1)
    fit()
  }
  function move(factor: number, from: Point, to = from) {
    const next = clamp(zoom * factor, minZoom, 8)
    x = to.x + ((x - from.x) * next) / zoom
    y = to.y + ((y - from.y) * next) / zoom
    zoom = next
    paint()
  }
  function magnify(factor: number) {
    const selected = pins.findIndex((pin) => pin.matches('[aria-pressed=true]:not(.offscreen)'))
    move(factor, selected < 0 ? { x: width / 2, y: height / 2 } : screen(frame.pins[selected]))
  }
  plus.onclick = () => magnify(1.25)
  minus.onclick = () => magnify(1 / 1.25)
  $('mapFit').onclick = fit
  surface.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const pan = (dx: number, dy: number) => move(1, { x: 0, y: 0 }, { x: dx, y: dy })
    switch (e.key) {
      case 'ArrowUp':
        pan(0, 40)
        break
      case 'ArrowDown':
        pan(0, -40)
        break
      case 'ArrowLeft':
        pan(40, 0)
        break
      case 'ArrowRight':
        pan(-40, 0)
        break
      case 'Home':
        fit()
        break
      case '+':
      case '=':
        plus.click()
        break
      case '-':
        minus.click()
        break
      default:
        return
    }
    e.preventDefault()
  }
  function relative(e: MouseEvent) {
    const box = surface.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }
  surface.onwheel = (e) => {
    if (!e.deltaY || e.ctrlKey || e.metaKey) return
    const before = zoom
    move(e.deltaY < 0 ? 1.2 : 1 / 1.2, relative(e))
    if (zoom !== before) e.preventDefault()
  }
  function gesture() {
    const [a, b = a] = touches.values()
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.hypot(b.x - a.x, b.y - a.y) }
  }
  surface.onpointerdown = (e) => {
    if (e.button || (e.target as Element).closest('button') || touches.size >= 2) return
    surface.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, relative(e))
  }
  surface.onpointermove = (e) => {
    if (!touches.has(e.pointerId)) return
    const before = gesture()
    touches.set(e.pointerId, relative(e))
    const after = gesture()
    move(before.span && after.span ? after.span / before.span : 1, before, after)
  }
  surface.onlostpointercapture = (e) => touches.delete(e.pointerId)
  new ResizeObserver(() => {
    // Wrapping the selected station details can make the card taller.
    if (width !== surface.clientWidth || zoom === 1) return fit()
    y += (surface.clientHeight - height) / 2
    height = surface.clientHeight
    paint()
  }).observe(surface)
  return { show, fit }
}
