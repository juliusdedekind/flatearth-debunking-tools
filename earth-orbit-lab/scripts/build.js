import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
const read = (f) => readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const assets = {
  '../celestial-motion-lab/assets/hip-v1.bin':
    'c11e98dc93773190881685d294e3b1f1b2d2da2e77f3a35dc9871faf511925b3',
  '../flat-earth-moon-face/assets/inter.woff2':
    'f052ee44c3728dfd23aba8a4567150bc314d23903026fbb6ad089422c2df56af',
  'assets/h16.bin': '7077111a0435ab7267ad79183a4b7888bf0a288ff41ec1295061dda71ef939a8',
  'assets/de442s.bin': JSON.parse(read('assets/records.json')).sha256,
  '../flat-earth-moon-face/assets/earth.jpg':
    'f76d7b94445e8975a755c849ddaa93ed07b7e01118fb0b7e6bc5546a68c18d5c'
}
for (const [file, expected] of Object.entries(assets)) {
  if (createHash('sha256').update(readFileSync(file)).digest('hex') !== expected)
    throw Error('Check asset ' + file)
}
const {
  outputFiles: [js]
} = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  target: 'es2022',
  loader: { '.jpg': 'dataurl', '.bin': 'binary' }
})
const html = read('src/index.html')
  .replace('/* styles */', () =>
    read('src/style.css').replace(
      'INTER_URL',
      () =>
        'data:font/woff2;base64,' +
        readFileSync('../flat-earth-moon-face/assets/inter.woff2').toString('base64')
    )
  )
  .replace(
    '<!-- credits -->',
    () => '<!--\n' + read('../flat-earth-moon-face/assets/INTER-LICENSE.txt') + '\n-->'
  )
  .replace('/* script */', () => js.text.replace(/<\/script/gi, '<\\/script'))
if (
  !html.includes('data:image/jpeg;base64,') ||
  !html.includes('data:font/woff2;base64,') ||
  !html.includes('SIL OPEN FONT LICENSE')
)
  throw Error('Incomplete HTML template or credits')
writeFileSync('Earth_Orbit_Lab.html', html)
console.log('Standalone lab:', (Buffer.byteLength(html) / 1e6).toFixed(2), 'MB')
