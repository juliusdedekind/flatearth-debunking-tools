import { $, input, icon, esc, fmt, diagram, pathFor, scales, type View } from './display'
import { createMap, mapCredits, stationName } from './map'
import { type RecordData, records, version } from './records'
import { defaults, changes, bounds, modelName, solver, type Settings } from './settings'
import { baseline, geometric, rad } from './geometry'
import { trace } from './trace'
import { atmosphere } from './air'
import { openEditor } from './forms'
import { method, sources } from './evidence'
import { panel, compare, profile, profileTable, board, verdict, quantities, sweepTable } from './panels'
import { type Result, type SweepRow, type SweepKey } from './solver'
import { run } from './run'
import { draw3D, dispose3D } from './three'
import { saveMenu, readHash, credits } from './files'
type State = { s: Settings; v: View }
const startCamera = () => ({ active: false, mode: 'Orbit', zoom: 1, az: 0, el: 14 })
const fresh = (r: RecordData): State => ({
  s: defaults(r),
  v: { pair: [0, 1], real: false, marker: 50, camera: startCamera(), branches: [0, 0, 0, 0] }
})
const sessions = records.map((r) => ({ now: fresh(r), history: [] as State[] }))
let id = 5,
  r = records[id],
  { s, v } = sessions[id].now,
  D = r.D,
  res: Result
let tab = 'compare',
  review = 0,
  tour = -1,
  busy = false,
  mode3d = false,
  prior = '',
  error3D = ''
