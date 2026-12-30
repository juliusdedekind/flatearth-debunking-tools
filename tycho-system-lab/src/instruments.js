function planePlot(id, series, now, direction, velocity, mag, mini = false) {
  chart(id, ({ w, h, path, dotAt, label, c }) => {
    const extent = (velocity ? 23 : 1.08) / mag,
      r = mini ? Math.min(16, w * 0.14) : Math.min(h * 0.39, w * 0.32)
    const x = mini ? w * 0.21 : w * 0.45,
      y = h / 2,
      scale = r / extent,
      col = velocity ? violet : aqua
    const [originX, originY] = velocity && mag > 1 ? now.aberration : [0, 0]
    const point = ([a, b]) => [x + scale * (a - originX), y - scale * (b - originY)]
    const sizes = velocity ? [1] : [1, 10, 100]
    if (!mini) {
      for (const t of [-1, -0.5, 0, 0.5, 1]) {
        path(
          [
            [x - r, y + r * t],
            [x + r, y + r * t]
          ],
          rule
        )
        path(
          [
            [x + r * t, y - r],
            [x + r * t, y + r]
          ],
          rule
        )
      }
      label('β ↑', x, 10)
      label('λ →', x + r + 7, y, soft, 12, 'left')
      label('±' + fix(extent, mag > 50 ? 4 : 2) + '″ per axis', x, h - 8, soft, 12)
      sizes.forEach((d, i) =>
        label(
          velocity ? 'v⊥ / c' : d + ' pc',
          w - 5,
          16 + 21 * i,
          [col, blue, gold][i],
          12,
          'right',
          true
        )
      )
      if (!velocity) label('◆ target', w - 5, 82, white, 12, 'right')
    } else {
      const removed = norm(now.r) === 0
      label(removed ? '1 pc · 0″' : '1 pc · 1″', w - 1, 14, aqua, 11, 'right')
      label(removed ? '10 pc · 0″' : '10 pc · 0.1″', w - 1, 32, blue, 11, 'right')
    }
    c.save()
    c.beginPath()
    c.rect(x - r - 1, y - r - 1, 2 * r + 2, 2 * r + 2)
    c.clip()
    sizes.forEach((d, i) => {
      const get = (g) => point(velocity ? g.aberration : mul(g.baseline, 1 / d))
      path(series.map(get), [col, blue, gold][i], i ? 1.8 : 2.2, i === 1 ? [3, 2] : [])
      dotAt(...get(now), mini ? 1.6 : 3, [col, blue, gold][i])
    })
    if (!mini && !velocity) {
      if (direction.distance !== 1)
        path(
          series.map((g) => point(g.parallax)),
          white,
          1.3,
          [4, 4]
        )
      const [X, Y] = point(now.parallax)
      path(
        [
          [X - 4, Y],
          [X, Y - 4],
          [X + 4, Y],
          [X, Y + 4]
        ],
        white,
        0,
        [],
        white
      )
    }
    c.restore()
  })
}

function vectors(s, dir, now, series) {
  chart('vector', ({ w, h, label, path, dotAt, arrow }) => {
    const x = w * 0.45,
      y = h * 0.51,
      r = Math.min(h * 0.35, w * 0.23)
    const xy = ([a, b]) => [x + a * r, y - b * r]
    const [u, v] = xy(now.r),
      a = (now.v[0] * r) / 40,
      b = (-now.v[1] * r) / 40
    path(
      series.map((g) => xy(g.r)),
      rule,
      2
    )
    dotAt(x, y, 4, gold)
    arrow(x, y, u, v, aqua, 2.6)
    arrow(u, v, u + a, v + b, violet, 2.6)
    dotAt(u, v, 5, blue, white)
    const [nx, ny] = xy(mul(dir.n, 1.17))
    if (Math.abs(dir.lat) < 89.999) arrow(x, y, nx, ny, white, 1.5)
    else dotAt(x, y, 8, null, white)
    label('n · projected', 9, 13, white, 12, 'left')
    label('r · 1 AU', w - 6, 13, aqua, 12, 'right')
    label('v · 40 km/s', w - 6, 30, violet, 12, 'right')
    label(
      s.orbit === 'circle' ? 'Circular benchmark · XY' : 'Barycentric · J2000 ecliptic XY',
      w / 2,
      h - 8
    )
  })
}

