import * as T from 'three'
import { BVHShaderGLSL as glsl } from 'three-mesh-bvh'
import { buildShip } from './vessels.js'
import { bearings, range, types } from './scenario.js'
import { optics } from './cameras.js'
import ocean from './ocean.glsl'
import ship from './ship.glsl'

const common = `
varying vec2 st;
uniform vec2 field;
uniform vec3 aim,sun;
uniform float H,d,edge,fog,time,wind;
uniform int count;
uniform sampler2D rays;
vec3 viewRay(){
  vec2 p=st*field;
  vec2 r=mat2(cos(aim.z),sin(aim.z),-sin(aim.z),cos(aim.z))*p;
  vec3 t=normalize(vec3(r.x,r.y*cos(aim.y)+sin(aim.y),cos(aim.y)-r.y*sin(aim.y)));
  return vec3(t.x*cos(aim.x)+t.z*sin(aim.x),t.y,t.z*cos(aim.x)-t.x*sin(aim.x));
}
vec4 row(int i){return texelFetch(rays,ivec2(i%1024,i/1024),0);}
vec4 lookup(float a){
  int l=0,h=count-1;
  for(int j=0;j<15;j++){
    if(l+1>=h)break;
    int m=(l+h)/2;
    if(row(m).x<a)l=m;else h=m;
  }
  vec4 p=row(l),q=row(h);
  if(a<p.x||a>q.x||p.w<0.||q.w<0.)return vec4(0.,-500.,0.,-1.);
  return mix(p,q,(a-p.x)/max(q.x-p.x,1.e-12));
}
vec3 mist(vec3 r){return mix(vec3(.72,.82,.86),vec3(1.,.91,.8),pow(max(dot(r,sun),0.),6.));}
`
const vertexShader = 'varying vec2 st;void main(){st=position.xy;gl_Position=vec4(st,0.,1.);}'
export function createRenderer(canvas, onError) {
  const gl = canvas.getContext('webgl2', { alpha: false, preserveDrawingBuffer: true, antialias: false })
  if (!gl)
    throw Error(
      'WebGL 2 unavailable. Enable hardware acceleration or try another browser. Readings remain available.'
    )
  const renderer = new T.WebGLRenderer({ canvas, context: gl })
  renderer.debug.onShaderError = (gl, p, vs, fs) => {
    console.error(gl.getShaderInfoLog(fs))
    onError('Graphics shader failed. Try another WebGL 2 browser.')
  }
  renderer.autoClear = false
  const camera = new T.Camera(),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const cache = new Map(),
    data = new Float32Array(1024 * 16 * 4)
  const tex = new T.DataTexture(data, 1024, 16, T.RGBAFormat, T.FloatType)
  // Small paint stencil, generated offline from the embedded font.
  const stencil = document.createElement('canvas')
  stencil.width = 512
  stencil.height = 6 * 80
  const ctx = stencil.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.font = 'bold 38px Inter, sans-serif'
  ctx.textAlign = 'center'
  for (const [i, t] of types.entries()) {
    ctx.fillText(
      [t[1], 'VIRTUOSA', 'AEGEAN', 'DDG 51', 'OCEANIS', 'MAUD'][i].toUpperCase(),
      256,
      i * 80 + 57,
      480
    )
  }
  const lettering = new T.CanvasTexture(stencil)
  let previous
  const sea = new T.ShaderMaterial({
    vertexShader,
    fragmentShader: common + ocean,
    depthWrite: false,
    depthTest: false
  })
  const vessel = new T.ShaderMaterial({
    vertexShader,
    fragmentShader: common + glsl.common_functions + glsl.bvh_struct_definitions + glsl.bvh_ray_functions + ship
  })
  function draw(mat, values) {
    for (const [k, value] of Object.entries(values)) {
      if (mat.uniforms[k]) mat.uniforms[k].value = value
      else mat.uniforms[k] = { value }
    }

    quad.material = mat
    renderer.render(quad, camera)
  }
  return function render(s, fan, views, aspect) {
    const { look, H } = s,
      { rows, hz, m } = fan
    const q = look.quality,
      rect = canvas.getBoundingClientRect()
    const ratio = Math.min(
      [0.88, 1.45, 2.25][q] * Math.max(1, Math.min(1.5, devicePixelRatio)),
      4600 / rect.width,
      3000 / rect.height
    )
    const stack = document.body.classList.contains('stack'),
      cols = stack ? 1 : views.length,
      lines = stack ? views.length : 1
    const w = Math.round((rect.width * ratio) / cols),
      h = Math.round((rect.height * ratio) / lines)
    if (!w || !h) return
    if (w * cols !== canvas.width || h * lines !== canvas.height) renderer.setSize(w * cols, h * lines, false)
    renderer.setScissorTest(false)
    renderer.clear()
    renderer.setScissorTest(true)
    if (previous !== fan) {
      rows.forEach((p, i) => data.set([p.angle, p.h, p.a, p.ok ? p.hit : -1], i * 4))
      tex.needsUpdate = true
      previous = fan
    }
    const list = s.mode === 'fleet' ? [0, 1, 2] : [1],
      bear = bearings(s)
    const ids = s.ships.map((v, i) => i + JSON.stringify(v))
    for (const [k, b] of cache)
      if (!ids.includes(k)) {
        b.dispose()
        cache.delete(k)
      }
    const sun = [Math.sin(look.sun) * 0.923, 0.385, Math.cos(look.sun) * 0.923]
    for (const [j, index] of views.entries()) {
      const cam = s.cameras[index],
        o = optics(cam, aspect)
      const center = index >= 3 ? s.bearing : bear[index]
      const x = stack ? 0 : w * j,
        y = stack ? h * (lines - j - 1) : 0
      renderer.setViewport(x, y, w, h)
      renderer.setScissor(x, y, w, h)
      const params = {
        aim: [center + cam.pan, cam.pitch, cam.roll],
        field: [o.w / (2 * cam.f), o.h / (2 * cam.f)],
        sun,
        H,
        time: s.t,
        d: range(s),
        fog: look.haze,
        wind: look.wind,
        rays: tex,
        count: rows.length,
        upper: hz.ceiling ?? 0,
        edge: hz.angle ?? hz.edge ?? 0
      }
      draw(sea, {
        ...params,
        clouds: look.clouds,
        ocean: look.water,
        wake: look.wake && s.mode === 'fleet',
        tracks: [...bear],
        beams: s.ships.map((v) => v.beam),
        lengths: s.ships.map((v) => v.length),
        pitchPx: o.h / (h * cam.f),
        quality: q
      })
      for (const i of list) {
        if (!cache.has(ids[i])) cache.set(ids[i], buildShip(s.ships[i]))
        const v = s.ships[i],
          angle = bear[i] + (s.mode === 'fleet' ? 0 : s.heading)
        const delta = Math.abs(
          Math.atan2(Math.sin(center + cam.pan - bear[i]), Math.cos(center + cam.pan - bear[i]))
        )
        if (
          delta > Math.PI / 2 + o.X / 2 ||
          (delta >
            Math.hypot(o.X, o.Y) * 0.6 + Math.asin(Math.min(1, Math.hypot(v.beam, v.length) / (2 * fan.d))) &&
            Math.abs(cam.pitch) < 0.25)
        )
          continue
        const shadow = cache.get(ids[i]).shadowMap(look.sun - angle)
        draw(vessel, {
          ...params,
          ...cache.get(ids[i]),
          shadow,
          course: bear[i],
          heading: s.mode === 'fleet' ? 0 : s.heading,
          lettering,
          deck: v.deck,
          kind: v.id,
          dimensions: [v.beam, v.mast, v.length],
          curve: m.c,
          shade: +look.shadow,
          nearSea: hz.d ?? 1e8
        })
      }
    }
  }
}
