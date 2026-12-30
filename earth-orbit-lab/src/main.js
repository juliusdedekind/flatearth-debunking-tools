import { clock } from './observer.js'
import hip from '../../celestial-motion-lab/assets/hip-v1.bin'
import errors from '../assets/h16.bin'
import { catalog, direction, distance, revised, readCatalogFile } from './catalog.js'
import { nearest, images } from './sky.js'
import { point, release, threshold, spinCorrection, surfaceAt } from './surface.js'
import { hit } from './globe.js'
import { circularSpeed, lapse } from './relativity.js'
import { initial, trial } from './trial.js'
import bytes from '../assets/de442s.bin'
import { ephemeris, parseUTC, tdb, MIN, MAX, prime } from './reference.js'
import {
  Z,
  rotate,
  GM,
  C,
  TAU,
  SID,
  DEG,
  R,
  AU,
  YEAR,
  gravity,
  unit,
  norm,
  sub,
  add,
  mul,
  clamp
} from './math.js'
import {
  camera,
  zoom,
  locate,
  coordinates,
  lagrange,
  navigate,
  atEye,
  motionLock,
  targetAt,
  track
} from './camera.js'
import { positionLimit, travel, orbit, approach, translate } from './travel.js'
import { texture } from './globe.js'
import { draw, fmt, targets } from './view.js'

const $ = (id) => document.getElementById(id)
const icons = {
  reset: 'M3 5v6h6 M4 11a8 8 0 1 1 2 7',
  help: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2l-2 2v1 M12 17v.2',
  camera: 'M3 6h12v12H3z M15 10l6-3v10l-6-3',
  orbit: 'M21 12a9 9 0 1 1-9-9 M21 5a2 2 0 1 1-4 0a2 2 0 1 1 4 0 M14 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
  swap: 'M3 7h17l-4-4 M21 17H4l4 4',
  inset: 'M2 4h20v16H2z M12 11h7v6h-7z',
  home: 'M12 2v5m0 10v5M2 12h5m10 0h5 M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0',
  velocity: 'M4 20L20 4H8m12 0v12',
  acceleration: 'M2 6l6 6-6 6m8-12 6 6-6 6m8-12 5 6-5 6',
  range: 'M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5',
  play: 'M6 4l14 8-14 8z',
  pause: 'M7 4v16M17 4v16',
  step: 'M5 5l11 7-11 7z M19 5v14'
}
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="' +
    icons[name] +
    '"/></svg>'
  )
}
document.querySelectorAll('i').forEach((i) => (i.innerHTML = icon(i.dataset.icon)))
for (const o of $('rate').options) {
  o.value = o.text
  o.text = Number(o.value).toLocaleString('en-US') + '×'
}
const reference = ephemeris(new Float64Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 8))
const now = () =>
  Date.now() >= MIN && Date.now() <= MAX ? Math.floor(Date.now() / 1000) * 1000 : Date.UTC(2025, 0, 4, 12)
let ms = now(),
  s,
  playing = false,
  previous,
  views = [],
  swapped = false,
  cache,
  hidden = false
const main = () => views[+swapped]
const checked = (id) => $(id).checked
const number = (id) => Number($(id).value)
function notice(t = '') {
  $('notice').textContent = t
  $('notice').hidden = !t
}
function rows(id, pairs) {
  $(id).innerHTML = pairs.map(([k, v]) => '<div><span>' + k + '</span><b>' + v + '</b></div>').join('')
}
let trialOptions = null
let branch = null,
  start,
  mode = 'reference',
  base,
  trail = []
