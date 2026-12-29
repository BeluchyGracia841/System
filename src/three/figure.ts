import * as T from 'three'
import type { Muscle } from '../data/exercises'
import { ANIMS, duration, type Anim, type Pose, type V3 } from './anims'

const L = { thigh: .44, shin: .43, up: .29, fore: .27 }
const Y = new T.Vector3(0, 1, 0)
interface Full { p: number[]; t: number; c: number; tw: number; hd: number; h: number[]; hl: number[]; f: number[]; fl: number[]; fp: number; fpl: number; abs: number }
const full = (q: Pose): Full => {
  const h = q.h ?? q.hs ?? [.05, -.53, .04], hl = q.hl ?? q.h ?? q.hsl ?? q.hs ?? h, f = q.f ?? [.11, .08, 0]
  return { p: q.p, t: q.t, c: q.c ?? 0, tw: q.tw ?? 0, hd: q.hd ?? 0, h, hl, f, fl: q.fl ?? f, fp: q.fp ?? 0, fpl: q.fpl ?? q.fp ?? 0, abs: q.h ? 1 : 0 }
}
const mix = (a: Full, b: Full, k: number): Full => {
  const n = (x: number, y: number) => x + (y - x) * k, v = (x: number[], y: number[]) => x.map((e, i) => n(e, y[i]))
  return { p: v(a.p, b.p), t: n(a.t, b.t), c: n(a.c, b.c), tw: n(a.tw, b.tw), hd: n(a.hd, b.hd), h: v(a.h, b.h), hl: v(a.hl, b.hl), f: v(a.f, b.f), fl: v(a.fl, b.fl), fp: n(a.fp, b.fp), fpl: n(a.fpl, b.fpl), abs: a.abs }
}

export interface Rig { root: T.Group; update: (time: number) => void; box: T.Box3; dispose: () => void }

