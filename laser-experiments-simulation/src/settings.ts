import { standard, validateProfile, type AirOptions } from './air'
import type { RecordData } from './records'
import type { Search } from './search'
export const solver = '1.0.0'
export type Settings = AirOptions &
  Search & {
    a: number
    b: number
    reported: boolean
    model: 'arc' | 'physical' | 'bislin'
    k: number
    fixed: boolean
    pitch: number
    yaw: number
    beam: boolean
    horizontal: number
    vertical: number
    diameter: number
    lens: number
    fov: number
    look: number
  }
export function defaults(r: RecordData): Settings {
  return {
    a: r.a,
    b: r.b,
    reported: false,
    model: 'arc',
    k: 0.95,
    fixed: false,
    pitch: 0,
    yaw: 0,
    left: standard(),
    right: standard(),
    two: false,
    wavelength: Number(r.source.reported_blue_pointer_nm),
    co2: 450,
    low: -0.35,
    high: 0.35,
    count: 48,
    beam: false,
    horizontal: 0,
    vertical: 0,
    diameter: 0,
    lens: 0,
    fov: 0,
    look: 0
  }
}
export const bounds = {
  a: [0.01, 150, 0.01],
  b: [0.01, 150, 0.01],
  pitch: [-2, 2, 0.00001],
  yaw: [-2, 2, 0.00001],
  k: [-1, 3, 0.001],
  horizontal: [0, 10, 0.01],
  vertical: [0, 10, 0.01],
  diameter: [0, 500, 1],
  lens: [0, 500, 1],
  fov: [0, 180, 0.1],
  look: [-20, 20, 0.001],
  low: [-2, 2, 0.001],
  high: [-2, 2, 0.001],
  count: [16, 256, 1],
  wavelength: [0, 1700, 1],
  co2: [0, 2000, 1]
} as const
export type Numeric = keyof typeof bounds
export function validate(s: Settings, r: RecordData) {
  const d = defaults(r)
  if (!s || Object.keys(s).length !== Object.keys(d).length) throw Error('Check the setting names.')
  for (const key of Object.keys(d) as (keyof Settings)[]) {
    if (typeof s[key] !== typeof d[key]) throw Error('Missing or invalid ' + key)
  }
  for (const key of Object.keys(bounds) as Numeric[]) {
    const [min, max] = bounds[key]
    if (!Number.isFinite(s[key]) || s[key] < min || s[key] > max)
      throw Error(key + ' must be in ' + min + '–' + max + '.')
  }
  if (!['arc', 'bislin', 'physical'].includes(s.model)) throw Error('Unknown ray model.')
  if (s.wavelength !== 0 && s.wavelength < 300) throw Error('Use 300–1700 nm or leave wavelength blank.')
  if (s.high <= s.low || !Number.isInteger(s.count))
    throw Error('Check the pitch limits and integer sample count.')
  for (const [key, p] of [
    ['Source', s.left],
    ['Receiver', s.right]
  ] as const) {
    if (!p || Object.keys(p).length !== 3 || p.layers.some((row) => row.length !== 3))
      throw Error('Invalid ' + key + ' profile.')
    validateProfile(p, key)
  }
}
export const models = { arc: 'Illustrative arc', physical: 'Ciddor air', bislin: 'Bislin reference' }
export function modelName(s: Settings, index: number) {
  return (
    (index % 2 ? 'Plane' : 'Sphere') +
    ' · ' +
    (index < 2 ? 'Straight' : models[s.model] + (s.model === 'arc' ? ' k = ' + s.k.toFixed(3) : ''))
  )
}
export function changes(r: RecordData, s: Settings) {
  const d = defaults(r)
  const terms: Record<keyof Settings, string> = {
    a: 'Laser (m)',
    b: 'Camera (m)',
    reported: 'Reported range',
    fixed: 'Fixed aim',
    k: 'Arc k',
    pitch: 'Pitch (°)',
    yaw: 'Right (°)',
    beam: 'Sample beam',
    vertical: 'Vertical (mrad)',
    horizontal: 'Horizontal (mrad)',
    diameter: 'Emitter (mm)',
    lens: 'Lens (mm)',
    fov: 'Field (°)',
    look: 'Look (°)',
    model: 'Ray model',
    left: 'Source profile',
    right: 'Receiver profile',
    two: 'Two shores',
    wavelength: 'Wavelength (nm)',
    co2: 'CO₂ (ppm)',
    low: 'From (°)',
    high: 'To (°)',
    count: 'Search intervals'
  }
  return (Object.keys(d) as (keyof Settings)[])
    .filter((k) => JSON.stringify(s[k]) !== JSON.stringify(d[k]))
    .map((k) => {
      const val = s[k]
      if (typeof val === 'boolean') return terms[k]
      if (typeof val === 'object') return terms[k] + ' edited'
      if (k === 'model') return models[s.model]
      return terms[k] + ' ' + (typeof val === 'number' ? Number(val.toPrecision(7)) : val)
    })
}
