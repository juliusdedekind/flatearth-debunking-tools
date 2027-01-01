import { trace } from './trace'
import { aim, rad, type Scene, type Path } from './geometry'
import type { Field } from './air'
export type Search = { low: number; high: number; count: number }
export type Outcome = { paths: Path[]; issue: string; attempts: number }
type Sample = { p: number; value: number }
const finite = (t: Sample) => Number.isFinite(t.value)
// A water strike has no board residual. Refine a transition from its clear
// side, then bracket only within the continuous, surviving part of the fan.
export function* search(
  scene: Scene,
  field: Field,
  ref: boolean,
  range: Search,
  step: number
): Generator<void, Outcome> {
  const { a, b } = scene
  let issue = '',
    attempts = 0
  function sample(p: number): Sample {
    attempts++
    const t = trace(scene, field, ref, p, 0, step, false, 0, false)
    if (t.status === 'unresolved') issue = t.reason || 'Trace incomplete'
    return { p, value: t.status === 'board' ? t.end.h - b : NaN }
  }
  const grid: Sample[] = [],
    candidates: Sample[] = []
  const lo = range.low * rad,
    hi = range.high * rad
  for (let i = 0; i <= range.count; i++) {
    grid.push(sample(lo + ((hi - lo) * i) / range.count))
    yield
  }
  for (const pitch of [0, aim(scene, 0), Math.atan((b - a) / scene.D)])
    if (pitch > lo && pitch < hi) grid.push(sample(pitch))
  grid.sort((l, r) => l.p - r.p)
  const extra: Sample[] = []
  for (let i = 1; i < grid.length; i++) {
    const u = grid[i - 1],
      v = grid[i]
    if (finite(u) !== finite(v)) {
      let l = u,
        r = v
      for (let j = 0; j < 22; j++) {
        const mid = sample((l.p + r.p) / 2)
        if (finite(l) === finite(mid)) l = mid
        else r = mid
        extra.push(mid)
        yield
      }
    }
    const w = grid[i + 1]
    if (!w || !finite(u) || !finite(v) || !finite(w)) continue
    // Locate a fold in board height. A double root need not change sign.
    if ((v.value - u.value) * (w.value - v.value) < 0) {
      let l = u.p,
        r = w.p
      const sign = v.value < u.value ? 1 : -1
      for (let j = 0; j < 26; j++) {
        const first = sample(l + (r - l) / 3),
          second = sample(r - (r - l) / 3)
        extra.push(first, second)
        yield
        if (!finite(first) || !finite(second)) {
          issue = 'Broken branch near an extremum'
          break
        }
        if (sign * first.value < sign * second.value) r = second.p
        else l = first.p
      }
    }
  }
  const all = [...grid, ...extra].sort((l, r) => l.p - r.p)
  for (let i = 0; i < all.length; i++) {
    let l = all[i],
      r = all[i + 1]
    if (!finite(l)) continue
    if (Math.abs(l.value) < 1e-7) candidates.push(l)
    if (!r || !finite(r) || l.value * r.value >= 0) continue
    for (let j = 0; j < 40; j++) {
      const mid = sample((l.p + r.p) / 2)
      yield
      if (!finite(mid)) {
        issue = 'Gap inside angular bracket'
        break
      }
      if (Math.abs(mid.value) < 1e-8) {
        candidates.push(mid)
        break
      }
      if (l.value * mid.value > 0) l = mid
      else r = mid
      if (j === 39) issue = 'Residual did not converge'
    }
  }
  const paths: Path[] = []
  for (const { p } of candidates) {
    if (paths.some((t) => Math.abs(t.pitch - p) < 1e-9)) continue
    const t = trace(scene, field, ref, p, 0, step)
    const back = trace(scene, field, ref, -t.end.angle, 0, step, true)
    t.reverseError = Math.abs(back.end.h - a)
    t.angleError = Math.abs(back.end.angle + p) / rad
    if (
      back.status !== 'board' ||
      t.status !== 'board' ||
      Math.abs(t.end.h - b) > 0.0005 ||
      t.reverseError > 0.0005 ||
      t.angleError > 0.0000005
    ) {
      issue = 'Forward and reverse verification incomplete'
      continue
    }
    t.status = 'connected'
    paths.push(t)
    yield
  }
  return { paths, issue, attempts }
}
export function agrees(a: Path, b: Path) {
  return (
    a.status === b.status &&
    Math.abs(a.end.h - b.end.h) < 0.0005 &&
    Math.abs(a.end.z - b.end.z) < 0.0005 &&
    Math.abs(a.min.h - b.min.h) < 0.0005 &&
    Math.abs(a.end.d - b.end.d) < 0.5 &&
    Math.abs(a.min.d - b.min.d) < 0.5 &&
    Math.abs(a.pitch - b.pitch) / rad < 0.0000005 &&
    Math.abs(a.end.angle - b.end.angle) / rad < 0.0000005
  )
}
export function* verified(
  scene: Scene,
  air: Field,
  fine: Field,
  ref: boolean,
  range: Search
): Generator<void, Outcome> {
  const coarse = yield* search(scene, air, ref, range, 160)
  const result = yield* search(scene, fine, ref, { ...range, count: range.count * 2 }, 80)
  result.attempts += coarse.attempts
  if (
    result.paths.length !== coarse.paths.length ||
    result.paths.some((p, i) => !agrees(p, coarse.paths[i]))
  )
    result.issue = 'Path count or precision changed on refinement'
  else if (coarse.issue && !result.issue) result.issue = coarse.issue
  return result
}
