(() => {
  'use strict';

  const root = document.getElementById('rainbow-panorama');
  const el = id => root.querySelector('#ao-' + id);
  const photo = {};
  const assets = {
    plain: 'assets/plain.webp',
    storm: 'assets/storm.webp',
    sun: 'assets/sun.webp',
    hiker: 'assets/hiker.webp'
  };
  const {
    sin,
    cos,
    tan,
    acos,
    asin,
    sqrt,
    PI,
    round,
    max,
    min
  } = Math;
  const rad = PI / 180;
  const clamp = (v, lo = 0, hi = 1) => max(lo, min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function scratch(w, h) {
    const c = document.createElement('canvas');
    c.width = round(w);
    c.height = round(h);
    return c;
  }

  function surface(id) {
    const node = el(id),
      {
        width: w,
        height: h
      } = node.getBoundingClientRect();
    const dp = clamp(window.devicePixelRatio || 1, 1.65, 2.6);
    const W = max(1, round(w * dp)),
      H = max(1, round(h * dp));
    if (node.width !== W || node.height !== H) {
      node.width = W;
      node.height = H;
    }
    const g = node.getContext('2d');
    g.setTransform(W / w, 0, 0, H / h, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    return {
      g,
      w,
      h,
      node
    };
  }
  const line = (g, pts, ink, size = 1, dash = []) => {
    g.beginPath();
    g.moveTo(...pts[0]);
    for (let k = 1; k < pts.length; k++) g.lineTo(...pts[k]);
    g.lineWidth = size;
    g.strokeStyle = ink;
    g.setLineDash(dash);
    g.stroke();
    g.setLineDash([]);
  };

  function disc(g, x, y, r, fill, stroke, width = 1) {
    g.beginPath();
    g.arc(x, y, r, 0, 2 * PI);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  }

  function gradient(obj, stops) {
    stops.forEach(([p, v]) => obj.addColorStop(p, v));
    return obj;
  }

  function halo(g, x, y, r, color) {
    g.save();
    g.globalCompositeOperation = 'screen';
    disc(g, x, y, r, gradient(g.createRadialGradient(x, y, 0, x, y, r), [[0, color], [1, 'rgba(0,0,0,0)']]));
    g.restore();
  }

  function arrow(g, a, b, t, col, size = 6) {
    const x = lerp(a[0], b[0], t),
      y = lerp(a[1], b[1], t);
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
    g.beginPath();
    g.moveTo(.66 * size, 0);
    g.lineTo(-.67 * size, -.45 * size);
    g.lineTo(-.42 * size, 0);
    g.lineTo(-.67 * size, .45 * size);
    g.closePath();
    g.fillStyle = col;
    g.fill();
    g.restore();
  }
  let ink, paper, dark, bright, small, ff;

  function readTheme() {
    const cs = getComputedStyle(root);
    ink = cs.color;
    ff = cs.fontFamily;
    small = max(11, parseFloat(getComputedStyle(el('high')).fontSize));
    const temp = document.createElement('span');
    temp.style.color = 'var(--background)';
    root.appendChild(temp);
    paper = getComputedStyle(temp).color;
    temp.remove();
    const grey = color => {
      const rgb = color.match(/[.\d]+/g).map(Number);
      return rgb[0] * .21 + rgb[1] * .72 + rgb[2] * .07;
    };
    [dark, bright] = grey(ink) < grey(paper) ? [ink, paper] : [paper, ink];
  }

  function label(g, s, x, y, align = 'center', color = bright, shadow = true, fs = small) {
    g.save();
    g.font = '500 ' + fs + 'px ' + ff;
    g.textAlign = align;
    g.textBaseline = 'middle';
    if (shadow) {
      g.shadowColor = color === dark ? bright : dark;
      g.shadowBlur = 5;
      g.shadowOffsetY = 1;
      g.fillStyle = color;
      g.fillText(s, x, y);
      g.fillText(s, x, y);
    } else {
      g.fillStyle = color;
      g.fillText(s, x, y);
    }
    g.restore();
  }

  function veil(g, stops, h, w) {
    g.fillStyle = gradient(g.createLinearGradient(0, 0, 0, h), stops);
    g.fillRect(0, 0, w, h);
  }
  const {
    primary,
    secondary,
    secondaryLimit,
    tertiary,
    toCurtain,
    dropletRay
  } = globalThis.RainbowOptics;
  const orders = ['', 'Primary', 'Secondary', 'Tertiary'];
  const controls = ['one', 'two', 'three'];
  const { tertiaryEnabled } = globalThis.RainbowConfig;
  let order = 1;
  // Each spectral ramp includes the soft fringe of its bow. Relative intensities
  // are illustrative so the different orders can be compared on a small display.
  const rgb = [[0, 29, 29, 27], [32, 33, 34, 36], [37, 40, 42, 51], [38.9, 49, 49, 70], [39.55, 71, 53, 114], [39.93, 107, 59, 180], [40.23, 59, 108, 217], [40.48, 34, 184, 210], [40.85, 78, 217, 111], [41.13, 203, 229, 58], [41.39, 255, 201, 38], [41.63, 255, 121, 39], [41.91, 236, 57, 47], [42.10, 178, 47, 35], [42.32, 73, 21, 24], [42.58, 22, 11, 7], [43.35, 0, 0, 0]];

  function rgbAt(angle) {
    if (angle > 43.35) return [0, 0, 0];
    for (let j = 1; j < rgb.length; j++) {
      if (angle <= rgb[j][0]) {
        const l = rgb[j - 1],
          r = rgb[j],
          t = clamp((angle - l[0]) / (r[0] - l[0]));
        return [1, 2, 3].map(i => lerp(l[i], r[i], t));
      }
    }
    return [0, 0, 0];
  }
  // A cosine lookup avoids per-pixel trigonometry during a slider drag.

  function spectralTable(q) {
    const tab = new Float32Array(65536 * 4);
    for (let i = 0; i < 65536; i++) {
      const theta = acos(i / 65535) / rad;
      let v,
        scale = 1,
        shade = 0;
      if (q === 3) {
        if (theta < 33 || theta > 44.5) continue;
        v = rgbAt(42 + (theta - tertiary) * .425);
        scale = clamp((theta - 33) / 3);
      } else if (theta < 43.35) {
        v = rgbAt(theta);
      } else if (q === 2 && theta >= 48 && theta <= 60) {
        v = rgbAt(42 - (theta - secondary) / 1.71);
        scale = .525 * clamp((60 - theta) / 4);
      } else v = [0, 0, 0];
      if (q === 2) shade = .17 * clamp((theta - 42.1) / 1.27) * clamp((50.9 - theta) / 1.38);
      const k = i * 4;
      tab[k] = v[0] * scale;
      tab[k + 1] = v[1] * scale;
      tab[k + 2] = v[2] * scale;
      tab[k + 3] = shade;
    }
    return tab;
  }
  const tables = [null, spectralTable(1), spectralTable(2), tertiaryEnabled ? spectralTable(3) : null];
  // Intersect sightlines with the anti-solar or solar cones. A point (1,u,v)
  // on a vertical rain sheet has a known angular separation from the cone axis.
  // The sunward camera instead uses the Sun as the center of projection.

  function spectrum(g, w, h, cx, base, fx, fy, s, q, sunY) {
    const {
      alt,
      a,
      r,
      boost
    } = s;
    const limit = q === 2 ? secondaryLimit : primary;
    const sunward = q === 3;
    if (!r || !sunward && alt >= limit) return;
    const half = fx * (sunward ? 1.01 : q === 1 ? .974 : 1.736);
    const left = max(0, cx - half),
      right = min(w, cx + half);
    const top = sunward ? max(0, sunY - half) : max(0, base - fy * tan(((q === 1 ? 43.4 : 60) - alt) * rad) - 1);
    const bot = sunward ? min(base, sunY + half) : base;
    if (bot <= top || left >= right) return;
    const dp = min(2.1, g.getTransform().a);
    const W = max(1, round((right - left) * dp)),
      H = max(1, round((bot - top) * dp));
    const layer = scratch(W, H),
      b = layer.getContext('2d'),
      img = b.createImageData(W, H),
      out = img.data;
    const shadow = q === 2 ? b.createImageData(W, H) : null;
    const xx = new Float64Array(W),
      variation = new Float64Array(W);
    for (let i = 0; i < W; i++) {
      const x = (left + (i + .5) * (right - left) / W - cx) / fx;
      xx[i] = 1 + x * x;
      variation[i] = .97 + .042 * sin(x * 11 + 1.7) + .034 * sin(x * 16) + .022 * sin(x * 63) + .03 * sin(x * 4);
    }
    const ca = cos(a),
      sa = sin(a),
      table = tables[q];
    const power = Math.pow(r, .60) * (sunward ? boost ? .66 : .045 : 1);
    const cutoff = cos((q === 2 ? 60 : 45) * rad) * 65535,
      cutPrimary = cos(44 * rad) * 65535;
    for (let j = 0; j < H; j++) {
      const v = ((sunward ? sunY : base) - (top + (j + .5) * (bot - top) / H)) / fy;
      const num = (sunward ? 1 : ca - sa * v) * 65535,
        vv = v * v;
      const ampl = power * (.939 + .058 * sin(v * 15 + 2.5));
      let idx = j * W * 4;
      for (let i = 0; i < W; i++, idx += 4) {
        const entry = round(num / sqrt(xx[i] + vv));
        if (entry < cutoff) continue;
        const k = entry * 4;
        const strength = ampl * variation[i];
        if (shadow) shadow.data[idx + 3] = 255 * strength * table[k + 3];
        if (!sunward && alt >= primary && entry > cutPrimary) continue;
        out[idx] = table[k] * strength;
        out[idx + 1] = table[k + 1] * strength;
        out[idx + 2] = table[k + 2] * strength;
        out[idx + 3] = 255;
      }
    }
    g.save();
    if (shadow) {
      b.putImageData(shadow, 0, 0);
      g.drawImage(layer, left, top, right - left, bot - top);
    }
    b.putImageData(img, 0, 0);
    g.globalCompositeOperation = 'screen';
    g.drawImage(layer, left, top, right - left, bot - top);
    g.restore();
  }
  // Rain is textured by the same storm in both views. In the oblique view
  // the cloud base and ground feather the vertical rain sheet at its edges.

  function rainLayer() {
    const c = scratch(1120, 820),
      g = c.getContext('2d');
    g.drawImage(photo.storm, 0, 6, 1672, 769, 0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = gradient(g.createLinearGradient(0, 0, c.width, 0), [[0, 'transparent'], [.11, 'rgba(0,0,0,.14)'], [.22, dark], [.97, dark], [1, 'transparent']]);
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = gradient(g.createLinearGradient(0, 0, 0, c.height), [[0, 'transparent'], [.11, 'rgba(0,0,0,.08)'], [.26, dark], [.97, dark], [1, 'transparent']]);
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function drops(g, x, y, w, h, amount, factor = 1) {
    if (!amount) return;
    let seed = 62849;
    const rand = () => {
      seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
      return seed / 4294967296;
    };
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    for (let i = 0; i < round(w * h * .037 * amount); i++) {
      const u = rand(),
        v = rand(),
        len = h * (.022 + .125 * rand()) * factor;
      const fade = min(1, u * 8, (1 - u) * 8, v * 6) * .82;
      g.globalAlpha = fade * (.035 + .20 * Math.pow(rand(), 3)) * (.52 + amount * .48);
      const l = x + u * w,
        b = y + v * h;
      line(g, [[l, b], [l - len * .046, b + len]], bright, .3 + rand() * .52);
    }
    g.restore();
  }
  // Cache the photographic backgrounds during slider drags.
  let rainPhoto;
  const cache = new Map();

  function background(ctx, key, params, w, h, paint) {
    const dp = min(2, ctx.getTransform().a);
    const signature = [w, h, dp, bright, ...params].join('|');
    let layer = cache.get(key);
    if (!layer || layer.signature !== signature) {
      const bitmap = scratch(w * dp, h * dp),
        brush = bitmap.getContext('2d');
      brush.setTransform(bitmap.width / w, 0, 0, bitmap.height / h, 0, 0);
      brush.imageSmoothingQuality = 'high';
      paint(brush);
      layer = {
        signature,
        bitmap
      };
      cache.set(key, layer);
    }
    ctx.drawImage(layer.bitmap, 0, 0, w, h);
  }

  function sun(g, x, y, diameter, glare) {
    const size = diameter * 10.4;
    halo(g, x, y, glare, 'rgba(255,206,118,.60)');
    g.save();
    g.globalCompositeOperation = 'screen';
    g.drawImage(photo.sun, x - .498 * size, y - .498 * size, size, size);
    g.restore();
  }

  function scene(s) {
    const {
        g,
        w,
        h,
        node
      } = surface('main'),
      {
        a,
        r,
        d,
        alt,
        order: q
      } = s;
    const isPair = q === 2,
      unit = w * .210,
      D = d * unit;
    const X = .68 * w,
      Y = .768 * h,
      B = .57;
    const eye = [X - D, Y],
      fs = clamp(small, 11, min(14, w * .0345));
    const limit = isPair ? secondaryLimit : primary;
    const visible = r > 0 && alt < limit;
    // The drawn angle tracks a red ray, switching to a shorter wavelength when
    // red has sunk below the horizon but part of the secondary remains.
    const aim = isPair ? alt >= secondary ? 54.5 : secondary : primary;
    const arcMax = acos(clamp(tan(a) / tan(rad * aim)));
    const point = t => {
      const [u, v] = toCurtain(aim * rad, t * arcMax, min(aim * rad, a));
      return [X + B * D * u, Y - D * v];
    };
    // Direct sunlight is collimated. Every incoming segment starts beyond
    // the edge of the diagram and has the same inclination. Only the
    // first-person cameras that point sunward contain a solar disc.
    const top = point(0);
    const left = point(-.72),
      right = point(.63);
    background(g, 'field', [r, q], w, h, g => {
      g.drawImage(photo.plain, 0, 0, 1536, 784, 0, 0, w, Y);
      g.drawImage(photo.plain, 0, 784, 1536, 240, 0, Y, w, h - Y);
      if (r > 0) {
        g.save();
        g.globalAlpha = .89 * Math.pow(r, .65);
        g.drawImage(rainPhoto, w * .30, h * .042, w * .756, Y - h * .042);
        g.restore();
        drops(g, w * .38, h * .245, w * .64, Y - .245 * h, r);
      }
      veil(g, [[0, 'rgba(8,24,41,.14)'], [.52, 'rgba(12,28,44,.02)'], [.76, 'rgba(15,29,32,.03)'], [1, 'rgba(8,18,24,.56)']], h, w);
    });
    spectrum(g, w, h, X, Y, B * D, D, s, q);
    const warm = 'rgb(255,231,146)',
      beam = 'rgb(255,245,194)';

    // The observer symbol is enlarged so that all rays meet at eye level.
    const person = h * .211,
      wide = person * 2 / 3,
      px = eye[0] - .463 * wide,
      py = Y - person * .18;
    const foot = py + .913 * person;
    g.save();
    g.translate(eye[0], foot);
    g.scale(1, .13);
    disc(g, 0, 0, wide * .59, gradient(g.createRadialGradient(0, 0, 0, 0, 0, wide * .59), [[0, 'rgba(7,10,15,.8)'], [1, 'rgba(7,10,15,0)']]));
    g.restore();
    g.drawImage(photo.hiker, px, py, wide, person);
    const lightTargets = [];
    function sunlight(q, strength) {
      lightTargets.push(q);
      const len = min((q[0] + 8) / cos(a), a > .0001 ? (q[1] + 8) / sin(a) : w * 2);
      const from = [q[0] - len * cos(a), q[1] - len * sin(a)];
      g.save();
      g.globalAlpha = strength;
      const grad = gradient(g.createLinearGradient(...from, ...q), [[0, 'rgba(255,239,170,.73)'], [.52, beam], [1, warm]]);
      g.shadowColor = 'rgba(244,188,83,.75)';
      g.shadowBlur = 6;
      line(g, [from, q], grad, 1.65);
      g.shadowBlur = 0;
      arrow(g, from, q, .63, beam, w < 465 ? 6.5 : 8);
      if (len > w * .48) arrow(g, from, q, .29, beam, w < 465 ? 5.5 : 7);
      g.restore();
    }
    if (visible) {
      const spacing = Math.hypot(top[0] - left[0], top[1] - left[1]);
      const edgeColor = alt < secondary ? 'rgb(255,150,113)' : 'rgb(177,150,255)';
      const trace = (p, isSelected, t, strength = 1) => {
        const lit = isSelected && alt >= secondary ? 'rgb(220,209,255)' : 'rgb(255,217,179)';
        g.save();
        g.globalAlpha = strength;
        g.shadowColor = 'rgba(34,18,10,.5)';
        g.shadowBlur = 4;
        line(g, [p, eye], isSelected ? edgeColor : 'rgb(255,147,116)', isSelected ? 2.05 : 1.35);
        g.shadowBlur = 0;
        line(g, [p, eye], lit, isSelected ? .77 : .38);
        arrow(g, p, eye, t, lit, w < 430 ? 5.3 : 7.2);
        halo(g, ...p, 8, 'rgba(255,215,178,.68)');
        disc(g, ...p, isSelected ? 3.15 : 2.2, bright, 'rgba(41,44,49,.63)', .75);
        g.restore();
      };
      sunlight(top, 1);
      if (isPair && alt < primary) {
        const p1 = [X, Y - D * tan((primary - alt) * rad)];
        sunlight(p1, .94);
        trace(p1, false, .29, .91);
      } else if (!isPair && alt < 36 && spacing > 12) {
        sunlight(left, .90);
        trace(left, false, .54, .94);
        if (alt > 4 && alt < 25 && D > 125 && w > 480) {
          sunlight(right, .75);
          trace(right, false, .33, .79);
        }
      }
      trace(top, true, .46);
      const rr = min(D * .36, w * .108, h * .12);
      const [ox, oy] = eye;
      const end = rr * 1.63;
      g.save();
      g.shadowColor = 'rgba(15,21,22,.75)';
      g.shadowBlur = 3;
      line(g, [eye, [ox + end * cos(a), oy + end * sin(a)]], bright, 1.15, [4, 4]);
      g.beginPath();
      g.arc(ox, oy, rr, a - aim * rad, a);
      g.lineWidth = 1.25;
      g.strokeStyle = bright;
      g.stroke();
      g.restore();
      const ml = a - aim * rad * .5;
      const tx = ox + (rr + fs * 1.19) * cos(ml);
      const ty = alt < 22 ? oy + (tx - ox) * tan(a) + fs * 1.06 : oy + (rr + fs * 1.19) * sin(ml);
      label(g, aim + '°', tx, ty, 'center', bright, true, fs);
    } else {
      for (const [x, y, amt] of [[.57, .67, .65], [.715, .57, .95], [.86, .46, .75]]) {
        sunlight([w * x, h * y], amt);
      }
    }
    // A small elevation reference sits in clear sky, separate from the ray paths.
    const kw = min(w * .205, h * .285),
      kx = w * .045;
    const keyTitle = 'Sunlight · ' + alt + '°';
    g.save();
    g.font = '500 ' + fs + 'px ' + ff;
    const titleWidth = g.measureText(keyTitle).width;
    g.restore();
    // Keep a visible gap between the reference sketch and the nearest ray.
    const rise = kw * sin(a),
      slope = tan(a);
    const heights = lightTargets.map(([x, y]) => y + (kx - x) * slope);
    let ky = h * .076;
    for (let z = 0; z < lightTargets.length; z++) {
      for (const yy of heights) {
        const topY = yy - 6,
          botY = yy + max(slope * kw * 1.12, slope * titleWidth - rise - fs * .45) + 7;
        if (ky + rise + 2 * fs > topY && ky < botY) ky = botY;
      }
    }
    const keyStart = [kx, ky],
      keyEnd = [kx + kw * cos(a), ky + rise];
    g.save();
    g.shadowColor = 'rgba(8,24,43,.5)';
    g.shadowBlur = 2;
    if (alt > 2) {
      line(g, [keyStart, [keyStart[0] + kw * 1.12, keyStart[1]]], bright, 1, [3, 4]);
      g.strokeStyle = bright;
      g.lineWidth = 1.12;
      g.beginPath();
      g.arc(keyStart[0], keyStart[1], kw * .40, 0, a);
      g.stroke();
    }
    line(g, [keyStart, keyEnd], beam, 1.65);
    arrow(g, keyStart, keyEnd, .90, beam, 6.7);
    g.restore();
    label(g, keyTitle, kx, ky + rise + fs * 1.12, 'left', bright, true, fs);
    const name = r ? 'Rain curtain' : 'Cloud',
      anchor = w * .862,
      txtY = h * .086;
    if (w > 375 && r > 0 && (!isPair || D * tan(max(0, (limit - alt) * rad)) < h * .54)) {
      g.save();
      g.shadowColor = dark;
      g.shadowBlur = 3;
      line(g, [[anchor, txtY + fs * .86], [anchor, txtY + .089 * h], [w * .93, .312 * h]], bright, .9);
      disc(g, w * .93, .312 * h, 2, bright);
      g.restore();
    }
    label(g, name, anchor, txtY, 'center', bright, true, fs);
    if (w > 450) label(g, 'Observer', eye[0] - .053 * w, foot - .013 * h, 'right', bright, true, fs);
    const base = h * .944;
    const x1 = eye[0] + w * .046,
      x2 = X;
    const dtext = round(d * 1000).toLocaleString('en-US') + ' m';
    g.save();
    g.font = '500 ' + fs + 'px ' + ff;
    const gap = g.measureText(dtext).width / 2 + 5,
      mid = (x1 + x2) / 2;
    if ((x2 - x1) / 2 > gap + 5) {
      g.globalAlpha = .86;
      line(g, [[x1, base - 3], [x1, base + 3]], bright);
      line(g, [[x1, base], [mid - gap, base]], bright);
      line(g, [[mid + gap, base], [x2, base]], bright);
      line(g, [[x2, base - 3], [x2, base + 3]], bright);
    }
    g.restore();
    label(g, dtext, mid, base, 'center', bright, true, fs);
    node.setAttribute('aria-label', 'Sun ' + alt + ' degrees high. The observer is ' + dtext + ' from the rain curtain. ' + s.awayDescription);
  }
  // The observer's full horizontal field, unwrapped into one 360° sky.
  // x=.25 is directly opposite the Sun, x=.75 is the solar azimuth.
  // The antipodal dot products let all three orders share one angular frame.

  function panorama(s) {
    const {
        g,
        w,
        h,
        node
      } = surface('pano'),
      {
        a,
        r,
        d,
        alt,
        boost
      } = s;
    const base = h * .793;
    const sx = .75 * w,
      sy = base * (1 - alt / 90);
    const ca = cos(a),
      sa = sin(a),
      span = 2 * PI,
      fs = clamp(small + 1, 11, min(15, w * .035));
    const crop = clamp(170 + (1.35 - d) * 180, 0, 360);
    const see1 = r > 0 && alt < 42,
      see2 = r > 0 && alt < 54.5;
    background(g, 'skyline', [d, r], w, h, p => {
      p.drawImage(photo.plain, 0, 0, 1536, 784, 0, 0, w, base);
      p.save();
      p.globalAlpha = Math.pow(r, .47);
      p.drawImage(photo.storm, crop / 2, 0, 1672 - crop, 778, 0, 0, w, base);
      p.restore();
      drops(p, -w * .05, h * .12, w * 1.1, base - .12 * h, r * .59, 1.2 / d);
      p.drawImage(photo.plain, crop * .5, 784, 1536 - crop, 240, 0, base, w, h - base);
      veil(p, [[0, 'rgba(4,19,34,.51)'], [.21, 'rgba(9,22,47,.21)'], [.72, 'rgba(18,32,48,.08)'], [.794, 'rgba(7,20,31,.23)'], [1, 'rgba(4,14,24,.77)']], h, w);
    });
    g.save();
    g.beginPath();
    g.rect(0, 0, w, base);
    g.clip();
    halo(g, sx, sy, w * .256, boost ? 'rgba(242,195,137,.31)' : 'rgba(253,232,191,.85)');
    sun(g, sx, sy, max(8, w * .021), w * .105);
    if (r) {
      const dp = min(2.1, g.getTransform().a);
      const W = max(1, round(w * dp)),
        H = max(1, round(base * dp));
      const layer = scratch(W, H),
        b = layer.getContext('2d');
      const img = b.createImageData(W, H),
        out = img.data;
      const shade = b.createImageData(W, H),
        mask = shade.data;
      const az = new Float64Array(W),
        grain = new Float64Array(W);
      for (let i = 0; i < W; i++) {
        const azimuth = span * ((i + .5) / W - .25);
        az[i] = cos(azimuth);
        grain[i] = .97 + .045 * sin(azimuth * 10) + .024 * sin(azimuth * 62) + .019 * cos(azimuth * 19);
      }
      const power = Math.pow(r, .55),
        pair = tables[2],
        third = tables[3];
      const gain = boost ? .77 : .047;
      const trim = cos(44 * rad) * 65535;
      for (let j = 0; j < H; j++) {
        const e = PI * .5 * (1 - (j + .5) / H);
        const forward = ca * cos(e),
          vertical = sa * sin(e);
        const amp = power * (.984 + .016 * sin(e * 21));
        let idx = j * W * 4;
        for (let i = 0; i < W; i++, idx += 4) {
          const c = forward * az[i] - vertical;
          const side = c < 0,
            entry = min(65535, round(Math.abs(c) * 65535));
          if (side ? entry < 46500 : !see2 || entry < 32767 || !see1 && entry > trim) continue;
          const k = entry * 4,
            table = side ? third : pair;
          const factor = amp * grain[i] * (side ? gain : entry < trim ? 1.29 : 1.08);
          out[idx] = table[k] * factor;
          out[idx + 1] = table[k + 1] * factor;
          out[idx + 2] = table[k + 2] * factor;
          out[idx + 3] = 255;
          if (!side) mask[idx + 3] = 255 * table[k + 3] * amp;
        }
      }
      b.putImageData(shade, 0, 0);
      g.drawImage(layer, 0, 0, w, base);
      b.putImageData(img, 0, 0);
      g.globalCompositeOperation = 'screen';
      g.drawImage(layer, 0, 0, w, base);
    }
    g.restore();
    const labelY = max(h * .095, fs * 1.15);
    function leader(name, x, point, ty = labelY) {
      const tx = x * w;
      const [px, py] = point;
      g.save();
      g.shadowColor = dark;
      g.shadowBlur = 3;
      const elbow = ty + fs * .76;
      line(g, [[tx, elbow], [tx, elbow + (py - elbow) * .44], point], bright, w < 500 ? .83 : 1.05);
      disc(g, px, py, w < 500 ? 1.95 : 2.75, bright, 'rgba(16,32,53,.85)', .85);
      g.restore();
      label(g, name, tx, ty, 'center', bright, true, fs);
    }
    function onBow(isSolar, angle, elev, sign) {
      const e = elev * rad,
        axis = isSolar ? a : -a;
      const delta = acos(clamp((cos(angle * rad) - sin(axis) * sin(e)) / (cos(axis) * cos(e)), -1, 1));
      return [(isSolar ? .75 : .25) * w + sign * w * delta / span, base * (1 - elev / 90)];
    }
    if (see1) {
      const radius = alt < 40 ? 41.05 : 41.9;
      leader('1 · Primary', .127, onBow(false, radius, (radius - alt) * .74, -1));
    }
    if (see2) {
      const radius = alt < 52 ? 52.37 : 54.4;
      leader('2 · Secondary', see1 ? .395 : .25, onBow(false, radius, (radius - alt) * .74, 1), see1 ? labelY : h * .39);
    }
    if (r) {
      if (alt < 24) leader('3 · Tertiary', .88, onBow(true, 39.85, alt + 26, 1));else {
        const yy = sy - base * 22 / 90;
        const p = onBow(true, 39.85, alt + 8, 1);
        const name = '3 · Tertiary';
        g.save();
        g.font = '500 ' + fs + 'px ' + ff;
        g.shadowColor = dark;
        g.shadowBlur = 3;
        const start = sx + g.measureText(name).width / 2 + 4;
        line(g, [[start, yy], p], bright, w < 500 ? .83 : 1.05);
        disc(g, ...p, w < 500 ? 1.95 : 2.75, bright, dark, .85);
        g.restore();
        label(g, name, sx, yy, 'center', bright, true, fs);
      }
    }
    const below = base + (h - base) * .54;
    label(g, 'Away from the Sun', .25 * w, below, 'center', bright, true, fs);
    label(g, 'Toward the Sun', .75 * w, below, 'center', bright, true, fs);
    g.save();
    g.globalAlpha = .66;
    line(g, [[w * .5, base + .045 * h], [w * .5, h * .963]], bright, 1);
    g.restore();
    node.setAttribute('aria-label', 'A 360-degree panorama from one observer. ' + s.awayDescription + (r ? ' The third-order bow surrounds the Sun on the opposite side of the sky.' + (boost ? ' Its contrast is enhanced.' : ' Simulated glare nearly conceals it.') : ''));
  }

  function firstPerson(s) {
    const {
        g,
        w,
        h,
        node
      } = surface('eye'),
      {
        d,
        r
      } = s;
    const pair = s.order >= 2;
    const horizon = h * .814,
      focus = min(w * .328, horizon * .65);
    const crop = clamp(260 + (1.35 - d) * 292, 80, 490);
    const sw = 1672 - crop;
    background(g, 'sky', [d, r], w, h, g => {
      g.drawImage(photo.plain, 640, 130, 896, 654, 0, 0, w, horizon);
      g.save();
      g.globalAlpha = Math.pow(r, .61);
      g.drawImage(photo.storm, crop * .5, 0, sw, 778, 0, 0, w, horizon);
      g.restore();
      drops(g, -w * .1, h * .12, w * 1.2, horizon - .12 * h, r * .58, 1.35 / d);
      g.drawImage(photo.storm, 45 + crop * .12, 777, 1582 - crop * .24, 164, 0, horizon, w, h - horizon);
      veil(g, [[0, 'rgba(14,26,43,.20)'], [.74, 'rgba(11,26,45,.12)'], [.815, 'rgba(21,38,37,.05)'], [1, 'rgba(14,28,18,.25)']], h, w);
    });
    spectrum(g, w, h, w * .5, horizon, focus, focus, s, pair ? 2 : 1);
    if (s.order === 3) {
      const fs = clamp(small, 11, min(14, w * .045));
      const first = !r ? 'No rain' : s.alt < primary ? '1 · Primary' : '1 below horizon';
      const second = !r ? '' : s.alt < secondaryLimit ? '2 · Secondary' : '2 below horizon';
      veil(g, [[0, 'rgba(0,0,0,0)'], [.82, 'rgba(6,16,24,.10)'], [1, 'rgba(5,16,23,.72)']], h, w);
      label(g, first, .04 * w, .91 * h, 'left', bright, true, fs);
      if (second) label(g, second, .96 * w, .91 * h, 'right', bright, true, fs);
    }
    node.setAttribute('aria-label', 'Facing away from the Sun. ' + s.awayDescription);
  }
  // Gnomonic camera looking along the solar direction. The horizontal plane
  // cuts this image at y = center + f tan(elevation). This avoids projecting
  // the third order onto the wrong side of the sky, even at high elevations.

  function towardSun(s) {
    const {
        g,
        w,
        h,
        node
      } = surface('main'),
      {
        d,
        r,
        a,
        alt,
        boost
      } = s;
    const fs = max(11, min(small, w * .045));
    const horizon = h * .832,
      focus = min(w * .477, h * .769 / (tan(a) + tan(43.2 * rad)));
    const sx = w * .5,
      sy = horizon - focus * tan(a);
    const delta = clamp(215 + (1.35 - d) * 315, 0, 500);
    background(g, 'toward', [d, r, boost], w, h, p => {
      p.drawImage(photo.plain, 0, 0, 1536, 784, 0, 0, w, horizon);
      p.save();
      p.globalAlpha = .86 * Math.pow(r, .54);
      p.drawImage(photo.storm, delta * .5, 0, 1672 - delta, 778, 0, 0, w, horizon);
      p.restore();
      drops(p, -w * .1, h * .127, w * 1.2, horizon - h * .127, r * .42, 1.35 / d);
      p.drawImage(photo.plain, delta * .35, 784, 1536 - delta * .7, 240, 0, horizon, w, h - horizon);
      veil(p, [[0, 'rgba(16,34,52,.24)'], [.71, 'rgba(19,27,42,.06)'], [.835, 'rgba(35,27,15,.23)'], [1, 'rgba(9,18,22,.59)']], h, w);
    });
    g.save();
    g.beginPath();
    g.rect(0, 0, w, horizon);
    g.clip();
    if (!boost && r > 0) halo(g, sx, sy, focus * 1.48, 'rgba(255,232,188,.8)');
    sun(g, sx, sy, .098 * focus, .70 * focus);
    spectrum(g, w, h, sx, horizon, focus, focus, s, 3, sy);
    g.restore();
    if (r) {
      const radius = focus * tan(tertiary * rad),
        end = [sx + radius * cos(.66), sy - radius * sin(.66)];
      const start = [sx + .12 * focus * cos(.66), sy - .12 * focus * sin(.66)];
      g.save();
      g.shadowColor = dark;
      g.shadowBlur = 4;
      line(g, [start, end], bright, 1.16, [4, 4]);
      disc(g, ...end, 2.7, bright, dark, .6);
      g.restore();
      label(g, '42°', lerp(start[0], end[0], .53) + fs * .68, lerp(start[1], end[1], .53) + fs * .82, 'center', bright, true, fs);
    }
    const status = !r ? 'No rain' : alt >= tertiary ? 'Full circle' : '3 · Tertiary';
    label(g, status, w * .039, h * .919, 'left', bright, true, fs);
    label(g, boost ? 'Enhanced' : 'Simulated glare', w * .958, h * .919, 'right', bright, true, fs);
    node.setAttribute('aria-label', 'Sunward sky. ' + status + '. ' + (r ? 'Three reflections produce a very weak bow centered on the Sun, with red outside. ' : '') + (boost ? 'Contrast has been boosted.' : 'Strong forward glare obscures the colors.'));
  }

  function optics(k) {
    const {
      g,
      w,
      h,
      node
    } = surface('macro');
    const R = min(h * (k === 2 ? .345 : .288), w * .19),
      cx = (k === 2 ? .548 : .51) * w,
      cy = (k === 3 ? .433 : .48) * h;
    const fs = max(11, min(small, w * .048));
    const pt = (a, len = 1) => [cx + R * len * cos(a), cy + R * len * sin(a)];
    g.drawImage(photo.storm, 180, 40, 1150, 676, 0, 0, w, h);
    veil(g, [[0, 'rgba(9,29,48,.72)'], [.52, 'rgba(12,36,56,.62)'], [1, 'rgba(19,47,66,.85)']], h, w);
    halo(g, cx, cy, R * 1.6, 'rgba(120,188,242,.25)');
    g.save();
    g.beginPath();
    g.arc(cx, cy, R, 0, 2 * PI);
    g.clip();
    g.save();
    g.translate(cx, cy);
    g.rotate(PI);
    g.drawImage(photo.plain, 0, 500, 1480, 520, -1.21 * R, -1.05 * R, 2.4 * R, 2.3 * R);
    g.restore();
    const body = gradient(g.createRadialGradient(cx - .08 * R, cy - .18 * R, 0, cx, cy, R), [[0, 'rgba(91,164,204,.66)'], [.42, 'rgba(46,117,164,.68)'], [.77, 'rgba(9,62,101,.88)'], [.9, 'rgba(18,68,100,.89)'], [.97, 'rgba(141,206,233,.83)'], [1, 'rgba(236,252,255,.9)']]);
    disc(g, cx, cy, R, body);
    g.save();
    g.translate(cx, cy);
    g.rotate(-.6);
    g.scale(1, .35);
    disc(g, 0, -R * 1.87, R * .67, gradient(g.createRadialGradient(0, -R * 1.87, 0, 0, -R * 1.87, .67 * R), [[0, 'rgba(244,254,255,.7)'], [1, 'rgba(233,254,255,0)']]));
    g.restore();
    for (const [start, end, width, op] of [[3.49, 4.38, .047, .82], [.62, 1.42, .055, .58], [.94, 1.55, .021, .86], [2.32, 3.14, .02, .55], [4.52, 5.62, .009, .51]]) {
      g.beginPath();
      g.arc(cx, cy, R * (.91 - width * 2), start, end);
      g.strokeStyle = 'rgba(223,248,255,' + op + ')';
      g.lineWidth = width * R;
      g.stroke();
    }
    g.restore();
    disc(g, cx, cy, R, null, 'rgba(210,246,255,.92)', 1);
    function toEdge(p, a) {
      const dx = cos(a),
        dy = sin(a);
      const t = min(((dx > 0 ? .957 : .043) * w - p[0]) / dx, ((dy > 0 ? .95 : .05) * h - p[1]) / dy);
      return [p[0] + t * dx, p[1] + t * dy];
    }
    function path(n) {
      const ray = dropletRay(k, n);
      const points = ray.contacts.map(t => pt(t));
      return {
        points,
        start: toEdge(points[0], ray.u + PI),
        end: toEdge(points[k + 1], ray.out)
      };
    }
    const {
      points,
      start,
      end
    } = path(1.333);
    const gold = 'rgb(255,235,160)';
    g.save();
    g.shadowColor = 'rgba(255,232,145,.69)';
    g.shadowBlur = 6;
    line(g, [start, points[0]], gold, 2.3);
    line(g, points, 'rgba(255,243,196,.90)', 1.75);
    line(g, [start, ...points], bright, .72);
    g.restore();
    arrow(g, start, points[0], .51, gold, 6);
    const colors = ['rgb(255,103,81)', 'rgb(255,177,56)', 'rgb(250,238,114)', 'rgb(107,249,143)', 'rgb(94,211,255)', 'rgb(166,131,255)'];
    colors.forEach((c, j) => {
      const ray = path(1.333 + .014 * j / 5);
      g.save();
      g.globalAlpha = .55;
      line(g, ray.points.slice(1), c, .43);
      g.restore();
      line(g, [ray.points[k + 1], ray.end], c, 1.2);
    });
    for (let j = 0; j <= k; j++) arrow(g, points[j], points[j + 1], .51, bright, 5);
    arrow(g, points[k + 1], end, .55, 'rgb(255,225,166)', 5.4);
    function call(p, s, x, y) {
      const side = x < p[0] ? -1 : 1;
      g.save();
      g.font = '500 ' + fs + 'px ' + ff;
      const dx = g.measureText(s).width * .5 + 4;
      g.restore();
      const tx = x - side * dx,
        elbow = [lerp(p[0], tx, .64), y];
      line(g, [p, elbow, [tx, y]], 'rgba(235,244,255,.8)', .9);
      label(g, s, x, y, 'center', bright, true, fs);
    }
    if (k === 1) {
      call(points[0], w < 270 ? 'Bends' : 'Refraction', .169 * w, .355 * h);
      call(points[1], w < 270 ? 'Reflects' : 'Reflection', .82 * w, .223 * h);
      call(points[2], w < 270 ? 'Bends' : 'Refraction', .815 * w, .825 * h);
    } else if (k === 2) {
      call(points[1], '1st', w * .881, h * .745);
      call(points[2], '2nd', w * .881, h * .207);
      label(g, 'Sunlight', w * .176, h * .167, 'center', bright, true, fs);
      label(g, 'To eye', w * .167, h * .82, 'center', bright, true, fs);
    } else {
      call(points[1], '1st', w * .865, h * .428);
      call(points[2], '2nd', w * .785, h * .119);
      call(points[3], '3rd', w * .148, h * .427);
      label(g, 'Sunlight', w * .175, h * .70, 'center', bright, true, fs);
      label(g, 'To eye', w * .842, h * .70, 'center', bright, true, fs);
    }
    for (const p of points) disc(g, ...p, 2.37, bright, 'rgba(19,38,64,.88)', .73);
    node.setAttribute('aria-label', orders[k] + ' bow. Sunlight bends on entry, reflects ' + ['', 'once', 'twice', 'three times'][k] + ' inside the drop, and bends again on exit.');
  }
  // The angular guide uses the same projection as a camera centered on the
  // appropriate axis. The radii are proportional to tan(angle), and the horizon
  // cuts the circles from opposite sides in the two viewing directions.

  function geometry(s) {
    const {
        g,
        w,
        h,
        node
      } = surface('geometry'),
      {
        a,
        r,
        alt,
        order: k
      } = s;
    const pair = k === 2,
      solar = k === 3;
    const fs = max(11, min(small, w * .048)),
      R = min(h * .397, w * .176);
    const maxRadius = solar ? tertiary : secondaryLimit;
    const f = R / max(tan(maxRadius * rad), .91 * tan(a));
    const cx = w * .5 - fs * 4.03,
      cy = h * (solar ? .464 : .543);
    const hy = cy + (solar ? 1 : -1) * f * tan(a);
    const bands = ['#ee5940', '#ffa341', '#ebcd35', '#4abd74', '#4299e4', '#9770de'];
    function ring(inner, outer, reversed) {
      const mid = f * tan((inner + outer) * rad / 2),
        r1 = f * tan(inner * rad),
        r2 = f * tan(outer * rad);
      g.save();
      g.globalAlpha = .51;
      g.beginPath();
      g.arc(cx, cy, mid, 0, PI * 2);
      g.strokeStyle = ink;
      g.lineWidth = 1.2;
      g.setLineDash([3, 3.5]);
      g.stroke();
      g.restore();
      if (!r || !solar && alt >= outer) return;
      g.save();
      g.beginPath();
      g.rect(0, 0, w, max(hy, 0));
      g.clip();
      const width = max(4.65, r2 - r1);
      for (let i = 0; i < 6; i++) {
        const di = reversed ? i : 5 - i;
        const radius = mid + width * (di - 2.5) / 5;
        g.beginPath();
        g.arc(cx, cy, radius, 0, PI * 2);
        g.lineWidth = width / 5 + 0.51;
        g.strokeStyle = bands[i];
        g.stroke();
      }
      g.restore();
    }
    if (solar) ring(37, 42, false);else {
      ring(40, 42, false);
      if (pair) ring(51, 54.5, true);
    }
    const base = solar ? cy - fs : cy + fs,
      above = clamp(hy, fs * .75, h - fs * .75);
    const top = solar ? max(above, cy + .89 * fs) : min(above, cy - .89 * fs);
    const x1 = cx - R - 7,
      x2 = cx + R + 10,
      tableX = x2 + 6;
    g.save();
    g.globalAlpha = .72;
    line(g, [[x1, hy], [cx + R, hy], [x2, top]], ink, 1);
    line(g, [[cx, cy], [cx + .53 * R, base], [x2, base]], ink, .93);
    g.restore();
    disc(g, cx, cy, solar ? 4 : 3, solar ? 'rgb(245,175,58)' : ink, solar ? ink : paper, .76);
    label(g, 'Horizon', tableX, top, 'left', ink, false, fs);
    label(g, solar ? 'Sun' : 'Antisolar point', tableX, base, 'left', ink, false, fs);
    if (pair && r && alt < 41 && R > 36) {
      const by = cy - f * tan(46 * rad),
        lx = cx + .89 * R,
        ly = fs * .71;
      g.save();
      g.globalAlpha = .75;
      line(g, [[cx, by], [lx, ly], [x2, ly]], ink, .85);
      disc(g, cx, by, 1.55, ink);
      g.restore();
      label(g, w > 320 ? 'Alexander’s band' : 'Dark band', tableX, ly, 'left', ink, false, fs);
    } else if (!pair && R > 32) {
      const m = solar ? -1 : 1,
        r0 = f * tan(42 * rad);
      const edge = [cx - .90 * r0, cy + m * .435 * r0];
      g.save();
      g.globalAlpha = .74;
      line(g, [[cx, cy], edge], ink, .9);
      arrow(g, [cx, cy], edge, .89, ink, 4.25);
      g.restore();
      if (r0 > 2.50 * fs) label(g, '42°', cx - .15 * r0, cy + m * .535 * r0, 'center', ink, false, fs);
    }
    node.setAttribute('aria-label', solar ? 'Third-order circle about the Sun.' : pair ? 'Primary and reversed secondary rings around the antisolar point. The region in between is Alexander’s dark band.' : 'A primary ring with an angular radius of about 42 degrees from the antisolar point.');
  }
  let frame = 0,
    ready = false,
    macroKey = '';

  function queue() {
    if (ready && !frame) frame = requestAnimationFrame(draw);
  }

  function draw() {
    frame = 0;
    if (!el('main').clientWidth || !el('main').clientHeight || order === 3 && !el('pano').clientWidth) return;
    readTheme();
    const alt = +el('sun').value,
      a = alt * rad,
      r = +el('rain').value / 100,
      d = +el('distance').value / 1000;
    const boost = el('enhance').checked;
    const has1 = alt < primary && r > 0,
      has2 = order > 1 && alt < secondaryLimit && r > 0;
    const solar = order === 3;
    const meters = round(d * 1000).toLocaleString('en-US');
    const aimed = order === 1 ? primary : alt < secondary ? secondary : secondaryLimit;
    const height = round(1000 * d * tan((aimed - alt) * rad));
    const awayDescription = !r ? 'Without rain the bows disappear.' : has1 && has2 ? 'The primary bow is red on the outside. The fainter, larger secondary is red on the inside.' : has1 ? 'The primary arc peaks at ' + (primary - alt) + ' degrees.' : has2 ? 'Only the secondary bow remains above the horizon.' : 'No arc above the horizon.';
    const state = {
      a,
      d,
      r,
      alt,
      order,
      boost,
      awayDescription
    };
    el('dist').textContent = meters + ' m';
    el('elev').textContent = alt + '°';
    el('amount').textContent = round(r * 100) + '%';
    el('sun').setAttribute('aria-valuetext', alt + ' degrees');
    el('distance').setAttribute('aria-valuetext', meters + ' meters');
    el('rain').setAttribute('aria-valuetext', round(100 * r) + ' percent');
    el('high').textContent = !r ? 'No rain' : has1 || has2 ? (aimed === secondaryLimit ? 'Violet peak · ' : order === 1 ? 'Red peak · ' : 'Secondary red · ') + height.toLocaleString('en-US') + ' m' : 'Below horizon';
    el('angle').textContent = !r ? 'No rain' : !has1 && !has2 ? 'No arc' : solar ? has1 ? 'Two bows' : 'Secondary' : has1 && has2 ? 'Red at ' + (primary - alt) + '° & ' + (secondary - alt) + '°' : has1 ? primary - alt + '° high' : alt < secondary ? 'Red at ' + (secondary - alt) + '°' : 'Partial arc';
    el('live').textContent = orders[order] + '. ' + awayDescription + (solar && r ? ' The third bow appears in the other direction around the Sun.' + (boost ? ' Contrast enhanced.' : ' Simulated glare.') : '');
    if (solar) {
      const condition = !r ? 'Rain is off' : alt >= secondaryLimit ? 'Primary and secondary below horizon' : alt >= primary ? 'Primary below horizon' : !boost ? 'Third bow lost in glare' : r < .23 ? 'Low contrast in light rain' : alt >= 35 ? 'Primary near the horizon' : '3 bows · 2 viewing directions';
      el('summary').textContent = condition;
      el('all').hidden = boost && alt < 35 && r >= .23;
      panorama(state);
      towardSun(state);
    } else scene(state);
    firstPerson(state);
    geometry(state);
    const macro = el('macro'),
      key = [order, macro.clientWidth, macro.clientHeight, window.devicePixelRatio, ink].join('-');
    if (key !== macroKey) {
      optics(order);
      macroKey = key;
    }
  }

  function choose(k) {
    if (k === 3 && !tertiaryEnabled) return;
    order = k;
    const solar = k === 3;
    controls.forEach((id, i) => el(id).setAttribute('aria-pressed', String(i + 1 === k)));
    root.setAttribute('data-order', String(k));
    el('wide').hidden = !solar;
    el('stageTitle').textContent = solar ? 'Toward the Sun' : 'Light paths';
    el('viewTitle').textContent = solar ? 'Away from the Sun' : 'Eye view';
    el('high').hidden = solar;
    el('angle').hidden = solar;
    el('summary').textContent = ['', 'Primary · 40–42° · red outside', 'Secondary · 51–54.5° · red inside', '3 bows · 2 viewing directions'][k];
    el('bounces').textContent = k + ' reflection' + (k > 1 ? 's' : '');
    queue();
  }
  el('three').hidden = !tertiaryEnabled;
  controls.forEach((id, i) => el(id).addEventListener('click', () => choose(i + 1)));
  el('enhance').addEventListener('change', queue);
  el('all').addEventListener('click', () => {
    el('sun').value = '12';
    if (+el('rain').value < 70) el('rain').value = '80';
    el('enhance').checked = true;
    queue();
  });
  choose(1);
  for (const id of ['rain', 'sun', 'distance']) el(id).addEventListener('input', queue);
  const sizeObserver = new ResizeObserver(queue);
  ['main', 'eye', 'geometry', 'macro', 'pano'].forEach(id => sizeObserver.observe(el(id)));
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', queue);
  new MutationObserver(queue).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['style', 'class', 'data-theme']
  });
  Promise.all(Object.keys(assets).map(key => new Promise((ok, bad) => {
    const pic = photo[key] = new Image();
    pic.onload = ok;
    pic.onerror = bad;
    pic.src = assets[key];
  }))).then(() => {
    readTheme();
    rainPhoto = rainLayer();
    ready = true;
    queue();
  }).catch(err => {
    const notice = document.getElementById('load-error');
    notice.hidden = false;
    console.error('Cannot initialize the rainbow images.', err);
  });
})();
