const captions = [
  [
    0,
    'Both arrangements draw the same Mars reversal and Venus phases. Separate the lines to see both tracks.'
  ],
  [
    10,
    'Move the origin to Earth. The ray, range and phase stay fixed. The instruments still record motion.'
  ],
  [
    19,
    'Nearby stars shift more. Remove the annual baseline with the stars held fixed and all the parallax ellipses collapse.'
  ],
  [
    27,
    'Removing orbital velocity also erases aberration and Doppler. Bradley’s measured displacement stays on the chart.'
  ],
  [
    35,
    'Restore the orbit. Stop the ground relative to inertial axes. The pendulum and ring go quiet, yet Wettzell measured a beat.'
  ],
  [
    44,
    'Earth alone cannot bend the Sun’s path enough. Release both bodies. The Sun now traces a small circle around their shared center.'
  ],
  [53, 'You can put Earth at the center of the picture. The instruments still measure its motion.']
]
const smooth = (x) => {
  x = clamp(x, 0, 1)
  return reduced.matches ? +(x >= 0.5) : x * x * (3 - 2 * x)
}
function seekTour(time) {
  tour.time = clamp(time, 0, 60)
  const t = tour.time
  if (t === 60) tour.paused = true
  text('caption', captions.findLast(([start]) => t >= start)[1])
  s = initial()
  s.day = t < 10 ? OPEN + t * 4 : t < 19 ? 239 : t < 35 ? 110 + (t - 19) * 11 : OPEN
  s.split = t >= 3 && t < 8
  s.peel = smooth((t - 2) / 2) - smooth((t - 7) / 2)
  s.center = (t >= 11 && t < 44) || t >= 52
  s.blend = smooth((t - 10) / 2) - smooth((t - 43) / 1) + smooth((t - 51) / 2)
  s.focus = t < 19 ? 0 : t < 27 ? 2 : t < 35 ? 3 : t < 44 ? 4 : t < 53 ? 5 : 0
  s.annualOff = t >= 23 && t < 35
  s.hours = t >= 35 && t < 44 ? (t - 35) * 2 : 6
  s.spinOff = t >= 39 && t < 43
  s.days = clamp((t - 46) * 48, 0, 365)
  s.released = t >= 46 && t < 53
}
function pauseTour() {
  if (tour.time === 60) {
    seekTour(0)
    tour.paused = false
  } else tour.paused = !tour.paused
}
function leaveTour() {
  if (tour) {
    tour = null
    s.released = false
  }
}
function focusPage(mode) {
  leaveTour()
  s.focus = mode
  if (mode !== 5) s.released = false
  render()
  if (mode) $('back').focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
function reset() {
  tour = null
  s = initial()
  $('methods').open = false
  document.querySelector('#gravity details').open = false
  render()
  window.scrollTo(0, 0)
}
function step(n) {
  s.playing = false
  s.day = clamp(s.day + n, 0, END)
}
function pauseOrPlay() {
  if (tour) pauseTour()
  else if (s.released || s.daily || s.playing) s.released = s.daily = s.playing = false
  else if (s.focus === 5) s.released = true
  else if (s.focus === 4) s.daily = true
  else s.playing = true
}
function act(id, fn, inTour = false) {
  $(id).onclick = () => {
    if (!inTour) leaveTour()
    fn()
    render()
  }
}
function input(id, fn) {
  $(id).oninput = (e) => {
    leaveTour()
    fn(e.target)
    render()
  }
}
for (let i = 1; i <= 5; i++) {
  const b = document.createElement('button')
  b.id = 'short' + i
  $('summary').append(b)
  b.onclick = () => focusPage(i)
  document.querySelector('[data-row="' + i + '"]').onclick = () => focusPage(i)
}
act('back', () => focusPage(0))
input('choose', (el) => focusPage(+el.value))
act('reset', reset)
act(
  'portrait',
  () => {
    const on = document.body.classList.toggle('portrait')
    press('portrait', on)
    if (!tour) focusPage(on ? s.focus || 1 : 0)
  },
  true
)
act('center', () => (s.center = !s.center))
act('restore', () => {
  s.center = true
  s.annualOff = s.spinOff = false
})
act('peel', () => (s.split = !s.split))
for (const id of ['annualOff', 'spinOff']) input(id, (el) => (s[id] = el.checked))
act('plus', () => (s.zoom = Math.min(2, s.zoom + 0.25)))
act('minus', () => (s.zoom = Math.max(0.5, s.zoom - 0.25)))
act('play', () => (s.playing = !s.playing))
act('daily', () => (s.daily = !s.daily))
act('prev', () => step(-1))
act('next', () => step(1))
input('date', (el) => {
  s.day = +el.value
  s.playing = false
})
input('hours', (el) => {
  s.hours = +el.value
  s.daily = false
})
for (const id of ['star', 'orbit']) input(id, (el) => (s[id] = el.value))
function setDirection(lon, lat) {
  s.star = 'custom'
  s.lon = lon
  s.lat = lat
}
act('pole', () => setDirection(0, 90))
act('plane', () => setDirection(0, 0))
for (const id of ['lon', 'lat']) input(id, () => setDirection(+$('lon').value, +$('lat').value))
input('mag', (el) => (s[s.focus === 2 ? 'parMag' : 'abMag'] = +el.value))
for (const b of document.querySelectorAll('[data-site]'))
  b.onclick = () => {
    leaveTour()
    s.site = +b.dataset.site
    render()
  }
for (const id of ['tilt', 'site']) input(id, (el) => (s[id] = +el.value))
input('latitude', (el) => {
  if (Number.isFinite(el.valueAsNumber))
    s.site = clamp(Math.round(el.valueAsNumber * 10) / 10, -90, 90)
})
$('latitude').onchange = () => val('latitude', s.site)
$('latitude').onblur = () => val('latitude', s.site)
input('days', (el) => {
  s.released = false
  s.days = +el.value
})
act('release', () => (s.released = !s.released))
act('gravityReset', () => {
  s.released = false
  s.days = 0
})
// Scrub the time series directly. Keep the initial window for the whole drag.
const marsChart = $('mars')
let chartWindow
function scrubMars(e) {
  const bounds = marsChart.getBoundingClientRect()
  const t = clamp((e.clientX - bounds.left - 35) / (bounds.width - 52), 0, 1)
  s.day = Math.round(4 * (chartWindow[0] + t * (chartWindow[1] - chartWindow[0]))) / 4
  s.playing = false
  render()
}
marsChart.onpointerdown = (e) => {
  leaveTour()
  chartWindow = [Math.min(114, Math.floor(s.day)), Math.max(285, Math.ceil(s.day))]
  marsChart.setPointerCapture(e.pointerId)
  scrubMars(e)
}
marsChart.onpointermove = (e) => {
  if (marsChart.hasPointerCapture(e.pointerId)) scrubMars(e)
}
act(
  'guide',
  () => {
    tour = { paused: false }
    seekTour(0)
    window.scrollTo(0, 0)
  },
  true
)
act('pauseTour', pauseTour, true)
act('stopTour', leaveTour, true)
$('tourSeek').oninput = (e) => {
  tour.paused = true
  seekTour(+e.target.value)
  render()
}
act('export', exportPNG, true)
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === 'Escape') {
    if (tour) leaveTour()
    focusPage(0)
    return
  }
  if (
    e.target.matches('input,select,textarea') ||
    (e.key === ' ' && e.target.matches('button,summary'))
  )
    return
  if (e.key === ' ') pauseOrPlay()
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    leaveTour()
    step(e.key === 'ArrowLeft' ? -1 : 1)
  } else if (/^[1-5]$/.test(e.key)) focusPage(+e.key)
  else if (e.key.toLowerCase() === 'r') reset()
  else return
  e.preventDefault()
  render()
})

let lastTick
function animate(t) {
  const dt = lastTick == null ? 0 : (t - lastTick) / 1000
  lastTick = t
  if (!document.hidden) {
    if (tour) {
      if (!tour.paused) {
        seekTour(tour.time + dt)
        render()
      }
    } else {
      const move = (value, end) =>
        reduced.matches ? end : value + clamp(end - value, -dt * 1.5, dt * 1.5)
      if (s.playing || s.daily || s.released || s.blend !== +s.center || s.peel !== +s.split) {
        if (s.playing) s.day = (s.day + dt * 12) % END
        if (s.daily) s.hours = (s.hours + dt * 2) % 24
        if (s.released) s.days = (s.days + dt * 32) % ((TAU * AU) / speed / DAY)
        s.blend = move(s.blend, +s.center)
        s.peel = move(s.peel, +s.split)
        render()
      }
    }
  }
  requestAnimationFrame(animate)
}
document.addEventListener('visibilitychange', () => (lastTick = null))
new ResizeObserver(() => render()).observe($('lab'))
render()
requestAnimationFrame(animate)
