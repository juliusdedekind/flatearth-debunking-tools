import { boardHeight } from './geometry'
import { type Path, R, rad, atRange, horizon } from './geometry'
import type { RecordData } from './records'
import type { Result, Cell } from './solver'
import { type Settings, modelName } from './settings'
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const input = (id: string) => $<HTMLInputElement>(id)
export const esc = (s: unknown) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const fmt = (v?: number, n = 3) =>
  v === undefined || !Number.isFinite(v) ? '—' : v.toFixed(n).replace(/^-0\.0+$/, (x) => x.slice(1))
export const degrees = (r: number) => fmt(r / rad, 6) + '°'
const icons: Record<string, string> = {
  play: 'M21 12A9 9 0 1 1 3 12a9 9 0 1 1 18 0M10 8l6 4-6 4z',
  undo: 'M9 5L3 11l6 6M4 11h9q8 0 8 8',
  reset: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  share: 'M12 15V3m-5 5 5-5 5 5M4 13v7h16v-7',
  target: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M1 12h6m10 0h6M12 1v6m0 10v6M11 12h2',
  angle: 'M20 18H3L18 5M11 11q3 3 3 7',
  bend: 'M2 17Q12 -1 22 17M17 16l5 1-1-5',
  settings: 'M3 6h5m4 0h9M3 18h9m4 0h5M8 3v6h4V3zM12 15v6h4v-6z',
  chart: 'M3 3v17h18M6 15l5-7 4 4 6-8',
  cube: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  book: 'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4Q16 3 12 6v15',
  sweep: 'M3 17l5-10 5 12 5-14 3 7',
  close: 'M5 5l14 14M19 5 5 19',
  check: 'M4 12l5 5L20 6',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v5M12 7v.6',
  stop: 'M4 12h16M12 4v16',
  arrow: 'M4 12h16m-6-6 6 6-6 6'
}
export const icon = (name: string) =>
  `<svg aria-hidden="true" class="ico" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`
export const badge = (c: Cell, p?: Path) =>
  c.issue
    ? 'Unresolved'
    : !p
      ? 'No path in range'
      : p.status === 'blocked'
        ? 'Blocked'
        : p.status === 'connected'
          ? 'Clear path'
          : p.status === 'unresolved'
            ? 'Unresolved'
            : 'At board'
