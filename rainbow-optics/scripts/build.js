// Generate a portable, offline copy from the editable project.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function inlineScript(file) {
  const code = read(file).replace(/(['"])(assets\/[\w.-]+\.webp)\1/g, (_, quote, asset) => {
    const b64 = fs.readFileSync(path.join(root, asset)).toString('base64');
    return quote + 'data:image/webp;base64,' + b64 + quote;
  });
  return '<script>\n' + code.replace(/<\/script/gi, '<\\/script') + '</script>';
}

const output = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => '<style>\n' + read(file) + '</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) => inlineScript(file));
if (/<(?:script|link) [^>]*(?:src|href)=/.test(output) || /['"]assets\//.test(output)) {
  throw new Error('A local dependency was left in the build.');
}
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/rainbow-optics.html'), output);
console.log('Wrote dist/rainbow-optics.html');
