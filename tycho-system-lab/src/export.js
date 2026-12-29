// Compose a stable, high-resolution report from the current science canvases.
// Do not clone the DOM into an SVG or read any external content.
function exportPNG() {
  const { planet, now, spin, dir } = readState()
  const portrait = document.body.classList.contains('portrait')
  const canvas = document.createElement('canvas'),
    c = canvas.getContext('2d')
  const w = portrait ? 900 : 1600,
    h = portrait ? 1600 : 1120
  canvas.width = w
  canvas.height = h
  c.fillStyle = '#08111e'
  c.fillRect(0, 0, w, h)
  function print(str, x, y, size = 23, col = white) {
    c.fillStyle = col
    c.font = '500 ' + size + 'px "Segoe UI", Arial, sans-serif'
    c.fillText(str, x, y, w - x - 25)
  }
  const frames = [
    ['modern', 'tycho', 'mars', 'venus'],
    ['skyPath', 'disks', 'mars', 'venus'],
    ['vector', 'tangent'],
    ['tangent', 'spectrum', 'vector', 'bradley'],
    ['dial', 'laser'],
    ['forces', 'pair']
  ][s.focus].filter((id) => $(id).clientWidth > 0)
  const titles = {
    modern: 'Modern · ' + viewName(),
    tycho: 'Tycho · fixed Earth, rotating sky',
    mars: 'Mars longitude · calculated' + (s.peel ? ' · tracks offset' : ''),
    venus: 'Venus · calculated',
    skyPath: 'Mars · calculated sky path',
    disks: 'Venus · phase and size',
    vector: 'Observer · r and v',
    tangent: s.focus === 2 ? 'Parallax · calculated' : 'Aberration · calculated',
    spectrum: 'Orbital Doppler · calculated',
    bradley: 'γ Dra · measured 1727–28',
    dial: 'Pendulum · top view',
    laser: 'Ring normal · local vertical',
    forces: 'Newtonian benchmark at 1 AU',
    pair: (s.center ? 'Earth-centered' : 'Barycentric') + ' · ' + fix(s.days) + ' d'
  }
  print('Does Earth move?', 32, 58, 43)
  print(
    clockText(s.day) +
      ' TDB   /   Daily clock ' +
      fix(s.hours) +
      ' h   /   ' +
      (s.focus === 5 && !s.center ? 'Barycentric' : viewName()) +
      '   /   Stars · ' +
      source(),
    34,
    100,
    25,
    aqua
  )
  print(
    'Annual terms ' +
      (s.annualOff ? 'removed' : 'on') +
      '   ·   Spin ' +
      (s.spinOff ? 'removed' : 'on') +
      '   ·   Matched planets   ·   ' +
      starName() +
      '   ·   ' +
      (Math.abs(dir.lat) === 90 ? 'λ basis ' : 'λ ') +
      fix(dir.lon) +
      '°   β ' +
      fix(dir.lat) +
      '°',
    34,
    138,
    23,
    soft
  )
  const columns = portrait ? 1 : 2,
    panelWidth = (w - 64) / columns,
    panelHeight = (h - 552) / Math.ceil(frames.length / columns)
  frames.forEach((id, i) => {
    const x = 32 + (i % columns) * panelWidth,
      y = 165 + Math.floor(i / columns) * panelHeight
    const src = $(id),
      scale = Math.min((panelWidth - 16) / src.width, (panelHeight - 50) / src.height)
    c.fillStyle = '#0d1725'
    c.fillRect(x, y, panelWidth - 9, panelHeight - 9)
    print(titles[id], x + 12, y + 29, 21, id === 'tycho' ? gold : white)
    c.drawImage(
      src,
      x + (panelWidth - src.width * scale) / 2,
      y + 36 + (panelHeight - 50 - src.height * scale) / 2,
      src.width * scale,
      src.height * scale
    )
  })
  const rows = [
    'Mars ' +
      fix(planet.lon, 2) +
      '° · ' +
      fix(planet.marsAU, 3) +
      ' AU     Venus ' +
      fix(planet.lit * 100) +
      '% · ' +
      fix(planet.diameter) +
      '″ · ' +
      fix(planet.venusAU, 3) +
      ' AU',
    'Parallax ' +
      fix(norm(now.parallax), 4) +
      '″    Aberration ' +
      fix(norm(now.aberration), 2) +
      '″    Doppler ' +
      sign(now.radial, 2) +
      ' km/s',
    'Latitude ' +
      sign(s.site) +
      '°    Pendulum ' +
      sign(spin.rate, 2) +
      '°/h    Tilt ' +
      sign(s.tilt) +
      '°    Laser ' +
      sign(spin.laser, 2) +
      ' Hz',
    '1 AU · one sidereal year    Required 0.00593 m/s²    Earth alone 1.78 × 10⁻⁸ m/s²',
    'Measured   γ Dra · 39″ span (Bradley 1727–28)    Wettzell G · ' + ring.mean + ' Hz',
    'Fitted   Sirius · ' + hipText(stars[0]) + '    ESA Hipparcos 1997 · CC BY-NC 3.0 IGO',
    'JPL DE442s · J2000 ecliptic    /    Di Virgilio et al. 2022 · CC BY 4.0'
  ]
  rows.forEach((row, i) =>
    print(row, 34, h - 332 + i * 44, portrait ? 23 : 26, i < 4 ? white : i === 4 ? gold : soft)
  )
  print(
    'Tycho System Lab   /   Calculated unless labeled. Display sizes enlarged.',
    34,
    h - 23,
    20,
    aqua
  )
  const link = document.createElement('a')
  link.download = 'Tycho-' + new Date(START + s.day * 86400000).toISOString().slice(0, 10) + '.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}