const intro = $('description').textContent
function launch(resetSpeed = false) {
  run(false)
  notice()
  const next = $('mode').value,
    circle = $('geometry').value === 'circle'
  if (mode === 'reference') start = ms
  const fresh = norm(initial(reference(tdb(start)), circle).v)
  const speed = resetSpeed || mode === 'reference' ? fresh : $('speed').valueAsNumber
  const hole = $('body').value === 'hole',
    mu = GM * $('mass').valueAsNumber
  try {
    const options = { start, circle, speed, mode: next, mu, hole }
    branch = next === 'reference' ? null : trial(reference, options)
    trialOptions = branch ? options : null
  } catch (e) {
    notice(e.message)
    $('mode').value = mode
    $('speed').value = s.speed ?? fresh
    $('body').value = s.hole ? 'hole' : 'star'
    $('mass').value = (s.mu ?? GM) / GM
    $('geometry').value = s.circle ? 'circle' : 'jpl'
    return false
  }
  for (const v of views) v.clock = null
  drop = null
  mode = next
  ms = start
  base = fresh
  trail = []
  cache = null
  $('speed').value = speed
  $('experiment').hidden = !branch
  $('gr').hidden = $('grButtons').hidden = mode !== 'free'
  $('light').disabled = mode === 'free'
  $('lightSteps').hidden = mode !== 'fixed'
  $('lap').disabled = !circle || !speed
  $('frameName').textContent = branch ? 'Central body frame' : 'Sun-relative state'
  $('modeTag').textContent = branch ? (mode === 'fixed' ? 'Fixed path' : 'Free motion') : 'JPL DE442s'
  $('description').textContent = !branch
    ? intro
    : mode === 'fixed'
      ? 'Speed is constant along the chosen path. Extra acceleration is the vector difference from central gravity. The light pulse travels straight outward in flat space.'
      : 'Schwarzschild free fall. The meters show coordinate velocity and acceleration. The thin line marks the starting geometry. The bright trail shows the free trajectory.'
  render()
  return true
}
function trialUI() {
  if (!branch) return
  $('origin').textContent =
    'Trial from ' +
    new Date(start).toISOString().replace('T', ' ') +
    ' · 1× = ' +
    fmt(base, 5) +
    ' km/s. Changes restart here.'
  const r = [
    ['Elapsed', fmt(s.elapsed, 2) + ' s'],
    ['Required |a|', fmt(norm(s.a) * 1000, 7) + ' m/s²'],
    ['Gravity available', fmt(norm(gravity(s.p, s.mu)) * 1000, 7) + ' m/s²'],
    ['Extra |Δa|', fmt(norm(s.extra) * 1000, 7) + ' m/s²']
  ]
  if (s.status) {
    r.splice(1)
    r.push(
      ['Trajectory', s.status],
      ['Local speed', fmt(s.localSpeed, 4) + ' km/s'],
      ['Proper time', fmt(s.tau, 4) + ' s']
    )
    rows('field', [
      [s.hole ? 'Horizon' : 'Stellar surface', fmt(s.boundary, 2) + ' km'],
      ['3 rₛ · ISCO', fmt((3 * s.horizon) / AU, 6) + ' AU'],
      ['Static dτ/dt', fmt(lapse(norm(s.p), s.mu), 9)],
      ['Earth dτ/dt', fmt(s.rate, 9)],
      ['Specific energy / c²', fmt(s.E, 10)],
      ['Angular momentum / mass', fmt(s.L, 3) + ' km²/s'],
      ['Radial tide', fmt(s.point.tide * 1000, 5) + ' m/s²']
    ])
  }
  $('risk').textContent = [
    s.point.reason,
    s.point.forceRisk ? 'Rigid Earth implausible.' : '',
    s.point.tide > 0.0098 ? 'Tidal disruption possible.' : '',
    s.hole
      ? 'The dark disk is a geometric horizon unless lensing is on.'
      : 'Stellar radius fixed at 695,700 km.'
  ].join(' ')
  if (s.pulse) {
    r.push(['Pulse travel', fmt((s.elapsed * C) / AU, 5) + ' AU'])
    if (s.circle) r.push(['Lap', s.speed ? fmt((TAU * AU) / s.speed, 2) + ' s' : 'Stationary'])
    r.push([
      'Moving clock',
      s.speed === C ? 'Undefined at c' : fmt(s.elapsed * Math.sqrt(1 - (s.speed / C) ** 2), 3) + ' s · flat'
    ])
  }
  rows('trial', r)
}
let drop = null,
  period = SID,
  site = [0, 0],
  phase = 0
