// Offline preparation from the two source files documented in README.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
function read(f, hash) {
  const b = readFileSync(f)
  assert.equal(createHash('sha256').update(b).digest('hex'), hash)
  return b
}
const hip = read(
  '../celestial-motion-lab/assets/hip-v1.bin',
  'c11e98dc93773190881685d294e3b1f1b2d2da2e77f3a35dc9871faf511925b3'
)
const data = read(process.argv[2], '58ceabb104d647160d9437ce6e513a02a036bb4ad9f8879a5a22fd52943616e0')
const iau = read(process.argv[3], '84fac0c90f1b19abc491c2793469e0caa7b003ad1bc93a790ca41147010d0eb0')
const errors = new Map(),
  stars = new Set(),
  names = {}
for (const row of data.toString('ascii').trimEnd().split('\n')) {
  const f = row.split('|')
  errors.set(+f[1], Math.round(+f[16] * 100))
}
const out = Buffer.alloc(2 * 61701)
for (let i = 0; i < 61701; i++) {
  const id = hip.readUInt32LE(36 * i)
  stars.add(id)
  assert.ok(errors.get(id) > 0)
  out.writeUInt16LE(errors.get(id), 2 * i)
}
for (const line of iau.toString().split('\n')) {
  const hip = +line.slice(90, 96)
  if (!line.startsWith('#') && stars.has(hip)) names[hip] = line.slice(18, 36).trim()
}
assert.equal(names[32349], 'Sirius')
console.log(Object.keys(names).length, 'names')
writeFileSync('assets/names.json', JSON.stringify(names, null, 2) + '\n')
writeFileSync('assets/h16.bin', out)
