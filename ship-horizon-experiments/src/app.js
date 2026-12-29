import './style.css'
import { baseAir, airPresets, atmosphere } from './air.js'
import { R, rad, models, fan, horizon, medium, trace, probe, intervals, target } from './rays.js'
import {
  clamp,
  wrap,
  defaults,
  advance,
  stamp,
  duration,
  range,
  bearings,
  vessel,
  types,
  validHull,
  minimumStart
} from './scenario.js'
import { profiles, optics, fit, landmarks, cropLevels, maxCrop, validCrop, fieldAngle } from './cameras.js'
import { createRenderer } from './render.js'
import { recordings } from './media.js'

const $ = (id) => document.getElementById(id),
  all = (q) => [...document.querySelectorAll(q)]
const text = (id, t) => {
  if ($(id) && $(id).textContent !== t) $(id).textContent = t
}
const html = (id, t) => {
  if ($(id) && $(id).innerHTML !== t) $(id).innerHTML = t
}
const show = (id, when) => ($(id).hidden = !when)
const press = (el, yes) => el.setAttribute('aria-pressed', String(yes))
const num = (n, d = 2) => Number(n).toFixed(d),
  ang = (a, d = 3) => num(a / rad, d) + '°'
const az = (a) => num(wrap(a) / rad, 1).padStart(5, '0') + '°'
const km = (d) => num(d / 1000, 3) + ' km'
const opt = (list, i) =>
  list.map((t, k) => `<option value="${k}" ${i === k ? 'selected' : ''}>${t}</option>`).join('')
