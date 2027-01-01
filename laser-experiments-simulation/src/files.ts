import { boardHeight } from './geometry'
import { atmosphere } from './air'
import { records, version, type RecordData } from './records'
import { solver, modelName, validate, changes, type Settings } from './settings'
import { type Result, profileRows } from './solver'
import { type View, diagram, pathFor, fmt, badge, esc, $, input, scales } from './display'
import { verdict } from './panels'
import { rad } from './geometry'
type Restore = (index: number, next: { s: Settings; v: View }) => void
function parse(text: string, restore: Restore) {
  if (text.length > 100000) throw Error('Settings exceed the size limit.')
  const value = JSON.parse(text)
  const { run, dataset, model, s, v, format } = value
  if (format !== 1 || dataset !== version || model !== solver)
    throw Error('This file requires another dataset or solver version.')
  const index = records.findIndex((rec) => rec.id === run)
  if (index < 0) throw Error('Unknown record.')
  validate(s, records[index])
  if (s.model !== 'arc')
    atmosphere(
      { ...s, wavelength: s.wavelength || 633 },
      s.reported ? records[index].reported : records[index].D,
      2
    )
  const cam = v?.camera
  if (
    !cam ||
    typeof cam.active !== 'boolean' ||
    !['Orbit', 'Source', 'Receiver', 'Impact'].includes(cam.mode) ||
    ![cam.az, cam.el, cam.zoom].every(Number.isFinite) ||
    Math.abs(cam.az) > 180 ||
    cam.el < -15 ||
    cam.el > 89 ||
    cam.zoom < 1 ||
    cam.zoom > 12
  )
    throw Error('Invalid camera settings.')
  if (
    !v ||
    !Array.isArray(v.pair) ||
    v.pair.length !== 2 ||
    v.pair[0] === v.pair[1] ||
    v.pair.some((i: number) => !Number.isInteger(i) || i < 0 || i > 3) ||
    !Array.isArray(v.branches) ||
    v.branches.length !== 4 ||
    v.branches.some((i: number) => !Number.isInteger(i) || i < 0 || i > 1024) ||
    !Number.isInteger(v.marker) ||
    v.marker < 0 ||
    v.marker > 100 ||
    typeof v.real !== 'boolean' ||
    (s.beam && !s.fixed)
  )
    throw Error('Invalid comparison settings.')
  restore(index, {
    s,
    v: { pair: v.pair, branches: v.branches, marker: v.marker, real: v.real, camera: cam }
  })
}
export function readHash(restore: Restore, fail: (msg: string) => void) {
  if (!location.hash.startsWith('#lab=')) return
  try {
    parse(decodeURIComponent(location.hash.slice(5)), restore)
  } catch (e) {
    fail((e as Error).message)
  }
}
function download(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
function csv(r: RecordData, s: Settings, D: number, res: Result) {
  const rows: unknown[][] = [
    [
      'run',
      'data',
      'solver',
      'reported_sighting',
      'reported_range_m',
      'reported_source_m',
      'reported_camera_m',
      'model_range_m',
      'model_a_m',
      'model_b_m',
      'model',
      'mode',
      'status',
      'limits',
      'branch',
      'pitch_deg',
      'yaw_deg',
      'arrival_deg',
      'min_height_m',
      'min_at_m',
      'mid_obstruction_sphere_m',
      'shortfall_sphere_m',
      'first_hit_m',
      'board_up_m',
      'board_right_m',
      'route_m',
      'height_m',
      'right_m',
      'elevation_rad',
      'temp_C',
      'gradient_K_per_m',
      'RH_percent',
      'pressure_Pa',
      'index',
      'curvature_per_m',
      'equivalent_k',
      'assumed_inputs',
      'source',
      'sample_kind'
    ]
  ]
  res.cells.forEach((c, i) => {
    for (const [j, p] of (c.paths.length ? c.paths : [undefined]).entries()) {
      const arrived = p?.status === 'board' || p?.status === 'connected'
      const lead = [
        r.id,
        version,
        solver,
        'reported light',
        r.reported,
        r.a,
        r.b,
        D,
        s.a,
        s.b,
        modelName(s, i),
        s.fixed ? 'assumed' : 'required',
        p?.status || badge(c),
        c.issue,
        j + 1,
        p ? p.pitch / rad : null,
        p ? p.yaw / rad : null,
        arrived ? -Math.asin(p.end.up) / rad : null,
        p?.min.h,
        p?.min.d,
        res.base.mid,
        res.base.short,
        p?.status === 'blocked' ? p.end.d : null,
        arrived ? boardHeight(p.end, i % 2 === 0) - s.b : null,
        arrived ? p.end.z : null
      ]
      const tail = [JSON.stringify(s), r.source.evidence]
      if (!p) {
        rows.push([...lead, ...Array(11).fill(null), ...tail, 'no path'])
        continue
      }
      for (const q of profileRows(s, D, p, i)) {
        if (q.h !== undefined)
          rows.push([
            ...lead,
            q.d,
            q.h,
            q.z,
            q.angle,
            q.t,
            q.g,
            q.rh,
            q.p,
            q.n,
            q.c,
            q.k,
            ...tail,
            'profile'
          ])
      }
      rows.push([
        ...lead,
        p.end.d,
        p.end.h,
        p.end.z,
        p.end.angle,
        ...Array(7).fill(null),
        ...tail,
        'endpoint'
      ])
    }
  })
  return rows
    .map((row) => row.map((v) => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(','))
    .join('\r\n')
}
async function png(r: RecordData, s: Settings, v: View, D: number, res: Result) {
  const canvas = document.createElement('canvas')
  canvas.width = 1800
  canvas.height = 840
  const ctx = canvas.getContext('2d')!
  ctx.scale(1.25, 1.25)
  const label = (str: string, x: number, y: number, size: number, color = '#12354a', w = 1350) => {
    ctx.fillStyle = color
    ctx.font = '600 ' + size + 'px Inter, sans-serif'
    ctx.fillText(str, x, y, w)
  }
  ctx.fillStyle = '#eff5f6'
  ctx.fillRect(0, 0, 1440, 672)
  label('Lake Laser Lab   /   ' + r.id + '   ·   ' + r.source.site, 32, 46, 27)
  label(
    'Reported sighting   ·   ' +
      r.from +
      ' → ' +
      r.to +
      '   ·   ' +
      r.source.date_local +
      '   ·   ' +
      (r.source.run_time_local || 'Evening, time unknown') +
      '   ·   ' +
      (r.id.startsWith('UT')
        ? 'Utah video ' + (r.id === 'UT-N' ? '08:46' : '06:05')
        : 'FECORE p. ' + [24, 35, 50, 63, 75, 85, 96][+r.id.slice(1) - 1]),
    32,
    80,
    17
  )
  label(
    'Model inputs   ' +
      fmt(D / 1000) +
      ' km   ·   ' +
      s.a +
      ' m → ' +
      s.b +
      ' m   ·   ' +
      (s.fixed ? 'Assumed pitch ' + s.pitch + '°, yaw ' + s.yaw + '°' : 'Aim solved for each connection') +
      '   ·   ' +
      fmt(scales(s, D, res, v, 680).exaggeration, 1) +
      '× vertical',
    32,
    114,
    16
  )
  for (const [j, i] of v.pair.entries()) {
    const x = 32 + j * 696,
      c = res.cells[i],
      p = pathFor(c, i, v)
    ctx.fillStyle = '#112c44'
    ctx.fillRect(x, 140, 680, 294)
    label(modelName(s, i) + '   ·   ' + badge(c, p), x + 20, 175, 21, 'white', 645)
    const img = new Image()
    img.src =
      'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(diagram(i, r, s, D, res, v, 680, false))
    await img.decode()
    ctx.drawImage(img, x, 196, 680, 230)
    label(verdict(c, p, s, i), x, 472, 20, '#12354a', 670)
    label(
      c.issue ||
        (p
          ? 'Launch ' +
            fmt(p.pitch / rad, 6) +
            '°   ·   Minimum ' +
            fmt(p.min.h) +
            ' m at ' +
            fmt(p.min.d / 1000) +
            ' km'
          : ''),
      x,
      507,
      15,
      '#12354a',
      666
    )
  }
  label(
    'Straight sphere   ·   Signed midpoint obstruction ' +
      fmt(res.base.mid) +
      ' m   ·   Receiver shortfall ' +
      fmt(res.base.short) +
      ' m',
    32,
    554,
    17
  )
  label(
    'Illustrative model comparison. Historical pointing, beam width and the air profile along the route remain unknown.',
    32,
    600,
    16
  )
  label(
    'Solver ' +
      solver +
      '  /  dataset ' +
      version +
      '   ·   Save the accompanying JSON to reproduce the full comparison.',
    32,
    635,
    14
  )
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error('Cannot render PNG'))))
  )
}
export function saveMenu(
  modal: (a: string, b: string) => void,
  r: RecordData,
  s: Settings,
  v: View,
  D: number,
  res: Result,
  restore: Restore
) {
  const json = JSON.stringify({
    format: 1,
    model: solver,
    dataset: version,
    run: r.id,
    units: 'm, degrees, nm, mm apertures, mrad spreads, °C, Pa, % RH, ppm',
    s,
    v,
    overrides: changes(r, s),
    range: s.reported ? 'reported' : 'WGS84',
    source: r.source.evidence
  })
  const name = 'Lake_Laser_' + r.id
  modal(
    'Save & share',
    `<p>Save settings to reproduce this comparison. The PNG shows the two sections, even in 3D mode. CSV contains numerical samples and all path statuses. Local photos stay private.</p>
 <div class="row"><button id="json" class="primary">Save JSON</button><button id="csv">Export CSV</button><button id="png">Export PNG</button></div>
 <label>Open a saved comparison<input id="import" type="file" accept=".json"></label>
 <div id="ioError" role="alert"></div>
 <h3>Share settings</h3><p>Append this fragment to the same version of the HTML. It contains no local path.</p>
 <textarea id="fragment" aria-label="Settings fragment" rows="2" readonly></textarea>
 <button id="copy">Copy fragment</button>
 <h3>Reference image</h3><p>Compare a local image alongside a section. Timing, lens calibration and registration are unknown. No quantitative overlay is applied.</p>
 <label>Local image<input type="file" accept="image/png,image/jpeg,image/webp" id="photo"></label><div class="pair" id="side"></div>`
  )
  $('json').onclick = () => download(new Blob([json], { type: 'application/json' }), name + '.json')
  $('csv').onclick = () =>
    download(new Blob([csv(r, s, D, res)], { type: 'text/csv;charset=utf-8' }), name + '.csv')
  $('png').onclick = async () => {
    try {
      download(await png(r, s, v, D, res), name + '.png')
    } catch (e) {
      $('ioError').textContent = String(e)
    }
  }
  $('import').onchange = async () => {
    try {
      const file = input('import').files?.[0]
      if (!file) return
      if (file.size > 100000) throw Error('Choose a settings file below 100 kB.')
      parse(await file.text(), restore)
      $<HTMLDialogElement>('info').close()
    } catch (e) {
      $('ioError').textContent = 'Current settings kept. ' + (e as Error).message
    }
  }
  input('fragment').value = '#lab=' + encodeURIComponent(json)
  $('copy').onclick = async () => {
    input('fragment').select()
    try {
      await navigator.clipboard.writeText(input('fragment').value)
      $('copy').textContent = 'Copied'
    } catch {
      $('ioError').textContent = 'Copy the selected fragment with your keyboard.'
    }
  }
  $('photo').onchange = () => {
    const f = input('photo').files?.[0]
    if (!f) return
    const img = new Image()
    img.alt = 'Local unregistered reference'
    img.src = URL.createObjectURL(f)
    $('side').innerHTML = diagram(v.pair[0], r, s, D, res, v, 480, false)
    $('side').prepend(img)
    img.onload = img.onerror = () => URL.revokeObjectURL(img.src)
  }
}
export const credits =
  () => `<p>Use the same WGS84 station distance D and water-relative heights a and b for both surfaces. Up is radial on the sphere (R = 6,371,000 m) and parallel on the plane. The map locates the rigs. Water is smooth and opaque. The drawing exaggerates height only.</p>
<h3>Three geometric tests</h3><p>At φ = D/R, midpoint obstruction is R − 2(R+a)(R+b)cos(φ/2)/(2R+a+b). The horizon arc is x = R acos(R/(R+a)). Beyond x, receiver shortfall is R sec((D−x)/R) − R − b. Level launch height is (R+a) sec φ − R. The approximate constant-bending threshold is 1 − 2R(√a+√b)²/D².</p>
<h3>Air and light</h3><p>Walter Bislin's <a href="https://walter.bislins.ch/bloge/index.asp?page=Simulation+of+Atmospheric+Refraction" target="_blank" rel="noopener">refraction simulator</a> and <a href="https://walter.bislins.ch/bloge/index.asp?page=Source+Code%3A+Refraction+Simulator" target="_blank" rel="noopener">source</a> inform the reference option. Interpolate shore values of 503 P/T² (0.0343 + dT/dh), using hPa, K and K/m. Multiply by cosine of elevation and divide by R. Positive bends down.</p>
<p>The physical option uses the <a href="https://doi.org/10.1364/AO.35.001566" target="_blank" rel="noopener">Ciddor phase index</a> and d(nu)/ds = ∇n. Only the transverse gradient bends the ray. Air temperature and humidity use monotone cubic interpolation. Pressure is hydrostatic. At the same height we blend shore states linearly with distance and assume lateral uniformity.</p>
<p>Offline archive · FECORE 2018 and the Great Salt Lake presentation. See Check the method for sources and corrections. No measured path or historical weather reconstruction is implied.</p>
<details><summary>Third-party notices</summary><pre>${esc($('notices').textContent)}</pre></details>`
