import * as T from 'three'
import { FOOD } from '../data/foods'
import { hash } from '../engine/dates'
import type { MealItem } from '../engine/types'

/** Assiette 3D : chaque aliment occupe un secteur proportionnel à sa quantité. */
export function makePlate(items: MealItem[]) {
  const root = new T.Group(), trash: { dispose(): void }[] = []
  const keep = <X extends { dispose(): void }>(x: X) => { trash.push(x); return x }
  const mat = (c: string, r = .7) => keep(new T.MeshStandardMaterial({ color: c, roughness: r }))
  const add = (g: T.BufferGeometry, m: T.Material, p: T.Object3D = root) => { keep(g); const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; p.add(x); return x }
  const china = mat('#8d99ad', .45)
  add(new T.LatheGeometry([[0, 0], [.62, 0], [.7, .03], [1, .1], [1.02, .115], [1, .125], [.7, .055], [0, .04]].map(([x, y]) => new T.Vector2(x, y)), 72), china)
  const solid = items.filter((i) => { const f = FOOD[i.food]; return f.look !== 'bowl' && f.id !== 'huileolive' }), bowls = items.filter((i) => !solid.includes(i))
  const total = solid.reduce((a, i) => a + Math.max(60, i.grams), 0)
  let start = -.6
  for (const it of solid) {
    const f = FOOD[it.food], span = (Math.max(60, it.grams) / total) * Math.PI * 2
    let seed = hash(f.id) % 1000; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
    const spot = (fill = solid.length > 1 ? .86 : 1) => { const a = start + span * (.5 + (rnd() - .5) * fill), r = (solid.length > 1 ? .12 : 0) + Math.sqrt(rnd()) * .5; return [Math.cos(a) * r, Math.sin(a) * r] }
    const m = mat(f.color, .75), alt = mat('#' + new T.Color(f.color).multiplyScalar(.78).getHexString(), .75)
    const many = (g: T.BufferGeometry, n: number, h: number, tilt = 1) => {
      keep(g); const im = new T.InstancedMesh(g, m, n), d = new T.Object3D(), c = new T.Color(); trash.push(im)
      for (let i = 0; i < n; i++) { const [x, z] = spot(), edge = 1 - Math.hypot(x, z) / .8; d.position.set(x, .06 + rnd() * h * edge, z); d.rotation.set(rnd() * 6 * tilt, rnd() * 6, rnd() * 6 * tilt); d.scale.setScalar(.8 + rnd() * .4); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set('#ffffff').multiplyScalar(.82 + rnd() * .18)) }
      im.castShadow = im.receiveShadow = true; root.add(im)
    }
    const area = span / (Math.PI * 2)
    if (f.look === 'grain') many(new T.CapsuleGeometry(.011, .035, 3, 6), Math.round(1500 * area), .22)
    if (f.look === 'bean') many(new T.SphereGeometry(.032, 10, 8).scale(1.3, 1, .9), Math.round(330 * area), .17)
    if (f.look === 'chunk') many(new T.IcosahedronGeometry(.082, 1), Math.round(70 * area), .14)
    if (f.look === 'slice') many(new T.CylinderGeometry(.095, .095, .028, 20), Math.round(80 * area), .13, .06)
    if (f.look === 'leaf') many(new T.IcosahedronGeometry(.07, 0).scale(1.2, .55, .9), Math.round(130 * area), .2)
    const mid = start + span / 2, cx = Math.cos(mid) * .4, cz = Math.sin(mid) * .4
    if (f.look === 'slab') { const s = add(new T.SphereGeometry(.27, 28, 18).scale(1.15, .32, .72), m); s.position.set(cx, .11, cz); s.rotation.y = -mid; for (let i = -1; i < 2; i++) { const g = add(new T.CapsuleGeometry(.009, .24, 3, 6), alt); g.rotation.set(Math.PI / 2, 0, -mid + .9); g.position.set(cx + Math.cos(mid) * i * .1, .19, cz + Math.sin(mid) * i * .1) } }
    if (f.look === 'egg') { const n = Math.min(4, Math.max(1, Math.round(it.grams / 55))); for (let i = 0; i < n; i++) { const a = mid + (i - (n - 1) / 2) * Math.min(.62, span / n), x = Math.cos(a) * .42, z = Math.sin(a) * .42; const w = add(new T.SphereGeometry(.15, 24, 14).scale(1, .28, .86), m); w.position.set(x, .08, z); const y = add(new T.SphereGeometry(.065, 20, 14).scale(1, .6, 1), mat('#f4a51e', .4)); y.position.set(x, .115, z) } }
    start += span
  }
  bowls.forEach((it, i) => {
    const f = FOOD[it.food], small = f.cat === 'gras', g = new T.Group(), k = small ? .5 : 1
    add(new T.LatheGeometry([[0, 0], [.2, 0], [.33, .12], [.38, .28], [.36, .28], [.31, .14], [0, .06]].map(([x, y]) => new T.Vector2(x, y)), 48), china, g)
    const top = add(new T.CircleGeometry(.345, 40), mat(f.color, small ? .25 : .55), g); top.rotation.x = -Math.PI / 2; top.position.y = .2
    const a = -.9 + i * 1.15; g.position.set(Math.cos(a) * 1.32, 0, -Math.abs(Math.sin(a)) * .95 - (i ? .35 : 0)); g.scale.setScalar(k * 1.15); root.add(g)
  })
  return { root, dispose: () => trash.forEach((x) => x.dispose()) }
}
