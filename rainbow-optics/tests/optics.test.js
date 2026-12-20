'use strict';

const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  vm = require('node:vm');
const {
  toCurtain,
  dropletRay
} = require('../src/optics.js');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const html = read('index.html'),
  script = read('src/app.js');
const configContext = {};
vm.runInNewContext(read('src/config.js'), configContext);
assert.equal(configContext.RainbowConfig.tertiaryEnabled, false);
assert.match(html, /id="ao-three"[^>]*hidden/);
assert.match(html, /id="rainbow-panorama" data-order="1"/);
assert.ok(html.indexOf('src/config.js') < html.indexOf('src/app.js'));
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) assert.ok(read(m[1]).length);
for (const m of script.matchAll(/assets\/[a-z]+\.webp/g)) {
  const file = fs.readFileSync(path.join(__dirname, '..', m[0]));
  assert.equal(file.toString('ascii', 8, 12), 'WEBP');
}
for (const m of script.matchAll(/el\('([-a-zA-Z]+)'\)/g)) assert.ok(html.includes('id="ao-' + m[1] + '"'));
const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(ids).size, ids.length);
assert.equal([...html.matchAll(/type="range"/g)].length, 3);
assert.equal([...html.matchAll(/type="button"/g)].length, 4);
const {
    sin,
    cos,
    tan,
    acos,
    asin,
    PI,
    sqrt,
    abs
  } = Math,
  rad = PI / 180;
let total = 0,
  maxErr = 0,
  maxResidual = 0;
for (const angle of [40, 42, 51, 54.5]) for (let alt = 0; alt <= angle; alt++) for (let distance = 650; distance <= 1650; distance += 25) {
  let a = alt * rad,
    theta = angle * rad,
    full = acos(Math.min(1, tan(a) / tan(theta)));
  for (let j = -10; j <= 10; j++) {
    let [u, v] = toCurtain(theta, full * j / 10, a);
    let err = abs(acos((cos(a) - v * sin(a)) / sqrt(1 + u * u + v * v)) / rad - angle);
    assert(err < 1e-10);
    maxErr = Math.max(maxErr, err);
    if (j === 0) assert(abs(v * distance - distance * tan(theta - a)) < 1e-8);
    if (abs(j) === 10) assert(abs(v) < 1e-10);
    let w = .68 + .57 * .210 * distance / 1000 * u,
      h = .768 - 1.385 * .210 * distance / 1000 * v;
    assert(w > 0 && w < 1 && h > 0 && h < 1);
    total++;
  }
}
const unit = ([x, y]) => [x / Math.hypot(x, y), y / Math.hypot(x, y)],
  dir = t => [cos(t), sin(t)];
const dot = ([x, y], [a, b]) => x * a + y * b,
  sub = ([x, y], [a, b]) => [x - a, y - b];
const magSine = (a, b) => abs(a[0] * b[1] - a[1] * b[0]);
assert.equal(total, 164451);
let radii = [];
for (let n = 1; n <= 3; n++) {
  let angs = [];
  for (let j = 0; j <= 5; j++) {
    let index = 1.333 + .014 * j / 5,
      ray = dropletRay(n, index);
    const hits = ray.contacts.map(dir);
    assert(hits.length === n + 2);
    const directions = [dir(ray.u), ...hits.slice(1).map((pt, i) => unit(sub(pt, hits[i]))), dir(ray.out)];
    for (let i = 0; i < hits.length; i++) {
      const N = hits[i],
        A = directions[i],
        B = directions[i + 1];
      let residual;
      if (i === 0) residual = abs(magSine(N, A) - index * magSine(N, B));else if (i === hits.length - 1) residual = abs(index * magSine(N, A) - magSine(N, B));else residual = Math.hypot(...sub(sub(A, N.map(c => 2 * c * dot(A, N))), B));
      assert(residual < 1e-10);
      maxResidual = Math.max(maxResidual, residual);
    }
    const radius = acos((n === 3 ? 1 : -1) * dot(directions[0], directions.at(-1))) / rad;
    if (j) assert(n === 2 ? radius > angs.at(-1) : radius < angs.at(-1));
    angs.push(radius);
  }
  const target = [[42, 40], [51, 54.5], [42, 37]][n - 1];
  assert(abs(angs[0] - target[0]) < .5 && abs(angs.at(-1) - target[1]) < .5);
  radii.push(angs.map(a => Number(a.toFixed(2))));
}
console.log({
  sightlines: total,
  maxErr,
  maxResidual,
  radii,
  ids: ids.length
});