const box = (title, body) => `<section class="panel"><h3>${title}</h3>${body}</section>`
const grid = (...cells) => '<div class="grid">' + cells.join('') + '</div>'
const table = (head, rows) =>
  '<table><thead><tr>' +
  head.map((t) => '<th>' + t + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows +
  '</tbody></table>'
const row = (items, active = false) =>
  `<tr class="${active ? 'active' : ''}">` + items.map((i) => '<td>' + i + '</td>').join('') + '</tr>'
let s = defaults(),
  tab = 0,
  selected = 1,
  playing = false,
  prev = 0,
  render,
  lost = false,
  actual = false
let airKey,
  air,
  horizons,
  solutions = [],
  lastKey,
  layoutKey,
  cardKey
const fleet = () => s.mode === 'fleet',
  mediaMode = () => s.mode === 'media'
const cameraIndex = () => (fleet() ? (s.group ? 3 : selected) : mediaMode() ? 5 : 4)
const cam = () => s.cameras[cameraIndex()]
const viewIds = () => (fleet() ? (s.group ? [3] : [0, 1, 2]) : [cameraIndex()])
const ships = () => (fleet() ? [0, 1, 2] : [1])
const heading = () => (fleet() ? 0 : s.heading)
const media = recordings({
  $,
  text,
  show,
  box,
  grid,
  table,
  row,
  redraw,
  refresh,
  notice,
  state: () => s,
  solution,
  pause
})
function notice(message = '') {
  show('message', !!message)
  text('message', message)
}
function error(msg) {
  show('graphics', true)
  text('graphics', msg)
}
function init() {
  try {
    render = createRenderer($('scene'), error)
    lost = false
  } catch (e) {
    error(e.message)
    lost = true
  }
}
$('scene').addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  lost = true
  pause()
  error('Graphics context lost. Waiting for recovery. Save your run and reopen the file if needed.')
})
$('scene').addEventListener('webglcontextrestored', () => {
  show('graphics', false)
  lost = false
  redraw()
})
function solution(index = s.model) {
  const k = JSON.stringify([s.H, s.air])
  if (k !== airKey) {
    air = atmosphere(s.air)
    horizons = models.map((_, i) => horizon(medium(i, s.H, air)))
    airKey = k
    lastKey = null
  }
  const key = k + ':' + range(s)
  if (key !== lastKey) {
    solutions = []
    lastKey = key
  }
  return (solutions[index] ??= fan(medium(index, s.H, air), range(s), horizons[index]))
}
function report(f) {
  const bands = intervals(f),
    low = Math.min(...bands.map((b) => b.low))
  const hz = f.hz
  return {
    low,
    bands,
    horizon: hz.angle == null ? hz.kind : ang(hz.angle, 4) + ' · ' + km(hz.d),
    hidden: f.limited
      ? 'Numerical limit'
      : !bands.length
        ? 'No path'
        : bands.length > 1
          ? bands.length + ' branches'
          : num(low, 3) + ' m'
  }
}
function frameAspect() {
  return mediaMode()
    ? media.aspect()
    : fleet() && !s.group && s.square
      ? 1
      : optics(fleet() && !s.group ? s.cameras[1] : cam()).aspect
}
function layout() {
  const views = viewIds(),
    stack = views.length > 1 && matchMedia('(max-width:660px)').matches
  const aspect = frameAspect()
  const split = mediaMode() && media.side()
  const key = [s.mode, views, stack, aspect, split].join()
  if (key !== layoutKey) {
    layoutKey = key
    document.body.dataset.mode = s.mode
    document.body.classList.toggle('stack', stack)
    const a = aspect * (stack ? 1 / views.length : views.length) * (split ? 2 : 1)
    $('compare').style.aspectRatio = String(a)
    $('compare').style.maxWidth = views.length === 1 ? 'min(100%,' + a * 63 + 'vh)' : '100%'
    html(
      'overlays',
      views
        .map(
          (i) =>
            `<div class="finder" tabindex="0" data-view="${i}" aria-label="Camera ${i + 1}, drag or use arrow keys to aim"><div class="hud"><span id="badge${i}"></span><span id="stamp${i}"></span></div></div>`
        )
        .join('')
    )
    bindFinders()
  }
  if (mediaMode()) media.layout()
  else {
    $('sim').style.cssText = ''
    $('scene').style.transform = ''
    $('source').style.cssText = 'display:none'
    $('overlays').style.cssText = ''
  }
  const ck = ships().join()
  if (ck !== cardKey) {
    cardKey = ck
    html(
      'cards',
      ships()
        .map(
          (i) =>
            `<div class="card"><div class="row"><select id="ship${i}" aria-label="Ship ${i + 1}">${opt(
              types.map((v) => v[0]),
              s.ships[i].id
            )}</select><span class="mini" id="dist${i}"></span></div><div class="reading" id="read${i}"></div></div>`
        )
        .join('')
    )
    for (const i of ships())
      $('ship' + i).onchange = (e) => {
        s.ships[i] = vessel(+e.target.value)
        selected = i
        refresh()
      }
  }
  return aspect
}
function redraw() {
  const aspect = layout(),
    views = viewIds(),
    f = solution(),
    r = report(f),
    b = bearings(s),
    c = cam(),
    o = optics(c, aspect)
  if (!lost)
    try {
      render(s, f, views, aspect)
    } catch (e) {
      console.error(e)
      error(e.message)
      lost = true
    }
  for (const i of views) {
    const bear = i >= 3 ? s.bearing : b[i],
      cc = s.cameras[i]
    text('badge' + i, (i === 3 ? 'GROUP' : fleet() ? 'CAM 0' + (i + 1) : 'SIM') + '  ' + az(bear + cc.pan))
    text('stamp' + i, 'T+' + stamp(s.t))
  }
  for (const i of ships()) {
    $('ship' + i).value = s.ships[i].id
    text('dist' + i, az(b[i]) + ' · ' + km(f.d))
    const v = s.ships[i],
      visible = landmarks(f, v, heading()).filter((p) => p.images.length)
    const status =
      visible.length === 5
        ? 'Waterline clear'
        : !visible.length
          ? 'No landmark ray'
          : visible.map((p) => p.label).join(' · ')
    html(
      'read' + i,
      '<span class="accent">' + status + '</span><span>Hidden at center &nbsp;' + r.hidden + '</span>'
    )
  }
  const need = minimumStart(s)
  show('collision', fleet() && need > s.start)
  if (need > s.start) {
    text('collision', 'Overlapping envelopes. Start at ≥ ' + need + ' m or increase spacing in Voyage.')
    if (fleet() && playing) pause()
  }
  for (const el of all('[data-mode]:not(body)')) press(el, el.dataset.mode === s.mode)
  for (const [id, yes] of Object.entries({
    sphere: s.model < 2,
    plane: s.model >= 2,
    straight: s.model % 2 === 0,
    bent: s.model % 2 === 1,
    three: !s.group,
    group: s.group
  }))
    press($(id), yes)
  $('play').disabled = fleet() && need > s.start
  $('rate').value = s.rate
  $('seek').max = duration(s)
  $('seek').value = s.t
  text('clock', 'T+' + stamp(s.t))
  if (document.activeElement !== $('height')) $('height').value = +s.H.toFixed(4)
  $('raise').value = Math.sqrt((s.H - 0.1) / 299.9) * 1000
  const p = profiles[c.profile]
  $('zoom').value = p.stops
    ? (1000 * p.stops.indexOf(c.f)) / (p.stops.length - 1)
    : (1000 * Math.log(c.f / p.lo)) / Math.log(p.hi / p.lo)
  text(
    'lens',
    num(c.f, 2) + ' mm · ' + num(o.eq, 0) + ' mm eq.' + (fleet() && !s.group && s.square ? ' · 1:1 crop' : '')
  )
  const menu = $('cropZoom')
  const customCrop = !cropLevels.includes(c.crop)
  if (menu.value !== String(c.crop) || (!customCrop && menu.length !== cropLevels.length)) {
    const choices = customCrop ? [...cropLevels, c.crop].sort((a, b) => a - b) : cropLevels
    html('cropZoom', choices.map((x) => `<option value="${x}">${+num(x, 6)}×</option>`).join(''))
    menu.value = c.crop
  }
  text('fov', fieldAngle(o.X) + ' × ' + fieldAngle(o.Y) + '  ·  ' + models[s.model])
  text('fit', fleet() ? '⛶  Fit all three' : '⛶  Fit ship')
  $('aim').disabled = f.hz.angle === null || locked()
  $('aim').title = f.hz.angle === null ? f.hz.kind : 'One-time pitch adjustment'
  const outside = ships().every((i) => {
    const ci = fleet() && !s.group ? s.cameras[i] : c
    const mark = landmarks(f, s.ships[i], heading()).at(-1)
    return mark.images.length && mark.images.every((img) => img.angle < ci.pitch - optics(ci, aspect).Y / 2)
  })
  show('hint', !!outside && !mediaMode() && Math.abs(c.roll) < 0.01)
  if (outside) text('hint', 'Ships are below this frame. ' +
    (f.hz.angle == null ? 'Use Level or lower the pitch in Cameras.' : 'Use Level or Aim at horizon.') +
    ' Choose 1× crop for a wider view.')
  for (const id of ['level', 'fit', 'zoom', 'maxZoom', 'cropZoom']) $(id).disabled = locked()
  if (tab === 0) visibility(f)
  if (tab === 1) plan()
  if (tab === 2) cameraValues()
  if (tab === 3) airValues(f)
  if (mediaMode()) media.readouts()
}
function visibility(f) {
  const i = selected,
    v = s.ships[i],
    marks = landmarks(f, v, heading()),
    c = cam(),
    o = optics(c, frameAspect())
  const list = marks
    .map((p) =>
      row([
        p.label,
        num(p.h, 1),
        num(p.range / 1000, 2),
        p.images.map((x) => ang(x.angle, 4) + (x.inverted ? ' ↓' : '')).join('<br>') || 'No direct ray'
      ])
    )
    .join('')
  html('marks', table(['Feature', 'm ASL', 'km', 'Elevation'], list))
  const r = report(f),
    trans = Math.exp(-s.look.haze * f.d * 0.000046)
  const pix = ((1 / f.d) * c.f * o.res) / o.w
  const branch = r.bands
    .filter((b) => b.low <= v.mast)
    .map((b) => num(b.low, 3) + '–' + num(Math.min(v.mast, b.high), 2) + ' m ' + (b.inverted ? '↓' : '↑'))
    .join(' · ')
  text(
    'branch',
    f.limited
      ? 'Numerical limit reached. Treat branches as incomplete.'
      : branch || 'No path within center height span.'
  )
  text(
    'resolution',
    num(pix, 2) +
      (c.crop > 1 ? ' resampled px' : ' capture px') + ' per 1 m transverse at center · ' +
      (pix < 2 ? 'under 2 px · ' : '') +
      num(100 * trans, 0) +
      '% illustrative contrast remaining.'
  )
  text(
    'speed',
    fleet()
      ? num(s.speed, 1) + ' m/s · ' + num((s.speed * 3600) / 1852, 1) + ' kn'
      : 'Static pose · speed unknown'
  )
  const rows = models.map((name, i) => {
    if (playing && i !== s.model) return row([name, 'Pause to compare', '—'])
    const rr = report(solution(i))
    return row([name, rr.hidden, rr.horizon], i === s.model)
  })
  html('matrix', table(['Model', 'Hidden', 'Sea horizon'], rows.join('')))
  const el = $('probe')
  const inspect = () => {
    if (!el.checkValidity() || !Number.isFinite(el.valueAsNumber)) {
      text('stop', 'Enter −20° to 20°')
      return
    }
    const p = probe(f.m, el.valueAsNumber * rad, f.hz)
    text('stop', p.status + ' · ' + km(p.x) + ' · ' + p.turns + ' turns')
  }
  el.oninput = inspect
  inspect()
  rayDiagram(f, v, marks)
}
function rayDiagram(f, v, marks) {
  const canvas = $('ray'),
    ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  ctx.clearRect(0, 0, w, h)
  const base = f.m.c * f.d * f.d * 0.5,
    heightScale = (h - 58) / Math.max(s.H + base, v.mast + base, 1),
    scale = Math.min((w - 62) / f.d, heightScale),
    ys = actual ? scale : heightScale
  const curve = (x) => (x * x * f.m.c) / 2
  const X = (x) => 26 + x * scale,
    Y = (x, y) => h - 26 - (y + base - curve(x)) * ys
  const line = (pts, color, width = 2) => {
    ctx.beginPath()
    for (const [x, y] of pts) ctx.lineTo(X(x), Y(x, y))
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }
  const water = Array.from({ length: 101 }, (_, i) => [(f.d * i) / 100, 0])
  line(water, '#70accf', 3)
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.fillStyle = '#143650'
  ctx.fill()
  line(
    [
      [0, 0],
      [0, s.H]
    ],
    '#fff',
    6
  )
  line(
    [
      [f.d, 0],
      [f.d, v.mast]
    ],
    '#eef5ff',
    8
  )
  line(
    [
      [f.d, 0],
      [f.d, Math.min(report(f).low, v.mast)]
    ],
    '#ffac79',
    9
  )
  const angles = [...target(f, v.mast), ...target(f, v.bridge), ...target(f, v.deck)]
  if (f.hz.angle != null) angles.push({ angle: f.hz.angle, edge: true })
  for (const a of angles.slice(0, 12)) {
    const path = []
    trace(f.m, a.angle, f.d, Math.min(160, f.d / 80), path)
    line(path, a.edge ? '#ffc686' : a.inverted ? '#eea5ff' : '#64e2c8', 2)
  }
  text('scale', actual ? 'Equal scales' : num(ys / scale, 1) + '× vertical')
}
function plan() {
  const ctx = $('plan').getContext('2d')
  ctx.clearRect(0, 0, 580, 240)
  ctx.font = '18px Inter'
  ctx.textAlign = 'center'
  const bs = bearings(s)
  for (const i of ships()) {
    const a = bs[i] - s.bearing,
      x = 290 + 195 * Math.sin(a),
      y = 222 - 195 * Math.cos(a)
    ctx.strokeStyle = '#547f99'
    ctx.beginPath()
    ctx.moveTo(290, 222)
    ctx.lineTo(x, y)
    ctx.stroke()
    ctx.fillStyle = '#60dfca'
    ctx.beginPath()
    ctx.arc(x, y, 5, 0, 7)
    ctx.fill()
    ctx.fillText(az(bs[i]), x + (i - 1) * 66, y + 25)
  }
  text(
    'tracks',
    fleet()
      ? 'Center up · minimum start ' + minimumStart(s) + ' m · ' + km(range(s))
      : 'Bearing up · heading ' + az(s.bearing + s.heading)
  )
}
function fields(obj, rows) {
  return (
    '<div class="fields">' +
    rows
      .map(
        ([key, label, min, max, unit = 1]) =>
          `<label>${label}<input id="in-${key}" type="number" step="any" min="${min}" max="${max}" value="${+num(obj[key] / unit, 6)}"></label>`
      )
      .join('') +
    '</div>'
  )
}
function bind(obj, rows, change = refresh) {
  for (const [k, , l, r, u = 1] of rows)
    $('in-' + k).onchange = (e) => {
      const v = e.target.valueAsNumber,
        old = obj[k]
      if (!(v >= l && v <= r)) {
        notice('Enter a value from ' + l + ' to ' + r + '.')
        e.target.value = old / u
        return
      }
      obj[k] = v * u
      try {
        notice()
        change(k, old)
      } catch (err) {
        obj[k] = old
        notice(err.message)
        refresh()
      }
    }
}
const fleetRows = [
  ['start', 'Start (m)', 250, 30000],
  ['speed', 'Speed (m/s)', 0.1, 35],
  ['spacing', 'Spacing (°)', 0.5, 45, rad]
]
const singleRows = [
  ['range', 'Range (m)', 250, 60000],
  ['heading', 'Bow from track (°)', -180, 180, rad]
]
const dimensions = [
  ['length', 'Length (m)', 8, 420],
  ['beam', 'Beam (m)', 2, 75],
  ['draft', 'Draft (m)', 0.5, 30],
  ['deck', 'Freeboard (m)', 0.5, 60],
  ['bridge', 'Bridge top (m)', 1, 100],
  ['mast', 'Masthead (m)', 3, 120]
]
const airRows = [
  ['sea', 'Sea (°C)', 1, 35],
  ['temp', 'Air (°C)', 1, 40],
  ['ref', 'Air reference (m)', 0.5, 80],
  ['p', 'Pressure (hPa)', 930, 1080, 100],
  ['rh', 'Surface RH (%)', 0, 100],
  ['lapse', 'Lapse (K/km)', -5, 12],
  ['base', 'Layer base (m)', 0, 250],
  ['depth', 'Thickness (m)', 2, 120],
  ['change', 'Layer ΔT (K)', -8, 8]
]
const examples = [
  ['Reference', {}],
  ['Looming', { change: 0.65, base: 4, depth: 15 }],
  ['Inferior mirage', { sea: 17 }],
  ['Superior mirage', { change: 3, base: 10, depth: 12 }],
  ['4 July · regional trial', { sea: 15.56, temp: 15.7, p: 102440, rh: 68 }]
]
const presetNotes = {
  none: 'Straight light is active. The air profile is retained for the refracted comparisons.',
  standard: 'The lab reference assumes 15 °C at sea level and at 2 m. It is a baseline for comparison.',
  sub: 'Cooler air at 2 m bends a horizontal ray down less than in the reference profile.',
  super: 'Warmer air at 2 m bends a horizontal ray down more than in the reference profile.',
  critical: 'At 2 m a horizontal ray locally follows the sphere. This condition varies with height and does not apply to the plane.',
  custom: 'Custom uses your most recent edits in this run. Save with Custom selected to keep this profile.'
}
let customAir, displayedAir
function matchingPreset() {
  return Object.keys(airPresets).find((key) => airRows.every(([k]) => s.air[k] === airPresets[key][k]))
}
function airPanel() {
  const controls = airRows.map(([k, label, lo, hi]) => {
    const limits = `min="${lo}" max="${hi}" step="any"`
    return `<div class="air-control">
      <label for="in-${k}">${label}</label>
      <input type="range" id="slide-${k}" aria-label="${label}" ${limits}>
      <input type="number" id="in-${k}" ${limits} aria-describedby="airError">
    </div>`
  }).join('')
  html('panel', grid(
    box('Atmospheric refraction', `
      <select id="refraction" aria-label="Refraction preset">
        <option value="none">No refraction</option>
        <option value="standard">Standard atmospheric refraction</option>
        <option value="sub">Sub-refraction</option>
        <option value="super">Super-refraction</option>
        <option value="critical">Critical refraction</option>
        <option value="custom">Custom refraction</option>
      </select>
      <p id="presetNote"></p>
      <div class="air-reading"><strong id="bending"></strong><div id="airResult" role="status"></div></div>
      <p>For a horizontal ray at 2 m, k compares downward bending with the curvature of a sphere at that height. Critical is k = 1. The tracer uses the full profile.</p>
      <h3>Air examples</h3>
      <div class="row">${examples.map(([n], i) => `<button data-air="${i}">${n}</button>`).join('')}</div>
      <p>Examples change only the air. Try Sphere + Refracted at 2 m and 20 km. The regional trial combines a Plymouth report with daily offshore sea temperature and an assumed gradient.</p>`),
    box('Marine boundary layer', `
      <p>Drag a slider or enter a value to switch to Custom refraction and trace the rays live.</p>
      ${controls}<p id="airError" role="status"></p>`),
    box('Hydrostatic profile · 633 nm', `
      <div id="airTable"></div>
      <p>Ciddor · 450 ppm CO₂. RH decays over 2 km. Sea temperature anchors the air at 0 m with a 2 m transition. The layer adds a smooth step. These are hypotheses. A single profile cannot represent fronts along the path.</p>`)
  ))
  displayedAir = null
  function sync() {
    for (const [k, , , , unit = 1] of airRows) {
      $('slide-' + k).value = $('in-' + k).value = s.air[k] / unit
      $('in-' + k).removeAttribute('aria-invalid')
    }
    text('airError', '')
  }
  sync()
  $('refraction').onchange = (e) => {
    const key = e.target.value
    s.model = lightModel(key !== 'none')
    if (key === 'custom') {
      customAir ??= { ...s.air }
      s.air = customAir
    } else if (key !== 'none') s.air = { ...airPresets[key] }
    sync()
    redraw()
  }
  for (const btn of all('[data-air]'))
    btn.onclick = () => {
      s.air = { ...baseAir, ...examples[btn.dataset.air][1] }
      sync()
      redraw()
    }
  for (const [k, , lo, hi, unit = 1] of airRows) {
    const slider = $('slide-' + k), field = $('in-' + k)
    const edit = (e) => {
      const drag = e.target === slider
      const v = drag ? +num(slider.valueAsNumber, 3) : field.valueAsNumber
      const previous = s.air
      try {
        if (!(v >= lo && v <= hi)) throw Error(`Enter a value from ${lo} to ${hi}.`)
        s.air = { ...previous, [k]: v * unit }
        solution(lightModel(true))
      } catch (err) {
        s.air = previous
        if (drag) slider.value = previous[k] / unit
        else field.setAttribute('aria-invalid', 'true')
        text('airError', err.message + ' Using the last valid profile.')
        return
      }
      customAir = s.air
      s.model = lightModel(true)
      slider.value = v
      if (drag) field.value = v
      field.removeAttribute('aria-invalid')
      text('airError', '')
      redraw()
    }
    slider.oninput = field.oninput = edit
    field.onchange = (e) => {
      if (field.valueAsNumber * unit !== s.air[k]) edit(e)
      if (field.hasAttribute('aria-invalid')) {
        field.value = s.air[k] / unit
        field.removeAttribute('aria-invalid')
      }
    }
  }
}
function airValues(f) {
  const preset = s.air === customAir ? 'custom' : matchingPreset() ?? 'custom'
  const mode = f.m.air ? preset : 'none'
  $('refraction').value = mode
  text('presetNote', presetNotes[mode])
  text('bending', 'k at 2 m · ' + num(f.m.air ? -(R + 2) * air.g(2) : 0, 4) + ' (unitless)')
  const r = report(f)
  $('airResult').setAttribute('aria-live', playing ? 'off' : 'polite')
  text('airResult', 'Hidden ' + r.hidden + ' · Horizon ' + r.horizon)
  if (displayedAir === air) return
  displayedAir = air
  const { ref, base, depth } = s.air
  const heights = [0, 1, 2, ref, base, base + depth / 2, base + depth, 20, 50, 100, 300]
  html('airTable', table(
    ['m', '°C', 'hPa', 'RH %', 'e hPa', 'n'],
    [...new Set(heights)].sort((a, b) => a - b).map((h) => {
      const x = air.read(h)
      return row([+num(h, 3), num(x.t), num(x.p / 100), num(x.rh, 1), num(x.e / 100), num(x.n, 9)])
    }).join('')
  ))
}
const choose = () =>
  fleet()
    ? `<select id="which" aria-label="Inspection camera">${opt(
        s.ships.map((v, i) => '0' + (i + 1) + ' · ' + types[v.id][0]),
        selected
      )}</select>`
    : types[s.ships[1].id][1]
