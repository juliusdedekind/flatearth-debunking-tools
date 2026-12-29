const at = ephemeris(records),
  { paths, stops } = tracks(at)
const samples = steps(183, (t) => ({ day: t * END, earth: at(t * END).earth }))
const guides = {}
for (const [k, days] of Object.entries({ earth: 366, mars: 687, venus: 225, mercury: 88 })) {
  guides[k] = steps(220, (t) => {
    const state = at(t * days)
    return sub(state[k].p, state.sun.p)
  })
}
const initial = () => ({
  day: OPEN,
  hours: 6,
  zoom: 1,
  blend: 0,
  center: false,
  peel: 0,
  split: false,
  annualOff: false,
  spinOff: false,
  orbit: 'dated',
  star: '0',
  lon: 0,
  lat: 0,
  site: 30,
  tilt: 0,
  parMag: 1,
  abMag: 1,
  focus: 0,
  days: 0,
  playing: false,
  daily: false,
  released: false
})
let s = initial(),
  tour = null,
  seriesCache,
  cacheKey
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const text = (id, v) => {
  if ($(id).textContent !== v) $(id).textContent = v
}
const show = (id, on) => {
  $(id).hidden = !on
}
const val = (id, v) => {
  if ($(id).value !== String(v)) $(id).value = v
}
const press = (id, v) => $(id).setAttribute('aria-pressed', v)
const starName = () => ['Sirius', 'α Cen A'][s.star] || '1 pc target'
const viewName = () => (s.center ? 'Earth-centered' : 'Sun-centered')
const source = () => (s.orbit === 'circle' ? 'Circular 1 AU' : 'DE442s')
const quantity = (id, primary, secondary, cut = false) => {
  const el = $('prediction' + id)
  const html = '<b>' + primary + '</b><small>' + secondary + '</small>'
  if (el.innerHTML !== html) el.innerHTML = html
  el.classList.toggle('cut', cut)
}
const brad = observations.bradley,
  ring = observations.wettzell
const hipText = (star) => star.plx + ' ± ' + star.sigma.toFixed(2) + ' mas'
text('fixedHIP', 'Sirius · ' + hipText(stars[0]))
text('bradleyValue', Math.max(...brad.points.map((p) => p[1])) + '″ span')
text('laserValue', ring.mean + ' Hz')
$('bradleyLink').href = brad.source
$('ringLink').href = ring.source
text(
  'report',
  'Measured at Wettzell, Germany. G mean beat ' +
    ring.mean +
    ' Hz (Table 1). Study runs, ' +
    ring.runs +
    '. No uncertainty quoted for the table mean. Residual standard deviations ' +
    ring.residualSDmicroHz.join(' and ') +
    ' μHz (each ±' +
    ring.residualSDErrorMicroHz +
    ' μHz) describe the analysis scatter. The ideal ring at your chosen site is a separate calculation.'
)
text('required', fix(need, 5) + ' m/s²')
text('supplied', fix(available * 1e8, 2) + ' × 10⁻⁸ m/s²')
text('ratio', '≈ ' + (Math.round(need / available / 1000) * 1000).toLocaleString('en-US') + '×')
for (const a of document.links) {
  a.target = '_blank'
  a.rel = 'noreferrer'
}

function readState() {
  const state = at(s.day),
    planet = geometry(frame(state, 0))
  const dir = target(s.lon, s.lat, stars[s.star])
  const key = JSON.stringify([s.star, dir.lon, dir.lat, s.orbit, s.annualOff])
  const compute = (day, earth, removed = s.annualOff) =>
    signals(orbit(day, earth, s.orbit === 'circle'), dir, removed)
  if (key !== cacheKey) {
    seriesCache = samples.map(({ day, earth }) => ({ ...compute(day, earth), day }))
    cacheKey = key
  }
  const now = compute(s.day, state.earth)
  const spin = rotation(s.site, s.tilt, s.spinOff)
  return {
    state,
    planet,
    dir,
    series: seriesCache,
    now,
    spin,
    modern: compute(s.day, state.earth, false)
  }
}

