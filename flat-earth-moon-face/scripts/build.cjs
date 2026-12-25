const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const asset = name => fs.readFileSync(path.join(root, 'assets', name)).toString('base64');
const parts = {
  STYLE: read('src/style.css'),
  SCRIPT: ['model', 'renderer', 'map', 'controls', 'app'].map(name => read('src/' + name + '.js')).join('\n'),
  ICONS: read('src/icons.svg'),
  INFO: read('src/about.html'),
  INTER: asset('inter.woff2'), EARTH: asset('earth.jpg'), MOON: asset('moon.jpg'),
  LICENSE: read('assets/INTER-LICENSE.txt')
};
let result = read('src/index.template.html');
for (let i = 0; i < 2; i++) result = result.replace(/%%(\w+)%%/g, (_, key) => {
  if (!parts[key]) throw new Error('Missing ' + key);
  return parts[key];
});
fs.writeFileSync(path.join(root, 'index.html'), result);
console.log('Built offline index.html, ' + (Buffer.byteLength(result) / 1048576).toFixed(2) + ' MiB');
