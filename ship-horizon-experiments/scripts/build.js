import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const { outputFiles } = await build({
  entryPoints: ['src/app.js'],
  outfile: 'bundle.js',
  write: false,
  bundle: true,
  target: 'es2022',
  minify: true,
  format: 'iife',
  legalComments: 'inline',
  loader: { '.glsl': 'text', '.woff2': 'dataurl' }
})
const asset = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text
const notices = [
  'assets/INTER-LICENSE.txt',
  'node_modules/three/LICENSE',
  'node_modules/three-mesh-bvh/LICENSE'
]
  .map(read)
  .join('\n')
const html = read('src/index.html')
  .replace('/*STYLE*/', () => asset('.css'))
  .replace('/*SCRIPT*/', () => asset('.js').replace(/<\/script/gi, '<\\/script'))
  .replace('<!--LICENSES-->', () => '<script type="text/plain" id="licenses">' + notices + '</script>')
writeFileSync('Ship_Horizon_Lab.html', html)
console.log('Built Ship_Horizon_Lab.html', Buffer.byteLength(html), 'bytes')