const current = () => sessions[id]
const pressed = (el: HTMLElement, on: boolean) => el.setAttribute('aria-pressed', String(on))
const text = (key: string, t: string) => ($(key).textContent = t)
function modal(title: string, html: string) {
  text('infoTitle', title)
  $('body').innerHTML = html
  const d = $<HTMLDialogElement>('info')
  d.showModal()
  d.scrollTop = 0
}
document
  .querySelectorAll<HTMLElement>('[data-ico]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.ico!)))
document
  .querySelectorAll<HTMLElement>('[data-close]')
  .forEach((b) => (b.onclick = () => b.closest('dialog')!.close()))
$('run').innerHTML = records
  .map(
    (rec, i) =>
      `<option value="${i}">${rec.id} · ${rec.source.site} · ${rec.from} → ${rec.to} · ${rec.source.run_time_local || 'Evening'}</option>`
  )
  .join('')
$('quantity').innerHTML = Object.entries(quantities)
  .map(([k, l]) => `<option value="${k}">${l}</option>`)
  .join('')
text('version', solver + ' · Data ' + version)
// Keep one source of bounds and step sizes for both input methods.
const cameraFields = ['zoom', 'orbitAngle', 'orbitElev']
for (const key of [...cameraFields, 'range']) {
  const slider = input(key)
  const number = slider.cloneNode() as HTMLInputElement
  number.id = key + 'Number'
  number.type = 'number'
  number.required = true
  number.setAttribute('aria-label', slider.labels![0].textContent!.trim())
  slider.after(number)
  number.oninput = (event) => event.stopPropagation()
  number.onchange = () => {
    if (!number.checkValidity()) {
      number.value = slider.value
      return
    }
    slider.value = number.value
    slider.dispatchEvent(new Event('input', { bubbles: true }))
  }
}
const stationMap = createMap()
$('mapCredit').onclick = () => modal('Station map', mapCredits)
function record() {
  const f = r.source,
    ut = id >= 7
  input('run').value = String(id)
  stationMap.show(r)
  $('report').innerHTML =
    `<div class="recordHead"><span class="cap">Reported sighting · ${r.id}</span>
 <button data-act="source" class="link">${ut ? 'Video record' : 'FECORE p. ' + [24, 35, 50, 63, 75, 85, 96][id]} ${icon('book')}</button></div>
 <h2>${ut ? 'Flashes reported' : 'Blue laser seen'} at ${esc(stationName(r.to, f.observer_site))}</h2>
 <span class="muted">${esc(f.site)} · ${f.date_local} · ${f.run_time_local ? f.run_time_local + ' local' : 'Evening, exact time unknown'}</span>
 <div class="stats">${[
   ['Reported range', f.reported_distance + ' ' + f.reported_units],
   ['Laser height', ut ? '≈ 5 ft' : fmt(r.a, 2) + ' m'],
   ['Camera height', ut ? '≈ 5 ft' : fmt(r.b, 2) + ' m']
 ]
   .map(([label, value]) => `<div class="metric"><small>${label}</small><strong>${value}</strong></div>`)
   .join('')}</div>`
}
function status(msg: string) {
  busy = !!msg
  text('progress', msg)
  $<HTMLButtonElement>('share').disabled = busy
  $<HTMLButtonElement>('sweep').disabled = busy
  $('pair')
    .querySelectorAll('select')
    .forEach((select) => (select.disabled = busy))
  $('pair').setAttribute('aria-busy', String(busy))
}
function controls() {
  pressed($('find'), !s.fixed)
  pressed($('fixed'), s.fixed)
  $<HTMLButtonElement>('undo').disabled = !current().history.length
  const arc = v.pair.some((i) => i >= 2) && s.model === 'arc'
  $('try').innerHTML = icon('bend') + (arc && !s.fixed ? 'Restore straight light' : 'Try a bent path')
  const quick = (key: 'k' | 'pitch' | 'yaw', title: string) =>
    `<label>${title} <input id="quick${key}" data-quick="${key}" type="number" min="${bounds[key][0]}" max="${bounds[key][1]}" step="any" value="${Number(s[key].toPrecision(11))}"></label>`
  const alt = +r.source.observer_height_summary_m
  const extra =
    (arc
      ? `<b>Illustrative arc</b> <input aria-label="Downward curvature k" type="range" min="-1" max="3" step=".001" id="kslide" value="${s.k}">${quick('k', 'k')}<span>Grazing estimate ${fmt(res?.base.k, 6)} · k = downward curvature × 6,371 km</span>`
      : '') +
    (s.fixed
      ? `${quick('pitch', 'Pitch (°)')}${quick('yaw', 'Right (°)')}<button data-act="level">Launch level</button>`
      : '') +
    (alt && alt !== r.b
      ? `<b>Camera height</b><button data-height="${r.b}" aria-pressed="${s.b === r.b}">Narrative · ${fmt(r.b, 2)} m</button><button data-height="${alt}" aria-pressed="${s.b === alt}">Summary · ${fmt(alt, 2)} m</button>`
      : '')
  $('fast').innerHTML = extra ? '<div class="row">' + extra + '</div>' : ''
  const ch = changes(r, s)
  $('edits').hidden = !ch.length
  text('edits', 'Working assumptions • ' + ch.join('  ·  '))
}
function summary() {
  return (
    v.pair
      .map((i) => modelName(s, i) + ' — ' + verdict(res.cells[i], pathFor(res.cells[i], i, v), s, i))
      .join(' / ') +
    ' · Sphere shortfall ' +
    fmt(res.base.short) +
    ' m'
  )
}
function load() {
  ;({ s, v } = current().now)
  r = records[id]
  D = s.reported ? r.reported : r.D
  mode3d = v.camera.active
  input('camera').value = v.camera.mode
  input('zoom').value = String(v.camera.zoom)
  input('orbitAngle').value = String(v.camera.az)
  input('orbitElev').value = String(v.camera.el)
  record()
  controls()
  status('Calculating ' + r.id + '… Previous results remain visible until this run settles.')
  run(
    { s, D },
    undefined,
    (data) => {
      res = data as Result
      status('')
      controls()
      render()
      text('announce', r.id + ' · ' + summary())
    },
    failure
  )
}
function failure(reason: string) {
  status('Calculation stopped. Previous results only. ' + reason)
}
function apply(next: Settings, open?: number[], nv?: View) {
  if (!nv) tour = -1
  const session = current()
  prior = !busy && res ? summary() : ''
  session.history.push(structuredClone(session.now))
  if (session.history.length > 60) session.history.shift()
  session.now = { s: next, v: nv ?? { ...v, pair: open ?? v.pair, branches: [0, 0, 0, 0] } }
  load()
}
function choose(i: number) {
  id = i
  tour = -1
  prior = ''
  review = 0
  load()
}
function open(section = 'rig') {
  openEditor(r, s, section, (next) => {
    const pair = next.model !== s.model || (next.model !== 'arc' && section === 'air') ? [2, 3] : v.pair
    apply(next, pair)
  })
}
function draw() {
  if (!res || busy) return
  for (const key of cameraFields) input(key + 'Number').value = input(key).value
  const W = Math.max(360, Math.round($('draw' + v.pair[0]).clientWidth))
  const scale = scales(s, D, res, v, W)
  if (mode3d) {
    try {
      draw3D(s, D, res, v, scale.exaggeration)
    } catch {
      mode3d = false
      error3D = 'WebGL unavailable. Section and data remain available. '
      dispose3D()
    }
  }
  v.camera = {
    active: mode3d,
    mode: input('camera').value,
    zoom: +input('zoom').value,
    az: +input('orbitAngle').value,
    el: +input('orbitElev').value
  }
  if (!mode3d)
    for (const i of v.pair) $('draw' + i).innerHTML = diagram(i, r, s, D, res, v, W, tab === 'profiles')
  pressed($('section'), !mode3d)
  pressed($('orbit'), mode3d)
  $('threeTools').hidden = !mode3d
  text(
    'scale',
    error3D +
      fmt(D / 1000) +
      ' km · ' +
      (s.reported ? 'Reported' : 'WGS84') +
      ' · ' +
      (v.real ? 'True scale' : fmt(scale.exaggeration, 1) + '× vertical')
  )
  text('trueScale', v.real ? 'Exaggerate' : 'True scale')
}
function render() {
  dispose3D()
  $('pair').innerHTML = v.pair.map((i) => panel(i, s, res, v)).join('')
  draw()
  const selected = v.pair.map((i) => res.cells[i])
  const cross = v.pair.some((i) => i >= 2),
    anyUnresolved = selected.some((c) => c.issue || !c.paths.length)
  const msg = anyUnresolved
    ? 'A search limit or missing input leaves this comparison open. Inspect path details before drawing a conclusion.'
    : s.fixed
      ? 'Both models use the same launch. Finding the signal by adjusting aim does not establish a level beam. Check the vertical and lateral offsets.'
      : cross
        ? (s.model === 'arc' ? 'The arc is a geometry example. ' : 'These air profiles are assumptions. ') +
          (selected.some((c) => c.paths.some((p) => p.status === 'connected'))
            ? 'A clear path shows what is possible under the selected assumptions. '
            : 'These paths meet water. ') +
          'The field record cannot establish the path that night.'
        : res.base.short >= 0
          ? 'The straight line meets water on the sphere and clears the plane. Seeing the light alone cannot tell us whether its path was straight.'
          : 'A straight line clears both surfaces at these heights. The sighting alone cannot distinguish them.'
  $('takeaway').innerHTML =
    icon('info') +
    `<div><b>What follows?</b><p>${msg}</p></div><button data-act="method">Check the method ${icon('arrow')}</button>`
  $('compact').innerHTML = v.pair
    .map((i) => {
      const c = res.cells[i],
        p = pathFor(c, i, v)
      return '<div><b>' + modelName(s, i) + '</b><br>' + verdict(c, p, s, i) + '</div>'
    })
    .join('')
  $('history').hidden = !prior || prior === summary()
  $('history').innerHTML = '<b>Previous</b> · ' + esc(prior) + '<br><b>Current</b> · ' + esc(summary())
  $('sCell').innerHTML = res.cells
    .map((c, i) => `<option value="${i}">${modelName(s, i)}</option>`)
    .join('')
  input('sCell').value = String(v.pair[0])
  text('sweepResult', '')
  guide()
  pane()
}
function pane() {
  document.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => pressed(b, b.dataset.tab === tab))
  document.querySelectorAll<HTMLElement>('.pane').forEach((b) => (b.hidden = b.id !== tab))
  if (!res || busy) return
  if (tab === 'compare') $('compare').innerHTML = compare(res, v, s, D)
  if (tab === 'method') $('method').innerHTML = method(r, s, D, review)
  if (tab === 'beam') $('beam').innerHTML = board(s, res, v)
  if (tab === 'profiles') {
    showCharts()
    $('samples').innerHTML = profileTable(s, D, res, v)
  }
}
function showCharts() {
  input('rangeNumber').value = input('range').value = String(v.marker)
  text('distance', fmt((v.marker * D) / 100000) + ' km')
  $('charts').innerHTML = v.pair
    .map((i) => profile(s, D, res.cells[i], v, i, input('quantity').value as keyof typeof quantities))
    .join('')
}
function activate(name: string, scroll = false) {
  tab = name
  pane()
  draw()
  if (scroll) $('tabs').scrollIntoView({ block: 'start' })
}