export function makeFigure(id: string, o: { accent: string; muscles?: Muscle[]; dressing?: boolean }): Rig {
  const anim: Anim = ANIMS[id] ?? { keys: [[{ p: [.94, 0], t: 1, hs: [.09, -.52, .03], f: [.13, .08, 0] }, 2], [{ p: [.945, 0], t: 0, hs: [.095, -.515, .03], f: [.13, .08, 0] }, 2]] }
  const keys = anim.keys.map(([q, m, h]) => ({ q: full(q), m, h: h ?? 0 })), total = duration(anim)
  const root = new T.Group(), trash: { dispose(): void }[] = []
  const keep = <X extends { dispose(): void }>(x: X) => { trash.push(x); return x }
  const accent = new T.Color(o.accent)
  const skin = keep(new T.MeshStandardMaterial({ color: '#56688c', roughness: .5, metalness: .2, emissive: accent, emissiveIntensity: .045 }))
  const dark = keep(new T.MeshStandardMaterial({ color: '#141c30', roughness: .65, metalness: .2 }))
  const top = keep(new T.MeshStandardMaterial({ color: '#2b3b60', roughness: .8 }))
  const hot = keep(new T.MeshStandardMaterial({ color: '#ff9148', roughness: .5, emissive: '#ff5a14', emissiveIntensity: .42 }))
  const glow = keep(new T.MeshBasicMaterial({ color: accent }))
  const steel = keep(new T.MeshStandardMaterial({ color: '#8c98ad', roughness: .35, metalness: .75 }))
  const obj = keep(new T.MeshStandardMaterial({ color: '#27334f', roughness: .8 }))
  const on = (...m: Muscle[]) => (m.some((x) => o.muscles?.includes(x)) ? hot : skin)
  const cloth = (base: T.Material, ...m: Muscle[]) => { const x = on(...m); return x === skin ? base : x }
  const mesh = (g: T.BufferGeometry, m: T.Material, parent: T.Object3D = root) => { keep(g); const x = new T.Mesh(g, m); x.castShadow = true; parent.add(x); return x }
  /** Membre galbé : profil de rayons du départ (0) à l'arrivée (1). */
  const limb = (len: number, r: number[], m: T.Material) => {
    const curve = new T.SplineCurve(r.map((x, i) => new T.Vector2(x, (i / (r.length - 1)) * len)))
    return mesh(new T.LatheGeometry([new T.Vector2(0, 0), ...curve.getPoints(18), new T.Vector2(0, len)], 20), m)
  }
  const ell = (x: number, y: number, z: number, m: T.Material, parent?: T.Object3D) => { const e = mesh(new T.SphereGeometry(1, 24, 18), m, parent); e.scale.set(x, y, z); return e }

  const sides = [1, -1].map((s) => ({
    s,
    thigh: limb(L.thigh, [.07, .087, .085, .07, .053], cloth(dark, 'quadriceps', 'ischios')), knee: ell(.054, .054, .054, skin),
    shin: limb(L.shin, [.05, .064, .06, .043, .034], on('mollets')), foot: new T.Group(),
    up: limb(L.up, [.044, .054, .054, .045, .036], on('bras')), elbow: ell(.037, .037, .037, skin),
    fore: limb(L.fore, [.036, .043, .038, .028, .024], skin), hand: ell(.034, .05, .026, dark), delt: ell(.066, .068, .066, on('epaules')),
  }))
  for (const S of sides) {
    const sole = mesh(new T.CapsuleGeometry(.04, .14, 6, 14), dark, S.foot); sole.rotation.x = Math.PI / 2; sole.position.set(0, -.045, .055); sole.scale.set(1, 1, .82)
    const strip = mesh(new T.BoxGeometry(.012, .012, .12), glow, S.foot); strip.position.set(S.s * .038, -.045, .05); strip.castShadow = false
    root.add(S.foot)
  }
  const pel = new T.Group(), chest = new T.Group(), head = new T.Group(); root.add(pel, chest, head)
  ell(.142, .098, .1, dark, pel).position.y = .01
  for (const s of [1, -1]) ell(.077, .083, .074, o.muscles?.includes('fessiers') ? hot : dark, pel).position.set(s * .066, -.02, -.052)
  const belly = ell(.122, .15, .086, cloth(top, 'abdos'))
  ell(.155, .165, .1, top, chest).position.set(0, .13, 0)
  for (const s of [1, -1]) {
    ell(.092, .064, .022, cloth(top, 'pectoraux'), chest).position.set(s * .062, .172, .076)
    const lat = ell(.07, .13, .05, cloth(top, 'dos'), chest); lat.position.set(s * .09, .11, -.058); lat.rotation.z = s * -.2
    const trap = ell(.09, .032, .045, cloth(top, 'dos'), chest); trap.position.set(s * .075, .262, -.018); trap.rotation.z = s * -.38
  }
  const core = mesh(new T.OctahedronGeometry(.02), glow, chest); core.position.set(0, .2, .108); core.castShadow = false
  const neck = limb(.11, [.05, .044, .044], skin)
  ell(.077, .104, .092, skin, head).position.y = .05
  ell(.062, .056, .07, skin, head).position.set(0, -.012, .014)
  const visor = mesh(new T.BoxGeometry(.092, .014, .02), glow, head); visor.position.set(0, .052, .084); visor.castShadow = false
  const hair = ell(.082, .08, .094, dark, head); hair.position.set(0, .085, -.014)

  // Accessoires tenus
  const hp = anim.hand, held: T.Object3D[] = []
  const dumb = () => { const g = new T.Group(); const b = mesh(new T.CylinderGeometry(.013, .013, .2, 12), steel, g); b.rotation.z = Math.PI / 2; for (const s of [1, -1]) { const w = mesh(new T.CylinderGeometry(.05, .05, .06, 6), obj, g); w.rotation.z = Math.PI / 2; w.position.x = s * .085 } root.add(g); return g }
  const barbell = (len: number, plates: boolean) => { const g = new T.Group(); const b = mesh(new T.CylinderGeometry(.014, .014, len, 12), steel, g); b.rotation.z = Math.PI / 2; if (plates) for (const s of [1, -1]) { const w = mesh(new T.CylinderGeometry(.19, .19, .05, 32), obj, g); w.rotation.z = Math.PI / 2; w.position.x = s * (len / 2 - .12); const r = mesh(new T.TorusGeometry(.19, .006, 6, 40), glow, g); r.rotation.y = Math.PI / 2; r.position.x = w.position.x } root.add(g); return g }
  const wire = () => { const m = mesh(new T.CylinderGeometry(.009, .009, 1, 8), hp === 'band' ? glow : steel); return m }
  if (hp === 'db') held.push(dumb(), dumb())
  if (hp === 'one') { const d = dumb(); d.rotation.z = Math.PI / 2; held.push(d) }
  if (hp === 'kb') { const g = new T.Group(); const b = mesh(new T.SphereGeometry(.085, 20, 16), obj, g); b.position.y = -.14; const r = mesh(new T.TorusGeometry(.05, .013, 10, 24), steel, g); r.position.y = -.04; root.add(g); held.push(g) }
  if (hp === 'bar' || hp === 'barback') held.push(barbell(1.7, true))
  if (hp === 'latbar') held.push(barbell(.95, false), wire())
  if (hp === 'cable') held.push(barbell(.24, false), wire())
  if (hp === 'band') held.push(wire())
  if (hp === 'rope') { const pts = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI; return new T.Vector3(Math.cos(a) * .36, -Math.sin(a) * 1.02, 0) }); held.push(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .008, 6), glow)) }

  // Décor
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material = obj) => { const b = mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; return b }
  const inclined = id === 'pompe_inclinee'
  let belt: T.Mesh[] = [], plate: T.Mesh | undefined, crank: T.Group | undefined
  for (const pr of anim.props ?? []) {
    if (pr === 'mat') box(.72, .02, 2.1, 0, .008, id === 'dead_bug' || id === 'crunch' || id === 'pont' ? 0 : -.05)
    if (pr === 'bench') inclined ? (box(.9, .06, .34, 0, .46, .46), [1, -1].forEach((s) => box(.05, .43, .3, s * .38, .215, .46, steel))) : (box(.3, .08, 1.16, 0, .41, -.42), [-.85, .02].forEach((z) => box(.24, .37, .05, 0, .185, z, steel)))
    if (pr === 'chair') { box(.44, .04, .42, 0, .44, -.42); box(.44, .5, .04, 0, .72, -.64); for (const x of [-.19, .19]) for (const z of [-.24, -.6]) box(.035, .43, .035, x, .215, z, steel) }
    if (pr === 'wall') { const g = box(1.5, 2, .04, 0, 1, .73, keep(new T.MeshStandardMaterial({ color: accent, transparent: true, opacity: .2, depthWrite: false }))); g.castShadow = false }
    if (pr === 'box') box(.8, .3, .42, 0, .15, .44)
    if (pr === 'pullbar') { const b = mesh(new T.CylinderGeometry(.018, .018, 1.3, 12), steel); b.rotation.z = Math.PI / 2; b.position.set(0, 2.2, .04); for (const s of [1, -1]) box(.05, 2.25, .05, s * .65, 1.125, .04) }
    if (pr === 'seat' || pr === 'lowseat') { const y = pr === 'seat' ? .46 : .34; box(.36, .06, .42, 0, y, -.02); box(.08, y, .3, 0, y / 2, -.02, steel); if (pr === 'lowseat') { box(.5, .34, .04, 0, .3, .86); box(.08, 1.1, .08, 0, .55, 1.3, steel) } else { box(.06, 2.2, .06, 0, 1.1, .5, steel); box(.06, .06, .5, 0, 2.2, .28, steel) } }
    if (pr === 'press') { const s = box(.44, .06, .4, 0, .24, .02); s.rotation.x = -.15; const b = box(.44, .74, .07, 0, .55, -.36); b.rotation.x = -.75; plate = box(.6, .5, .05, 0, 0, 0); plate.rotation.x = -.87; const rail = box(.06, .06, 1.3, .34, .62, .55, steel); rail.rotation.x = -.7; const r2 = rail.clone(); r2.position.x = -.34; root.add(r2) }
    if (pr === 'treadmill') { box(.62, .1, 1.5, 0, -.05, 0); box(.05, 1.1, .05, .3, .5, .72, steel); box(.05, 1.1, .05, -.3, .5, .72, steel); box(.66, .2, .06, 0, 1.08, .74); belt = Array.from({ length: 6 }, () => { const b = box(.5, .004, .02, 0, .004, 0, glow); b.castShadow = false; return b }) }
    if (pr === 'bike') {
      box(.2, .05, .26, 0, .91, -.24); const seat = box(.045, .62, .045, 0, .6, -.13, steel); seat.rotation.x = -.28
      const down = box(.05, .7, .05, 0, .62, .32, steel); down.rotation.x = .5; box(.05, .05, 1.0, 0, .1, .1, steel); box(.5, .04, .05, 0, .03, -.4, steel); box(.5, .04, .05, 0, .03, .6, steel)
      const st = box(.045, .4, .045, 0, .86, .46, steel); st.rotation.x = 0; box(.46, .035, .035, 0, 1.05, .45, steel)
      const wl = mesh(new T.TorusGeometry(.24, .025, 10, 48), glow); wl.rotation.y = Math.PI / 2; wl.position.set(0, .34, .55)
      crank = new T.Group(); crank.position.set(0, .28, .1); for (const s of [1, -1]) { const a = mesh(new T.BoxGeometry(.02, .17, .03), steel, crank); a.position.set(s * .05, s * .08, 0); const pd = mesh(new T.BoxGeometry(.1, .02, .07), steel, crank); pd.position.set(s * .1, s * .16, 0) } root.add(crank)
    }
  }

  const v = () => new T.Vector3()
  const kd = new T.Vector3(...(anim.kp ?? [.12, .1, 1])), kdl = new T.Vector3(...(anim.kpl ?? anim.kp ?? [.12, .1, 1])), ed = new T.Vector3(...(anim.ep ?? [.25, -.4, -1]))
  const place = (m: T.Object3D, a: T.Vector3, b: T.Vector3) => { m.position.copy(a); m.quaternion.setFromUnitVectors(Y, v().subVectors(b, a).normalize()) }
  const ik = (a: T.Vector3, target: T.Vector3, l1: number, l2: number, pole: T.Vector3) => {
    const d = v().subVectors(target, a), dist = Math.min(Math.max(d.length(), Math.abs(l1 - l2) + .02), l1 + l2 - .002); d.normalize()
    const end = a.clone().addScaledVector(d, dist), x = (dist * dist + l1 * l1 - l2 * l2) / (2 * dist)
    const n = pole.clone().addScaledVector(d, -pole.dot(d)); if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize()
    return { end, mid: a.clone().addScaledVector(d, x).addScaledVector(n, Math.sqrt(Math.max(0, l1 * l1 - x * x))) }
  }
  const rad = T.MathUtils.degToRad
  const wristPts = [v(), v()]

  function update(time: number) {
    let t = ((time % total) + total) % total, i = 0
    // keys[i] : on se déplace VERS la pose i pendant m, puis on la maintient h.
    while (t > keys[i].m + keys[i].h && i < keys.length - 1) { t -= keys[i].m + keys[i].h; i++ }
    const from = keys[(i - 1 + keys.length) % keys.length].q, k = Math.min(1, t / keys[i].m)
    const e = anim.linear ? k : k * k * (3 - 2 * k), q = mix(from, keys[i].q, e)
    const P = new T.Vector3(0, q.p[0], q.p[1])
    const Qp = new T.Quaternion().setFromEuler(new T.Euler(rad(q.t), 0, 0))
    const Qc = Qp.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(rad(q.c), rad(q.tw), 0)))
    const mid = v().set(0, .23, 0).applyQuaternion(Qp).add(P)
    const nk = v().set(0, .27, 0).applyQuaternion(Qc).add(mid)
    pel.position.copy(P); pel.quaternion.copy(Qp)
    chest.position.copy(mid); chest.quaternion.copy(Qc)
    belly.position.copy(P).lerp(mid, .62); belly.quaternion.copy(Qp).slerp(Qc, .5)
    const Qh = Qc.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(rad(q.hd), 0, 0)))
    head.position.copy(v().set(0, .12, .012).applyQuaternion(Qh).add(nk)); head.quaternion.copy(Qh)
    place(neck, v().set(0, -.02, -.008).applyQuaternion(Qc).add(nk), head.position)
    sides.forEach((S, n) => {
      const s = S.s, hip = v().set(s * .088, -.015, 0).applyQuaternion(Qp).add(P)
      const f = n ? q.fl : q.f, ank = new T.Vector3(s * f[0], f[1], f[2]), kp = n ? kdl : kd
      const leg = ik(hip, ank, L.thigh, L.shin, new T.Vector3(kp.x * s, kp.y, kp.z))
      place(S.thigh, hip, leg.mid); S.knee.position.copy(leg.mid); place(S.shin, leg.mid, leg.end)
      S.foot.position.copy(leg.end); S.foot.rotation.set(rad(n ? q.fpl : q.fp), s * .12, 0)
      const sh = v().set(s * .178, -.03, 0).applyQuaternion(Qc).add(nk)
      // Une pose peut viser un point du monde (main au sol) et la suivante un point lié à l'épaule.
      const aim = (x: Full) => { const h = n ? x.hl : x.h, w = new T.Vector3(s * h[0], h[1], h[2]); return x.abs ? w : w.applyQuaternion(Qc).add(sh) }
      const tgt = aim(from).lerp(aim(keys[i].q), e)
      const pole = new T.Vector3(ed.x * s, ed.y, ed.z); if (!q.abs) pole.applyQuaternion(Qc)
      const arm = ik(sh, tgt, L.up, L.fore, pole)
      S.delt.position.copy(sh); place(S.up, sh, arm.mid); S.elbow.position.copy(arm.mid); place(S.fore, arm.mid, arm.end)
      place(S.hand, arm.end, arm.end.clone().add(v().subVectors(arm.end, arm.mid))); S.hand.position.addScaledVector(v().subVectors(arm.end, arm.mid).normalize(), .035)
      wristPts[n].copy(S.hand.position)
    })
    const [a, b] = wristPts, m = a.clone().lerp(b, .5)
    if (hp === 'db') { held[0].position.copy(a); held[1].position.copy(b) }
    if (hp === 'one') held[0].position.copy(m)
    if (hp === 'kb') { held[0].position.copy(m); held[0].quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), v().subVectors(m, chest.position).normalize()) }
    if (hp === 'bar') held[0].position.copy(m)
    if (hp === 'barback') held[0].position.copy(v().set(0, .01, -.1).applyQuaternion(Qc).add(nk))
    const line = (o3: T.Object3D, p1: T.Vector3, p2: T.Vector3) => { o3.position.copy(p1).lerp(p2, .5); o3.quaternion.setFromUnitVectors(Y, v().subVectors(p2, p1).normalize()); o3.scale.y = p1.distanceTo(p2) }
    if (hp === 'latbar' || hp === 'cable') { held[0].position.copy(m); line(held[1], m, hp === 'latbar' ? new T.Vector3(0, 2.2, .1) : new T.Vector3(0, .78, 1.3)) }
    if (hp === 'band') line(held[0], a, b)
    if (hp === 'rope') { held[0].position.copy(m); held[0].rotation.x = -(time / total) * Math.PI * 2 + .4 }
    if (plate) plate.position.set(0, q.f[1] + .02, q.f[2] + .09)
    if (crank) crank.rotation.x = (time / total) * Math.PI * 2
    belt.forEach((b2, j) => (b2.position.z = .7 - ((((time / total) * 1.05 + (j / 6) * 1.4) % 1.4))))
  }

  const bb = new T.Box3()
  for (let i = 0; i < 12; i++) { update((i / 12) * total); root.updateMatrixWorld(true); for (const S of sides) for (const m of [S.foot, S.hand, S.knee]) bb.expandByPoint(m.position); bb.expandByPoint(head.position.clone().add(new T.Vector3(0, .12, 0))); bb.expandByPoint(pel.position) }
  update(0)
  return { root, update, box: bb, dispose: () => trash.forEach((x) => x.dispose()) }
}
export type { V3 }
