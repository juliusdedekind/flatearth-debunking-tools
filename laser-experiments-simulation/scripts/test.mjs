import { build } from 'esbuild'
import test from 'node:test'
import assert from 'node:assert/strict'
import { archive, rows, checkRoute } from './data.mjs'
import { mkdirSync } from 'node:fs'
mkdirSync('.test-output', { recursive: true })
await build({
  entryPoints: ['tests/model.ts'],
  outfile: '.test-output/tests.mjs',
  bundle: true,
  format: 'esm',
  platform: 'node',
  define: { ARCHIVE: JSON.stringify(archive), REFERENCES: JSON.stringify(rows) },
  sourcemap: 'inline'
})
test('Reject a route whose endpoints have been exchanged', () => {
  const { id, points } = archive.records.find((record) => record.id === 'M6')
  assert.throws(() => checkRoute(id, points, points.at(-1), points[0]), /Invalid route M6/)
})
await import('../.test-output/tests.mjs')
