import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { archive } from './data.mjs'
const read = (p) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
async function bundle(entry, define = {}) {
  const result = await build({
    entryPoints: ['src/' + entry + '.ts'],
    write: false,
    format: 'iife',
    target: 'es2022',
    bundle: true,
    minify: true,
    legalComments: 'inline',
    define
  })
  // Normalize indentation and blank lines in bundled multiline GLSL strings.
  return result.outputFiles[0].text
    .replace(/^[ \t]+/gm, (indent) => indent.replaceAll('\t', '  '))
    .replace(/[ \t]+$/gm, '')
}
const worker = await bundle('worker')
const script = await bundle('app', { ARCHIVE: JSON.stringify(archive), WORKER: JSON.stringify(worker) })
const notices = [
  'assets/INTER-LICENSE.txt',
  'node_modules/three/LICENSE',
  'node_modules/geographiclib-geodesic/LICENSE.txt'
]
  .map(read)
  .join('\n')
const css = read('src/style.css').replace(
  'INTERFONT',
  readFileSync('assets/inter.woff2').toString('base64')
)
const html = read('src/index.html')
  .replace('/*STYLE*/', () => css)
  .replace('<!--LICENSES-->', () => notices)
  .replace('/*SCRIPT*/', () => script.replace(/<\/script/gi, '<\\/script'))
const file = 'Laser_Experiments.html'
if (process.argv.includes('--verify'))
  assert.ok(readFileSync(file).equals(Buffer.from(html)), 'Build differs from disk')
else writeFileSync(file, html)
console.log(file, Buffer.byteLength(html), 'bytes')
