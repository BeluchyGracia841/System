import * as T from 'three'
import type { Muscle } from '../data/exercises'
import { ANIMS, duration } from './anims'
import { lookOf } from '../engine/avatar'
import { get } from '../lib/store'
import type { HumanOpts } from './human'
import { makeFigure, type Rig } from './figure'

export function lights(scene: T.Scene, accent: string) {
  scene.add(new T.HemisphereLight('#cfe0ff', '#0a1020', 1.5))
  const key = new T.DirectionalLight('#ffffff', 2.6); key.position.set(2.2, 4, 3); key.castShadow = true
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = key.shadow.camera.bottom = -2; key.shadow.camera.right = key.shadow.camera.top = 2; key.shadow.radius = 5; key.shadow.bias = -.0006
  const rim = new T.DirectionalLight(accent, 3.2); rim.position.set(-3, 2.5, -3)
  scene.add(key, rim)
}
let runes: T.CanvasTexture | undefined
/** Cercle d'invocation dessiné une fois, puis teinté par l'aura. */
function circle() {
  if (runes) return runes
  const c = document.createElement('canvas'); c.width = c.height = 1024
  const g = c.getContext('2d')!; g.translate(512, 512); g.strokeStyle = g.fillStyle = '#fff'
  const ring = (r: number, w: number, o = 1) => { g.globalAlpha = o; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }
  ring(500, 5); ring(476, 2, .7); ring(390, 3, .8); ring(250, 2, .5); ring(236, 5, .5)
  for (let k = 0; k < 120; k++) { g.save(); g.rotate((k / 120) * Math.PI * 2); g.globalAlpha = k % 10 ? .4 : 1; g.fillRect(-1.5, -474, 3, k % 10 ? 12 : 26); g.restore() }
  // Signes inventés entre les deux grands anneaux
  g.lineWidth = 4; g.globalAlpha = .75
  for (let k = 0; k < 28; k++) { g.save(); g.rotate((k / 28) * Math.PI * 2); g.translate(0, -420); g.beginPath(); for (let q = 0; q < 4; q++) { const a = (k * 7 + q * 13) % 9, b = (k * 5 + q * 11) % 9; g.moveTo((a % 3) * 11 - 11, Math.floor(a / 3) * 13 - 13); g.lineTo((b % 3) * 11 - 11, Math.floor(b / 3) * 13 - 13) } g.stroke(); g.restore() }
  g.globalAlpha = .5; g.lineWidth = 3
  for (const o of [0, Math.PI / 4]) { g.beginPath(); for (let k = 0; k <= 4; k++) { const a = o + (k * Math.PI) / 2; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * 388, Math.sin(a) * 388) } g.stroke() }
  runes = new T.CanvasTexture(c); runes.anisotropy = 4; return runes
}
export function floor(scene: T.Scene, accent: string) {
  const shade = new T.Mesh(new T.CircleGeometry(1.7, 48), new T.ShadowMaterial({ opacity: .55 })); shade.rotation.x = -Math.PI / 2; shade.position.y = -.002; shade.receiveShadow = true
  const disc = new T.Mesh(new T.PlaneGeometry(3.1, 3.1), new T.MeshBasicMaterial({ map: circle(), color: accent, transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = -.004
  scene.add(shade, disc)
  return (t: number) => { disc.rotation.z = t * .12 }
}
/** Particules de mana qui montent autour du personnage. */
export function aura(scene: T.Scene, accent: string, n = 90) {
  const p = new Float32Array(n * 3), r = new Float32Array(n)
  for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, d = .3 + Math.random() * 1.1; p.set([Math.cos(a) * d, Math.random() * 2.2, Math.sin(a) * d], k * 3); r[k] = Math.random() }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('r', new T.BufferAttribute(r, 1))
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new T.Color(accent) }, h: { value: 500 } },
    vertexShader: 'attribute float r; uniform float t, h; varying float a; void main(){ vec3 p = position; float y = mod(p.y + t * (.12 + r * .35), 2.2); p.x += sin(t * .8 + r * 40.) * .06; p.y = y; a = smoothstep(0., .25, y) * (1. - smoothstep(1.3, 2.2, y)); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = (.012 + r * .03) * h / -q.z; }',
    fragmentShader: 'uniform vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c, (1. - smoothstep(0., 1., d)) * a * .9); }' })
  const pts = new T.Points(g, m); pts.frustumCulled = false; scene.add(pts)
  return { tick: (t: number, h: number) => { m.uniforms.t.value = t; m.uniforms.h.value = h * 1.8 }, dispose: () => { g.dispose(); m.dispose() } }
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
