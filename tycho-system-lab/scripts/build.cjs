const fs = require('node:fs')
const { createHash } = require('node:crypto')
const path = require('node:path')
const vm = require('node:vm')
const root = path.resolve(__dirname, '..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n')
const output = path.join(root, 'Tycho_System_Lab.html')
function build() {
  const data = read('assets/de442s.json')
  if (
    createHash('sha256').update(data).digest('hex') !==
    'a22e26e77d89a8de3d6e9efa564950634daa032603893a2d8095e76628fc0405'
  )
    throw Error('Unexpected DE442s extract. Verify the input before changing the hash.')
  const inputs = {
    records: JSON.parse(data).records,
    stars: JSON.parse(read('assets/hip.json')),
    observations: JSON.parse(read('assets/observations.json'))
  }
  const script = [
    '(()=>{',
    '"use strict";',
    'const {records, stars, observations}=' + JSON.stringify(inputs) + ';',
    read('src/model.mjs').replace(/^export /gm, ''),
    ...['draw', 'instruments', 'export', 'app', 'controls'].map((k) => read('src/' + k + '.js')),
    '})();'
  ].join('\n')
  new vm.Script(script)
  return read('src/index.html')
    .replace('/* CSS */', () => read('src/style.css'))
    .replace('/* SCRIPT */', () => script.replace(/<\/script/gi, '<\\/script'))
}
if (require.main === module) {
  const html = build()
  fs.writeFileSync(output, html)
  console.log('Built Tycho_System_Lab.html', Buffer.byteLength(html), 'bytes')
}
module.exports = { build, output }
