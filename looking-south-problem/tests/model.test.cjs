'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { build, output } = require('../scripts/build.cjs');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, 'src', file), 'utf8');
const M = vm.runInNewContext(
  read('geometry.js') + '\n' + read('renderer.js') +
  '\n;({state, cities, orientation, site, projection, surfaceAt, sceneGeometry, RA, DEC, D, dot})'
);
const { cities, state, orientation, site, dot, D } = M;
const close = (a, b, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol, 'Expected ' + b + ', received ' + a);
const phase = (k, spin = state.spin, view = 0) => orientation({ ...state, k, spin, view });
const observers = o => cities.map((city, index) => site(city, o, index));

test('The disk is north-centered and proportional to colatitude', () => {
  const o = phase(0);
  for (const lat of [90, 45, 0, -45, -90]) {
    const a = site({ lat, lon: 0 }, o, 0);
    close(Math.hypot(...a.pos), (90 - lat) / 180);
    close(a.pos[1], 0);
  }
  for (const a of observers(o)) {
    close(dot(a.S, a.pos), Math.hypot(...a.pos));
    close(a.alt, M.DEC / D);
    assert.ok(a.alt < 0);
  }
});

test('South, east and up are orthogonal unit vectors throughout the morph', () => {
  for (const k of [0, 0.001, 0.1, 0.49, 0.5, 0.67, 0.9, 0.999, 1]) {
    for (const a of observers(phase(k))) {
      for (const v of [a.S, a.E, a.U, a.carry]) close(dot(v, v), 1);
      close(dot(a.S, a.E), 0);
      close(dot(a.S, a.U), 0);
      close(dot(a.E, a.U), 0);
      close(dot(a.U, a.carry), Math.sin(a.obsAlt * D));
    }
  }
});

test('Globe elevations match the spherical astronomy formula at 24 rotation phases', () => {
  for (let hour = 0; hour < 24; hour++) {
    const spin = 15 * D * hour;
    const o = phase(1, spin, 0.37);
    for (const a of observers(o)) {
      const phi = a.c.lat * D;
      const H = spin + a.c.lon * D - M.RA;
      const sine = Math.sin(phi) * Math.sin(M.DEC) +
        Math.cos(phi) * Math.cos(M.DEC) * Math.cos(H);
      close(a.alt, Math.asin(sine) / D);
      close(a.alt, a.obsAlt);
      close(a.az, a.obsAz);
      assert.ok(a.alt > 0);
      assert.ok(Math.abs(a.az - 180) < 2);
      for (let j = 0; j < 3; j++) close(a.carry[j], o.star[j]);
    }
  }
});

test('Carried sightlines separate on the disk and coincide in direction on the globe', () => {
  function spread(k) {
    const rays = observers(phase(k)).map(a => a.carry);
    const angles = [];
    for (let i = 0; i < rays.length; i++) {
      for (let j = i + 1; j < rays.length; j++) {
        const d = dot(rays[i], rays[j]);
        angles.push(Math.acos(Math.max(-1, Math.min(1, d))) / D);
      }
    }
    return Math.max(...angles);
  }
  close(spread(0), 100.23129, 1e-4);
  close(spread(1), 0, 1e-5);
});

test('Visible texture samples recover the original latitudes and longitudes', t => {
  let visible = 0;
  for (const k of [0, .001, .1, .25, .55, .75, .92, .999, 1]) {
    for (const spin of [0, .61, 1.363, 2.33, 3.78, 5.98]) {
      for (let tilt = -89; tilt <= 89; tilt += 11) {
        const o = orientation({ ...state, k, spin, pose: 'custom', tilt: tilt * D });
        for (const a of observers(o)) {
          const [x, y, depth] = M.projection(o, a.pos);
          const hit = M.surfaceAt(x, y, o);
          assert.ok(hit, 'Projected city should intersect the surface');
          if (Math.abs(depth - hit[3]) > 1e-6) continue;
          const lon = (Math.atan2(hit[0], hit[1]) - o.lon) / D;
          close((lon - a.c.lon + 900) % 360 - 180, 0, 1e-5);
          close(90 - hit[2] * 180, a.c.lat, 1e-5);
          visible++;
        }
      }
    }
  }
  t.diagnostic(visible + ' visible observer positions checked');
  assert.ok(visible > 1900);
});

test('The saved HTML matches the source and embeds the original JPEG', () => {
  const html = fs.readFileSync(output, 'utf8').replace(/\r\n/g, '\n');
  assert.ok(html === build(), 'Rebuild Facing_South.html after changing source files');
  const image = html.match(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/);
  assert.ok(image);
  assert.ok(Buffer.from(image[1], 'base64').equals(
    fs.readFileSync(path.join(root, 'assets', 'natural-earth.jpg'))
  ));
  assert.doesNotMatch(html, /<(?:script|img)\b[^>]*\bsrc=["']https?:/i);
  assert.doesNotMatch(html, /\{\{(?:STYLES|SCRIPT|TEXTURE)\}\}/);
});
