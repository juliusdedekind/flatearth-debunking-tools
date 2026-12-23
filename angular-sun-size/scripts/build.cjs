const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const embed = name => fs.readFileSync(path.join(root, 'assets', name)).toString('base64');
const parts = {
  STYLE: read('src/style.css').replace('%%INTER%%', embed('inter.woff2')),
  FONT_LICENSE: read('assets/INTER-LICENSE.txt'),
  CODE: ['geometry', 'optics', 'clouds', 'sky', 'instruments', 'app'].map(name => read('src/' + name + '.js')).join('\n'),
  EARTH: embed('natural-earth.jpg'),
  SEA: embed('ocean.png')
};
const html = read('src/index.template.html').replace(/%%(\w+)%%/g, (_, key) => {
  if (!parts[key]) throw new Error('Missing asset ' + key);
  return parts[key];
});
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('Built index.html (' + (Buffer.byteLength(html)/1048576).toFixed(2) + ' MiB)');
