import { boardHeight } from './geometry'
import { type Settings, models, modelName } from './settings'
import { type Result, type Cell, profileRows, type SweepRow } from './solver'
import { type View, pathFor, badge, fmt, degrees, icon } from './display'
import { rad, horizon, type Path } from './geometry'
import { atmosphere } from './air'
const metric = (label: string, n: number, unit = 'm', digits = 3) =>
  `<div><span class="cap">${label}</span><strong class="num">${fmt(n, digits)} <span class="unit">${unit}</span></strong></div>`
export function verdict(c: Cell, p: Path | undefined, s: Settings, i: number) {
  if (!p) return c.issue || 'No path found in range'
  if (p.status === 'blocked') return 'Water contact at ' + fmt(p.end.d / 1000) + ' km'
  if (p.status === 'unresolved') return p.reason || 'Unresolved'
  if (p.status === 'connected') return fmt(p.min.h) + ' m minimum clearance'
  const miss = boardHeight(p.end, i % 2 === 0) - s.b
  return Math.hypot(miss, p.end.z) < 0.0005
    ? 'At camera center'
    : Math.abs(miss) < 0.0005
      ? fmt(Math.abs(p.end.z)) + ' m ' + (p.end.z < 0 ? 'left' : 'right') + ' of camera'
      : fmt(Math.abs(miss)) + ' m ' + (miss < 0 ? 'below' : 'above') + ' the camera'
}
export function panel(i: number, s: Settings, res: Result, v: View) {
  const c = res.cells[i],
    p = pathFor(c, i, v),
    g = res.base
  const blocked = p?.status === 'blocked'
  const summary =
    i === 0 && blocked && !s.fixed
      ? metric('Midpoint obstruction', g.mid) + metric('Receiver shortfall', g.short)
      : p?.status === 'board'
        ? metric('Board height', boardHeight(p.end, i % 2 === 0)) +
          metric('Vertical miss', boardHeight(p.end, i % 2 === 0) - s.b)
        : p?.status === 'connected'
          ? metric('Minimum clearance', p.min.h) + metric('Required aim', p.pitch / rad, '°', 6)
          : blocked
            ? metric('First contact', p.end.d / 1000, 'km') +
              metric('Launch elevation', p.pitch / rad, '°', 6)
            : ''
  const miss = p?.status === 'board' && Math.hypot(p.end.z, boardHeight(p.end, i % 2 === 0) - s.b) >= 0.0005
  const tone = c.issue || !p ? 'warn' : blocked ? 'stop' : miss ? 'warn' : ''
  return `<article class="card" id="card${i}"><div class="scene"><div class="cardhead"><div><h2>${i % 2 ? 'Plane' : 'Sphere'}</h2><small>${i < 2 ? 'Straight light' : models[s.model] + (s.model === 'arc' ? ' · k = ' + fmt(s.k) : '')} · ${s.fixed ? 'Fixed aim' : 'Free aim'}</small></div>
 <span class="chip ${tone}">${icon(tone ? 'info' : 'check')}${miss && !c.issue ? 'Axis missed' : badge(c, p)}</span></div><div class="drawing" id="draw${i}"></div></div>
 <div class="results">${summary}
 <div class="wide row"><span>${p?.status === 'connected' ? 'Closest at ' + fmt(p.min.d / 1000) + ' km' : verdict(c, p, s, i)}</span>${p?.status === 'board' ? '<span>Right offset ' + fmt(p.end.z) + ' m</span>' : ''}${p?.status === 'blocked' && !s.fixed ? '<span>Construction ' + degrees(p.pitch) + '</span>' : ''}
 ${p?.status === 'connected' ? `<button data-aim="${i}">Use this aim ${icon('arrow')}</button>` : ''}
 ${c.paths.length > 1 ? `<label>Path <select data-path="${i}">${c.paths.map((item, j) => `<option value="${j}" ${p === item ? 'selected' : ''}>${j + 1} · ${degrees(item.pitch)}</option>`).join('')}</select></label>` : ''}</div>
 ${c.issue && p ? `<div class="wide">Unresolved · ${c.issue}</div>` : ''}</div></article>`
}
export function compare(res: Result, v: View, s: Settings, D: number) {
  const g = res.base
  const cell = (i: number) => {
    const c = res.cells[i],
      p = pathFor(c, i, v)
    return `<td><button data-cell="${i}" aria-pressed="${v.pair.includes(i)}"><span>${badge(c, p)}<br>${verdict(c, p, s, i)}</span></button></td>`
  }
  return `<div class="row"><h2>Compare predictions</h2><span class="muted">Select another cell to replace the first panel. Select either active cell to swap panels.</span></div>
 <table><thead><tr><th>Surface</th><th>Straight light</th><th>${models[s.model]}${s.model === 'arc' ? ' · k = ' + fmt(s.k) : ''}</th></tr></thead>
 <tbody><tr><th>Sphere</th>${cell(0)}${cell(2)}</tr><tr><th>Plane</th>${cell(1)}${cell(3)}</tr></tbody></table>
 <h3>Path details</h3>
 ${res.cells
   .map(
     (c, i) => `<details><summary>${modelName(s, i)} · ${badge(c, pathFor(c, i, v))}</summary>
 ${c.paths
   .map(
     (
       p,
       j
     ) => `<p><b>${j + 1}.</b> ${p.status === 'blocked' && !s.fixed ? 'Construction' : s.fixed ? 'Assumed' : 'Required'} launch ${degrees(p.pitch)} · azimuth offset ${degrees(p.yaw)}. ${verdict(c, p, s, i)}.
 ${p.status === 'connected' || p.status === 'board' ? `Minimum ${fmt(p.min.h)} m at ${fmt(p.min.d / 1000)} km. ${p.status === 'connected' ? 'Apparent arrival' : 'Board look-back'} ${degrees(-Math.asin(p.end.up))}. Vertical offset ${fmt(boardHeight(p.end, i % 2 === 0) - s.b)} m, right offset ${fmt(p.end.z)} m.` : ''}
 ${p.reverseError !== undefined ? `Reverse residual ${p.reverseError.toExponential(2)} m, ${p.angleError!.toExponential(2)}°. ` : ''}
 ${p.status === 'connected' ? `<button data-aim="${i}" data-branch="${j}">Use this aim</button> <button data-reverse="${i}" data-branch="${j}">Reverse path</button>` : ''}</p>`
   )
   .join('')}
 ${c.attempts ? `<p>Pitch search ${s.low}° to ${s.high}° · initial spacing ${fmt((s.high - s.low) / s.count, 6)}°, refined to ${fmt((s.high - s.low) / (2 * s.count), 6)}° plus local refinement · ${c.attempts} trials. Narrower paths may be missed.</p>` : ''}
 ${c.issue ? `<p>Unresolved · ${c.issue}</p>` : ''}</details>`
   )
   .join('')}
 <details><summary>Sphere geometry · ${fmt(D / 1000)} km</summary>
 <p>With straight light the laser horizon is ${fmt(horizon(s.a) / 1000)} km away. Both horizon arcs total ${fmt(g.sum)} m. The midpoint ${g.mid > 0 ? 'obstruction' : 'clearance'} is ${fmt(Math.abs(g.mid))} m. The far grazing height is ${fmt(g.far)} m, giving a signed shortfall of ${fmt(g.short)} m.</p>
 <p>Approximate grazing k = ${fmt(g.k, 6)} for constant bending with free aim. A local k cannot establish a clear path. The short circular arc is a geometry example.</p></details>`
}
export const quantities = {
  h: 'Clearance (m)',
  z: 'Lateral offset (m)',
  t: 'Temperature (°C)',
  g: 'Air gradient (K/m)',
  rh: 'Humidity (%)',
  p: 'Pressure (Pa)',
  n: 'Phase index',
  c: 'Curvature (1/m)',
  k: 'Equivalent k'
}
type Quantity = keyof typeof quantities
export function plot(values: [number, number][], marker?: number, anchors: [number, number][] = []) {
  if (!values.length) return '<p>No samples for this quantity.</p>'
  const all = values.concat(anchors)
  const minX = Math.min(...all.map((p) => p[0])),
    maxX = Math.max(...all.map((p) => p[0]))
  const minY = Math.min(...all.map((p) => p[1])),
    maxY = Math.max(...all.map((p) => p[1]))
  const X = (x: number) => 85 + (390 * (x - minX)) / (maxX - minX || 1)
  const Y = (y: number) => (maxY === minY ? 79 : 135 - (112 * (y - minY)) / (maxY - minY))
  const label = (y: number) => Number(y.toPrecision(9)).toString()
  return `<svg viewBox="0 0 500 170" width="100%" aria-hidden="true"><rect x="85" y="15" width="390" height="125" fill="#edf7f7"/><g font-size="12" fill="#264860">
 <text x="2" y="25">${label(maxY)}</text><text x="2" y="136">${label(minY)}</text><text x="85" y="158">${fmt(minX)}</text><text x="475" text-anchor="end" y="158">${fmt(maxX)}</text></g>
 <polyline points="${values.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" fill="none" stroke="#00786e" stroke-width="2.5"/>
 ${anchors.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="#c35a16"/>`).join('')}
 ${marker !== undefined && marker <= maxX ? `<path stroke="#b34b15" stroke-dasharray="4 3" d="M${X(marker)} 15v125"/>` : ''}</svg>`
}
export function profile(s: Settings, D: number, c: Cell, v: View, i: number, key: Quantity) {
  const path = pathFor(c, i, v),
    name = modelName(s, i)
  if (!path) return '<div><h3>' + name + '</h3>' + badge(c) + '</div>'
  const rows = profileRows(s, D, path, i)
  const points: [number, number][] = []
  for (const row of rows) {
    const value = row[key]
    if (value !== undefined) points.push([row.d / 1000, value])
  }
  const value = rows[v.marker][key]
  return `<div><h3>${name}</h3><p>${quantities[key]} · ${value === undefined ? 'Unavailable' : Number(value.toPrecision(10))}</p>${plot(points, (D * v.marker) / 100000)}<small>Distance along route (km)</small></div>`
}
export function profileTable(s: Settings, D: number, res: Result, v: View) {
  return (
    v.pair
      .map((i) => {
        const p = pathFor(res.cells[i], i, v)
        if (!p) return ''
        return `<details><summary>${modelName(s, i)} · data table</summary><div class="tablewrap" tabindex="0"><table><thead><tr><th>Route (m)</th>${Object.values(
          quantities
        )
          .map((n) => '<th>' + n + '</th>')
          .join('')}</tr></thead><tbody>
 ${profileRows(s, D, p, i)
   .map(
     (row) =>
       `<tr><td>${fmt(row.d)}</td>${Object.keys(quantities)
         .map((k) => `<td>${row[k as Quantity]?.toPrecision(10) ?? '—'}</td>`)
         .join('')}</tr>`
   )
   .join('')}</tbody></table></div></details>`
      })
      .join('') +
    (!v.pair.some((i) => i >= 2) || s.model === 'arc'
      ? ''
      : `<h3>Assumed air temperature by height</h3><p>Dots show input levels. Horizontal axis is height (m). Vertical axis is air temperature (°C).</p><div class="pair">${[
          s.left,
          ...(s.two ? [s.right] : [])
        ]
          .map((p, j) => {
            const a = atmosphere({ ...s, left: p, two: false, wavelength: s.wavelength || 633 }, D)
            const heights = p.layers.flatMap((row, k) =>
              k
                ? p.layers
                    .slice(k - 1, k)
                    .flatMap(([h]) =>
                      Array.from({ length: 30 }, (_, n) => h + ((row[0] - h) * (n + 1)) / 30)
                    )
                : [0]
            )
            return (
              '<div><b>' +
              (j ? 'Receiver' : 'Source') +
              '</b>' +
              plot(
                heights.map((h) => [h, a.read(0, h).t]),
                undefined,
                p.layers.map(([h, t]) => [h, t])
              ) +
              '</div>'
            )
          })
          .join('')}</div>`)
  )
}

export function board(s: Settings, res: Result, v: View) {
  return `<h2>Where does the light land?</h2><p>Test an assumed beam at a fixed aim. The board is perpendicular to the route. The cross marks the camera. Cyan points are surviving rays, amber points enter the aperture. An overlap alone cannot predict detection.</p>
 <button data-act="optics">Beam settings</button><div class="pair">${v.pair
   .map((i) => {
     const c = res.cells[i],
       b = c.beam,
       p = pathFor(c, i, v),
       name = modelName(s, i)
     if (!b?.dots.length)
       return `<div><h3>${name}</h3><p>${b ? '0 arrivals · ' + b.blocked + ' blocked · ' + b.unknown + ' unresolved. ' : ''}${b?.issue || c.issue || (b ? 'No surviving samples.' : 'Select a fixed aim and enter assumed beam widths.')}</p></div>`
     const scale =
       92 / Math.max(0.001, s.lens / 2000, ...b.dots.map((d) => Math.max(Math.abs(d.x), Math.abs(d.y))))
     return `<div><h3>${name}</h3><svg viewBox="-180 -114 360 228" width="100%" role="img" aria-label="Sampled spot">
 <rect x="-180" y="-114" width="360" height="228" rx="10" fill="#112c44"/>
 <path d="M-160 0h320M0 -100v200" stroke="#718c9b"/>
 <circle r="${(s.lens * scale) / 2000}" fill="none" stroke="white"/>
 ${b.dots.map((d) => `<circle cx="${d.x * scale}" cy="${-d.y * scale}" r="1.8" fill="${d.inside ? '#ffb971' : '#47e3ff'}"/>`).join('')}
 ${p?.status === 'board' ? `<circle cx="${p.end.z * scale}" cy="${(s.b - boardHeight(p.end, i % 2 === 0)) * scale}" r="5" stroke="#fff" fill="none"/>` : ''}
 <path d="M-164 99h50" stroke="white" stroke-width="2"/><text x="-164" y="93" font-size="10" fill="white">${fmt(50 / scale)} m</text></svg>
 <b>${b.hit ? 'Sampled aperture overlap' : 'No sampled overlap'}</b><p>${b.dots.length} arrivals · ${b.blocked} blocked · ${b.unknown} unresolved. ${b.issue}
 ${s.fov ? (b.seen ? 'Sample in field of view.' : 'No sampled ray in aperture and field of view.') : 'Field of view unknown.'}</p></div>`
   })
   .join(
     ''
   )}</div><p>Open ring marks the central ray at the board. Samples concentrate near the aperture. Density conveys no intensity. Divergence, aperture sizes and orientation are illustrative assumptions.</p>`
}
export function sweepTable(rows: SweepRow[], title: string) {
  const segments: [number, number][][] = []
  let prev: SweepRow | undefined
  for (const r of rows) {
    if (!prev || prev.values.length !== r.values.length || prev.status !== r.status)
      for (const _ of r.values) segments.push([])
    r.values.forEach((y, j) => segments[segments.length - r.values.length + j].push([r.x, y]))
    prev = r
  }
  return `<h3>${title}</h3><div class="pair">${segments.map((a) => '<div>' + plot(a, undefined, a) + '</div>').join('')}</div><div class="tablewrap" tabindex="0"><table><tr><th>Input</th><th>Status</th><th>Each path (m)</th></tr>${rows.map((r) => `<tr><td>${fmt(r.x, 6)}</td><td>${escText(r.status)}</td><td>${r.values.map((v) => fmt(v)).join(', ') || '—'}</td></tr>`).join('')}</table></div>`
}
import { esc as escText } from './display'