function panels() {
  const tabs = ['Visibility', 'Voyage', 'Cameras', 'Air profile', 'Scene']
  if (mediaMode()) tabs.push('Alignment')
  if (tab >= tabs.length) tab = 0
  html('tabs', tabs.map((t, i) => `<button aria-pressed="${i === tab}" data-tab="${i}">${t}</button>`).join(''))
  for (const btn of all('[data-tab]'))
    btn.onclick = () => {
      tab = +btn.dataset.tab
      refresh()
      all('[data-tab]')[tab].focus({ preventScroll: true })
    }
  const v = s.ships[selected]
  if (tab === 0) {
    html(
      'panel',
      grid(
        box(
          'Landmark rays &nbsp; ' + choose(),
          '<div id="marks"></div><p id="speed"></p><p>Clearance above mean sea. The ship itself can mask a landmark. ↓ means inverted.</p>'
        ),
        box(
          'Ray section · midships',
          '<canvas id="ray" width="640" height="235" aria-label="Sea clearance at the current range"></canvas><div class="row"><span id="scale"></span><label><input id="actual" type="checkbox" ' +
            (actual ? 'checked' : '') +
            '> True scale</label></div><p>Green reaches the ship, amber grazes the sea, violet is inverted. Orange marks hidden height.</p><strong id="branch"></strong><div class="row"><label>Open sea ° <input id="probe" type="number" min="-20" max="20" step=".01" value="-0.05"></label><span id="stop"></span></div>'
        ),
        box(
          'Same instant · four models',
          '<div id="matrix"></div><p>Hidden height at the center vertical, measured up from the waterline.</p><p id="resolution"></p>'
        )
      )
    )
    $('actual').onchange = (e) => {
      actual = e.target.checked
      redraw()
    }
  }
  if (tab === 1) {
    const rows = [['bearing', 'Bearing (°)', 0, 360, rad], ...(fleet() ? fleetRows : singleRows)]
    html(
      'panel',
      grid(
        box(
          fleet() ? 'Departure setup' : 'Manual pose',
          fields(s, rows) +
            (fleet()
              ? '<button id="same">Three identical ships</button><p>Copies the selected ship and its loading. Distance = start + speed × elapsed time.</p>'
              : '<button id="broad">Broadside</button><p>0° points away. +90° puts the bow to the right. The clock only moves the sea.</p>')
        ),
        box('Plan view', '<canvas id="plan" width="580" height="240"></canvas><p id="tracks"></p>'),
        box(
          'Dimensions · ' + choose(),
          fields(v, dimensions) +
            '<p>' +
            types[v.id][1] +
            ' · Length and beam from published data at reset. Vertical details are estimates unless documented. Heights from water, draft below. Changing draft shifts the vessel.</p><button id="stock">Reset vessel</button>'
        )
      )
    )
    bind(s, rows, () => {
      s.t = Math.min(s.t, duration(s))
      refresh()
    })
    bind(v, dimensions, (key, old) => {
      const level = key === 'draft' ? old - v.draft : 0
      const next = { ...v, deck: v.deck + level, bridge: v.bridge + level, mast: v.mast + level }
      if (!validHull(next))
        throw Error('Keep beam below length, bridge above deck and mast ≥ 2 m above bridge.')
      Object.assign(v, next)
      refresh()
    })
    $('stock').onclick = () => {
      s.ships[selected] = vessel(v.id)
      refresh()
    }
    if (fleet())
      $('same').onclick = () => {
        s.ships = s.ships.map(() => ({ ...v }))
        refresh()
      }
    else
      $('broad').onclick = () => {
        s.heading = 90 * rad
        refresh()
      }
  }
  if (tab === 2) cameraPanel()
  if (tab === 3) airPanel()
  if (tab === 4) {
    const rows = [
      ['sun', 'Sun azimuth (°)', 0, 360, rad],
      ['wind', 'Wind (m/s)', 0, 18],
      ['haze', 'Haze strength', 0, 5]
    ]
    html(
      'panel',
      grid(
        box(
          'Illustrative detail',
          fields(s.look, rows) +
            '<div class="row">' +
            ['water', 'wake', 'clouds', 'shadow']
              .map(
                (k) =>
                  `<label><input type="checkbox" data-look="${k}" ${s.look[k] ? 'checked' : ''}> ${k}</label>`
              )
              .join('') +
            '</div>'
        ),
        box(
          'Rendering',
          '<div class="row"><select id="quality" aria-label="Detail">' +
            opt(['Economy', 'Balanced', 'Fine'], s.look.quality) +
            '</select><button id="clear">Clear reference</button><button id="natural">Daylight</button></div><p>The mean sea alone blocks light. Ripples, wind, foam and haze change appearance. A finer image uses more graphics memory. Different bearings receive the same sunlight.</p>'
        )
      )
    )
    bind(s.look, rows)
    for (const el of all('[data-look]'))
      el.onchange = () => {
        s.look[el.dataset.look] = el.checked
        redraw()
      }
    $('quality').onchange = (e) => {
      s.look.quality = +e.target.value
      redraw()
    }
    $('clear').onclick = () => {
      Object.assign(s.look, { water: false, wake: false, clouds: false, haze: 0, shadow: false })
      refresh()
    }
    $('natural').onclick = () => {
      s.look = defaults().look
      refresh()
    }
  }
  if (tab === 5) media.panel()
  if ($('which'))
    $('which').onchange = (e) => {
      selected = +e.target.value
      refresh()
    }
}

