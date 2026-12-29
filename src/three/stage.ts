import * as T from 'three'
import type { Muscle } from '../data/exercises'
import { ANIMS, duration } from './anims'
import { makeFigure, type Rig } from './figure'

export function lights(scene: T.Scene, accent: string) {
  scene.add(new T.HemisphereLight('#cfe0ff', '#0a1020', 1.5))
  const key = new T.DirectionalLight('#ffffff', 2.6); key.position.set(2.2, 4, 3); key.castShadow = true
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = key.shadow.camera.bottom = -2; key.shadow.camera.right = key.shadow.camera.top = 2; key.shadow.radius = 5; key.shadow.bias = -.0006
  const rim = new T.DirectionalLight(accent, 3.2); rim.position.set(-3, 2.5, -3)
  scene.add(key, rim)
}
export function floor(scene: T.Scene, accent: string) {
  const disc = new T.Mesh(new T.CircleGeometry(1.7, 64), new T.MeshStandardMaterial({ color: '#060b16', roughness: .9 })); disc.rotation.x = -Math.PI / 2; disc.receiveShadow = true
  scene.add(disc)
  for (const [r, o] of [[1.7, .55], [1.2, .16]] as const) { const ring = new T.Mesh(new T.RingGeometry(r - .008, r, 96), new T.MeshBasicMaterial({ color: accent, transparent: true, opacity: o })); ring.rotation.x = -Math.PI / 2; ring.position.y = .002; scene.add(ring) }
}
/** Cadre le mouvement entier, vu de trois quarts. */
export function frame(cam: T.PerspectiveCamera, rig: Rig, angle = 52) {
  const s = new T.Vector3(), c = new T.Vector3(); rig.box.getSize(s); rig.box.getCenter(c)
  const a = T.MathUtils.degToRad(angle), wide = Math.max(s.z * Math.sin(a) + s.x * Math.cos(a), .7) + .35, tall = s.y + .35
  const f = T.MathUtils.degToRad(cam.fov) / 2, d = Math.max(tall / 2 / Math.tan(f), wide / 2 / Math.tan(f) / cam.aspect) + s.x / 2 + .15
  cam.position.set(c.x + Math.sin(a) * d, c.y + d * .16, c.z + Math.cos(a) * d); cam.lookAt(c)
  return c
}

let shared: { r: T.WebGLRenderer; cache: Map<string, string> } | undefined
/** Vignettes : un seul contexte WebGL pour toute la bibliothèque. */
export function thumb(id: string, accent: string, muscles: Muscle[], at = .5): string {
  if (!shared) { const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(320, 320); shared = { r, cache: new Map() } }
  const k = id + accent + at, hit = shared.cache.get(k); if (hit) return hit
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 30); lights(scene, accent)
  const rig = makeFigure(id, { accent, muscles }); scene.add(rig.root)
  frame(cam, rig)
  rig.update(midTime(id, at)); shared.r.render(scene, cam)
  const url = shared.r.domElement.toDataURL('image/webp', .8); rig.dispose(); shared.cache.set(k, url); return url
}
const midTime = (id: string, at: number) => { const a = ANIMS[id]; if (!a) return 0; const k0 = a.keys[0]; return at === .5 && !a.linear ? k0[1] + (k0[2] ?? 0) + a.keys[1][1] : duration(a) * at }
