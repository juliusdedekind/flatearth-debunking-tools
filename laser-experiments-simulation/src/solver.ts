import { boardHeight, baseline, geometric, rad, atRange, type Path, type Scene } from './geometry'
import { atmosphere, curvature, type Field } from './air'
import { trace } from './trace'
import { agrees, verified } from './search'
import type { Settings } from './settings'
export interface Dot {
  x: number
  y: number
  inside: boolean
  inView: boolean
}
export type Beam = {
  dots: Dot[]
  blocked: number
  unknown: number
  issue: string
  hit: boolean
  seen: boolean
}
export type Cell = { paths: Path[]; issue: string; attempts: number; beam?: Beam }
export type Request = { s: Settings; D: number }
export type Result = { cells: Cell[]; base: ReturnType<typeof baseline> }
export type Task<T> = Generator<void, T>
function* bundle(scene: Scene, s: Settings, k: number, field?: Field): Task<Beam> {
  const out: Beam = { dots: [], blocked: 0, unknown: 0, hit: false, seen: false, issue: '' }
  const hv = s.vertical / 2000,
    hh = s.horizontal / 2000,
    ap = s.diameter / 2000
  if (!hv || !hh || !ap || !s.lens || !s.wavelength) {
    out.issue = 'Enter both assumed divergences, emitter and camera diameters and wavelength.'
    return out
  }
  function send(x: number, y: number, z = 0, h = 0) {
    const p = s.pitch * rad + y * hv,
      w = s.yaw * rad + x * hh
    if (scene.a + h <= 0) {
      out.blocked++
      return
    }
    const shifted = { ...scene, a: scene.a + h }
    const t = field
      ? trace(shifted, field, s.model === 'bislin', p, w, 80, false, z, false)
      : geometric(shifted, k, p, w, 1, z)
    if (t.status === 'blocked') {
      out.blocked++
      return
    }
    if (t.status !== 'board') {
      out.unknown++
      return
    }
    const X = t.end.z,
      Y = boardHeight(t.end, scene.sphere) - scene.b
    const inside = Math.hypot(X, Y) <= s.lens / 2000
    const inView =
      s.fov > 0 &&
      Math.acos(Math.min(1, -t.end.up * Math.sin(s.look * rad) + t.end.forward * Math.cos(s.look * rad))) <=
        (s.fov * rad) / 2
    out.dots.push({ x: X, y: Y, inside, inView })
    out.hit ||= inside
    out.seen ||= inside && inView
    return { x: X, y: Y }
  }
  // Concentric launch rings, then local refinement around the closest
  // surviving direction. Count samples only, never infer optical power.
  let best = Infinity,
    cx = 0,
    cy = 0
  for (const n of [0, 1, 2, 3, 4, 5, 6]) {
    const count = n === 0 ? 1 : 8 * n
    for (let i = 0; i < count; i++) {
      const angle = (i * 2 * Math.PI) / count,
        x = (n * Math.cos(angle)) / 6,
        y = (n * Math.sin(angle)) / 6
      const pt = send(x, y)
      if (pt && Math.hypot(pt.x, pt.y) < best) {
        best = Math.hypot(pt.x, pt.y)
        cx = x
        cy = y
      }
      if (n === 6) send(x, y, ap * x, ap * y)
      yield
    }
  }
  for (let level = 0; level < 11; level++) {
    const x0 = cx,
      y0 = cy
    for (let j = 0; j < 8; j++) {
      const ang = (j * Math.PI) / 4,
        step = 1 / (6 * 2 ** level)
      const x = x0 + Math.cos(ang) * step,
        y = y0 + Math.sin(ang) * step
      if (x * x + y * y > 1 + 1e-12) continue
      const pt = send(x, y)
      if (pt && Math.hypot(pt.x, pt.y) < best) {
        best = Math.hypot(pt.x, pt.y)
        cx = x
        cy = y
      }
      yield
    }
  }
  for (let i = 0; i < 8; i++) {
    send(cx, cy, ap * Math.cos((i * Math.PI) / 4), ap * Math.sin((i * Math.PI) / 4))
    yield
  }
  if (!out.hit) out.issue = 'No sampled overlap. Unsampled rays remain unresolved.'
  if (out.unknown) out.issue += ' Some rays left the air model.'
  return out
}
export function* calculate({ s, D }: Request, only?: number): Task<Result> {
  const base = baseline({ ...s, D }),
    cells: Cell[] = []
  let air: Field | undefined,
    fine: Field | undefined,
    problem = ''
  if (s.model !== 'arc' && (only === undefined || only >= 2)) {
    try {
      if (s.model === 'physical' && !s.wavelength)
        throw Error('Choose an assumed wavelength for Ciddor air.')
      const opt = { ...s, wavelength: s.wavelength || 633 }
      air = atmosphere(opt, D)
      fine = atmosphere(opt, D, 2)
    } catch (e) {
      problem = String((e as Error).message)
    }
  }
  for (let i = 0; i < 4; i++) {
    if (only !== undefined && i !== only) continue
    const scene = { a: s.a, b: s.b, D, sphere: i % 2 === 0 },
      k = i >= 2 ? s.k : 0
    const field = i >= 2 ? fine : undefined
    const cell: Cell = { paths: [], attempts: 0, issue: '' }
    cells[i] = cell
    if (i >= 2 && problem) {
      cell.issue = problem
      continue
    }
    if (!field) {
      cell.paths = [geometric(scene, k, s.fixed ? s.pitch * rad : undefined, s.fixed ? s.yaw * rad : 0)]
    } else if (s.fixed) {
      const p = trace(scene, field, s.model === 'bislin', s.pitch * rad, s.yaw * rad, 80)
      const coarse = trace(scene, air!, s.model === 'bislin', s.pitch * rad, s.yaw * rad)
      if (!agrees(coarse, p) || p.status === 'unresolved')
        cell.issue = p.reason || 'Precision changed on refinement'
      cell.paths = [p]
    } else {
      Object.assign(cell, yield* verified(scene, air!, field, s.model === 'bislin', s))
    }
    if (s.beam && s.fixed) cell.beam = yield* bundle(scene, s, k, field)
    yield
  }
  return { cells, base }
}
export type SweepKey = 'a' | 'b' | 'pitch' | 'vertical' | 'layer'
export type SweepRow = { x: number; values: number[]; status: string }
export type SweepSpec = { key: SweepKey; cell: number; lo: number; hi: number }
export function* sweep(input: Request, spec: SweepSpec): Task<SweepRow[]> {
  const { cell, key, lo, hi } = spec
  const rows: SweepRow[] = []
  function* row(x: number): Task<SweepRow> {
    const s = structuredClone(input.s)
    if (key === 'layer') s.left.layers[1][1] = x
    else s[key] = x
    const c = (yield* calculate({ s, D: input.D }, cell)).cells[cell]
    const paths = c.paths
    const status = c.issue || paths[0]?.status || 'no path in range'
    let values = c.issue
      ? []
      : paths.flatMap((p) =>
          p.status === 'board'
            ? [boardHeight(p.end, cell % 2 === 0) - s.b]
            : p.status === 'connected'
              ? [p.min.h]
              : []
        )
    if (key === 'vertical') {
      const ys = c.beam?.dots.map((dot) => dot.y) ?? []
      values = ys.length ? [Math.max(...ys) - Math.min(...ys)] : []
    }
    const item = { x, values, status }
    rows.push(item)
    return item
  }
  let prev = yield* row(lo)
  for (let i = 1; i <= 12; i++) {
    const next = yield* row(lo + (i * (hi - lo)) / 12)
    let a = prev,
      b = next
    for (let j = 0; j < 5 && (a.status !== b.status || a.values.length !== b.values.length); j++) {
      const m = yield* row((a.x + b.x) / 2)
      if (m.status === a.status && m.values.length === a.values.length) a = m
      else b = m
    }
    prev = next
  }
  return rows.sort((a, b) => a.x - b.x)
}
export function profileRows(
  s: Settings,
  D: number,
  path: Path,
  index: number
): ({ d: number } & Partial<
  Record<'h' | 'z' | 't' | 'g' | 'rh' | 'p' | 'n' | 'c' | 'k' | 'angle', number>
>)[] {
  const field =
    index >= 2 && s.model !== 'arc' ? atmosphere({ ...s, wavelength: s.wavelength || 633 }, D, 2) : null
  return Array.from({ length: 101 }, (_, i) => {
    const d = (D * i) / 100,
      pt = atRange(path.points, d)
    if (!pt) return { d }
    const v = field?.read(d, pt.h)
    const c = v
      ? curvature(
          {
            ...v,
            gd:
              (v.gd * (index % 2 === 0 ? 6371000 / (6371000 + pt.h) : 1) * pt.forward) / Math.cos(pt.angle)
          },
          pt.angle,
          s.model === 'bislin'
        )
      : (index >= 2 ? s.k : 0) / 6371000
    return {
      ...pt,
      d,
      t: v?.t,
      g: v?.g,
      rh: v?.rh,
      p: v?.p,
      n: s.wavelength ? v?.n : undefined,
      c,
      k: c * 6371000
    }
  })
}