function locked() {
  return mediaMode() && media.locked()
}
function link() {
  if (s.linked && fleet() && !s.group) {
    const { f, profile, crop, w, h, res } = cam()
    for (const c of s.cameras.slice(0, 3)) Object.assign(c, { f, profile, crop, w, h, res })
  }
}
function cameraPanel() {
  const c = cam(),
    p = profiles[c.profile]
  const rows = [
    ['f', 'Actual lens (mm)', p.lo, p.hi],
    ['crop', 'Extra crop ×', 1, maxCrop],
    ['pan', 'Pan (°)', -180, 180, rad],
    ['pitch', 'Pitch (°)', -80, 80, rad],
    ['roll', 'Roll (°)', -180, 180, rad]
  ]
  if (c.profile === 3)
    rows.push(
      ['w', 'Width (mm)', 4, 70],
      ['h', 'Height (mm)', 3, 48],
      ['res', 'Capture width (px)', 320, 16000]
    )
  html(
    'panel',
    grid(
      box(
        'Camera · ' + (fleet() && s.group ? 'Group' : choose()),
        '<div class="row"><select aria-label="Camera preset" id="profile">' +
          opt(
            profiles.map((p) => p.name),
            c.profile
          ) +
          '</select><label class="fleet"><input type="checkbox" id="linked" ' +
          (s.linked ? 'checked' : '') +
          '> Link three lenses</label><label class="fleet"><input type="checkbox" id="square" ' +
          (s.square ? 'checked' : '') +
          '> Square three-camera crop</label></div>' +
          fields(c, rows)
      ),
      box(
        'Rectilinear projection',
        '<p id="spec"></p><p>Max lens sets the optical limit. Crop zoom renders a narrower field at full display resolution. It adds no detail to a recording. Choose 1× to remove extra crop.</p><p>Pan is relative to the course bearing. Pitch is positive up. Each aim holds as the ship recedes. Aim at horizon requires a unique tangent. Fit uses a common envelope across four models with 5% on each edge. Display size never changes the lens.</p><p>All departure views share the same frame aspect. Recording mode uses the original file aspect. The compact cameras use the published diagonal equivalent.</p>'
      )
    )
  )
  bind(c, rows, (k) => {
    if (k === 'f' && p.stops && !p.stops.includes(c.f))
      throw Error('Supported stops are ' + p.stops.join(', ') + ' mm.')
    link()
    refresh()
  })
  $('square').onchange = (e) => {
    s.square = e.target.checked
    refresh()
  }
  $('linked').onchange = (e) => {
    s.linked = e.target.checked
    link()
    refresh()
  }
  $('profile').onchange = (e) => {
    c.profile = +e.target.value
    const p = profiles[c.profile]
    c.f = p.stops ? p.lo : clamp(c.f, p.lo, p.hi)
    link()
    refresh()
  }
  if (locked()) for (const el of all('#panel input,#panel select')) el.disabled = true
}
function cameraValues() {
  const c = cam(),
    o = optics(c, frameAspect()),
    p = profiles[c.profile]
  text(
    'spec',
    p.lo +
      '–' +
      p.hi +
      ' mm · active ' +
      num(o.w, 3) +
      ' × ' +
      num(o.h, 3) +
      ' mm · ' +
      o.res +
      ' × ' +
      Math.round(o.res / o.aspect) +
      ' px nominal · ' +
      fieldAngle(o.X) +
      ' × ' +
      fieldAngle(o.Y) +
      ' · aim ' +
      az((bearings(s)[cameraIndex()] ?? s.bearing) + c.pan) +
      ' / ' +
      ang(c.pitch, 4)
  )
  for (const k of ['f', 'crop', 'pan', 'pitch', 'roll'])
    if ($('in-' + k) && document.activeElement !== $('in-' + k))
      $('in-' + k).value = +num(cam()[k] / (k === 'f' || k === 'crop' ? 1 : rad), 6)
}
function refresh() {
  panels()
  redraw()
}
function pause() {
  playing = false
  text('play', '▶')
  $('play').setAttribute('aria-label', 'Play')
}
function frame(now) {
  if (!playing) return
  s.t = advance(s, (now - prev) / 1000)
  prev = now
  if (s.t >= duration(s)) pause()
  redraw()
  if (playing) requestAnimationFrame(frame)
}
$('play').onclick = () => {
  if (playing) {
    pause()
    redraw()
    return
  }
  if (s.t >= duration(s)) s.t = 0
  prev = performance.now()
  playing = true
  text('play', 'Ⅱ')
  $('play').setAttribute('aria-label', 'Pause')
  requestAnimationFrame(frame)
}
function seek(t) {
  pause()
  s.t = clamp(t, 0, duration(s))
  redraw()
}
$('seek').oninput = (e) => seek(+e.target.value)
$('rate').onchange = (e) => {
  s.rate = +e.target.value
}
$('restart').onclick = () => seek(0)
$('back').onclick = () => seek(s.t - 1)
$('next').onclick = () => seek(s.t + 1)
$('jump').onclick = () => {
  const t = (20000 - s.start) / s.speed
  if (t < 0 || t > duration(s)) notice('20 km is outside this run. Adjust start or speed.')
  else seek(t)
}
$('height').onchange = (e) => {
  const h = e.target.valueAsNumber
  if (h >= 0.1 && h <= 300) {
    s.H = h
    notice()
    redraw()
  } else {
    e.target.value = s.H
    notice('Eye height must be 0.1–300 m.')
  }
}
$('raise').oninput = (e) => {
  s.H = +(0.1 + 299.9 * (e.target.value / 1000) ** 2).toFixed(3)
  redraw()
}
function lightModel(refracted) {
  return (s.model < 2 ? 0 : 2) + Number(refracted)
}
for (const [id, fn] of Object.entries({
  sphere: (i) => i % 2,
  plane: (i) => 2 + (i % 2),
  straight: () => lightModel(false),
  bent: () => lightModel(true)
})) {
  $(id).onclick = () => {
    s.model = fn(s.model)
    redraw()
  }
}
$('zoom').oninput = (e) => {
  const p = profiles[cam().profile]
  cam().f = p.stops
    ? p.stops[Math.round((e.target.value / 1000) * (p.stops.length - 1))]
    : p.lo * (p.hi / p.lo) ** (e.target.value / 1000)
  link()
  redraw()
}
$('maxZoom').onclick = () => {
  cam().f = profiles[cam().profile].hi
  link()
  redraw()
}
$('cropZoom').onchange = (e) => {
  cam().crop = +e.target.value
  link()
  redraw()
}
$('level').onclick = () => {
  for (const i of viewIds()) {
    s.cameras[i].pitch = 0
    s.cameras[i].roll = 0
  }
  redraw()
}
$('aim').onclick = () => {
  for (const i of viewIds()) s.cameras[i].pitch = solution().hz.angle
  redraw()
}
$('fit').onclick = () => {
  const c = fleet() ? s.cameras[3] : cam()
  const f = fit(
    c,
    ships().map((i) => s.ships[i]),
    s.spacing,
    models.map((_, i) => solution(i)),
    heading(),
    mediaMode() ? media.aspect() : null
  )
  if (!f.f) {
    notice('Needs ' + fieldAngle(f.x) + ' × ' + fieldAngle(f.y) + '. Reduce crop zoom or choose a wider lens.')
    return
  }
  Object.assign(c, { f: f.f, pan: f.pan, pitch: f.pitch, roll: 0 })
  if (fleet()) s.group = true
  notice('Fitted at ' + num(f.f, 2) + ' mm with 5% on each edge. Framing now holds.')
  refresh()
}
$('group').onclick = () => {
  s.group = true
  notice()
  refresh()
}
$('three').onclick = () => {
  s.group = false
  notice()
  refresh()
}
for (const b of all('[data-mode]'))
  b.onclick = () => {
    pause()
    media.pause()
    notice()
    if (fleet() && b.dataset.mode === 'solo') s.range = range(s)
    s.mode = b.dataset.mode
    selected = 1
    if (mediaMode()) tab = 5
    refresh()
  }