function toolbar({ planet: g, now, spin }) {
  const mode = s.focus,
    scene = mode <= 1
  $('lab').dataset.focus = mode
  $('lab').classList.toggle('touring', !!tour)
  show('scenes', scene)
  show('overview', !mode)
  show('detail', mode)
  show('focusBar', mode)
  show('summary', document.body.classList.contains('portrait'))
  for (const [id, v] of Object.entries({
    planets: 1,
    positionInfo: 2,
    velocityInfo: 3,
    rotation: 4,
    gravity: 5
  }))
    show(id, mode === v)
  show('stellar', mode === 2 || mode === 3)
  val('choose', mode || 1)
  text('origin', viewName() + ' · mutual gravity')
  text('center', s.center ? 'Center view on Sun' : 'Center view on Earth')
  press('center', s.center)
  text('peel', s.split ? 'Undo visual offset' : 'Peel tracks apart')
  press('peel', s.split)
  for (const [id, key] of [
    ['play', 'playing'],
    ['daily', 'daily']
  ]) {
    text(id, s[key] ? 'Ⅱ' : '▶')
    $(id).setAttribute(
      'aria-label',
      (s[key] ? 'Pause' : 'Play') + (id === 'play' ? ' annual motion' : ' daily motion')
    )
  }
  text('dateValue', clockText(s.day))
  text('hourValue', fix(s.hours) + ' h')
  text('zoom', fix(s.zoom, 2) + '×')
  text('range', fix(g.marsAU, 3) + ' AU')
  text('phase', fix(100 * g.lit) + '% · ' + fix(g.diameter) + '″')
  text('venusRange', fix(g.venusAU, 3) + ' AU' + (g.glare < 15 ? ' · glare' : ''))
  text(
    'pinned',
    'Mars ' +
      fix(g.marsAU, 3) +
      ' AU · Venus ' +
      fix(g.lit * 100) +
      '% · ' +
      sign(now.radial, 2) +
      ' km/s · ' +
      sign(spin.rate, 2) +
      '°/h'
  )
  val('date', s.day)
  val('hours', s.hours)
  $('date').setAttribute('aria-valuetext', clockText(s.day) + ' TDB')
  for (const k of ['annualOff', 'spinOff']) $(k).checked = s[k]
  const flags = []
  if (s.annualOff)
    flags.push('Stars fixed. Parallax, annual aberration and orbital Doppler vanish.')
  if (s.spinOff)
    flags.push(
      'Site and instruments fixed. Pendulum precession, laser beat and Coriolis drift vanish.'
    )
  if (flags.length) flags.push('Diagnostic only. Data and planetary geometry stay fixed.')
  else if (s.center)
    flags.push(
      'Earth-centered view · Stellar coordinates, light paths and receiver motion transform together. Instrument readings stay the same.'
    )
  show('diagnostic', flags.length > 0 && !tour)
  text('diagnostic', flags.join(' '))
  show('tour', tour)
  if (tour) {
    text('pauseTour', tour.time === 60 ? 'Replay' : tour.paused ? 'Resume' : 'Pause')
    text('tourTime', Math.floor(tour.time) + ' / 60 s')
    val('tourSeek', tour.time)
  }
  if (!$('summary').hidden) {
    const items = [
      'Mars ' + fix(g.marsAU, 3) + ' AU',
      'Parallax ' + fix(norm(now.parallax), 3) + '″',
      'Doppler ' + sign(now.radial, 2) + ' km/s',
      'Spin ' + sign(spin.rate, 2) + '°/h',
      'Gravity · 333,000×'
    ]
    const facts = [
      'Both fit the phases',
      'Sirius fit 379.21 mas',
      'γ Dra span 39″',
      'G beat 348.516 Hz',
      'Earth alone falls short'
    ]
    for (const [i, b] of [...$('summary').children].entries()) {
      const content = items[i] + '<small>' + facts[i] + '</small>'
      if (b.innerHTML !== content) b.innerHTML = content
      press(b.id, i + 1 === mode)
    }
  }
}

