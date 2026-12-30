import * as T from 'three'
import type { Muscle } from '../data/exercises'
import { ANIMS, duration } from './anims'
import { lookOf } from '../engine/avatar'
import { get } from '../lib/store'
import type { HumanOpts } from './human'
import { makeFigure, type Rig } from './figure'

export function lights(scene: T.Scene, accent: string) {
  scene.add(new T.HemisphereLight('#f2f6ff', '#3a434d', 1.9))
  const key = new T.DirectionalLight('#ffffff', 2.6); key.position.set(2.2, 4, 3); key.castShadow = true
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = key.shadow.camera.bottom = -2; key.shadow.camera.right = key.shadow.camera.top = 2; key.shadow.radius = 5; key.shadow.bias = -.0006
  const rim = new T.DirectionalLight(accent, 3.2); rim.position.set(-3, 2.5, -3)
  scene.add(key, rim)
}
let lanes: T.CanvasTexture | undefined
/** Sol : couloirs de piste, avec leurs repères de départ. */
function track() {
  if (lanes) return lanes
  const c = document.createElement('canvas'); c.width = c.height = 1024
  const g = c.getContext('2d')!; g.translate(512, 512); g.strokeStyle = g.fillStyle = '#fff'
  for (const r of [500, 410, 320]) { g.lineWidth = 9; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }
  g.fillRect(320, -5, 180, 10)
  lanes = new T.CanvasTexture(c); lanes.anisotropy = 4; return lanes
}
export function floor(scene: T.Scene) {
  const shade = new T.Mesh(new T.CircleGeometry(1.7, 48), new T.ShadowMaterial({ opacity: .4 })); shade.rotation.x = -Math.PI / 2; shade.position.y = -.002; shade.receiveShadow = true
  const disc = new T.Mesh(new T.PlaneGeometry(2.7, 2.7), new T.MeshBasicMaterial({ map: track(), transparent: true, opacity: .5, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = -.004
  scene.add(shade, disc)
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
const studio = () => { if (!shared) { const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); shared = { r, cache: new Map() } } return shared }
/** Le personnage du Joueur : teint, coiffure et tenue de son rang. */
export const me = (o: { look?: string } = {}) => (get().profile && (!o.look || o.look === 'hunter') ? lookOf(get()) : { sex: get().profile?.sex ?? ('h' as const) })
const clean = <X extends object>(o: X) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as X
/** Vignettes : un seul contexte WebGL pour toute la bibliothèque. */
export function thumb(id: string, accent: string, muscles: Muscle[], at = .5): string {
  const S = studio(), who = me(), k = id + accent + at + JSON.stringify(who), hit = S.cache.get(k); if (hit) return hit
  S.r.setSize(320, 320, false)
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 30); lights(scene, accent)
  const rig = makeFigure(id, { accent, muscles, ...who }); scene.add(rig.root)
  frame(cam, rig); rig.update(midTime(id, at)); S.r.render(scene, cam)
  const url = S.r.domElement.toDataURL('image/webp', .85); rig.dispose(); S.cache.set(k, url); return url
}
/** Portrait en pied ou en buste, pour les silhouettes, les gardiens et les ombres. */
export function portrait(q: HumanOpts & { bust?: boolean; front?: boolean; face?: boolean; pose?: string }): string {
  const o = { ...me(q), ...clean(q) }, S = studio(), k = JSON.stringify(o), hit = S.cache.get(k); if (hit) return hit
  const w = o.bust ? 360 : 300, h = o.bust ? 360 : 620
  S.r.setSize(w, h, false)
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, w / h, .1, 30); lights(scene, o.accent)
  const rig = makeFigure(q.pose ?? 'idle', o); scene.add(rig.root); rig.update(0)
  if (o.face) { cam.position.set(.34, 1.66, 1.12); cam.lookAt(0, 1.6, 0) } else if (o.bust) { cam.position.set(.55, 1.5, 2.25); cam.lookAt(0, 1.5, 0) } else { cam.position.set(o.front ? 0 : .9, 1.0, o.front ? 4.75 : 4.65); cam.lookAt(0, .9, 0) }
  S.r.render(scene, cam); const url = S.r.domElement.toDataURL('image/webp', .88); rig.dispose(); S.cache.set(k, url); return url
}
const midTime = (id: string, at: number) => { const a = ANIMS[id]; if (!a) return 0; const k0 = a.keys[0]; return at === .5 && !a.linear ? k0[1] + (k0[2] ?? 0) + a.keys[1][1] : duration(a) * at }