function setSite(lat, lon) {
  if (lat !== site[0] || lon !== site[1])
    for (const v of views) if (motionLock(v.cam) === 'marker') v.clock = null
  site = [lat, lon]
  drop = null
  $('lat').value = lat
  $('lon').value = lon
}
function setPeriod(next) {
  if (!(next >= 60 && next <= 259200)) notice('Use a period from 1 to 4320 minutes.')
  else {
    phase = (s.angle - prime(ms) - spinCorrection(ms, next)) % TAU
    if (period !== next) for (const v of views) if (motionLock(v.cam) === 'marker') v.clock = null
    period = next
    drop = null
    notice()
  }
  $('minutes').value = period / 60
  $('spin').value = (1000 * Math.log(period / 60)) / Math.log(4320)
  $('spin').setAttribute('aria-valuetext', fmt(period / 60, 3) + ' minutes')
  render()
}
function surface(state) {
  const p = state.point
  if (drop && p.reason) drop = null
  const warnings = [
    p.reason,
    p.spinRisk ? 'Equatorial support fails at this spin. Breakup is plausible.' : '',
    p.forceRisk ? 'Imposed acceleration exceeds surface gravity.' : ''
  ].filter(Boolean)
  $('warning').textContent = warnings.join(' ')
  $('release').disabled = !!p.reason
  const mag = (a) => fmt(norm(a) * 1000, 6) + ' m/s²'
  rows('point', [
    ['Center · coordinate', mag(state.a)],
    ['Spin · local', mag(p.a)],
    ['Point total', p.total ? mag(p.total) : 'Undefined'],
    ['Equator threshold', fmt(threshold / 60, 2) + ' min']
  ])
  const parts = (v) => (v ? v.map((x) => fmt(x * 1000, 7)).join(', ') : 'Undefined')
  rows('spinComponents', [
    ['Center', parts(state.a)],
    ['Spin', parts(p.a)],
    ['Sum', parts(p.total)]
  ])
  const data = []
  if (drop) {
    const dt = (ms - drop.start) / 1000
    const obj = state.object
    obj.flight = Array.from({ length: 81 }, (_, i) => drop.motion((dt * i) / 80).q)
    obj.marker = Array.from(
      { length: 81 },
      (_, i) =>
        point({ ...state, angle: state.angle - (TAU * dt * (1 - i / 80)) / period }, ...site, period).q
    )
    data.push(
      ['Object', obj.status],
      ['Launch speed · ICRF', fmt(drop.speed, 5) + ' km/s'],
      ['Height', fmt(Math.max(0, norm(obj.q) - R)) + ' km'],
      ['Marker separation', fmt(norm(sub(p.q, obj.q))) + ' km']
    )
  }
  rows('object', data)
}
function scene() {
  const t = tdb(ms)
  const state = branch ? branch((ms - start) / 1000) : reference(t)
  if (state.ended) {
    run(false)
    ms = start + state.elapsed * 1000
    notice(state.ended)
  }
  if (branch && mode === 'free' && (!trail.length || norm(sub(state.p, trail.at(-1))) > AU / 500)) {
    trail.push(state.p)
    if (trail.length > 2400) trail.shift()
  }
  const center = state.pathTime ?? (branch ? tdb(start) : t)
  if (!cache || Math.abs(center - cache.t) > 86400) {
    const start = clamp(center - YEAR / 2, tdb(MIN), tdb(MAX) - YEAR)
    cache = {
      t: center,
      path: Array.from({ length: 367 }, (_, i) => reference(start + (i * YEAR) / 366).p)
    }
  }
  return surfaceAt({ ...state, path: state.path || cache.path, trail }, ms, site, period, phase, drop)
}
function panel(id) {
  for (const b of document.querySelectorAll('nav button'))
    b.setAttribute('aria-pressed', b.dataset.panel === id)
  for (const el of document.querySelectorAll('aside section')) el.hidden = el.id !== id
  document.querySelector('aside').scrollTop = 0
}
function retarget(v, id, tracking = v.cam.tracking) {
  if (!id && !v.cam.selection) {
    v.cam.tracking = tracking
    return
  }
  const next = track(v.cam, s, v.o, id, tracking)
  if (motionLock(next) !== motionLock(v.cam)) v.clock = null
  v.cam = next
  if (id === 'marker' || id === 'object') $('mark').checked = true
}
function select(v, ids) {
  if (!ids.length) return
  if (ids.length === 2) {
    const dialog = $('choice')
    dialog.returnValue = ''
    dialog.onclose = () => {
      v.canvas.focus({ preventScroll: true })
      if (dialog.returnValue) select(v, [dialog.returnValue])
    }
    dialog.showModal()
    return
  }
  if (ids[0] === 'object' && !s.object) return notice('Release an object first.')
  notice()
  retarget(v, ids[0])
  v.cam.yaw = 0
  render()
}
function reposition(v, { cam, reason }) {
  if (reason) return notice('Move stopped at ' + reason + '. Reverse direction to move away.')
  notice()
  if (cam !== v.cam) v.clock = null
  v.cam = cam
}
function dolly(v, factor) {
  reposition(v, approach(v.cam, s, v.o.eye, factor))
}
function slide(v, dx) {
  reposition(v, translate(v.cam, s, v.o, dx))
}
function turn(v, dx, dy, id) {
  if (id === 'object' && !s.object) return notice('Release an object first.')
  reposition(v, orbit(v.cam, s, v.o, dx, dy, id))
}
function move(v, step) {
  if (!$('move').checkValidity() || !number('move'))
    return notice('Choose a move step from 0.01 to 10⁹ km.')
  reposition(v, travel(v.cam, s, v.o.eye, add(v.o.eye, mul(step, number('move')))))
}
function centralName() {
  return s.hole ? 'Black hole' : branch ? 'Star' : 'Sun'
}
function caption(v) {
  const { cam, box } = v
  const id = cam.selection
  const tag = box.querySelector('.tracking')
  tag.hidden = !id
  const description = cam.overview ? 'probeName probeRange' : id ? '' : 'probeRange'
  v.canvas.setAttribute('aria-describedby', [id && tag.id, description].filter(Boolean).join(' '))
  box.querySelector('.caption span').textContent = id
    ? ''
    : '·  ' + { earth: 'Earth-relative', rot: 'Rotating', sun: 'Center-relative' }[cam.lock]
  if (!id) return
  const name = { sun: centralName(), earth: 'Earth', marker: 'Marker', object: 'Object' }[id]
  const d = norm(sub(v.observer.eye, targetAt(id, s)))
  tag.querySelector('b').textContent = name + ' · ' + (cam.tracking === 'follow' ? 'Follow' : 'Aim only')
  tag.querySelector('span').textContent = fmt(d, d < 1 ? 5 : 3) + ' km'
  tag.querySelector('em').textContent = v.obstruction
}
function cameraUI() {
  const v = main(),
    c = v.cam,
    eye = locate(c, s)
  $('lock').value = c.lock
  $('lock').disabled = !!c.selection && c.tracking === 'follow'
  $('target').value = c.selection || ''
  const central = $('target').querySelector('[value=sun]')
  if (central.text !== centralName()) central.text = centralName()
  $('target').querySelector('[value=object]').disabled = !s.object
  $('tracking').value = c.tracking
  $('rangeControls').hidden = c.target === 'free'
  $('aim').value = c.selection ? 'tracked' : c.target
  $('lens').value = String(c.fov)
  if ($('lens').selectedIndex < 0) $('lens').value = ''
  if (!document.activeElement.closest('#camera details'))
    coordinates(c.lock, eye, s).forEach((x, i) => ($('p' + 'xyz'[i]).value = x.toFixed(4)))
  rows('where', [
    ['Preset', c.lagrange ? 'L' + c.lagrange : 'Custom'],
    ['Earth distance', fmt(norm(sub(eye, s.p)), 1) + ' km'],
    ['Central distance', fmt(norm(eye) / AU, 5) + ' AU']
  ])
}
let stars,
  original,
  selected = null
