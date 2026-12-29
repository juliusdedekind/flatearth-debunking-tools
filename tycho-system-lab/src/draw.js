const aqua = '#66ebd6',
  gold = '#ffbf72',
  blue = '#69afff',
  violet = '#b7a0ff',
  red = '#ff9174'
const white = '#eff7ff',
  soft = '#afc3da',
  rule = '#2a4057',
  dark = '#0a1320'
const $ = (id) => document.getElementById(id)
const fix = (x, n = 1) => (Math.abs(x) < 0.5 * 10 ** -n ? 0 : x).toFixed(n).replace('-', '−')
const sign = (x, n = 1) => (x >= 0.5 * 10 ** -n ? '+' : '') + fix(x, n)
const dateText = (d, year = false) => {
  const dt = new Date(START + Math.floor(d) * 86400000)
  return (
    dt.getUTCDate() +
    ' ' +
    ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'][
      (dt.getUTCMonth() + 6) % 12
    ] +
    (year ? ' ' + dt.getUTCFullYear() : '')
  )
}
const clockText = (d) =>
  dateText(d, true) + ' ' + new Date(START + d * 86400000).toISOString().slice(11, 16)
const steps = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))

// Drawing units are CSS pixels. No inference about physical state comes from a canvas.
function chart(id, draw) {
  const canvas = $(id),
    w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  const dpr = Math.max(1.5, Math.min(3, window.devicePixelRatio || 1))
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  const c = canvas.getContext('2d')
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.clearRect(0, 0, w, h)
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  function path(points, color, width = 1, dash = [], fill) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (width) {
      c.setLineDash(dash)
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke()
      c.setLineDash([])
    }
  }
  function ellipse(x, y, r, ry, color, stroke, width = 1) {
    c.beginPath()
    c.ellipse(x, y, r, ry, 0, 0, TAU)
    if (color) {
      c.fillStyle = color
      c.fill()
    }
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  const dotAt = (x, y, r, col, stroke, width) => ellipse(x, y, r, r, col, stroke, width)
  function label(str, x, y, col = soft, size = 12, align = 'center', bold = false) {
    c.fillStyle = col
    c.textAlign = align
    c.textBaseline = 'middle'
    c.font = (bold ? '600 ' : '') + size + 'px "Segoe UI", Arial, sans-serif'
    c.fillText(str, x, y)
  }
  function arrow(x, y, X, Y, col, width = 2) {
    if (Math.hypot(X - x, Y - y) < 1) return
    path(
      [
        [x, y],
        [X, Y]
      ],
      col,
      width
    )
    const a = Math.atan2(Y - y, X - x)
    path(
      [
        [X - 7 * Math.cos(a - 0.5), Y - 7 * Math.sin(a - 0.5)],
        [X, Y],
        [X - 7 * Math.cos(a + 0.5), Y - 7 * Math.sin(a + 0.5)]
      ],
      col,
      width
    )
  }
  function stars(seed) {
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
    for (let i = 0; i < (w * h) / 580; i++) {
      const x = w * random(),
        y = h * random(),
        r = random() ** 4
      dotAt(x, y, 0.28 + r * 0.8, 'rgba(189,219,255,' + (0.22 + r * 0.59) + ')')
      if (r > 0.97) {
        path(
          [
            [x - 3, y],
            [x + 3, y]
          ],
          '#aecbfa88'
        )
        path(
          [
            [x, y - 3],
            [x, y + 3]
          ],
          '#aecbfa88'
        )
      }
    }
  }
  function sphere(x, y, r, light, mid, shade, glow = 0) {
    if (glow) {
      const g = c.createRadialGradient(x, y, 0, x, y, glow)
      g.addColorStop(0, mid + '90')
      g.addColorStop(0.37, mid + '23')
      g.addColorStop(1, mid + '00')
      dotAt(x, y, glow, g)
    }
    const g = c.createRadialGradient(x - r * 0.32, y - r * 0.35, r * 0.04, x, y, r)
    g.addColorStop(0, light)
    g.addColorStop(0.64, mid)
    g.addColorStop(1, shade)
    dotAt(x, y, r, g)
  }
  draw({ w, h, c, path, ellipse, dotAt, label, arrow, stars, sphere })
  c.restore()
}