export function map(r: RecordData) {
  const [lat, lon] = r.points[0]
  const coords = r.points.map(([a, b]) => [(b - lon) * Math.cos(lat * rad), lat - a])
  const [dx, dy] = coords.at(-1)!,
    scale = Math.min(87 / Math.abs(dx), 45 / Math.abs(dy))
  const pts = coords.map(([x, y]) => [78 + (x - dx / 2) * scale, 44 + (y - dy / 2) * scale])
  return `<svg class="map" role="img" aria-label="North up route from ${r.from} to ${r.to}, ${fmt(r.bearing)} degrees true" viewBox="0 0 156 88"><defs><pattern id="grid" patternUnits="userSpaceOnUse" width="18" height="18"><path d="M18 0H0V18" fill="none" stroke="#c1dee3"/></pattern></defs><rect width="156" height="88" fill="#e1f2f5"/><rect width="156" height="88" fill="url(#grid)"/><path d="M12 26l4-11 4 11-4-3Z" fill="#275a68"/><text x="12" y="12" font-size="10" fill="#174856">N</text><polyline points="${pts.join(' ')}" stroke="#007769" stroke-width="2" fill="none" stroke-dasharray="4 2"/>${[pts[0], pts.at(-1)!].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" fill="${i ? '#113c54' : '#008373'}" stroke="white" stroke-width="2"/><text x="${x + (x > 78 ? -10 : 10)}" y="${y + 4}" text-anchor="${x > 78 ? 'end' : 'start'}" fill="#143e50" font-size="13" font-weight="bold">${i ? r.to : r.from}</text>`).join('')}</svg>`
}
export type Camera = { active: boolean; mode: string; zoom: number; az: number; el: number }
export type View = { pair: number[]; branches: number[]; real: boolean; marker: number; camera: Camera }
export const pathFor = (c: Cell, i: number, v: View) => c.paths[v.branches[i]] ?? c.paths[0]
export function height(d: number, h: number, D: number, sphere: boolean) {
  return sphere ? (R + h) * Math.cos((d - D / 2) / R) - R * Math.cos(D / (2 * R)) : h
}
export function scales(s: Settings, D: number, res: Result, v: View, W: number) {
  let low = 0,
    high = Math.max(s.a, s.b, 10, height(D / 2, 0, D, true))
  for (const i of v.pair) {
    const path = pathFor(res.cells[i], i, v)
    for (const p of path?.points ?? []) {
      const y = height(p.d, p.h, D, i % 2 === 0)
      low = Math.min(low, y)
      high = Math.max(high, y)
    }
  }
  const horizontal = (W - 94) / D,
    vertical = v.real ? horizontal : 115 / (high - low)
  return { vertical, base: 168 + low * vertical, exaggeration: vertical / horizontal }
}
const line = (x: number, y: number, u: number, v: number, color: string, more = '') =>
  `<path d="M${x} ${y}L${u} ${v}" stroke="${color}" ${more}/>`
export function diagram(
  index: number,
  r: RecordData,
  s: Settings,
  D: number,
  res: Result,
  v: View,
  W: number,
  showMarker: boolean
) {
  const { vertical, base } = scales(s, D, res, v, W)
  const sphere = index % 2 === 0,
    c = res.cells[index],
    p = pathFor(c, index, v)
  const X = (d: number) => 47 + ((W - 94) * d) / D
  const Y = (d: number, h: number) => base - vertical * height(d, h, D, sphere)
  const id = 'g' + index
  const text = (x: number, y: number, str: string, color = '#e1f4fb', anchor = 'middle', size = 12) =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="550" text-anchor="${anchor}" paint-order="stroke" stroke="#0d2c44" stroke-width="3" stroke-linejoin="round">${str}</text>`
  const water = Array.from({ length: 121 }, (_, j) => {
    const x = (W * j) / 120
    return x + ',' + Y(((x - 47) * D) / (W - 94), 0)
  }).join(' ')
  const beam = p?.points.map((pt) => X(pt.d) + ',' + Y(pt.d, pt.h)).join(' ')
  const flat = index === 1,
    blocked = p?.status === 'blocked'
  let ink = ''
  const source = Y(0, s.a),
    receiver = Y(D, s.b)
  const ghost = sphere && !s.fixed && ((index === 0 && blocked) || index === 2)
  if (ghost) ink += line(47, source, W - 47, receiver, '#ffad8a', 'stroke-dasharray="6 5" stroke-width="2"')
  if (showMarker) {
    const d = Math.min(D, horizon(s.a))
    const dx = Math.min(D * 0.28, 5500)
    ink += line(
      X(0),
      source,
      X(dx),
      source - (sphere ? dx * Math.tan(D / (2 * R)) * vertical : 0),
      '#ffeab3',
      'stroke-dasharray="5 3"'
    )
    ink += text(94, source - 16, 'Local level', '#ffeab3')
    if (sphere && d < D) {
      const x = X(d),
        y = Y(d, 0)
      ink += line(x, y, x, y - 25, '#ffc28e') + text(x, y - 30, 'Horizon', '#ffc28e')
    }
  }
  if (p) {
    const color = index < 2 ? '#61e8ff' : '#8ef4bc'
    ink += `<polyline points="${beam}" stroke="${color}" stroke-width="7" opacity=".18" fill="none"/><polyline points="${beam}" stroke="${color}" stroke-width="2.25" fill="none"/>`
    if (blocked) {
      const x = X(p.end.d),
        y = Y(p.end.d, 0)
      ink += `<circle cx="${x}" cy="${y}" r="5" fill="#ff9768" stroke="#ffe8cc" stroke-width="2"/>`
      ink +=
        line(x, y - 5, x, 28, '#f6b397', 'stroke-dasharray="3 3"') +
        text(Math.max(54, Math.min(W - 54, x)), 20, 'Water contact', '#ffbf9d')
    }
    if (!s.fixed && sphere && index === 0 && !v.real && res.base.mid > 0) {
      const x = W / 2,
        y = Y(D / 2, 0),
        h = Y(D / 2, -res.base.mid)
      ink +=
        line(x, y, x, h, '#ffb594', 'stroke-dasharray="4 3"') +
        line(x - 5, y, x + 5, y, '#ffb594') +
        line(x - 5, h, x + 5, h, '#ffb594')
      ink +=
        text(x, (y + h) / 2 + 4, fmt(res.base.mid) + ' m', '#ffd2b7', 'middle', 14) +
        text(x, Math.max(h + 20, 183), 'Dashed construction', '#ffbe9d')
    } else if (!blocked && p.status !== 'unresolved') {
      const label = s.fixed
        ? 'Board height ' + fmt(boardHeight(p.end, index % 2 === 0)) + ' m'
        : index >= 2
          ? 'Closest • ' + fmt(p.min.h) + ' m'
          : 'Straight connection'
      const x = X(p.min.d),
        y = Y(p.min.d, p.min.h)
      if (!s.fixed && index >= 2)
        ink += `<circle cx="${x}" cy="${y}" r="4.5" fill="#a2ffbf" stroke="#154653" stroke-width="1.5"/>`
      ink += text(W / 2, 24, label, '#a1f3de', 'middle', 13)
      if (!s.fixed && sphere && index === 2) ink += text(W / 2, 186, 'Straight construction', '#ffc5a3')
    }
    if (s.fixed && p.status === 'board')
      ink += `<circle cx="${W - 47}" cy="${Y(D, p.end.h)}" r="4.5" fill="#fff" stroke="#52cde2"/>`
  } else ink += text(W / 2, 40, c.issue ? 'Search unresolved' : 'No path found in range')
  const labels = [r.from, r.to]
  for (let i = 0; i < 2; i++) {
    const right = i === 1,
      x = right ? W - 47 : 47,
      y = right ? receiver : source,
      dir = right ? -1 : 1
    ink += `<g transform="translate(${x} ${y}) scale(${dir} 1)"><path d="M0 3V${Math.max(7, base - y)}M-6 6L0 2L6 6" stroke="#c1dce5" stroke-width="2" fill="none"/><rect x="-11" y="-5.5" width="18" height="11" rx="2" fill="#09243a" stroke="#e2f3ff" stroke-width="1.5"/><path d="M7 -4h4v8H7z" fill="#7ff4fd"/><circle r="2.5" fill="#88eafa"/></g>`
    ink += text(
      x,
      Math.min(195, y + 26),
      labels[i] +
        ' · ' +
        fmt(right ? s.b : s.a, (right ? s.b : s.a) % 0.01 > 0.0001 && r.id.startsWith('UT') ? 3 : 2) +
        ' m',
      '#e3f4ff'
    )
  }
  if (flat && !s.fixed && !v.real) ink += text(W / 2, base - 33, 'Parallel local levels', '#a6f0f9')
  if (showMarker) {
    const x = X((v.marker * D) / 100)
    ink += line(x, 2, x, 198, '#ffe9ae', 'stroke-dasharray="2 3"')
    const z = p && atRange(p.points, (v.marker * D) / 100)
    if (z) ink += `<circle cx="${x}" cy="${Y(z.d, z.h)}" r="4" fill="#ffda75"/>`
  }
  const ticks = Array.from({ length: 5 }, (_, j) => {
    const x = X((D * j) / 4)
    return (
      line(x, 201, x, 206, '#bacfda') +
      text(x, 221, fmt((D * j) / 4000, 1) + (j === 4 ? ' km' : ''), '#c2d7e3', 'middle', 11)
    )
  }).join('')
  let seed = 427
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const stars = Array.from(
    { length: 58 },
    () =>
      `<circle cx="${rand() * W}" cy="${rand() * 110}" r="${0.25 + rand() * 0.75}" fill="#e5f6ff" opacity="${rand() * 0.65}"/>`
  ).join('')
  const ripples = Array.from({ length: 140 }, () => {
    const x = rand() * W,
      y = rand() * 200
    return line(x, y, x + rand() * 24, y, '#83e6f6', `opacity="${rand() * 0.22}"`)
  }).join('')
  return `<svg viewBox="0 0 ${W} 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${modelName(s, index)}. ${badge(c, p)}. Heights in metres." style="font-family:Inter,Arial,sans-serif">
 <defs><linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="#112c44"/><stop offset=".61" stop-color="#245674"/><stop offset="1" stop-color="#6995a3"/></linearGradient>
 <linearGradient id="${id}w" x2="0" y2="1"><stop stop-color="#136781"/><stop offset="1" stop-color="#092a43"/></linearGradient>
 <clipPath id="${id}wet"><polyline points="${water} ${W},230 0,230"/></clipPath></defs>
 <rect width="${W}" height="230" fill="url(#${id}s)"/>${stars}
 ${[0, 0.25, 0.5, 0.75, 1].map((f) => line(X(f * D), 4, X(f * D), 200, '#b5eaff', 'opacity=".15" stroke-dasharray="2 4"')).join('')}
 <g clip-path="url(#${id}wet)"><rect width="${W}" height="230" fill="url(#${id}w)"/>${ripples}</g>
 <polyline points="${water}" fill="none" stroke="#7bccdc" stroke-width="1.6"/>
 ${ink}${line(47, 201, W - 47, 201, '#94bbcc')}${ticks}</svg>`
}
