// Commit only complete steps. A preview at an arbitrary time does not
// change the integration grid on subsequent animation frames.
export function integrate(y, derivative, step, stop = () => null) {
  let t = 0,
    ended
  const shifted = (z, h) => y.map((v, i) => v + h * z[i])
  function rk(h) {
    const a = derivative(y),
      b = derivative(shifted(a, h / 2)),
      c = derivative(shifted(b, h / 2)),
      d = derivative(shifted(c, h))
    return y.map((v, i) => v + (h * (a[i] + 2 * b[i] + 2 * c[i] + d[i])) / 6)
  }
  return (time) => {
    if (!ended && time < t) throw Error('Restart before rewinding a trial.')
    let steps = 0
    while (!ended && time > t) {
      const h = step(y),
        dt = Math.min(h, time - t)
      let next = rk(dt)
      const reason = stop(next)
      if (reason) {
        let low = 0,
          high = dt
        for (let i = 0; i < 40; i++) {
          const m = (low + high) / 2
          if (stop(rk(m))) high = m
          else low = m
        }
        next = rk(low)
        t += low
        ended = reason
        y = next
      } else if (dt < h) return { y: next, t: time }
      else {
        y = next
        t += h
      }
      if (++steps > 30000) ended = 'Step budget reached. Restart with shorter intervals.'
    }
    return { y, t, ended }
  }
}
