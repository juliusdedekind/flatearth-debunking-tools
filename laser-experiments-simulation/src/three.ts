import * as T from 'three'
import { input, $, height, pathFor, type View } from './display'
import type { Settings } from './settings'
import type { Result } from './solver'
import { rad } from './geometry'

type World = {
  renderer: T.WebGLRenderer
  scene: T.Scene
  camera: T.PerspectiveCamera
  id: number
  scale: number
  result: Result
  impact: T.Vector3
  source: T.Vector3
  receiver: T.Vector3
}
const worlds: World[] = []
function release(w: World) {
  w.scene.traverse((obj) => {
    if (obj instanceof T.Line || obj instanceof T.Mesh) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
  })
}
export function dispose3D() {
  for (const w of worlds.splice(0)) {
    release(w)
    w.renderer.dispose()
    w.renderer.forceContextLoss()
    w.renderer.domElement.remove()
  }
}
function fill(w: World, s: Settings, D: number, res: Result, v: View, scale: number) {
  const { scene, id } = w
  release(w)
  scene.clear()
  w.scale = scale
  w.result = res
  const ratio = 100 / D
  const point = (d: number, h: number, z = 0) =>
    new T.Vector3((d - D / 2) * ratio, height(d, h, D, id % 2 === 0) * scale * ratio, z * ratio)
  const line = (pts: T.Vector3[], color: number, dashed = false) => {
    const m = dashed
      ? new T.LineDashedMaterial({ color, dashSize: 1, gapSize: 0.65 })
      : new T.LineBasicMaterial({ color })
    const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), m)
    if (dashed) l.computeLineDistances()
    scene.add(l)
  }
  const water = new T.PlaneGeometry(110, 70, 160, 40)
  water.rotateX(-Math.PI / 2)
  const pos = water.attributes.position
  for (let j = 0; j < pos.count; j++) {
    const d = pos.getX(j) / ratio + D / 2
    pos.setY(j, point(d, 0).y)
  }
  water.computeVertexNormals()
  scene.add(
    new T.Mesh(
      water,
      new T.MeshPhongMaterial({
        color: 0x12607a,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.74,
        depthWrite: false
      })
    )
  )
  const light = new T.DirectionalLight(0xffffff, 2.5)
  light.position.set(-20, 60, -15)
  scene.add(light, new T.AmbientLight(0xc1e6ff, 1.65))
  for (let j = -6; j <= 6; j++)
    line(
      Array.from({ length: 161 }, (_, k) => point((D * k) / 160, 0, (j * D) / 20)),
      0x317b8a
    )
  for (let j = 0; j <= 20; j++)
    line([point((D * j) / 20, 0, -D * 0.3), point((D * j) / 20, 0, D * 0.3)], 0x317b8a)
  const path = pathFor(res.cells[id], id, v)
  w.source = point(0, s.a)
  w.receiver = point(D, s.b)
  for (const [i, at] of [w.source, w.receiver].entries()) {
    const rig = new T.Mesh(
      new T.BoxGeometry(1.2, 0.62, 0.76),
      new T.MeshPhongMaterial({ color: i ? 0xe6eff2 : 0xffb05c })
    )
    rig.position.copy(at)
    scene.add(rig)
    for (const offset of [-0.7, 0.7]) line([at, point(i * D, 0, offset / ratio)], 0xf1f6eb)
  }
  w.impact = w.receiver
  if (path) {
    const pts = path.points.map((p) => point(p.d, p.h, p.z))
    if (!s.fixed && id % 2 === 0 && (path.status === 'blocked' || id === 2))
      line([w.source, w.receiver], 0xffae8a, true)
    if (pts.length > 1 && pts[0].distanceTo(pts.at(-1)!) > 0.01) {
      const tube = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 180, 0.095, 6, false)
      scene.add(new T.Mesh(tube, new T.MeshBasicMaterial({ color: id < 2 ? 0x77edff : 0x82ffbf })))
    }
    w.impact = pts.at(-1)!
    const hit = new T.Mesh(
      new T.SphereGeometry(0.46),
      new T.MeshBasicMaterial({ color: path.status === 'blocked' ? 0xff795d : 0xffef97 })
    )
    hit.position.copy(w.impact)
    scene.add(hit)
    const dots = res.cells[id].beam?.dots
    if (dots)
      for (const pt of dots.filter((_, j) => j % 12 === 0)) {
        const tip = point(D, s.b + pt.y, pt.x)
        line([tip, tip.clone().addScalar(0.12)], 0xffd982)
      }
  }
}
export function draw3D(s: Settings, D: number, res: Result, v: View, scale: number) {
  v.pair.forEach((id, j) => {
    const host = $('draw' + id)
    if (!worlds[j]) {
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('webgl2', { antialias: true })
      if (!context) throw Error('No WebGL 2')
      const renderer = new T.WebGLRenderer({ canvas, context })
      const scene = new T.Scene()
      scene.background = new T.Color(0x112c44)
      const camera = new T.PerspectiveCamera(39, 2, 0.005, 800)
      const blank = () => new T.Vector3()
      const w = {
        renderer,
        scene,
        camera,
        id,
        scale,
        result: res,
        source: blank(),
        receiver: blank(),
        impact: blank()
      }
      worlds.push(w)
      host.replaceChildren(canvas)
      canvas.style.touchAction = 'none'
      canvas.setAttribute('aria-label', '3D comparison. Use the camera controls below to rotate and zoom.')
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        if (canvas.isConnected) $('section').click()
      })
      let x = 0,
        y = 0
      canvas.onpointerdown = (e) => {
        x = e.clientX
        y = e.clientY
        canvas.setPointerCapture(e.pointerId)
      }
      canvas.onpointermove = (e) => {
        if (!canvas.hasPointerCapture(e.pointerId)) return
        input('orbitAngle').value = String(+input('orbitAngle').value + (e.clientX - x) * 0.5)
        input('orbitElev').value = String(+input('orbitElev').value + (e.clientY - y) * 0.5)
        x = e.clientX
        y = e.clientY
        input('camera').value = 'Orbit'
        input('orbitAngle').dispatchEvent(new Event('input', { bubbles: true }))
      }
      fill(w, s, D, res, v, scale)
    }
    const w = worlds[j],
      { renderer, scene, camera, source, receiver, impact } = w
    if (w.result !== res || w.scale !== scale) fill(w, s, D, res, v, scale)
    const W = host.clientWidth,
      H = Math.max(222, W * 0.42)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    const az = +input('orbitAngle').value * rad,
      e = +input('orbitElev').value * rad
    const center = new T.Vector3(
      0,
      Math.max(source.y, receiver.y, impact.y, (height(D / 2, 0, D, id % 2 === 0) * scale * 100) / D) / 2,
      0
    )
    const mode = input('camera').value
    const dist = Math.max(47, 165 / camera.aspect)
    const offset = new T.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e))
    if (mode === 'Source' || mode === 'Receiver') {
      const a = mode === 'Source' ? source : receiver,
        b = a === source ? receiver : source
      camera.position.copy(a).add(new T.Vector3(a === source ? 1 : -1, 0.5, 0))
      camera.lookAt(b)
    } else {
      const target = mode === 'Impact' ? impact : center
      camera.position.copy(target).addScaledVector(offset, mode === 'Impact' ? 12 : dist)
      camera.lookAt(target)
    }
    camera.zoom = +input('zoom').value
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  })
}