function drawEarth(p, x, y, r, angle) {
  const { sphere, ellipse, path, dotAt, c } = p
  sphere(x, y, r, '#eafaff', '#358bea', '#153f8a', r * 2.8)
  c.save()
  c.translate(x, y)
  c.rotate(-0.22)
  // Polar view. The bright half of the meridian distinguishes a half turn.
  for (let k = 0; k < 6; k++) {
    const a = angle + (k * TAU) / 6
    path(
      [
        [0, 0],
        [r * Math.cos(a), r * Math.sin(a)]
      ],
      '#a3e1ff88',
      0.8
    )
  }
  ellipse(0, 0, r * 0.62, r * 0.62, null, '#82cefd')
  path(
    [
      [0, 0],
      [r * Math.cos(angle), r * Math.sin(angle)]
    ],
    '#ffffff',
    2.4
  )
  dotAt(0.8 * r * Math.cos(angle), 0.8 * r * Math.sin(angle), 2.4, white)
  dotAt(0, 0, r, null, '#aff6ff', 1.3)
  c.restore()
}

// Planet guides follow their solar focus. The annual Earth/Sun guide instead
// traces the moving body around the chosen center, in fixed ecliptic axes.
function orbitView(id, state, s, tycho) {
  chart(id, (p) => {
    const { w, h, c, path, dotAt, label, stars, sphere, ellipse, arrow } = p
    const blend = tycho ? 1 : s.blend,
      pts = frame(state, blend),
      accent = tycho ? gold : aqua
    const small = w < 340,
      tiny = w < 245
    const scale = Math.min((w - 25) / 5.15, (h - (small ? 80 : 39)) / 1.7) * s.zoom
    const cx = w * 0.5,
      cy = h * 0.54,
      squash = 0.49
    const rot = -94 * DEG,
      co = Math.cos(rot),
      si = Math.sin(rot)
    function project(v) {
      const [x, y, z] = mul(v, scale / AU)
      return [cx + co * x - si * y, cy - squash * (si * x + co * y) - 0.87 * z]
    }
    const background = c.createLinearGradient(0, 0, w, h)
    background.addColorStop(0, tycho ? '#141929' : '#0b2130')
    background.addColorStop(0.6, '#0a1322')
    background.addColorStop(1, '#0e1b2d')
    c.fillStyle = background
    c.fillRect(0, 0, w, h)
    stars(1846)
    const P = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, project(v)]))
    for (const k of ['mars', 'venus', 'mercury']) {
      path(
        guides[k].map((v) => project(add(pts.sun, v))),
        k === 'mars' ? '#856262' : '#59677d',
        1.1,
        tycho ? [5, 4] : []
      )
    }
    if (blend < 1)
      path(
        guides.earth.map((v) => project(mul(v, 1 - blend))),
        aqua + '99',
        1.4
      )
    if (blend > 0)
      path(
        guides.earth.map((v) => project(mul(v, -blend))),
        accent + 'aa',
        1.4,
        tycho ? [5, 4] : []
      )
    const [ex, ey] = P.earth,
      [mx, my] = P.mars
    const rayX = mx - ex,
      rayY = my - ey
    const t = Math.min(
      ...[
        rayX > 0 ? (w - 5 - ex) / rayX : (5 - ex) / rayX,
        rayY > 0 ? (h - 8 - ey) / rayY : (8 - ey) / rayY
      ]
    )
    path([P.earth, P.mars], accent, 2)
    path([P.mars, [ex + rayX * t, ey + rayY * t]], accent + 'ba', 1.4, [3, 5])
    const spin = (TAU * s.hours * 3600) / SID
    const radius = tiny ? 7 : small ? 9 : 13
    const moon = sub(pts.moon, pts.earth)
    const ma = rot + longitude(moon) * DEG
    const ring = radius + 8
    ellipse(ex, ey, ring, ring * 0.8, null, '#83a7d399')
    const moonX = ex + Math.cos(ma) * ring,
      moonY = ey - Math.sin(ma) * ring * 0.8
    dotAt(moonX, moonY, small ? 2 : 3.3, '#cfd9e7', dark)
    sphere(...P.sun, radius * 1.12, '#fffedf', '#ffcc50', '#fb822c', radius * 5.7)
    sphere(...P.mercury, small ? 2.2 : 3.4, '#fff', '#c7b2a1', '#80756e')
    sphere(...P.venus, small ? 3.6 : 6.6, '#fffce0', '#f5c782', '#b0764c', 16)
    sphere(mx, my, small ? 4.1 : 7, '#ffe1be', '#ff7950', '#ab3726', 22)
    drawEarth(p, ex, ey, radius, -Math.PI / 2 - (!tycho && !s.spinOff ? spin : 0))
    const boxes = Object.values(P).map(([x, y]) => [x - 10, y - 10, x + 10, y + 10])
    boxes.push([moonX - 4, moonY - 4, moonX + 4, moonY + 4])
    if (!small) boxes.push([w - 118, 0, w, h])
    c.shadowColor = '#020510'
    c.shadowBlur = 4
    function name([x, y], str, col, d, dir = 1) {
      const width = str.length * (small ? 5.7 : 6.8) + 6
      for (const [u, v] of [
        [0, d * dir],
        [0, -d * dir],
        [d + width * 0.4, 0],
        [-d - width * 0.4, 0],
        [d + 5, d],
        [d + 5, -d],
        [-d - 5, d],
        [-d - 5, -d]
      ]) {
        const X = x + u,
          Y = y + v
        if (X < width / 2 || X > w - width / 2 || Y < 35 || Y > h - 16) continue
        if (
          boxes.some(
            ([l, t, r, b]) => X + width / 2 > l && X - width / 2 < r && Y + 7 > t && Y - 7 < b
          )
        )
          continue
        boxes.push([X - width / 2, Y - 7, X + width / 2, Y + 7])
        label(str, X, Y, col, small ? 10 : 12, 'center', true)
        return
      }
    }
    name(P.earth, 'Earth', '#c1e7ff', radius + 14)
    name(P.mars, 'Mars', red, 17, -1)
    name(P.sun, 'Sun', gold, radius + 12)
    name(P.venus, 'Venus', '#ffdfa3', 16)
    if (!small) {
      name([moonX, moonY], 'Moon', soft, 12, -1)
      name(P.mercury, 'Mercury', soft, 13)
    }
    c.shadowBlur = 0
    if (w < 400) {
      const x = 24,
        y = h - 26
      drawEarth(p, x, y, 10, -Math.PI / 2 - (!tycho && !s.spinOff ? spin : 0))
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12 + (tycho ? spin : 0)
        dotAt(x + 16 * Math.sin(a), y - 16 * Math.cos(a), i === 0 ? 2 : 1, i === 0 ? gold : soft)
      }
      label(
        tycho ? 'Sky turns' : s.spinOff ? 'Spin removed' : 'Earth turns',
        47,
        h - 26,
        accent,
        11,
        'left',
        true
      )
    } else {
      const x = w - 60,
        y = h * 0.48,
        r = 32
      dotAt(x, y, r, dark, '#3a516b')
      for (let i = 0; i < 24; i++) {
        const a = (i * TAU) / 24 + (tycho ? spin : 0)
        dotAt(
          x + Math.sin(a) * r * 0.86,
          y - Math.cos(a) * r * 0.86,
          i % 6 ? 1 : 2,
          i === 0 ? gold : soft
        )
      }
      drawEarth(p, x, y, 18, -Math.PI / 2 - (!tycho && !s.spinOff ? spin : 0))
      label(
        tycho ? 'Sky turns' : s.spinOff ? 'Spin removed' : 'Earth turns',
        x,
        y + 46,
        accent,
        12,
        'center',
        true
      )
      label('North pole', x, y + 62, soft, 11)
    }
    if (w >= 400) {
      path(
        [
          [16, h - 21],
          [16, h - 16],
          [16 + scale, h - 16],
          [16 + scale, h - 21]
        ],
        soft
      )
      label('1 AU', 16 + scale / 2, h - 30, soft, 11)
    }
    if (w >= 250)
      label(
        w < 400
          ? 'Sizes enlarged'
          : tycho
            ? 'Matched reconstruction · dashed'
            : 'JPL geometry · sizes enlarged',
        w - 11,
        h - 14,
        soft,
        11,
        'right'
      )
  })
}

