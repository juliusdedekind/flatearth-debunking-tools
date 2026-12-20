'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Script } = require('node:vm');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'Facing_South.html');
const read = name => fs.readFileSync(path.join(root, 'src', name), 'utf8').replace(/\r\n/g, '\n');

function fill(template, name, value) {
  const token = '{{' + name + '}}';
  const parts = template.split(token);
  if (parts.length !== 2) throw new Error('Expected one occurrence of ' + token);
  return parts[0] + value + parts[1];
}

function build() {
  const image = fs.readFileSync(path.join(root, 'assets', 'natural-earth.jpg'));
  if (image.readUInt16BE(0) !== 0xffd8) throw new Error('Expected a JPEG relief texture.');
  const source = read('geometry.js') + read('renderer.js') + '\n' + read('controls.js');
  const body = fill(source, 'TEXTURE', image.toString('base64'));
  const script = '(function(){\n"use strict";\n' + body + '\n})();';
  new Script(script, { filename: 'embedded-animation.js' });
  const shell = fill(read('index.template.html'), 'STYLES', read('styles.css'));
  return fill(shell, 'SCRIPT', script);
}

if (require.main === module) {
  const html = build();
  fs.writeFileSync(output, html);
  console.log('Built ' + output);
}

module.exports = { build, output };
