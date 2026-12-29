import { rad, models } from './rays.js'
import { landmarks, optics, pixel, profiles, fieldAngle, validCrop, maxCrop } from './cameras.js'
import { stamp, clamp, vessel } from './scenario.js'

const fileName = 'Large vessel over the horizon viewed from Hope Cove 20220704.mp4'
const initial = () => ({
  file: '',
  bytes: 0,
  w: 1280,
  h: 720,
  t: 0,
  pts: false,
  fps: 30,
  x: 0,
  y: 0,
  opacity: 50,
  split: 50,
  view: 'Overlay',
  lock: false,
  source: '',
  mastRow: -1,
  edgeRow: -1,
  pickError: 5,
  width: 100,
  range: 10000,
  span: 500,
  segments: [],
  hope: false
})
const modes = ['Overlay', 'Split', 'Side by side', 'Original', 'Prediction']
const n = (x) => Number(x).toFixed(2)
export function recordings({
  $,
  show,
  text,
  grid,
  box,
  table,
  row,
  notice,
  refresh,
  redraw,
  state,
  solution,
  pause
}) {
  let m = initial(),
    loaded = false,
    url,
    video = false,
    token = 0
  const film = $('film'),
    still = $('still'),
    cam = () => state().cameras[5],
    aspect = () => m.w / m.h
  $('mediaTools').innerHTML = `<div class="row">
  <input type="file" id="picker" accept="image/*,video/*" aria-label="Relink or choose a local recording">
  <select id="view" aria-label="Media comparison">${modes.map((x) => '<option>' + x + '</option>').join('')}</select>
  <label>Opacity <input type="range" id="opacity" min="0" max="100"></label>
  <button id="lock"></button><span id="fileState"></span></div>
  <div id="scrubRow" class="row"><button id="runClip">Play clip</button><button id="earlier" aria-label="Previous frame">−1f</button>
  <button id="later" aria-label="Next frame">+1f</button><input style="flex:1" type="range" min="0" step=".000001" id="scrub" aria-label="Clip seconds">
  <output id="clipTime"></output></div>`
  function clear() {
    token++
    film.pause()
    film.removeAttribute('src')
    film.load()
    still.removeAttribute('src')
    if (url) URL.revokeObjectURL(url)
    loaded = video = false
    m = initial()
    url = null
  }
  function hope() {
    const s = state()
    s.mode = 'media'
    s.range = 20000
    s.bearing = 270 * rad
    s.heading = -90 * rad
    s.H = 4.6
    s.ships[1] = vessel(5)
    Object.assign(m, {
      file: fileName,
      bytes: 227092593,
      hope: true,
      t: 1002.001,
      fps: 30000 / 1001,
      source: 'Gosport Flyer · notes + local MP4 · see HOPE_COVE.md',
      span: 766,
      width: 183,
      range: 20000,
      x: 53,
      mastRow: 224,
      edgeRow: 355
    })
    Object.assign(cam(), { f: 247, pitch: -0.07 * rad, roll: 0.58 * rad })
    calibrate()
    m.lock = true
    notice(
      'Hope Cove · trial at 16:42.001. Choose the original MP4 to overlay. The ship, range, level and framing remain hypotheses.'
    )
  }
  function calibrate() {
    const c = cam(),
      uncropped = optics({ ...c, crop: 1 }, aspect())
    const crop = (((m.span * m.range) / m.width) * uncropped.w) / (m.w * c.f)
    if (!validCrop(crop)) {
      notice('Required crop is ' + n(crop) + '×. Change optical zoom first to keep the crop between 1 and ' + maxCrop + '.')
      return
    }
    c.crop = crop
  }
  function timing() {
    text('clipTime', 'Clip ' + stamp(m.t) + (m.pts ? ' · PTS' : ' · approximate') + ' · independent of T+')
    $('scrub').value = m.t
    text('runClip', film.paused ? 'Play clip' : 'Pause clip')
    text(
      'frameNote',
      m.hope && Math.abs(m.t - 1002.001) > 0.016
        ? 'Different frame. The fitted scale and picks apply only at 16:42.001.'
        : ''
    )
  }
  function watch(id) {
    if (!film.requestVideoFrameCallback) return
    film.requestVideoFrameCallback((_, info) => {
      if (id !== token) return
      // Chromium can present a paused frame before the seeked event.
      // Ignore queued frames belonging to a previous seek.
      if (
        (!film.seeking && !film.paused) ||
        Math.abs(info.mediaTime - film.currentTime) <= Math.max(0.1, 1.1 / m.fps)
      ) {
        m.t = info.mediaTime
        m.pts = true
        timing()
      }
      watch(id)
    })
  }
  function seek(t) {
    film.pause()
    m.t = clamp(t, 0, Number.isFinite(film.duration) ? film.duration : 86400)
    m.pts = false
    if (loaded && video) film.currentTime = Math.min(film.duration, m.t + 0.00001)
    timing()
  }
  function attach(file) {
    if (!file) return
    if (!/^(video|image)\//.test(file.type)) {
      notice('Unsupported file. Select a photo, MP4 or WebM.')
      return
    }
    if (m.file && (m.file !== file.name || m.bytes !== file.size)) {
      notice(
        'This file differs from the saved reference. Choose the matching original or use Forget source first.'
      )
      return
    }
    pause()
    const id = ++token
    film.pause()
    loaded = false
    if (url) URL.revokeObjectURL(url)
    url = URL.createObjectURL(file)
    video = file.type.startsWith('video')
    const fail = () => {
      if (id !== token) return
      loaded = false
      notice(
        'Could not decode media or read timing. Try PNG, JPEG, WebM or a browser with H.264. The simulator still works.'
      )
      layout()
    }
    function ready(w, h) {
      if (id !== token) return
      if (!w || !h || (video && !Number.isFinite(film.duration))) return fail()
      loaded = true
      m.w = w
      m.h = h
      m.file = file.name
      m.bytes = file.size
      if (video) {
        $('scrub').max = film.duration
        watch(id)
        seek(m.t)
      }
      notice(m.hope ? 'Only the 16:42.001 frame is calibrated. See Alignment for assumptions.' : '')
      refresh()
    }
    if (video) {
      film.onerror = fail
      film.onloadedmetadata = () => ready(film.videoWidth, film.videoHeight)
      film.src = url
    } else {
      still.onerror = fail
      still.onload = () => ready(still.naturalWidth, still.naturalHeight)
      still.src = url
    }
  }
  film.ontimeupdate = () => {
    if (!film.requestVideoFrameCallback && loaded) {
      m.t = film.currentTime
      m.pts = false
      timing()
    }
  }
  film.onpause = film.onplay = timing
  $('picker').onchange = (e) => {
    attach(e.target.files[0])
    e.target.value = ''
  }
  window.addEventListener('dragover', (e) => e.preventDefault())
  window.addEventListener('drop', (e) => {
    e.preventDefault()
    if (state().mode !== 'media') document.querySelector('button[data-mode=media]').click()
    attach(e.dataTransfer.files[0])
  })
  $('view').onchange = (e) => {
    m.view = e.target.value
    redraw()
  }
  $('opacity').oninput = (e) => {
    m.opacity = +e.target.value
    layout()
  }
  $('divider').oninput = (e) => {
    m.split = +e.target.value
    layout()
  }
  $('runClip').onclick = () =>
    film.paused
      ? film.play().catch(() => notice('Playback failed. Check browser codec support.'))
      : film.pause()
  $('scrub').oninput = (e) => seek(+e.target.value)
  $('later').onclick = () => seek(m.t + 1 / m.fps)
  $('earlier').onclick = () => seek(m.t - 1 / m.fps)
  $('lock').onclick = () => {
    m.lock = !m.lock
    refresh()
  }
  function layout() {
    const side = m.view === 'Side by side',
      split = m.view === 'Split'
    const sim = $('sim'),
      src = $('source')
    show('still', loaded && !video)
    show('film', loaded && video)
    show('missing', !loaded)
    show('scrubRow', loaded && video)
    show('divider', split)
    $('view').value = m.view
    $('opacity').value = m.opacity
    $('divider').value = m.split
    text('lock', m.lock ? 'Unlock alignment' : 'Lock alignment')
    $('lock').setAttribute('aria-pressed', m.lock)
    text(
      'fileState',
      loaded ? m.w + ' × ' + m.h + ' · local' : m.file ? 'Relink ' + m.file : 'Drop a local image or video here'
    )
    src.style.cssText = 'width:' + (side ? '50%' : '100%')
    sim.style.width = side ? '50%' : '100%'
    sim.style.left = side ? '50%' : '0'
    sim.style.opacity = !loaded ? 1 : m.view === 'Original' ? 0 : m.view === 'Overlay' ? m.opacity / 100 : 1
    $('scene').style.transform = 'translate(' + (m.x * 100) / m.w + '%,' + (m.y * 100) / m.h + '%)'
    sim.style.overflow = 'hidden'
    sim.style.clipPath = split ? 'inset(0 0 0 ' + m.split + '%)' : 'none'
    sim.style.borderLeft = side ? '2px solid #60dfca' : ''
    $('overlays').style.cssText = side ? 'width:50%;left:50%' : m.view === 'Original' ? 'display:none' : ''
    timing()
  }
  function predictions() {
    const s = state(),
      c = cam()
    return models.map((name, i) => {
      const f = solution(i),
        marks = landmarks(f, s.ships[1], s.heading)
      const ys = (k) => marks[k].images.map((img) => pixel(marks[k].az, img.angle, c, m.w, m.h)[1] + m.y)
      const horizon = f.hz.angle == null ? null : pixel(0, f.hz.angle, c, m.w, m.h)[1] + m.y
      return { name, mast: ys(4), bridge: ys(3), deck: ys(1), horizon }
    })
  }
  function readouts() {
    if (!$('comparison')) return
    const fmt = (arr) => arr.map((x) => x.toFixed(1)).join(' / ') || '—'
    $('comparison').innerHTML = table(
      ['Prediction', 'Mast', 'Bridge', 'Aft deck', 'Horizon'],
      predictions()
        .map((p, i) =>
          row(
            [p.name, fmt(p.mast), fmt(p.bridge), fmt(p.deck), p.horizon == null ? '—' : fmt([p.horizon])],
            i === state().model
          )
        )
        .join('')
    )
    const result = predictions()[state().model]
    const diff = (arr, y) => (y < 0 || !arr.length ? '—' : arr.map((x) => n(x - y) + ' px').join(' / '))
    text(
      'residual',
      'Prediction − observation · mast ' +
        diff(result.mast, m.mastRow) +
        ' · horizon ' +
        diff(result.horizon == null ? [] : [result.horizon], m.edgeRow) +
        ' · pick allowance ±' +
        m.pickError +
        ' px'
    )
    text('angleScale', fieldAngle(optics(cam(), aspect()).X) + ' horizontal · ' + n(cam().crop) + '× extra crop')
    timing()
  }
  function panel() {
    const field = (k, label, v, disabled = m.lock) =>
      `<label>${label}<input id="align-${k}" type="number" step="any" value="${+v.toFixed(7)}" ${disabled ? 'disabled' : ''}></label>`
    const c = cam()
    $('panel').innerHTML = grid(
      box(
        'Registration · input pixels',
        `<div class="fields">${field('x', 'Right (px)', m.x)}${field('y', 'Down (px)', m.y)}${field('roll', 'Roll (°)', c.roll / rad)}${field('pitch', 'Pitch (°)', c.pitch / rad)}${field('pan', 'Pan (°)', c.pan / rad)}${field('fps', 'Step rate (fps)', m.fps, false)}</div>
      <div class="row"><button id="resetAlign">Reset alignment</button><button id="forget">Forget source</button></div>
      <p>Clip and simulation clocks are independent. Step uses nominal fps. Check presentation time after seeks.</p>
      <label>Source, calibration and rights notes<input id="reference" style="width:100%"></label>`
      ),
      box(
        'Scale &amp; cuts',
        `<div class="fields">${field('span', 'Image span (px)', m.span)}${field('width', 'Known width (m)', m.width)}${field('range', 'Known range (m)', m.range)}</div>
      <button id="calibrate">Calibrate crop</button><p id="angleScale"></p><p>Use a centered transverse span with independent distance. Optical zoom stays fixed. For changing zoom or stabilization, save a separate alignment per shot.</p>
      <div class="row"><button id="addShot">Save shot</button><select id="shots" aria-label="Saved shot"><option value="">Recall shot…</option>${m.segments.map((s, i) => '<option value="' + i + '">' + stamp(s.t) + '</option>').join('')}</select></div>`
      ),
      box(
        'Predicted row from top · px',
        `<div id="comparison"></div><p>Independent picks in original pixels. Enter −1 for unknown.</p>
      <div class="fields">${field('mastRow', 'Mast row', m.mastRow)}${field('edgeRow', 'Sea edge row', m.edgeRow)}${field('pickError', '± px', m.pickError)}</div>
      <p id="residual"></p><p>— indicates no sampled path or unique tangent. Horizon at track bearing. Rows outside the frame are retained.</p><strong id="frameNote"></strong>${m.hope ? '<p>Observed at 16:42.001 · mast 224 ± 5 px, upper bridge ≈ 278 ± 8 px, water edge 355 ± 5 px. Fitted span and aim. Assumed 20 km, broadside, 4.6 m lens, nominal air and Maud silhouette. Unknown track and capture settings. See HOPE_COVE.md.</p>' : ''}`
      )
    )
    for (const k of [
      'x',
      'y',
      'roll',
      'pitch',
      'pan',
      'fps',
      'span',
      'width',
      'range',
      'mastRow',
      'edgeRow',
      'pickError'
    ])
      $('align-' + k).onchange = (e) => {
        const v = e.target.valueAsNumber
        if (
          !Number.isFinite(v) ||
          Math.abs(v) > 1e6 ||
          (k === 'pickError' && v < 0) ||
          (['mastRow', 'edgeRow'].includes(k) && (v < -1 || v >= m.h)) ||
          (['width', 'range', 'span', 'fps'].includes(k) && v <= 0) ||
          (k === 'fps' && v > 1000)
        ) {
          notice('Check calibration units and enter a valid number.')
          refresh()
          return
        }
        if (['roll', 'pitch', 'pan'].includes(k))
          c[k] = clamp(v, k === 'pitch' ? -80 : -180, k === 'pitch' ? 80 : 180) * rad
        else m[k] = v
        refresh()
      }
    for (const id of ['calibrate', 'resetAlign', 'shots']) $(id).disabled = m.lock
    $('reference').value = m.source
    $('reference').oninput = (e) => (m.source = e.target.value)
    $('calibrate').onclick = () => {
      calibrate()
      refresh()
    }
    $('resetAlign').onclick = () => {
      m.x = m.y = c.roll = c.pitch = c.pan = 0
      c.crop = 1
      refresh()
    }
    $('forget').onclick = () => {
      clear()
      notice()
      refresh()
    }
    $('addShot').onclick = () => {
      m.segments.push({
        t: m.t,
        pts: m.pts,
        x: m.x,
        y: m.y,
        c: { ...c },
        mastRow: m.mastRow,
        edgeRow: m.edgeRow,
        pickError: m.pickError,
        span: m.span,
        width: m.width,
        range: m.range
      })
      refresh()
    }
    $('shots').onchange = (e) => {
      if (e.target.value === '') return
      const { t, c: camera, pts, ...rest } = m.segments[+e.target.value]
      Object.assign(c, camera)
      Object.assign(m, rest)
      seek(t)
      refresh()
    }
  }
  return {
    layout,
    panel,
    readouts,
    clear,
    hope,
    aspect,
    pause: () => film.pause(),
    locked: () => m.lock,
    side: () => m.view === 'Side by side',
    export: () => ({ ...m, predictions: state().mode === 'media' ? predictions() : null }),
    validate: (r) => {
      if (
        !r ||
        !modes.includes(r.view) ||
        !Array.isArray(r.segments) ||
        typeof r.source !== 'string' ||
        typeof r.file !== 'string' ||
        r.w < 1 ||
        r.h < 1 ||
        [
          'w',
          'h',
          't',
          'x',
          'y',
          'span',
          'width',
          'range',
          'fps',
          'opacity',
          'split',
          'mastRow',
          'edgeRow',
          'pickError'
        ].some((k) => !Number.isFinite(r[k]))
      )
        throw Error()
      for (const shot of r.segments)
        if (
          !profiles[shot.c.profile] || !validCrop(shot.c.crop) ||
          ![shot.x, shot.y, shot.t, shot.c.f, shot.c.roll, shot.c.pitch, shot.c.pan].every(Number.isFinite)
        )
          throw Error()
    },
    restore: (r) => {
      m = { ...r, pts: false }
      if (m.file) notice('Run restored. Relink ' + m.file + ' under Recordings.')
    }
  }
}