function drawTracks(id, s, current, sky = false, mini = false) {
  chart(id, ({ w, h, c, path, label, dotAt, stars }) => {
    const lo = Math.min(114, Math.floor(s.day)),
      hi = Math.max(285, Math.ceil(s.day))
    const sample = paths[0].slice(lo, hi + 1)
    const values = sample.map((g) => g.lon)
    const min = Math.floor(Math.min(...values)) - 1,
      max = Math.ceil(Math.max(...values)) + 1
    const margin = mini ? 5 : sky ? 32 : 35,
      right = mini ? 4 : 17,
      top = mini ? 6 : 15,
      bottom = mini ? 13 : 21
    const height = h - top - bottom,
      width = w - margin - right
    const map = (d, lon, lat) =>
      sky
        ? [margin + ((max - lon) / (max - min)) * width, top + (height * (5 - lat)) / 7]
        : [margin + (width * (d - lo)) / (hi - lo), top + (height * (max - lon)) / (max - min)]
    const xy = (g) => map(g.day, g.lon, g.lat)
    if (sky) stars(1352)
    if (!mini) {
      for (let i = 0; i <= 2; i++) {
        const y = top + (height * i) / 2
        path(
          [
            [margin, y],
            [w - right, y]
          ],
          rule
        )
        const tick = sky ? 5 - i * 3.5 : max - ((max - min) * i) / 2
        label(fix(tick, Number.isInteger(tick) ? 0 : 1) + '°', margin - 5, y, soft, 11, 'right')
      }
      if (sky) {
        label(max + '°', margin, h - 8)
        label('Ecliptic longitude ←', w / 2, h - 8)
        label(min + '°', w - right - 7, h - 8)
      } else {
        label(dateText(lo), margin, h - 8, soft, 11, 'left')
        label(dateText(hi), w - right, h - 8, soft, 11, 'right')
        if (w > 380 && s.day <= 285) label('Longitude', w - 22, 9, soft, 11, 'right')
      }
    }
    for (const k of [0, 1]) {
      const shift = s.peel * (k ? 1 : -1) * Math.min(height * 0.12, sky ? 6 : 7)
      path(
        paths[k].slice(lo, hi + 1).map((g) => {
          const [x, y] = xy(g)
          return [x, y + shift]
        }),
        k ? gold : aqua,
        mini ? (k ? 1.6 : 3) : k ? 2.1 : 4.2,
        k ? [5, 5] : []
      )
      const [x, y] = map(s.day, current.lon, current.lat)
      dotAt(x, y + shift, mini ? 2.5 : 4.3, k ? gold : aqua, dark)
    }
    if (!mini) {
      for (const [i, g] of stops.entries()) {
        const [x, y] = xy(g)
        dotAt(x, y, 3.2, dark, white, 1.6)
        const yy = sky ? (i ? y - 16 : y + 17) : i ? h - 8 : 7
        label(dateText(g.day), clamp(x, 58, w - 52), yy, white, 11, 'center', true)
      }
      const [x, y] = map(s.day, current.lon, current.lat)
      if (!sky)
        path(
          [
            [x, top],
            [x, h - bottom]
          ],
          '#ffffff88',
          1,
          [2, 3]
        )
      dotAt(x, y, 4.4, red, white, 1.3)
    } else label('λ ' + fix(current.lon) + '°', w / 2, h - 5, soft, 11)
  })
}