function doppler(id, series, now, day, mini = false) {
  chart(id, ({ w, h, c, path, label, dotAt }) => {
    const x = mini ? w * 0.68 : w / 2,
      gap = mini ? w * 0.38 : 25,
      y = mini ? 6 : h - 59,
      height = mini ? 21 : 32
    const gradient = c.createLinearGradient(0, 0, w, 0)
    ;['#6c68d9', '#4eaef1', '#7ae0d5', '#e7d884', '#ec865a'].forEach((col, i) =>
      gradient.addColorStop(i / 4, col)
    )
    const half = mini ? w * 0.29 : w / 2 - gap
    c.fillStyle = gradient
    c.fillRect(x - half, y, 2 * half, height)
    const active = x + ((now.line - 500) / 0.06) * half
    path(
      [
        [active, y],
        [active, y + height]
      ],
      '#07101d',
      mini ? 4 : 6
    )
    path(
      [
        [x, y - 4],
        [x, y + height + 4]
      ],
      white,
      1.5,
      [3, 3]
    )
    label(mini ? '500 nm' : '500.000 nm rest', x, h - 10, soft, mini ? 11 : 12)
    if (mini) {
      const mag = Math.min(w * 0.16, 16) / 24
      const offset = (g) => [w * 0.18 + g.aberration[0] * mag, 17 - g.aberration[1] * mag]
      path(series.map(offset), violet, 1.6)
      dotAt(...offset(now), 2.5, white)
      label('±24″', w * 0.18, h - 10, soft, 11)
      return
    }
    label('499.94', gap, h - 10, blue, 12)
    label('500.06', w - gap, h - 10, red, 12)
    const center = (h - 73) * 0.5,
      scale = (center - 12) / 32
    path(
      [
        [gap, center],
        [w - gap, center]
      ],
      rule
    )
    const X = (d) => gap + ((w - gap * 2) * d) / END
    path(
      series.map((g) => [X(g.day), center - g.radial * scale]),
      violet,
      2.2
    )
    path(
      [
        [X(day), 8],
        [X(day), h - 73]
      ],
      white,
      1,
      [3, 3]
    )
    dotAt(X(day), center - now.radial * scale, 4, violet, white)
    label('+30 km/s', 4, 10, soft, 11, 'left')
    label('−30', 4, h - 82, soft, 11, 'left')
    label('Jul 2024 → Jul 2025', w - 5, 10, soft, 11, 'right')
  })
  if (!mini)
    chart('bradley', ({ w, h, path, label, dotAt }) => {
      const data = observations.bradley.points,
        x = (d) =>
          42 +
          ((w - 64) * (Date.parse(d) - Date.parse(data[0][0]))) /
            (Date.parse(data.at(-1)[0]) - Date.parse(data[0][0]))
      const y = (n) => h - 28 - ((h - 46) * n) / 40
      for (const n of [0, 10, 20, 30, 40]) {
        path(
          [
            [35, y(n)],
            [w - 10, y(n)]
          ],
          rule
        )
        label(n + '″', 27, y(n), soft, 12, 'right')
      }
      for (const [d, val] of data) dotAt(x(d), y(val), 4.1, gold)
      label('20 Oct 1727', 30, h - 9, soft, 12, 'left')
      label('6 Sep 1728', w - 10, h - 9, soft, 12, 'right')
      label('7 Mar · 39″', x(data[6][0]), y(39) - 13, white)
    })
}

function pendulum(p, x, y, r, angle, sense) {
  const { dotAt, path, arrow } = p
  dotAt(x, y, r, dark, '#5d7693')
  for (let i = 0; i < 24; i++) {
    const t = (i * TAU) / 24
    dotAt(x + 0.88 * r * Math.sin(t), y - 0.88 * r * Math.cos(t), i % 6 ? 0.65 : 1.4, soft)
  }
  const pos = (a, scale = 1) => [x + Math.sin(a) * r * scale, y - Math.cos(a) * r * scale]
  path([pos(0, 0.94), pos(Math.PI, 0.94)], soft, 1, [2, 3])
  const col = sense < 0 ? gold : aqua
  path([pos(angle, 0.8), pos(angle + Math.PI, 0.8)], col, 2.4)
  dotAt(...pos(angle, 0.76), r * 0.115, col)
  dotAt(x, y, 1.7, white)
  if (sense) {
    const arc = steps(24, (t) => pos((0.1 + 0.85 * t) * Math.sign(sense), 1.08))
    path(arc, col, 1.5)
    arrow(...arc[21], ...arc[24], col, 1.4)
  }
}