function bindFinders() {
  for (const el of all('.finder')) {
    const i = +el.dataset.view
    let drag
    function move(dx, dy) {
      if (locked()) return
      const c = s.cameras[i],
        o = optics(c, frameAspect())
      c.pan = clamp(c.pan + dx * o.X, -Math.PI, Math.PI)
      c.pitch = clamp(c.pitch + dy * o.Y, -80 * rad, 80 * rad)
      redraw()
    }
    el.onpointerdown = (e) => {
      if (locked()) return
      if (i < 3 && selected !== i) {
        selected = i
        refresh()
      }
      drag = [e.clientX, e.clientY]
      el.setPointerCapture(e.pointerId)
    }
    el.onpointermove = (e) => {
      if (!drag) return
      move((drag[0] - e.clientX) / el.clientWidth, (e.clientY - drag[1]) / el.clientHeight)
      drag = [e.clientX, e.clientY]
    }
    el.onlostpointercapture = el.onpointerup = () => (drag = null)
    el.onkeydown = (e) => {
      const k = e.shiftKey ? 0.001 : 0.02
      if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        move(
          k * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
          k * ((e.key === 'ArrowUp') - (e.key === 'ArrowDown'))
        )
      }
    }
  }
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !e.repeat && e.target.matches('body,.finder')) {
    e.preventDefault()
    $('play').click()
  }
})
$('about').onclick = $('help').onclick = () => {
  text('notices', $('licenses').textContent)
  $('guide').showModal()
}
function reset(next = defaults()) {
  pause()
  media.clear()
  s = next
  customAir = matchingPreset() ? undefined : s.air
  tab = 0
  selected = 1
  notice()
}
$('reset').onclick = () => {
  reset()
  refresh()
}
$('hope').onclick = () => {
  reset()
  tab = 5
  media.hope()
  refresh()
}
$('save').onclick = () => {
  pause()
  media.pause()
  redraw()
  const results = models.map((name, i) => {
    const f = solution(i)
    return { name, ...report(f), landmarks: ships().map((j) => landmarks(f, s.ships[j], heading())) }
  })
  const record = {
    version: 1,
    references: {
      radius: 'JPL mean rounded to 6371000 m',
      optics: 'Ciddor 1996 · 633 nm · 450 ppm',
      vessels: s.ships.map((v) => types[v.id][1]),
      cameraProfiles: s.cameras.map((c) => profiles[c.profile].name),
      sources: 'README.md, HOPE_COVE.md'
    },
    units: 'm, s, rad, Pa, °C, RH %, K/km, sensor and f in mm',
    scenario: s,
    media: media.export(),
    results
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' }))
  a.download = 'Ship-Horizon.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
$('load').onclick = () => $('config').click()
function validate(r) {
  const v = r.scenario
  function shape(a, b) {
    if (b && typeof b === 'object') return a && Object.keys(b).every((k) => shape(a[k], b[k]))
    return typeof a === typeof b && (typeof b !== 'number' || Number.isFinite(a))
  }
  if (
    r.version !== 1 ||
    !shape(v, defaults()) ||
    !['fleet', 'solo', 'media'].includes(v.mode) ||
    !models[v.model] ||
    v.cameras.length !== 6 ||
    v.ships.length !== 3 ||
    !v.ships.every(validHull) ||
    v.H < 0.1 ||
    v.H > 300 ||
    v.t < 0 ||
    v.t > duration(v) ||
    ![1, 10, 60, 300].includes(v.rate) ||
    ![0, 1, 2].includes(v.look.quality)
  )
    throw Error()
  for (const [obj, rows] of [
    [v, [...fleetRows, ...singleRows]],
    [v.air, airRows]
  ])
    for (const [k, , l, h, u = 1] of rows) if (obj[k] < l * u || obj[k] > h * u) throw Error()
  for (const c of v.cameras) {
    const p = profiles[c.profile]
    if (
      !p ||
      c.f < p.lo ||
      c.f > p.hi ||
      (p.stops && !p.stops.includes(c.f)) ||
      Math.abs(c.pitch) > 80 * rad ||
      Math.abs(c.roll) > Math.PI ||
      Math.abs(c.pan) > Math.PI ||
      !validCrop(c.crop) ||
      c.w < 4 ||
      c.w > 70 ||
      c.h < 3 ||
      c.h > 48
    )
      throw Error()
  }
  atmosphere(v.air)
  media.validate(r.media)
}
$('config').onchange = async (e) => {
  try {
    const r = JSON.parse(await e.target.files[0].text())
    validate(r)
    reset(r.scenario)
    media.restore(r.media)
    if (mediaMode()) tab = 5
    refresh()
  } catch {
    notice('Cannot open this run. Choose an unmodified Ship Horizon JSON file.')
  }
  e.target.value = ''
}
window.addEventListener('resize', redraw)
init()
refresh()
