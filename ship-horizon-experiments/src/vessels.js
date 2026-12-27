import * as T from 'three'
import { MeshBVH, MeshBVHUniformStruct, FloatVertexAttributeTexture, SAH } from 'three-mesh-bvh'
import { types } from './scenario.js'

// Original geometry, local right / up / forward. Each material stores linear
// albedo and surface roughness. A single indexed tree per distinct loadout.
export function buildShip(v) {
  const { length: L, beam: B, deck: D, bridge: A, mast: M, draft: K, id } = v
  const positions = [],
    colors = [],
    indices = []
  const V = (...a) => new T.Vector3(...a)
  const ivory = 0xedece2,
    ink = 0x233544,
    glass = 0x204356,
    steel = 0x8999a2,
    navy = 0x122c41,
    red = 0xb33621
  const grey = id === 3 || id === 5,
    white = grey ? 0x94a3ab : ivory
  function mesh(g, color, rough = 0.64) {
    const offset = positions.length / 3,
      attr = g.attributes.position,
      c = new T.Color(color)
    for (let i = 0; i < attr.count; i++) {
      // Keep optional fittings within the envelope even on edited hulls.
      positions.push(
        T.MathUtils.clamp(attr.getX(i), -B / 2, B / 2),
        T.MathUtils.clamp(attr.getY(i), -K, M),
        T.MathUtils.clamp(attr.getZ(i), -L / 2 - 0.101, L / 2)
      )
      colors.push(c.r, c.g, c.b, rough)
    }
    if (g.index) for (const i of g.index.array) indices.push(offset + i)
    else for (let i = 0; i < attr.count; i++) indices.push(offset + i)
    g.dispose()
  }
  function box(x, y, z, w, h, l, c, rough) {
    mesh(new T.BoxGeometry(w, h, l).translate(x, y, z), c, rough)
  }
  function rod(a, b, r, c = ivory, r2 = r) {
    const dir = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5)
    mesh(
      new T.CylinderGeometry(r2, r, dir.length(), 8)
        .applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()))
        .translate(...mid),
      c
    )
  }
  function dome(x, y, z, r, c = ivory) {
    mesh(new T.SphereGeometry(r, 12, 8).translate(x, y, z), c, 0.4)
  }
  function sheet(a, b, c, d, col) {
    mesh(
      new T.BufferGeometry().setAttribute(
        'position',
        new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)
      ),
      col
    )
  }
  const hull = [navy, 0x172c45, 0x283133, steel, ivory, steel][id]
  const stations = [
    [-0.5, 0.76],
    [-0.485, 0.88],
    [-0.44, 0.97],
    [-0.36, 1],
    [0.24, 1],
    [0.31, 0.95],
    [0.38, 0.78],
    [0.43, 0.55],
    [0.47, 0.28],
    [0.495, 0.06],
    [0.5, 0]
  ]
  function section(z, w, y) {
    const width = ((w * B) / 2) * (y < 0 ? 1 + (0.6 * y) / K : 1 - (1 - y / D) * 0.12)
    return [V(-width, y, z * L), V(width, y, z * L)]
  }
  const bands = [
    [-K, 0, red],
    [0, 0.12, red],
    [0.12, 0.17, ink],
    [0.17, 0.965, hull],
    [0.965, 1, id === 0 ? 0xdd8845 : white]
  ]
  for (const [low, high, color] of bands) {
    let prev
    for (const [z, w] of stations) {
      const [a, b] = section(z, w, low < 0 ? low : low * D),
        [c, d] = section(z, w, high * D)
      if (!prev) sheet(a, b, d, c, color)
      else {
        sheet(prev[0], a, c, prev[2], color)
        sheet(b, prev[1], prev[3], d, color)
        if (high === 1) sheet(prev[2], c, d, prev[3], id === 4 ? 0xa18061 : 0x626769)
      }
      prev = [a, b, c, d]
    }
  }
  const z = types[id][8] * L,
    S = A - D
  function house(center, bottom, height, w, l, levels, col = white) {
    const dy = height / levels
    box(0, bottom + height / 2, center, w, height, l, col)
    for (let i = 0; i < levels; i++) {
      const y = bottom + dy * (i + 0.64)
      box(0, y, center, w + 0.04, dy * 0.35, l + 0.04, glass, 0.2)
      box(0, bottom + dy * (i + 0.97), center, w * 1.022, 0.07 * dy, l * 1.01, col)
      for (let j = -4; j <= 4; j++) box((j * w) / 9, y, center, w * 0.018, dy * 0.38, l + 0.1, col)
    }
  }
  function funnel(x, y, p, w, h) {
    rod(V(x, y, p), V(x, y + h, p - h * 0.14), w, grey ? steel : 0xc35532)
    rod(V(x, y + h * 0.75, p - h * 0.105), V(x, y + h, p - h * 0.14), w * 1.04, ink)
    for (const s of [-1, 1])
      rod(
        V(x + s * w * 0.46, y + h, p - h * 0.14),
        V(x + s * w * 0.46, y + h * 1.14, p - h * 0.14),
        w * 0.35,
        0x191e24
      )
  }
  if (id === 0) {
    const palette = [
      0xb13a28, 0xe68c24, 0x387776, 0x245476, 0x933328, 0x2d5865, 0xcac9b7, 0xad4228, 0x276d81, 0xd26328
    ]
    const w = B / 22,
      h = S / 12,
      l = L / 30
    // Stacks with side and end corrugation, twist-lock gaps and door bars.
    for (let j = 0; j < 26; j++) {
      const p = L * (-0.45 + j / 30)
      if (Math.abs(p - z) < 0.055 * L || j === 4) continue
      const count = j < 2 ? 18 : j > 23 ? 16 : 22
      const layers = j < 2 ? 8 : j > 22 ? 7 : 10
      for (let k = 0; k < count; k++)
        for (let r = 0; r < layers; r++) {
          const x = (k - (count - 1) * 0.5) * w,
            y = D + h * (r + 0.5)
          box(
            x,
            y,
            p,
            w * 0.96,
            h * 0.96,
            l * 0.96,
            palette[Math.abs(Math.floor(Math.sin(j * 157 + k * 7 + r * 19) * 9981)) % palette.length]
          )
          if (!j) {
            for (const f of [-0.36, -0.1, 0.1, 0.36])
              box(x + f * w, y, p - 0.481 * l, 0.042 * w, h * 0.87, 0.09, 0x879391)
            box(x, y - h * 0.28, p - 0.482 * l, 0.88 * w, h * 0.03, 0.1, ink)
            box(x + w * 0.23, y + h * 0.26, p - 0.483 * l, w * 0.25, h * 0.1, 0.1, 0xa4a693)
          }
        }
    }
    house(z, D, S * 0.88, B * 0.68, L * 0.053, 6)
    house(z, D + S * 0.88, S * 0.12, B * 0.91, L * 0.047, 1)
    funnel(B * 0.28, D, -0.317 * L, B * 0.095, S * 1.04)
  } else if (id === 1) {
    house(-0.034 * L, D, S * 0.83, B * 0.92, L * 0.772, 11)
    for (let i = 0; i < 11; i++) {
      const y = D + ((S * 0.83) / 11) * (i + 0.5)
      for (const side of [-1, 1]) {
        for (let j = -26; j < 27; j++) box(side * B * 0.462, y, (j / 70 - 0.034) * L, 0.45, S / 14, 0.28, ivory)
        if (i === 1)
          for (let j = -6; j <= 6; j++)
            box(side * B * 0.47, y, (j / 19 - 0.04) * L, B * 0.056, 2.6, L * 0.045, 0xe96e14)
      }
    }
    for (let i = 0; i < 4; i++)
      house(
        -(0.46 - 0.011 * i) * L,
        D + S * i * 0.19,
        S * 0.19,
        B * (0.82 - 0.045 * i),
        L * (0.072 + 0.022 * i),
        2
      )
    house(z, D + S * 0.83, S * 0.17, B * 0.96, L * 0.13, 2)
    house(-0.08 * L, D + S * 0.83, S * 0.09, B * 0.6, L * 0.38, 1)
    funnel(0, D + S * 0.92, -0.19 * L, B * 0.137, (M - D - S * 0.92) * 0.68)
    for (const side of [-1, 1])
      for (const pos of [-0.29, 0.08]) dome(side * 0.26 * B, D + S * 0.92 + B * 0.061, L * pos, B * 0.062)
  } else if (id === 2) {
    house(z, D, S * 0.86, B * 0.57, L * 0.103, 6)
    house(z, D + S * 0.86, S * 0.14, B * 0.93, L * 0.1, 1)
    for (const side of [-1, 1]) {
      const x = side * B * 0.27
      for (let i = 0; i < 5; i++) {
        const y = D + S * (0.16 + i * 0.14)
        box(x, y, -0.399 * L, B * 0.15, 0.21, L * 0.02, ivory)
        rod(V(x, y, -0.41 * L), V(x, y + 0.14 * S, -0.39 * L), 0.15, 0xe2d7b2)
        rod(V(x, y + 0.83, -0.41 * L), V(side * 0.19 * B, y + 0.83, -0.41 * L), 0.065, white)
      }
      rod(V(side * 0.39 * B, D + S * 0.88, z), V(x, D + S * 0.51, z), 0.18, ivory)
    }
    box(-B * 0.16, D + S * 0.47, -L * 0.438, B * 0.18, S * 0.22, L * 0.031, 0xf16b22)
    box(-B * 0.16, D + S * 0.51, -L * 0.438, B * 0.149, S * 0.048, L * 0.032, ink)
    rod(V(0, D, -0.478 * L), V(0, D + S * 0.67, -0.478 * L), 0.18, 0xeee5dc)
    rod(V(0, D + S * 0.67, -0.478 * L), V(-0.31 * B, D + S * 0.5, -0.478 * L), 0.18, ivory)
    funnel(B * 0.23, D, -0.443 * L, B * 0.09, S * 0.93)
    for (let j = -4; j <= 4; j++)
      rod(
        V(j * 0.044 * B, D + 0.45, -L * 0.27),
        V(j * 0.044 * B, D + 0.45, L * 0.39),
        0.32,
        j % 2 ? steel : 0xc05432
      )
    for (let j = -2; j < 5; j++)
      for (const side of [-1, 1])
        box(side * 0.29 * B, D + 0.27, j * L * 0.083, B * 0.16, 0.54, L * 0.05, 0x754338)
  } else if (id === 3 || id === 5) {
    house(z, D, S * 0.8, B * 0.69, L * 0.185, 3)
    house(z, D + 0.8 * S, 0.2 * S, B * 0.81, L * 0.105, 1)
    const mid = id === 3 ? -0.21 : -0.255
    box(0, D + S * 0.28, mid * L, B * 0.74, S * 0.56, L * 0.17, steel)
    funnel(0, D + 0.54 * S, mid * L, B * 0.14, S * 0.57)
    for (const s of [-1, 1]) dome(s * B * 0.25, D + 0.72 * S, mid * L, B * 0.09)
    if (id === 5) {
      for (const side of [-1, 1]) {
        const x = side * B * 0.31
        box(x, D + 0.53 * S, 0, 1.5, S * 1.06, 2.4, steel)
        box(x, D + S, 0, 3, 0.7, 4, ink)
        rod(V(x, D, 0), V(x, D + S * 0.96, -L * 0.09), 0.08)
      }
      box(0, D + 0.34 * S, 0.15 * L, 3, 0.68 * S, 4, steel)
      rod(V(0, D + 0.64 * S, 0.15 * L), V(0, D + 0.72 * S, 0.31 * L), 1, steel)
      box(0, D + S * 0.18, 0.39 * L, B * 0.5, 0.36 * S, L * 0.06, steel)
      rod(V(0, D, 0.39 * L), V(0, D + 0.84 * S, 0.39 * L), 0.25, steel)
    } else {
      dome(0, D + 1, L * 0.31, 2.6, steel)
      rod(V(0, D + 2, L * 0.31), V(0, D + 3, L * 0.38), 0.21, ink)
      funnel(0, D, -0.048 * L, B * 0.16, S * 0.95)
    }
  } else {
    house(-0.12 * L, D, S, B * 0.53, L * 0.31, 1)
    const foot = V(0, A + 0.44, z),
      tip = V(0, M - 0.2, z)
    for (const [p, x] of [
      [-0.39, 0.4],
      [0.433, -0.29]
    ]) {
      const clew = V(B * x, A + 0.8, L * p),
        belly = foot.clone().lerp(clew, 0.55)
      belly.x += 0.44
      sheet(foot, belly, tip, tip, ivory)
      sheet(belly, clew, tip, tip, 0xdbe2e3)
      rod(tip, V(0, D, L * p), 0.023, ink)
    }
  }
  rod(
    V(0, id === 4 ? D : A, z),
    V(0, M, z),
    Math.min(B * 0.018, (M - A) * 0.063),
    white,
    id === 4 ? 0.045 : 0.081
  )
  if (id !== 4) {
    // Rotating navigation scanner, with its highest point at the mast datum.
    box(0, M - 0.19, z, Math.min(3, B * 0.14), 0.38, 0.65, 0x3b4850)
    // Break up the transom with a ventilator gallery, fairleads and draft stripes.
    const top = D * 0.84
    for (const side of [-1, 1]) {
      for (let j = 0; j < 6; j++)
        box(B * side * 0.31, D * (0.18 + j * 0.039), -L * 0.5, 0.013 * B, 0.013 * D, 0.18, ivory)
      for (let j = 0; j < 3; j++)
        box(B * side * (0.2 + 0.045 * j), top, -L * 0.5, 0.031 * B, D * 0.046, 0.2, 0x080f18)
    }

    box(0, D * 0.59, -L * 0.5, B * 0.09, D * 0.013, 0.15, ivory)
    if (id === 1) {
      for (let j = 0; j < 7; j++) {
        const floor = D + S * 0.107 * j
        box(0, floor, -0.49 * L, B * (0.76 - 0.019 * j), 0.36, L * 0.018, ivory)
        for (let k = -7; k <= 7; k++) box(k * B * 0.046, floor + 0.58, -0.498 * L, 0.1, 1.1, 0.12, white)
        box(0, floor + 1.14, -0.498 * L, B * 0.69, 0.11, 0.1, ink)
      }
    }
  }
  for (const i of [0.21, 0.49, 0.74]) {
    const w = (1 - i) * B * (id === 4 ? 0.32 : 0.16),
      y = A + (M - A) * i
    box(0, y, z, w * 2, B * 0.008, B * 0.014, ink)
    for (const s of [-1, 1]) rod(V(w * s, y, z), V(0, M - 0.1, z), B * 0.0013, ink)
  }
  if (id !== 4) {
    for (const side of [-1, 1]) {
      const x = side * 0.38 * B
      for (let j = 0; j < 3; j++)
        rod(V(x, D + j * 0.45, -0.499 * L), V(-x, D + j * 0.45, -0.499 * L), 0.052, ivory)
      for (let j = 0; j < 9; j++)
        rod(V((x * j) / 9, D, -0.5 * L), V((x * j) / 9, D + 0.95, -0.5 * L), 0.06, white)
      for (let j = 0; j < 4; j++)
        box(side * B * (0.16 + j * 0.048), D * 0.75, -0.5 * L, 0.026 * B, D * 0.06, 0.16, ink)
    }
    rod(V(0, D, -L * 0.496), V(0, D + Math.min(6, S * 0.7), -L * 0.496), 0.12, white)
    box(1.05, D + Math.min(6, S * 0.7) - 0.7, -L * 0.496, 2.1, 1.3, 0.15, red)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  const tree = new MeshBVHUniformStruct(),
    paint = new FloatVertexAttributeTexture()
  tree.updateFrom(new MeshBVH(geo, { strategy: SAH, maxLeafSize: 6, maxDepth: 30 }))
  paint.updateFrom(new T.Float32BufferAttribute(colors, 4))
  const size = 768,
    depth = new Float32Array(size * size)
  const map = new T.DataTexture(depth, size, size, T.RedFormat, T.FloatType)
  let last
  function shadowMap(az) {
    if (last === az) return map
    last = az
    depth.fill(-1000)
    const s = Math.sin(az),
      c = Math.cos(az),
      u = 0.385,
      w = 0.923
    const scale = size / (Math.hypot(L, B, M + K) + 2)
    const coords = new Float32Array(positions.length)
    for (let i = 0; i < coords.length; i += 3) {
      const x = positions[i],
        y = positions[i + 1] - (M - K) / 2,
        z0 = positions[i + 2],
        q = s * x + c * z0
      coords[i] = (x * c - z0 * s) * scale + size / 2
      coords[i + 1] = (y * w - q * u) * scale + size / 2
      coords[i + 2] = q * w + y * u
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = 3 * indices[i],
        b = 3 * indices[i + 1],
        c = 3 * indices[i + 2]
      const x = coords[a],
        y = coords[a + 1],
        dx = coords[b] - x,
        dy = coords[b + 1] - y,
        ex = coords[c] - x,
        ey = coords[c + 1] - y
      const det = dx * ey - dy * ex
      if (Math.abs(det) < 0.001) continue
      const x0 = Math.floor(x + Math.min(0, dx, ex)),
        x1 = x + Math.max(0, dx, ex)
      const y0 = Math.floor(y + Math.min(0, dy, ey)),
        y1 = y + Math.max(0, dy, ey)
      for (let py = y0; py <= y1; py++)
        for (let px = x0; px <= x1; px++) {
          const f = px + 0.5 - x,
            g = py + 0.5 - y,
            p = (f * ey - g * ex) / det,
            q = (dx * g - dy * f) / det
          if (p < 0 || q < 0 || p + q > 1) continue
          const k = py * size + px
          depth[k] = Math.max(depth[k], (1 - p - q) * coords[a + 2] + p * coords[b + 2] + q * coords[c + 2])
        }
    }
    map.needsUpdate = true
    return map
  }
  return {
    tree,
    paint,
    shadowMap,
    shadowScale: [(M - K) / 2, Math.hypot(L, B, M + K) + 2],
    dispose() {
      map.dispose()
      tree.dispose()
      paint.dispose()
      geo.dispose()
    }
  }
}