function spinPlots(s, rot, mini = false) {
  if (mini) {
    chart('mini4', (p) => {
      const { w, h, label } = p
      for (const k of [-1, 1]) {
        const x = w * (k < 0 ? 0.75 : 0.25),
          r = k * rotation(30, 0, s.spinOff).rate
        pendulum(p, x, 17, 14, r * DEG * 6, r)
        label(k < 0 ? '−30°' : '+30°', x, h - 7, soft, 11)
      }
    })
    return
  }
  chart('dial', (p) => {
    const { w, h, label, path, arrow } = p,
      x = w * 0.27,
      y = h * 0.5,
      r = Math.min(h * 0.36, w * 0.19)
    pendulum(p, x, y, r, s.hours * rot.rate * DEG, rot.rate)
    label('N', x, y - r - 12)
    label(fix(s.hours) + ' h · ' + sign(s.hours * rot.rate) + '°', x, h - 8, white)
    const X = w * 0.72
    label('Coriolis · 10 s', X, 14, white, 13)
    arrow(X, h - 37, X, 36, soft, 1)
    path(
      steps(40, (t) => [X + rot.eastDrift * t * t * w * 0.13, h - 37 - t * (h - 78)]),
      gold,
      2.4
    )
    label('East ' + sign(rot.eastDrift, 3) + ' m', X, h - 22, gold, 12)
    label('Lateral ×' + Math.round((w * 0.13 * 1000) / (h - 78)), X, h - 7, soft, 11)
  })
  chart('laser', (p) => {
    const { w, h, label, path, arrow, ellipse, dotAt, c } = p
    const x = w * 0.5,
      y = h * 0.55,
      r = Math.min(w * 0.34, h * 0.39)
    path(
      [
        [x, 12],
        [x, h - 18]
      ],
      rule,
      1.5,
      [4, 4]
    )
    path(
      [
        [10, y],
        [w - 10, y]
      ],
      rule,
      1.5
    )
    label('Up', x, 9)
    label('N', w - 9, y - 12)
    const a = s.tilt * DEG
    c.save()
    c.translate(x, y)
    c.rotate(a)
    ellipse(0, 0, r * 0.72, r * 0.18, '#153849', blue, 2)
    arrow(0, 0, 0, -r * 0.87, aqua)
    c.restore()
    if (!s.spinOff)
      arrow(x, y, x + r * Math.cos(s.site * DEG), y - r * Math.sin(s.site * DEG), gold, 3)
    dotAt(x, y, 4, white)
    label('Ω · spin', 5, 14, gold, 12, 'left', true)
    label('n̂ · normal', w - 5, 14, aqua, 12, 'right', true)
    label('Side view · tilt ' + sign(s.tilt, 0) + '°', x, h - 8)
  })
}

function acceleration(id, mini = false) {
  chart(id, ({ w, h, label, path, dotAt }) => {
    const gap = mini ? 12 : 34,
      X = (a) => gap + ((Math.log10(a) + 8) * (w - gap * 2)) / 6
    const y = h * 0.53
    path(
      [
        [gap, y],
        [w - gap, y]
      ],
      '#57718e',
      2
    )
    for (let i = -8; i <= -2; i++) {
      const x = X(10 ** i)
      path(
        [
          [x, y - 3],
          [x, y + 4]
        ],
        soft
      )
      if (!mini || i % 2 === 0)
        label('10⁻' + '⁰¹²³⁴⁵⁶⁷⁸'[-i], x, y + (mini ? 14 : 20), soft, mini ? 11 : 13)
    }
    for (const [a, name, col, align] of [
      [need, 'Required', aqua, 'right'],
      [available, 'Earth alone', gold, 'left']
    ]) {
      const x = X(a)
      dotAt(x, y, 5, col, dark)
      label(name, x, y - (mini ? 15 : 21), col, mini ? 11 : 14, align, true)
    }
    if (!mini) {
      label('4π²r/T² = ' + fix(need, 7) + ' m/s²', w / 2, 20, aqua, 16)
      label('GMₑ/r² = ' + fix(available * 1e8, 4) + ' × 10⁻⁸ m/s²', w / 2, 44, gold, 16)
      label('Log scale · m/s²', w / 2, y + 43)
      label(
        'Ratio ' + Math.round(need / available).toLocaleString('en-US') + '×',
        w / 2,
        h - 13,
        white,
        18,
        'center',
        true
      )
    }
  })
}
function pairPlot(s, pair) {
  chart('pair', (p) => {
    const { w, h, label, dotAt, path, sphere } = p
    const r = Math.min(w * 0.218, h * 0.36),
      x = w * 0.265,
      y = h * 0.49,
      z = w * 0.758
    const center = mul(pair.earth.p, s.blend)
    const point = (pos) => [
      x + (r * (pos[0] - center[0])) / AU,
      y - (r * (pos[1] - center[1])) / AU
    ]
    if (s.blend < 1) dotAt(x, y, (r * (1 - s.blend) * GM) / (GE + GM), null, '#527899')
    if (s.blend > 0) dotAt(x, y, (r * (s.blend * GM + GE)) / (GE + GM), null, '#966749')
    path([point(pair.sun.p), point(pair.earth.p)], soft, 1, [3, 4])
    sphere(...point(pair.sun.p), 9, '#fff', gold, '#ff8434', 27)
    drawEarth(p, ...point(pair.earth.p), 7, 0)
    label('1 AU', x, h - 12, soft, 13)
    const m = 250000
    dotAt(z, y, (r * m * GE) / (GE + GM), null, '#966749')
    path(
      [
        [z - 4, y],
        [z + 4, y]
      ],
      white
    )
    path(
      [
        [z, y - 4],
        [z, y + 4]
      ],
      white
    )
    sphere(
      z + (r * m * pair.sun.p[0]) / AU,
      y - (r * m * pair.sun.p[1]) / AU,
      6,
      white,
      gold,
      '#e68221',
      20
    )
    label('Sun · ×250,000', z, 12, gold, 12)
    label('Reflex ' + fix(norm(pair.sun.p)) + ' km', z, h - 12)
  })
}