function observe(v) {
  if (!v.clock) {
    const other = branch ? trial(reference, trialOptions) : null
    const lock = motionLock(v.cam)
    v.sample = (t) => {
      const state = other ? other((t - start) / 1000) : reference(tdb(t))
      return lock === 'marker' || lock === 'object'
        ? surfaceAt(state, t, site, period, phase, lock === 'object' ? drop : null)
        : state
    }
    v.clock = clock(v.cam, ms, s)
  }
  v.observer = v.clock(ms, s, v.sample)
}
function updateObserver(v) {
  const { cam, observer: previous } = v
  if (!cam.selection) return observe(v)
  const removed = cam.selection === 'object' && (!drop || drop !== v.drop)
  let reason = removed ? 'the release ended' : positionLimit(locate(cam, s), s, cam.selection)
  if (!reason) {
    observe(v)
    reason = v.observer.blocked
    if (!reason) return
  }
  // A hidden view also advances. Its last rendered optics can be stale,
  // so recover the latest safe eye from the observer, not the canvas.
  const free = { ...cam, selection: null, target: 'free', yaw: 0, aim: v.o.forward, right: v.o.right }
  if (removed && motionLock(cam) === cam.lock && !positionLimit(locate(free, s), s)) v.cam = free
  else {
    const eye = positionLimit(previous.eye, s) ? mul(Z, 3 * AU) : previous.eye
    v.cam = atEye(free, eye, s)
    v.clock = null
  }
  notice((cam.overview ? 'Orbit' : 'Probe') + ' tracking stopped · ' + reason + '.')
  observe(v)
}
function starUI() {
  const sr = checked('sr')
  const times = views.map((v, i) => {
    const t = v.observer
    return [
      i ? 'Orbit clock' : 'Probe clock',
      t.valid ? fmt(sr ? t.movingTime : t.staticTime, 5) + ' s' : 'Undefined'
    ]
  })
  const obs = main().observer
  if (main().sky.table)
    times.push([
      s.hole ? 'Static shadow Ø' : 'Static disk Ø',
      fmt((2 * main().sky.table.cutoff) / DEG, 3) + '°'
    ])
  rows('clocks', [
    ...times,
    ['Main local speed', obs.valid ? fmt(obs.speed / C, 7) + ' c' : 'Undefined'],
    ['Main dτ/dt', obs.valid ? fmt(sr ? obs.rate : obs.g, 9) : 'Undefined']
  ])
  const star = stars?.get(selected)
  $('starTitle').textContent = star ? (star.name || 'Star') + ' · HIP ' + star.id : 'No star selected'
  const d = star && distance(star)
  const matched = main().visible.filter((p) => p.star.id === selected)
  rows(
    'starData',
    star
      ? [
          ['Astrometry', star.edition],
          ['Simulated UTC', new Date(ms).toISOString().slice(0, 10)],
          ['Parallax', fmt(star.plx, 2) + ' ± ' + fmt(star.error, 2) + ' mas'],
          ['Distance', d ? fmt(d.ly, 2) + ' ± ' + fmt(d.sigma, 2) + ' ly' : 'Unavailable'],
          [
            'Frequency ratio',
            images(star, main().sky)
              .slice(0, 2)
              .map((img) => fmt(img.ratio, 7))
              .join(' / ') || 'Undefined'
          ],
          ['Catalog V', fmt(star.mag, 2)],
          ['Main view', matched.length ? matched.length + ' visible' : 'Outside or blocked']
        ]
      : []
  )
}
function selectStar(id, aim = false) {
  if (!stars?.has(id)) return notice('That HIP number is outside the bundled sample.')
  notice()
  panel('sky')
  selected = id
  $('hip').value = id
  if (aim) {
    const img = images(stars.get(id), main().sky)[0]
    if (img) {
      retarget(main(), null)
      Object.assign(main().cam, { target: 'free', yaw: 0, aim: img.ray, right: null, pan: [0, 0] })
    }
  }
  render()
}
function pick(v, x, y) {
  const q = hit(sub(s.p, v.o.eye), v.o.ray(x, y))
  if (q && v.earthVisible && !targets(v, x, y).includes('sun')) {
    const lon = (Math.atan2(q[1], q[0]) - s.angle) / DEG
    setSite(Math.asin(q[2]) / DEG, (((lon % 360) + 540) % 360) - 180)
    panel('surface')
    $('mark').checked = true
    render()
    return
  }
  if (v.locator && Math.hypot(x - v.locator[0], y - v.locator[1]) <= 14) {
    retarget(v, null)
    v.cam.target = 'earth'
    v.cam.yaw = 0
    v.cam.pan = [0, 0]
    render()
    return
  }
  const star = nearest(v, x, y)
  if (star) selectStar(star.id)
}
function render() {
  if (!views.length) return
  s = scene()
  surface(s)
  const settings = {
    lens: checked('lensOn'),
    sr: checked('sr'),
    stars: checked('stars') ? stars : null,
    selected,
    years: 8.75 + tdb(ms) / YEAR,
    mark: checked('mark'),
    showV: checked('showV'),
    showA: checked('showA'),
    track: checked('track')
  }
  for (const v of views) {
    updateObserver(v)
    v.drop = drop
  }
  const probeEye = views[0].observer.eye
  $('probeRange').textContent = fmt(norm(sub(probeEye, s.p)), 1) + ' km from Earth’s center'
  $('probeRange').hidden = !!views[0].cam.selection
  for (const v of views) {
    const small = v !== main()
    v.box.classList.toggle('small', small)
    v.box.hidden = hidden && small
    if (!v.box.hidden) {
      draw(v, s, settings, probeEye)
      caption(v)
    }
  }
  starUI()
  trialUI()
  cameraUI()
  $('centralName').textContent = branch ? 'Center distance' : 'Sun distance'
  $('velocity').textContent = fmt(norm(s.v))
  $('accel').textContent = fmt(norm(s.a) * 1000, norm(s.a) >= 1 ? 2 : 6)
  $('distance').textContent = fmt(norm(s.p) / AU, 5)
  $('fov').textContent = fmt(main().cam.fov, main().cam.fov < 1 ? 4 : 1) + '°'
  const [v, a] = main().scales || []
  $('scale').textContent = v
    ? 'Per 100 px before projection · v ' + fmt(v * 100, 2) + ' km/s · a ' + fmt(a * 100, 5) + ' m/s².'
    : 'Earth is outside the view.'
  rows('readout', [
    ['Distance', fmt(norm(s.p) / 1e6, 4) + ' million km'],
    branch
      ? ['Central mass', fmt(s.mu / GM, 4) + ' M☉']
      : ['Solar gravity only', fmt(norm(gravity(s.p)) * 1000, 7) + ' m/s²'],
    ['Axes', 'ICRF · nonrotating']
  ])
  rows('xyz', [
    ['TDB seconds past J2000 · UTC label', tdb(ms).toFixed(6)],
    ['Position · km', s.p.map((x) => x.toFixed(4)).join(', ')],
    ['Velocity · km/s', s.v.map((x) => fmt(x, 7)).join(', ')],
    ['Accel. · m/s²', s.a.map((x) => fmt(x * 1000, 9)).join(', ')]
  ])
  if (document.activeElement !== $('date')) $('date').value = new Date(ms).toISOString().slice(0, -1)
}
function run(on) {
  playing = on
  previous = performance.now()
  $('play').setAttribute('aria-label', on ? 'Pause' : 'Play')
  $('play').querySelector('i').innerHTML = icon(on ? 'pause' : 'play')
}
function tick(dt) {
  ms = Math.min(MAX, ms + dt * 1000)
  if (ms === MAX) {
    run(false)
    notice('Reached the end of 2100 UTC.')
  }
  render()
}
function loop(t) {
  if (playing && t - previous >= 32) {
    const elapsed = (t - previous) / 1000
    previous = t
    tick(elapsed * number('rate'))
  }
  requestAnimationFrame(loop)
}
function jump(date) {
  run(false)
  notice()
  const prior = { ms, start, phase, drop, clocks: views.map((v) => v.clock) }
  for (const v of views) v.clock = null
  drop = null
  phase = 0
  ms = date
  cache = null
  start = date
  if (!branch) render()
  else if (!launch(true)) {
    views.forEach((v, i) => (v.clock = prior.clocks[i]))
    ;({ ms, start, phase, drop } = prior)
    $('date').value = new Date(ms).toISOString().slice(0, -1)
    render()
  }
}
function resetCam(view) {
  view.clock = null
  view.cam = camera(s, view === views[1])
}
function init(map) {
  try {
    stars = original = catalog(hip, errors)
  } catch (e) {
    $('catalogStatus').textContent = e.message + ' · Orbit still available.'
  }
  $('demo').onclick = () => {
    if (!stars) return notice('The demo needs the Hipparcos catalog.')
    run(false)
    $('mode').value = 'free'
    $('mass').value = '1'
    $('body').value = 'hole'
    launch(true)
    $('isco').click()
    const ray = direction(stars.get(32349), 8.75 + tdb(ms) / YEAR, [0, 0, 0])
    const v = main()
    v.cam = {
      ...camera(s, v.cam.overview),
      offset: mul(rotate(ray, Z, 0.18), -AU),
      target: 'sun',
      lock: 'sun',
      lagrange: null,
      pan: [0, 0],
      fov: 143
    }
    v.clock = null
    $('lensOn').checked = $('stars').checked = true
    selectStar(32349)
  }
  $('lensOn').onchange = $('sr').onchange = $('stars').onchange = render
  $('find').onclick = () => selectStar(number('hip'))
  $('center').onclick = () => selectStar(number('hip'), true)
  $('restore').onclick = () => {
    stars = original
    $('catalogStatus').textContent = 'Using ESA 1997.'
    render()
  }
  $('import').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      $('import').disabled = $('restore').disabled = true
      $('catalogStatus').textContent = 'Checking local file…'
      const { result, count } = revised(original, await readCatalogFile(file))
      stars = result
      $('catalogStatus').textContent = count + ' updated from I/311.'
    } catch (err) {
      stars = original
      $('catalogStatus').textContent = err.message + ' · Using ESA 1997.'
    }
    $('import').disabled = $('restore').disabled = false
    e.target.value = ''
    render()
  }
  s = scene()
  views = ['probe', 'overview'].map((id) => ({ box: $(id), canvas: $(id).querySelector('canvas'), map }))
  for (const view of views) {
    resetCam(view)
    navigate(view, { update: render, pick, targets, select, move, turn, dolly, slide })
  }
  for (const b of document.querySelectorAll('nav button'))
    b.onclick = () => {
      panel(b.dataset.panel)
      if (b.dataset.panel === 'surface') {
        $('mark').checked = true
        render()
      }
    }
  $('mark').onchange = render
  $('spin').oninput = () => setPeriod(60 * 4320 ** (number('spin') / 1000))
  $('minutes').onchange = () => setPeriod(number('minutes') * 60)
  $('fast').onclick = () => setPeriod(4500)
  $('sidereal').onclick = () => setPeriod(SID)
  $('lat').onchange = $('lon').onchange = () => {
    const lat = $('lat').valueAsNumber,
      lon = $('lon').valueAsNumber
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) {
      $('lat').value = site[0]
      $('lon').value = site[1]
      return notice('Latitude ±90°, longitude ±180°.')
    }
    setSite(lat, lon)
    notice()
    render()
  }
  $('release').onclick = () => {
    run(false)
    drop = { motion: release(s.point), speed: norm(s.point.velocity), start: ms }
    $('mark').checked = true
    render()
  }
  $('clear').onclick = () => {
    drop = null
    render()
  }
  setPeriod(SID)
  $('target').onchange = (e) => select(main(), [e.target.value || null])
  $('tracking').onchange = (e) => {
    retarget(main(), main().cam.selection, e.target.value)
    render()
  }
  $('nearer').onclick = $('farther').onclick = (e) => {
    dolly(main(), e.currentTarget.id === 'nearer' ? 0.9 : 1 / 0.9)
    render()
  }
  $('lock').onchange = (e) => {
    const v = main()
    reposition(v, { cam: atEye({ ...v.cam, lock: e.target.value }, v.o.eye, s) })
    render()
  }
  $('aim').onchange = (e) => {
    retarget(main(), null)
    Object.assign(main().cam, { target: e.target.value, yaw: 0, aim: main().o.forward, right: null, pan: [0, 0] })
    render()
  }
  $('lens').onchange = () => {
    if (number('lens')) main().cam.fov = number('lens')
    render()
  }
  $('place').onclick = () => {
    const v = main()
    const offset = ['px', 'py', 'pz'].map((id) => $(id).valueAsNumber)
    const eye = locate({ lock: v.cam.lock, offset }, s)
    const reason = positionLimit(eye, s, v.cam.selection)
    if (reason) return notice('Choose valid coordinates outside both bodies, within 10¹² km.')
    reposition(v, { cam: atEye(v.cam, eye, s) })
    render()
  }
  $('side').onclick = () => {
    move(main(), main().o.right)
    render()
  }
  for (const b of $('points').children)
    b.onclick = () => {
      main().clock = null
      const id = +b.textContent[1]
      Object.assign(main().cam, {
        selection: null,
        right: null,
        offset: lagrange(id),
        lock: 'rot',
        lagrange: id,
        target: 'earth',
        yaw: 0,
        pan: [0, 0],
        fov: [0, 1, 1, 1, 2][id]
      })
      render()
    }
  $('mass').onchange = $('body').onchange = () => launch()
  $('isco').onclick = () => {
    $('body').value = 'hole'
    $('mass').value = (AU * C * C) / (6 * GM)
    $('geometry').value = 'circle'
    $('speed').value = C / 2
    launch()
  }
  $('circular').onclick = () => {
    $('geometry').value = 'circle'
    $('speed').value = circularSpeed(AU, number('mass') * GM)
    launch()
  }
  $('mode').onchange = () => {
    if ($('mode').value === 'free' && number('speed') === C) $('speed').value = base
    launch()
  }
  $('geometry').onchange = () => launch(true)
  $('speed').onchange = $('restart').onclick = () => launch()
  for (const [id, k] of [
    ['one', 1],
    ['two', 2],
    ['light', 0]
  ])
    $(id).onclick = () => {
      $('speed').value = k ? k * base : C
      launch()
    }
  $('lightTime').onclick = () => {
    run(false)
    tick(AU / C)
  }
  $('lap').onclick = () => {
    run(false)
    tick((TAU * AU) / s.speed)
  }
  $('swap').onclick = () => {
    swapped = !swapped
    render()
  }
  $('hide').onclick = () => {
    hidden = !hidden
    $('hide').setAttribute('aria-pressed', !hidden)
    render()
  }
  $('plus').onclick = () => {
    zoom(main().cam, 1.3)
    render()
  }
  $('minus').onclick = () => {
    zoom(main().cam, 1 / 1.3)
    render()
  }
  $('home').onclick = () => {
    notice()
    resetCam(main())
    render()
  }
  $('reset').onclick = () => {
    run(false)
    notice()
    panel('orbit')
    for (const el of document.querySelectorAll('input,select')) {
      if (el.tagName === 'SELECT')
        el.selectedIndex =
          [...el.options].findIndex((o) => o.defaultSelected) >= 0
            ? [...el.options].findIndex((o) => o.defaultSelected)
            : 0
      else if (el.type === 'checkbox') el.checked = el.defaultChecked
      else el.value = el.defaultValue
    }
    mode = 'reference'
    trialOptions = branch = cache = drop = selected = null
    trail = []
    period = SID
    site = [0, 0]
    phase = 0
    hidden = swapped = false
    $('hide').setAttribute('aria-pressed', 'true')
    ms = Date.UTC(2025, 0, 4, 13, 28)
    s = scene()
    views.forEach(resetCam)
    launch(true)
    setPeriod(SID)
  }
  $('guide').onclick = () => document.querySelector('dialog').showModal()
  $('play').onclick = () => run(!playing)
  $('step').onclick = () => {
    run(false)
    tick(number('rate'))
  }
  $('now').onclick = () => jump(now())
  $('date').onfocus = () => run(false)
  $('date').onchange = () => {
    let date
    try {
      date = parseUTC($('date').value)
    } catch {
      run(false)
      $('date').value = new Date(ms).toISOString().slice(0, -1)
      return notice('Invalid UTC date. Select 2000–2100. State unchanged.')
    }
    jump(date)
  }
  for (const id of ['showA', 'showV', 'track']) $(id).onchange = render
  window.addEventListener('resize', render)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) run(false)
  })
  render()
  run(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  requestAnimationFrame(loop)
}
texture()
  .then(init)
  .catch((e) => notice('Could not draw the lab. ' + e.message))