function guide() {
  $('guide').hidden = tour < 0
  if (tour < 0) return
  const steps = [
    [
      'Read the report',
      'FECORE reports a blue light at T4, 40.14 km away. Grant a direct sighting for this test. The observer did not record its path.'
    ],
    [
      'Inspect the straight line',
      'The sphere blocks the straight chord. At halfway the construction is 29.407 m below water. To reach the grazing line the receiver would have to rise by 89.454 m.'
    ],
    [
      'Try a bent path',
      'Hold the endpoints fixed and solve again for aim. The short arc with k = 0.95 clears by 0.549 m. This is an illustration, without evidence for these conditions that night.'
    ],
    [
      'What does this rule out?',
      'A direct sighting conflicts with straight light and the sphere together. Could the team have measured the launch angle and vertical air profile? Explore Test a fixed aim to see why pointing matters.'
    ]
  ]
  $('guide').innerHTML =
    `<b>${tour + 1} of 4 · ${steps[tour][0]}</b><p>${steps[tour][1]}</p><div class="row"><button data-act="back" ${tour === 0 ? 'disabled' : ''}>Back</button><button data-act="next" class="primary">${tour === 3 ? 'Finish' : 'Next'}</button><button data-act="skip">Skip walkthrough</button></div>`
}
function showStep(n: number) {
  if (n > 3 || n < 0) {
    tour = -1
    guide()
    return
  }
  if (id !== 5) choose(5)
  tab = 'compare'
  tour = n
  const base = fresh(records[5])
  if (n >= 2) base.v.pair = [0, 2]
  apply(base.s, undefined, base.v)
  $('guide').scrollIntoView({ block: 'nearest' })
}
function action(act: string) {
  switch (act) {
    case 'source':
      modal('Reported observation · ' + r.id, sources(r))
      break
    case 'level':
      apply({ ...s, fixed: true, pitch: 0, yaw: 0 }, [0, 1])
      break
    case 'try':
      apply({ ...s, fixed: false, beam: false, k: 0.95, model: 'arc' }, [0, 2])
      break
    case 'air':
    case 'optics':
    case 'light':
      open(act)
      return
    case 'method':
    case 'compare':
      activate(act, true)
      return
    case 'back':
      showStep(tour - 1)
      return
    case 'next':
      showStep(tour + 1)
      return
    case 'skip':
      showStep(-1)
      return
  }
  if (act === 'level' || act === 'try') $('pair').scrollIntoView({ block: 'nearest' })
}
function reverse(i: number, j: number) {
  const path = res.cells[i].paths[j]
  const scene = { a: s.a, b: s.b, D, sphere: i % 2 === 0 }
  const swap = { ...s, a: s.b, b: s.a }
  const physical = i >= 2 && s.model !== 'arc'
  const back = physical
    ? trace(
        scene,
        atmosphere({ ...s, wavelength: s.wavelength || 633 }, D, 2),
        s.model === 'bislin',
        -path.end.angle,
        0,
        80,
        true
      )
    : geometric({ ...scene, a: s.b, b: s.a }, i < 2 ? 0 : s.k, -path.end.angle)
  if (back.status !== 'board') {
    modal('Reverse path', 'Reverse verification unresolved.')
    return
  }
  if (physical) {
    back.points = back.points.map((pt) => ({ ...pt, d: D - pt.d }))
    back.min = { ...back.min, d: D - back.min.d }
    back.end = back.points.at(-1)!
  }
  back.status = 'connected'
  const result = {
    base: baseline({ ...swap, D }),
    cells: res.cells.map((c, k) => (k === i ? { ...c, paths: [back] } : c))
  }
  const reverseView = { ...v, pair: [i], branches: [0, 0, 0, 0] }
  modal(
    'Reverse path · ' + modelName(s, i),
    `<p>Launch from ${r.to} toward ${r.from} through the same stationary medium. This is a reciprocity check. The selected field report stays unchanged.</p>
 ${diagram(i, { ...r, from: r.to, to: r.from }, swap, D, result, reverseView, 544, false)}
 <p>Reverse pitch ${fmt(back.pitch / rad, 6)}° · recovered look-back ${fmt(-back.end.angle / rad, 6)}° · forward pitch ${fmt(path.pitch / rad, 6)}°. Height residual ${Math.abs(back.end.h - s.a).toExponential(2)} m.</p>
 <p>Two sightings by different emitters at unknown times cannot by themselves establish this controlled reversal.</p>`
  )
}
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button')
  if (!b) return
  const d = b.dataset
  if (d.tab) activate(d.tab)
  if (d.act) action(d.act)
  if (d.height) {
    apply({ ...s, b: +d.height })
    document
      .querySelector<HTMLButtonElement>('[data-height="' + d.height + '"]')
      ?.focus({ preventScroll: true })
  }
  if (d.step) {
    review = +d.step
    pane()
    document
      .querySelector<HTMLButtonElement>('[data-step="' + review + '"]')
      ?.focus({ preventScroll: true })
  }
  if (d.cell && !busy) {
    const i = +d.cell
    if (v.pair.includes(i)) v.pair = [v.pair[1], v.pair[0]]
    else v.pair = [v.pair[1], i]
    controls()
    render()
    document.querySelector<HTMLButtonElement>('[data-cell="' + i + '"]')?.focus({ preventScroll: true })
  }
  if (d.reverse && !busy) reverse(+d.reverse, Number(d.branch))
  if (d.aim && !busy) {
    const i = +d.aim,
      p = res.cells[i].paths[Number(d.branch ?? v.branches[i])] ?? res.cells[i].paths[0]
    if (p?.status === 'connected')
      apply({ ...s, fixed: true, pitch: p.pitch / rad, yaw: p.yaw / rad }, i < 2 ? [0, 1] : [2, 3])
  }
})
$('run').onchange = () => choose(+input('run').value)
$('undo').onclick = () => {
  const old = current().history.pop()
  if (old) {
    tour = -1
    prior = ''
    current().now = old
    load()
  }
}
$('reset').onclick = () => {
  tour = -1
  const f = fresh(r)
  apply(f.s, undefined, f.v)
}
$('find').onclick = () => apply({ ...s, fixed: false, beam: false })
$('fixed').onclick = () => apply({ ...s, fixed: true })
$('try').onclick = () => {
  if (v.pair.some((i) => i >= 2) && s.model === 'arc' && !s.fixed) apply({ ...s }, [0, 1])
  else action('try')
}
$('inspect').onclick = () => open()
$('tour').onclick = () => showStep(0)
$('fast').onchange = (e) => {
  const el = e.target as HTMLInputElement
  const key = el.dataset.quick ?? (el.id === 'kslide' ? 'k' : '')
  if (!key) return
  if (!el.value || !el.reportValidity()) {
    el.value = String(s[key as 'k' | 'pitch' | 'yaw'])
    return
  }
  const prev = el.id
  apply({ ...s, [key]: el.valueAsNumber })
  $(prev)?.focus({ preventScroll: true })
}
$('fast').oninput = (e) => {
  const t = e.target as HTMLInputElement
  if (t.id === 'kslide') input('quickk').value = t.value
}
$('pair').onchange = (e) => {
  if (busy) return
  const el = e.target as HTMLSelectElement
  if (el.dataset.path !== undefined) {
    v.branches[+el.dataset.path] = +el.value
    render()
  }
}
$('range').oninput = () => {
  if (!busy) {
    v.marker = +input('range').value
    showCharts()
    draw()
  }
}
$('quantity').onchange = () => {
  if (!busy) showCharts()
}
$('trueScale').onclick = () => {
  v.real = !v.real
  draw()
}
$('orbit').onclick = () => {
  mode3d = true
  error3D = ''
  draw()
}
$('section').onclick = () => {
  mode3d = false
  dispose3D()
  draw()
}
$('threeTools').oninput = draw
$('resetView').onclick = () => {
  stationMap.fit()
  v.real = false
  v.marker = 50
  input('camera').value = 'Orbit'
  input('zoom').value = '1'
  input('orbitAngle').value = '0'
  input('orbitElev').value = '14'
  mode3d = false
  dispose3D()
  draw()
  pane()
}
let redraw: number
window.addEventListener('resize', () => {
  cancelAnimationFrame(redraw)
  redraw = requestAnimationFrame(draw)
})
$('sKey').onchange = () => {
  const k = input('sKey').value
  input('lo').value = k === 'pitch' ? '-.2' : k === 'layer' ? '10' : '.1'
  input('hi').value = k === 'pitch' ? '.2' : k === 'vertical' ? '1' : k === 'layer' ? '20' : '100'
}
$('sweep').onclick = () => {
  const key = input('sKey').value as SweepKey,
    cell = +input('sCell').value,
    lo = input('lo').valueAsNumber,
    hi = input('hi').valueAsNumber
  const [min, max] = key === 'layer' ? [-40, 50] : bounds[key]
  const err = (msg: string) => text('sweepResult', msg)
  if (!(min <= lo && lo < hi && hi <= max))
    return err('Enter increasing values between ' + min + ' and ' + max + '.')
  if (key === 'layer' && (cell < 2 || s.model === 'arc'))
    return err('Choose a profile model and its column.')
  if (key === 'pitch' && !s.fixed) return err('Select Test a fixed aim first.')
  if (key === 'vertical' && (!s.beam || !s.fixed || !res.cells[cell].beam?.dots.length))
    return err('Apply assumed beam settings with a surviving footprint first.')
  const title =
    (key === 'vertical' ? 'Surviving height' : s.fixed ? 'Vertical miss' : 'Minimum clearance') +
    ' (m) · ' +
    modelName(s, cell)
  status('Calculating sweep… Previous comparison shown. Change run or reset to cancel.')
  run(
    { s, D },
    { key, cell, lo, hi },
    (data) => {
      status('')
      $('sweepResult').innerHTML = sweepTable(data as SweepRow[], title)
      draw()
    },
    failure
  )
}
$('about').onclick = () => modal('Equations, sources & credits', credits())
function restore(index: number, next: State) {
  if (index !== id) choose(index)
  tour = -1
  apply(next.s, undefined, next.v)
}
$('share').onclick = () => {
  if (!busy) saveMenu(modal, r, s, v, D, res, restore)
}
load()
if (location.hash) readHash(restore, (msg) => modal('Could not load settings', esc(msg)))