function overview({ planet: g, now, series, spin, dir, modern }) {
  const fullSpin = rotation(s.site, s.tilt)
  text('modelHeading', s.annualOff || s.spinOff ? 'Test prediction' : 'Modern prediction')
  $('overview').classList.toggle('testing', s.annualOff || s.spinOff)
  quantity(
    1,
    'Mars ' + fix(g.lon, 2) + '° · Venus ' + fix(100 * g.lit) + '%',
    'Ecliptic longitude · fraction lit'
  )
  quantity(
    2,
    fix(norm(now.parallax), 3) + '″' + (s.annualOff ? ' · removed' : ' displacement'),
    s.annualOff
      ? 'Modern ' + fix(norm(modern.parallax), 3) + '″ · ' + starName()
      : starName() + ' · ' + source() + ' · parallax',
    s.annualOff
  )
  quantity(
    3,
    fix(norm(now.aberration), 2) + '″ · ' + sign(now.radial, 2) + ' km/s',
    s.annualOff
      ? 'Modern ' + fix(norm(modern.aberration), 2) + '″ · ' + sign(modern.radial, 2) + ' km/s'
      : 'Aberration · Doppler, ' + starName(),
    s.annualOff
  )
  quantity(
    4,
    sign(spin.rate, 2) + '°/h · ' + sign(spin.laser, 1) + ' Hz',
    s.spinOff
      ? 'Modern ' + sign(fullSpin.rate, 2) + '°/h · ' + sign(fullSpin.laser, 1) + ' Hz'
      : sign(s.site) + '° · pendulum and ring',
    s.spinOff
  )
  drawTracks('mini1', s, g, false, true)
  planePlot('mini2', series, now, dir, false, 1, true)
  doppler('mini3', series, now, s.day, true)
  spinPlots(s, spin, true)
  acceleration('mini5', true)
}
function planetPage(g) {
  drawTracks('skyPath', s, g, true)
  phases('disks', g, true)
  text(
    'planetText',
    'Unwrapped geocentric longitude λ ' +
      fix(g.lon, 3) +
      '°, β ' +
      sign(g.lat, 3) +
      '°. Reversals near ' +
      stops.map((p) => dateText(p.day, true) + ' (' + fix(p.lon, 2) + '°)').join(' and ') +
      ', sampled daily. Mercury elongation ' +
      fix(g.mercury) +
      '°.'
  )
  text(
    'venusText',
    'Illuminated fraction (1 + cos ∠SVE)/2 = ' +
      fix(g.lit, 4) +
      '. Diameter 2 asin(6,051.8 km / range) = ' +
      fix(g.diameter, 2) +
      '″. Elongation ' +
      fix(g.glare) +
      '°. Solar glare below 15° is flagged as a guide, including 1 Jul. Bright limbs face right for comparison.'
  )
}
function stellarPage({ dir, series, now }) {
  const vel = s.focus === 3,
    mag = vel ? s.abMag : s.parMag
  val('star', s.star)
  val('orbit', s.orbit)
  val('lon', Math.round(dir.lon))
  val('lat', Math.round(dir.lat))
  text('lonOut', Math.abs(dir.lat) === 90 ? 'axis ' + fix(dir.lon, 0) + '°' : fix(dir.lon) + '°')
  text('latOut', fix(dir.lat) + '°')
  val('mag', mag)
  text('magValue', mag + '× · ' + (vel && mag > 1 ? 'follows marker' : 'clips at edges'))
  text('tangentTitle', vel ? 'Annual aberration · calculated' : 'Annual parallax · calculated')
  text(
    'vectorText',
    '|r| ' +
      fix(norm(now.r), 4) +
      ' AU · |v| ' +
      fix(norm(now.v), 3) +
      ' km/s. Transverse ' +
      fix(now.transverse, 2) +
      ' km/s · recession ' +
      sign(now.radial, 2) +
      ' km/s. ' +
      starName() +
      ', ' +
      fix(dir.distance, 3) +
      ' pc.' +
      (Math.abs(dir.lat) === 90
        ? ' At the pole, longitude is undefined. This slider only orients the tangent axes.'
        : '')
  )
  text(
    'tangentText',
    vel
      ? 'Displacement ' +
          fix(norm(now.aberration), 3) +
          '″ (λ, β offsets ' +
          sign(now.aberration[0], 3) +
          '″, ' +
          sign(now.aberration[1], 3) +
          '″). At 29.78 km/s the maximum is 20.5″, reached for a perpendicular sightline.'
      : 'Displacement ' +
          fix(norm(now.parallax), 4) +
          '″. Circular target semiaxis ' +
          fix(s.annualOff ? 0 : 1 / dir.distance, 4) +
          '″ · peak to peak ' +
          fix(s.annualOff ? 0 : 2 / dir.distance, 4) +
          '″. 1, 10 and 100 pc give 1″, 0.1″ and 0.01″ with orbit on.'
  )
  vectors(s, dir, now, series)
  planePlot('tangent', series, now, dir, vel, mag)
  if (vel) {
    doppler('spectrum', series, now, s.day)
    text(
      'lineText',
      'Recession ' +
        sign(now.radial, 3) +
        ' km/s · illustrative absorption at ' +
        fix(now.line, 5) +
        ' nm. The dashed rest marker is fixed. Color is illustrative.'
    )
  } else {
    const h = stars[s.star]
    text(
      'catalog',
      h
        ? 'Hipparcos fit, HIP ' +
            h.hip +
            ' · ' +
            hipText(h) +
            '. Proper motion (μα*, μδ) = (' +
            sign(h.pmRA, 2) +
            ', ' +
            sign(h.pmDec, 2) +
            ') mas/year, excluded. The annual trace uses the J1991.25 direction and fitted parallax, with no measured points.'
        : 'Custom direction, fixed at 1 pc with zero proper motion. Choose a Hipparcos star to inspect the fitted parameters.'
    )
  }
}
function rotationPage(spin) {
  for (const k of ['site', 'tilt']) val(k, s[k])
  if (document.activeElement !== $('latitude')) val('latitude', s.site)
  text('tiltValue', sign(s.tilt, 0) + '°')
  spinPlots(s, spin)
  text(
    'dialText',
    sign(spin.rate, 3) +
      '°/h · ' +
      (spin.period
        ? (spin.rate < 0 ? 'counterclockwise' : 'clockwise') +
          ' · period ' +
          fix(spin.period, 2) +
          ' h'
        : 'no precession · period undefined') +
      '. Illustrative drift for 100 m/s north over 10 s, Δeast ≈ Ω sin φ · speed · t². At a pole use a limiting local axis.'
  )
  text(
    'laserText',
    'Δf = 4A(Ω · n̂)/(λP) = ' +
      sign(spin.laser, 3) +
      ' Hz. Ideal 4 m square, A = 16 m², P = 16 m, λ = 632.8 nm. Positive tilt turns the signed normal from up toward north.'
  )
}
function gravityPage() {
  const pair = twoBody(s.days)
  val('days', s.days)
  text('elapsed', fix(s.days))
  text(
    'release',
    s.released ? 'Pause two-body run' : s.days > 0 ? 'Resume two-body run' : 'Release both bodies'
  )
  text(
    'pairTitle',
    s.center ? 'Earth-centered · relative path' : 'Barycenter · zero total momentum'
  )
  text(
    'forceText',
    'r = 149,597,870.7 km · T = 365.25636 days. GMₑ = ' + GE + ' km³/s². GM☉ = ' + GM + ' km³/s².'
  )
  text(
    'pairText',
    'Relative speed √[(GM☉ + GMₑ)/r] = ' +
      fix(speed, 5) +
      ' km/s. |a☉ − aₑ| = ' +
      fix(available * 1e8, 3) +
      ' × 10⁻⁸ + ' +
      fix(pull, 9) +
      ' = ' +
      fix(available + pull, 9) +
      ' m/s². The free period is ' +
      fix((TAU * AU) / speed / DAY, 6) +
      ' d. Inset stays barycentric.'
  )
  acceleration('forces')
  pairPlot(s, pair)
}

function render() {
  const data = readState()
  toolbar(data)
  if (s.focus <= 1) {
    orbitView('modern', data.state, s, false)
    orbitView('tycho', data.state, s, true)
    drawTracks('mars', s, data.planet)
    phases('venus', data.planet)
    if (s.focus === 1) planetPage(data.planet)
    else overview(data)
  } else if (s.focus <= 3) stellarPage(data)
  else if (s.focus === 4) rotationPage(data.spin)
  else gravityPage()
}