function phases(id, current, large = false) {
  chart(id, ({ w, h, path, dotAt, label }) => {
    const days = large ? [0, 120, 195, 225, 255] : [0, 145, 195, 233, 255]
    const spacing = w / (days.length + 1),
      factor = Math.min((h - (large ? 68 : 41)) / 62, (spacing - 6) / 62)
    const y = h / 2 - (large ? 8 : 3)
    for (const [i, d] of [...days, null].entries()) {
      const g = d === null ? current : paths[0][d]
      const x = spacing * (i + 0.5),
        r = (g.diameter * factor) / 2
      dotAt(x, y, r, '#1c2837', '#637285')
      // Visible hemisphere bounded by circular limb and projected terminator.
      const limb = steps(48, (t) => [Math.cos((t - 0.5) * Math.PI), Math.sin((t - 0.5) * Math.PI)])
      path(
        [...limb, ...limb.reverse().map(([a, b]) => [a * (1 - 2 * g.lit), b])].map(([a, b]) => [
          x + a * r,
          y + b * r
        ]),
        null,
        0,
        [],
        '#ffedc5'
      )
      label(d === null ? 'Now' : dateText(d), x, 10, d === null ? aqua : soft, 11)
      label(
        g.glare < 15 && !large ? 'Glare' : fix(100 * g.lit, 0) + '%',
        x,
        h - (large ? 32 : 11),
        g.glare < 15 ? gold : white,
        12
      )
      if (large) label(fix(g.diameter) + '″', x, h - 11, gold, 12)
      if (d === null)
        path(
          [
            [x - spacing / 2, 5],
            [x - spacing / 2, h - 5]
          ],
          rule
        )
    }
  })
}
