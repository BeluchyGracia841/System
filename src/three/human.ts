import * as T from 'three'
import type { Muscle } from '../data/exercises'
import type { HairStyle, Sex, Shape } from '../engine/types'

/**
 * Corps humain continu : le volume est décrit par une fonction de distance, converti une fois
 * en maillage lisse (surface nets), puis déformé par un squelette. Rendu dessiné, façon anime.
 */
export type Look = 'hunter' | 'shadow' | 'boss'
export interface HumanOpts { accent: string; muscles?: Muscle[]; sex?: Sex; shape?: Shape; look?: Look; crest?: number; fist?: boolean; gear?: number; glow?: number; skin?: string; hair?: string; style?: HairStyle; bare?: boolean; top?: string; low?: string; smile?: number; mark?: number }
type F3 = (x: number, y: number, z: number) => number

const { sqrt, abs, min, max } = Math
const hypot = (a: number, b: number, c = 0) => sqrt(a * a + b * b + c * c)
const ss = (a: number, b: number, v: number) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const smin = (a: number, b: number, k: number) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25 }
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k)
const ell = (x: number, y: number, z: number, a: number, b: number, c: number) => { const k = hypot(x / a, y / b, z / c), g = hypot(x / (a * a), y / (b * b), z / (c * c)); return g < 1e-9 ? -min(a, b, c) : (k * (k - 1)) / g }
/** Capsule conique entre deux points. */
const cone = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, r1: number, r2: number): F3 => {
  const dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz
  return (x, y, z) => { const t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / l)); return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (r1 + (r2 - r1) * t) }
}

function surface(f: F3, lo: number[], hi: number[], h: number, mirror = false) {
  if (mirror) hi[0] = lo[0] + Math.round((hi[0] - lo[0]) / h) * h, lo = [-(hi[0] - lo[0]) / 2, lo[1], lo[2]]
  const n = lo.map((l, i) => i === 0 && mirror ? Math.round((-2 * l) / h) + 1 : Math.ceil((hi[i] - l) / h) + 1), [nx, ny, nz] = n
  const v = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  // Grille grossière d'abord : les blocs loin de la surface ne sont pas calculés en détail.
  const B = 4, far = h * B * 1.9
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    if (mirror && i > nx / 2) continue
    const c = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), skip = abs(c) > far
    for (let c3 = k; c3 < min(nz, k + B); c3++) for (let c2 = j; c2 < min(ny, j + B); c2++) for (let c1 = i; c1 < min(nx, i + B); c1++) v[id(c1, c2, c3)] = skip ? c : f(lo[0] + c1 * h, lo[1] + c2 * h, lo[2] + c3 * h)
  }
  if (mirror) for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = nx >> 1; i < nx; i++) v[id(i, j, k)] = v[id(nx - 1 - i, j, k)]
  const cell = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], idx: number[] = []
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0
    const e = (a: number, b: number, ox: number, oy: number, oz: number, ax: number) => { const p = v[a], q = v[b]; if (p < 0 !== q < 0) { const t = p / (p - q); x += ox + (ax === 0 ? t : 0); y += oy + (ax === 1 ? t : 0); z += oz + (ax === 2 ? t : 0); c++ } }
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { e(id(i, j + a, k + b), id(i + 1, j + a, k + b), 0, a, b, 0); e(id(i + a, j, k + b), id(i + a, j + 1, k + b), a, 0, b, 1); e(id(i + a, j + b, k), id(i + a, j + b, k + 1), a, b, 0, 2) }
    if (c) { cell[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h) }
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d) }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = v[id(i, j, k)] < 0
    if (o !== v[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !o)
    if (o !== v[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !o)
    if (o !== v[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !o)
  }
  const nor = new Float32Array(pos.length), e = h * .6
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]
    const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1
    nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(idx)
  return g
}

// Squelette au repos : bras écartés de 40 degrés.
const A = (40 * Math.PI) / 180, AD = [Math.sin(A), -Math.cos(A), 0]
const SH = [.178, 1.43, 0], HIP = [.088, .945, 0], KNEE = .505
const at = (t: number) => [SH[0] + AD[0] * t, SH[1] + AD[1] * t, 0] as const

function bodyField(sex: Sex, s: Shape): F3 {
  const fem = sex === 'f'
  const W = max(.112, min(.29, s.waist * .875)), H = max(.14, min(.29, s.hip * .875)), S = max(-.03, min(.045, s.shoulder * .875 - (fem ? .205 : .232)))
  const fat = max(0, W - .15), lean = max(0, min(1, (.17 - W) / .04)), mus = max(0, S) * .35 + (fem ? -.004 : 0)
  // y, demi-largeur, demi-profondeur, avancée
  const K = [
    [.80, H * .8, .085 + fat * .4, -.01], [.90, H, .105 + fat * .55, -.014], [.98, H * .955, .102 + fat * .8, -.004 + fat * .2], [1.06, W * 1.05, .092 + fat * 1.0, fat * .42], [1.12, W, .089 + fat * 1.0, .002 + fat * .4],
    [1.21, W * .9 + .022, .1 + fat * .75, .006 + fat * .22], [1.3, .15 + fat * .5 + S * .5, .108 + fat * .5, .006], [1.37, .152 + fat * .35 + S * .7, .1 + fat * .3, -.002], [1.43, .118 + S * .5 + fat * .15, .072 + fat * .1, -.012], [1.5, .058, .05, -.014],
  ]
  const prof = (y: number) => {
    let i = 0; while (i < K.length - 2 && y > K[i + 1][0]) i++
    const a = K[i], b = K[i + 1], p = K[max(0, i - 1)], q = K[min(K.length - 1, i + 2)], t = max(0, min(1, (y - a[0]) / (b[0] - a[0])))
    return [1, 2, 3].map((c) => { const m0 = (b[c] - p[c]) * .5, m1 = (q[c] - a[c]) * .5, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[c] + (t3 - t2) * m1 })
  }
  const table = Array.from({ length: 101 }, (_, i) => prof(.8 + i * .007))
  const af = fat * .13, lf = max(0, H - .158) * .42
  const e = at(.29), w = at(.55), bi = at(.13), fo = at(.36)
  const up = cone(SH[0], SH[1], 0, e[0], e[1], 0, .047 + af + mus, .037 + af * .8), fore = cone(e[0], e[1], 0, w[0], w[1], 0, .038 + af * .8, .0245 + af * .3)
  const thigh = cone(HIP[0], .92, -.004, HIP[0], KNEE, 0, .084 + lf + mus * .6, .05 + lf * .45), shin = cone(HIP[0], KNEE, 0, HIP[0], .09, -.008, .049 + lf * .45, .031 + lf * .2)
  const trap = cone(.02, 1.485, -.022, SH[0] - .012, 1.438, -.006, .038 + mus, .044 + mus), neck = cone(0, 1.43, -.016, 0, 1.575, .004, fem ? .046 : .053 + fat * .08, fem ? .042 : .05 + fat * .1)
  return (x, y, z) => {
    x = abs(x)
    const u = max(0, min(99.99, (y - .8) / .007)), i = Math.floor(u), k = u - i, a = table[i], b = table[i + 1]
    const hw = a[0] + (b[0] - a[0]) * k, hd = a[1] + (b[1] - a[1]) * k, c = a[2] + (b[2] - a[2]) * k
    let d = smax((hypot(x / hw, (z - c) / hd) - 1) * min(hw, hd), abs(y - 1.15) - .33, .05)
    d = smin(d, trap(x, y, z), .05)
    d = smin(d, neck(x, y, z), .035)
    if (fem) d = smin(d, ell(x - .068, y - 1.305, z - .092 - fat * .5, .06, .06, .052), .035)
    else d = smin(d, ell(x - .072, y - 1.335, z - .078 - fat * .45, .078, .052, .034 + mus), .028)
    d = smin(d, ell(x - .118 - S * .4 - fat * .4, y - 1.27, z + .038, .05, .105, .052), .05)
    d = smin(d, ell(x - .068, y - .895, z + .058 + fat * .35, .078, .078, .07), .045)
    // Abdominaux et sillon central, visibles seulement si la taille est fine.
    if (lean && z > 0 && y > 1 && y < 1.28) d += lean * (.0045 * Math.exp(-(x * x) / .00012) + .003 * Math.exp(-((((y - 1.02) % .068) - .034) ** 2) / .00006) * ss(.075, .04, x))
    if (z < 0 && y > 1) d += .006 * Math.exp(-(x * x) / .0003)
    let l = smin(thigh(x, y, z), shin(x, y, z), .03)
    l = smin(l, ell(x - .1, y - .7, z - .03, .05 + lf * .6, .15, .045 + lf * .5), .05)
    l = smin(l, ell(x - .09, y - .36, z + .026, .042 + lf * .3, .095, .038 + lf * .3), .04)
    l = smin(l, ell(x - .088, y - .515, z - .03, .032, .036, .026), .03)
    d = smin(d, l, .045)
    let m = smin(up(x, y, z), fore(x, y, z), .025)
    m = smin(m, ell(x - SH[0] - .008 - S * .3, y - 1.428, z, .056 + mus + af * .5, .062 + mus, .058 + mus + af * .5), .035)
    m = smin(m, ell(x - bi[0], y - bi[1], z - .012, .04 + mus, .055, .036 + mus), .03)
    m = smin(m, ell(x - fo[0], y - fo[1], z - .004, .036 + af * .5, .056, .036 + af * .5), .03)
    return smin(d, m, .03)
  }
}

const cache = new Map<string, T.BufferGeometry>()
const once = (k: string, f: () => T.BufferGeometry) => { let g = cache.get(k); if (!g) cache.set(k, (g = f())); return g }
export const BASE: Record<Sex, Shape> = { h: { shoulder: .268, waist: .165, hip: .182 }, f: { shoulder: .23, waist: .15, hip: .196 } }

function bodyGeo(sex: Sex, s: Shape) {
  return once(`b${sex}${[s.shoulder, s.waist, s.hip].map((x) => x.toFixed(3))}`, () => {
    const far = s.waist > .2 ? .34 : .22
    const g = surface(bodyField(sex, s), [-.6, .05, -far], [.6, 1.6, far], .0125, true)
    const p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), m1 = new Float32Array(n * 4), m2 = new Float32Array(n * 4), m3 = new Float32Array(n)
    const box = (v: number, lo: number, hi: number, e: number) => ss(lo - e, lo + e, v) * (1 - ss(hi - e, hi + e, v))
    for (let i = 0; i < n; i++) {
      const X = p.getX(i), x = abs(X), y = p.getY(i), z = p.getZ(i), R = X < 0 ? 1 : 0
      const rx = x - SH[0], ry = y - SH[1], a = rx * AD[0] + ry * AD[1], side = hypot(rx - AD[0] * a, ry - AD[1] * a, z)
      const arm = ss(-.05, .06, a) * (1 - ss(.08, .125, side)), fo = ss(-.035, .035, a - .29)
      const leg = (1 - ss(.85, 1.0, y)) * (1 - arm), sh = 1 - ss(-.045, .045, y - KNEE), other = leg * (1 - ss(-.03, .03, x)) // milieu : partagé entre les deux jambes
      const head = ss(1.47, 1.56, y) * (1 - ss(.06, .1, x)), torso = max(0, 1 - arm - leg - head), ch = ss(1.08, 1.3, y)
      const w: [number, number][] = [[0, torso * (1 - ch)], [1, torso * ch], [2, head], [3 + R, arm * (1 - fo)], [5 + R, arm * fo], [7 + R, (leg - other) * (1 - sh)], [9 + R, (leg - other) * sh], [8 - R, other]]
      w.sort((q, r) => r[1] - q[1]); const t = w.slice(0, 4).reduce((q, r) => q + r[1], 0) || 1
      for (let k = 0; k < 4; k++) { si[i * 4 + k] = w[k][0]; sw[i * 4 + k] = w[k][1] / t }
      const na = 1 - ss(.02, .2, arm)
      m1.set([box(y, .57, .86, .04) * ss(-.02, .03, z), box(y, .83, .98, .03) * ss(.0, -.045, z), box(y, .56, .83, .04) * ss(.01, -.03, z), box(y, .2, .44, .04) * ss(.02, -.02, z)], i * 4)
      m2.set([box(y, 1.29, 1.405, .02) * ss(.02, .06, z) * na * ss(.004, .016, x), box(y, 1.1, 1.44, .04) * ss(-.01, -.05, z) * na, box(a, -.07, .085, .02) * arm * ss(.09, .13, x), box(a, .1, .26, .02) * arm], i * 4)
      m3[i] = box(y, 1.0, 1.265, .02) * ss(.02, .06, z) * na
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4))
    g.setAttribute('m1', new T.BufferAttribute(m1, 4)); g.setAttribute('m2', new T.BufferAttribute(m2, 4)); g.setAttribute('m3', new T.BufferAttribute(m3, 1))
    return g
  })
}
const headGeo = (sex: Sex) => once('h' + sex, () => {
  const fem = sex === 'f', jaw = fem ? .015 : .021, nose = cone(0, .02, .084, 0, -.016, .099, .005, .0095)
  return surface((X, y, z) => {
    const x = abs(X)
    let d = ell(x, y - .042, z + .01, .075, .088, .091)
    d = smin(d, ell(x, y + .008, z - .02, fem ? .053 : .057, .07, .066), .03)
    d = smin(d, ell(x, y + .075, z - .054, jaw, .018, .024), .045)
    d = smin(d, ell(x - .032, y + .008, z - .06, .022, .02, .022), .025)
    d = smax(d, -ell(x - .031, y - .009, z - .104, .021, .0115, .02), .014)
    d = smin(d, nose(x, y, z), .014)
    d = smin(d, ell(x, y + .046, z - .081, .016, .007, .009), .01)
    return smin(d, ell(x - .073, y + .002, z + .004, .01, .027, .017), .012)
  }, [-.1, -.12, -.12], [.1, .15, .13], .0062, true)
})
const handGeo = (kind: 'fist' | 'open', s: number) => once(`m${kind}${s}`, () => {
  const parts: F3[] = [cone(0, -.03, 0, 0, .01, 0, .024, .021)]
  for (let i = 0; i < 4; i++) {
    const z = .029 - i * .0195, l = [.92, 1, .96, .78][i], r = .0092
    const P = kind === 'fist' ? [[0, .082], [-.004, .105 * l + .004], [-.034, .108 * l], [-.04, .076]] : [[0, .082], [-.003, .082 + .034 * l], [-.012, .082 + .06 * l], [-.024, .082 + .078 * l]]
    for (let j = 0; j < 3; j++) parts.push(cone(P[j][0], P[j][1], z * (1 - j * .04), P[j + 1][0], P[j + 1][1], z * (1 - j * .04), r, r * .93))
  }
  parts.push(cone(-.004, .028, .03, -.014, .058, .048, .012, .011), kind === 'fist' ? cone(-.014, .058, .048, -.046, .082, .034, .011, .009) : cone(-.014, .058, .048, -.018, .086, .05, .011, .009))
  return surface((X, y, z) => { const x = X * s; let d = ell(x, y - .046, z, .0165, .05, .042); for (const f of parts) d = smin(d, f(x, y, z), .01); return d }, [-.08, -.06, -.07], [.08, .19, .08], .005)
})
const shoeGeo = () => once('s', () => {
  const leg = cone(0, .07, -.008, 0, -.02, -.004, .041, .043)
  return surface((X, y, z) => {
    const x = abs(X)
    const q = [x - .022, abs(y + .06) - .004, abs(z - .05) - .1], sole = hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) + min(max(...q), 0) - .02
    let d = smin(ell(x, y + .035, z - .06, .042, .038, .112), leg(x, y, z), .035)
    d = smax(d, -(y + .068), .008); return smin(d, smax(sole, (z - .165) - (y + .07) * .2, .02), .008)
  }, [-.07, -.1, -.1], [.07, .09, .21], .0065, true)
})
/** Mèches : cônes courbés répartis sur le crâne. */
const hairGeo = (style: HairStyle) => once('c' + style, () => {
  const pos: number[] = [], idx: number[] = []
  let sd = style === 'long' ? 77 : 41; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647)
  const lock = (o: T.Vector3, d: T.Vector3, len: number, rad: number, fall: number, flat = .55) => {
    const p = o.clone(), v = d.clone().normalize(), base = pos.length / 3, S = 6, N = 6
    for (let i = 0; i <= S; i++) {
      const t = i / S, k = rad * (1 - t ** 1.7) + .0004, out = p.clone().setY(0).normalize(), a = new T.Vector3().crossVectors(v, out).normalize(), b = new T.Vector3().crossVectors(a, v)
      if (a.lengthSq() < .5) { a.set(1, 0, 0); b.set(0, 0, 1) }
      for (let j = 0; j < N; j++) { const q = (j / N) * Math.PI * 2, c = p.clone().addScaledVector(a, Math.cos(q) * k).addScaledVector(b, Math.sin(q) * k * flat); pos.push(c.x, c.y, c.z) }
      p.addScaledVector(v, len / S); v.y -= fall / S; v.normalize()
    }
    for (let i = 0; i < S; i++) for (let j = 0; j < N; j++) { const a = base + i * N + j, b = base + i * N + ((j + 1) % N); idx.push(a, a + N, b, b, a + N, b + N) }
  }
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), C = V(0, .05, -.012), fem = style === 'long'
  const out = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g }
  if (style === 'afro') {
    const ball = new T.IcosahedronGeometry(1, 1), bp = ball.attributes.position
    for (let i = 0; i < 230; i++) {
      const y = 1 - (i / 230) * 1.45, q = i * 2.39996, k = sqrt(max(0, 1 - y * y)), x = Math.cos(q) * k, z = Math.sin(q) * k
      if (z > .3 && y < .42) continue
      if (abs(x) > .8 && y < -.05 && z > -.1) continue
      const rad = .021 + r() * .009, b = pos.length / 3
      for (let j = 0; j < bp.count; j++) { pos.push(x * .098 + bp.getX(j) * rad, .062 + y * .112 + bp.getY(j) * rad, z * .11 - .016 + bp.getZ(j) * rad); idx.push(b + j) }
    }
    ball.dispose(); return out()
  }
  if (style === 'tresses') {
    for (let i = 0; i < 88; i++) {
      const y = 1 - (i / 88) * 1.1, q = i * 2.39996, k = sqrt(max(0, 1 - y * y)), n = V(Math.cos(q) * k, y, Math.sin(q) * k)
      if (n.z > .3 && y < .4) continue
      const o = V(n.x * .076, n.y * .09, n.z * .09).add(C), front = n.z > .1
      lock(o, V(n.x * 1.1 + (front ? Math.sign(n.x) * .9 : 0), .15, n.z * .8 - (front ? .55 : .3)), .2 + r() * .06, .0125, 3.4, .9)
    }
    return out()
  }
  for (let i = 0; i < 74; i++) {
    const y = 1 - (i / 74) * 1.32, q = i * 2.39996, k = sqrt(max(0, 1 - y * y)), n = V(Math.cos(q) * k, y, Math.sin(q) * k)
    if (n.z > .35 && y < .42) continue
    if (abs(n.x) > .75 && y < -.05 && n.z > -.2) continue
    const o = V(n.x * .073, n.y * .086, n.z * .087).add(C), d = V(n.x * .9 + (r() - .5) * .3, n.y * .35 + .12 - (y < .2 ? .75 : 0), n.z * .8 - .45 + (r() - .5) * .2)
    lock(o, d, (fem ? .075 : .06) + r() * .035, .025, 1.1)
  }
  // Frange
  for (let i = 0; i < 9; i++) { const u = i / 8 - .5; lock(V(u * .118, .118 - abs(u) * .045, .062 - abs(u) * .05), V(u * 1.1 + .22 + (r() - .5) * .3, .12, .8), .088 + r() * .02 - abs(u) * .02, .017, 3.1, .4) }
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) lock(V(s * .068, .07, .035 - i * .022), V(s * .35, -.5, .1), fem ? .15 : .075, .014, 1.5, .45)
  if (fem) for (let i = 0; i < 15; i++) { const u = i / 14 - .5; lock(V(u * .12, .06 - abs(u) * .04, -.085 + abs(u) * .05), V(u * .5, -.35, -.5), .27 + r() * .06, .024, 1.8, .5) }
  return out()
})
/** Plaque d'épaule : demi-coque, avec pointe pour les rangs élevés. */
const padGeo = (gear: number) => once('p' + gear, () => {
  const g = new T.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * .5), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (gear >= 4 && x > .45) y += (x - .45) * (gear === 5 ? 1.15 : .6); p.setXYZ(i, x * .087, y * .075 - .012, z * .084) }
  g.computeVertexNormals(); return g
})
const hornGeo = (kind: number) => once('k' + kind, () => {
  const list: T.BufferGeometry[] = []
  const curve = (p: number[][], r: number) => { const c = new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...(q as [number, number, number])))), g = new T.TubeGeometry(c, 16, r, 7), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = Math.floor(i / 8) / 16, o = c.getPointAt(u), k = 1 - u * .96; a.setXYZ(i, o.x + (a.getX(i) - o.x) * k, o.y + (a.getY(i) - o.y) * k, o.z + (a.getZ(i) - o.z) * k) } g.computeVertexNormals(); list.push(g) }
  if (kind === 0) for (const s of [1, -1]) curve([[s * .05, .11, .03], [s * .12, .16, .02], [s * .14, .24, .0], [s * .1, .31, .03]], .021)
  if (kind === 1) for (let i = 0; i < 7; i++) { const q = (i / 6 - .5) * 3.6; curve([[Math.sin(q) * .085, .09, Math.cos(q) * .095 - .01], [Math.sin(q) * .1, .14, Math.cos(q) * .11 - .01], [Math.sin(q) * .11, i % 2 ? .19 : .235, Math.cos(q) * .12 - .015]], .014) }
  if (kind === 2) for (const s of [1, -1]) curve([[s * .06, .09, -.02], [s * .13, .1, -.06], [s * .16, .04, -.1], [s * .15, -.05, -.05], [s * .16, -.09, .03]], .026)
  if (kind === 3) curve([[0, .1, .07], [0, .2, .1], [0, .3, .06], [0, .38, -.04]], .026)
  const pos: number[] = [], nor: number[] = [], idx: number[] = []
  for (const g of list) { const b = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); idx.push(...Array.from(g.index!.array, (q) => q + b)); g.dispose() }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g
})

let ramp: T.DataTexture | undefined
const gradient = () => { if (!ramp) { ramp = new T.DataTexture(new Uint8Array([86, 86, 150, 215, 255, 255]), 6, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true } return ramp }
const PAL = {
  hunter: { skin: '#e8b590', top: '#27324f', low: '#1a2136', hair: '#1c2130', trim: 1 },
  shadow: { skin: '#17142b', top: '#100d20', low: '#0c0a18', hair: '#0b0916', trim: 1 },
  boss: { skin: '#6d6f7c', top: '#35171d', low: '#1d1216', hair: '#26080d', trim: 1 },
}
/** Tenue par forme : de la vieille tenue grise à l'armure du Souverain. */
const GEAR = [
  { top: '#565b66', low: '#3b3f48', trim: 0, eye: .15 }, { top: '#33456e', low: '#222c47', trim: .5, eye: .45 }, { top: '#27324f', low: '#1a2136', trim: 1, eye: .75 },
  { top: '#1d2747', low: '#131a2e', trim: 1.1, eye: .85 }, { top: '#171b33', low: '#0f1224', trim: 1.3, eye: .95 }, { top: '#0e1020', low: '#090b16', trim: 1.7, eye: 1.3 },
]
const FACE = `
  float ax = abs(vP.x); vec2 e = vec2(ax - .0315, vP.y - .0095); e.y -= e.x * .16; float fr = step(.045, vP.z);
  float eye = (1. - smoothstep(.9, 1.06, length(e / vec2(.0172, e.y > 0. ? .0088 : .0068)))) * fr;
  float iris = 1. - smoothstep(.0068, .0078, length(vec2(e.x + .001, e.y - .0004)));
  float lash = fr * (1. - smoothstep(.0014, .0026, abs(e.y - (.0088 * sqrt(max(0., 1. - pow(e.x / .0185, 2.))))))) * step(abs(e.x), .0185);
  vec2 bq = vec2(ax - .034, vP.y - .0285 - (ax - .034) * .24); float brow = fr * (1. - smoothstep(.75, 1.1, length((bq + vec2(0., min(0., uSmile) * (ax - .034) * .3 + min(0., uSmile) * -.002)) / vec2(.0195, .0031))));
  float mouth = step(.06, vP.z) * (1. - smoothstep(.0009, .0019, abs(vP.y + .0475 + max(0., uSmile) * .003 - ax * .06 - uSmile * ax * ax * 26.))) * (1. - smoothstep(.013 + max(0., uSmile) * .007, .017 + max(0., uSmile) * .007, ax));
  col = mix(col, col * vec3(.72, .5, .5), mouth); col = mix(col, uHair * .8, brow);
  float paint = uMark > 1.5 ? step(abs(vP.x - .0315), .0022) * step(-.034, vP.y) * step(vP.y, .058) * fr : uMark > .5 ? step(abs(vP.y + .012 + ax * .12), .0042) * step(.016, ax) * step(.03, vP.z) + step(abs(vP.x), .0045) * step(.036, vP.y) * step(.05, vP.z) : 0.;
  col = mix(col, uAcc * .85, clamp(paint, 0., 1.)); glow += uAcc * clamp(paint, 0., 1.) * .15;
  col = mix(col, vec3(.93, .95, 1.), eye); col = mix(col, uAcc * .55, eye * iris); col = mix(col, vec3(.02), eye * (1. - smoothstep(.0026, .0034, length(vec2(e.x + .001, e.y - .0004)))));
  col = mix(col, vec3(.04, .04, .07), lash); glow += uAcc * eye * iris * uEye; if (uEye > 1.) { col = mix(col, uAcc, eye); glow += uAcc * eye; }`
const BODY = `
  float ax = abs(vP.x); vec2 rel = vec2(ax - .178, vP.y - 1.43); float a = dot(rel, vec2(${AD[0].toFixed(4)}, ${AD[1].toFixed(4)})); float sd = length(vec3(rel - vec2(${AD[0].toFixed(4)}, ${AD[1].toFixed(4)}) * a, vP.z));
  float arm = step(ax, .6) * smoothstep(.005, -.005, sd - mix(.125, .078, smoothstep(.06, .15, a))) * step(-.02, a);
  float bare = max(arm * step(.17, a), step(1.487 - vP.z * .35, vP.y) * step(ax, .085));
  float low = step(vP.y, .985 + vP.z * .06) * (1. - arm);
  col = mix(uTop, uLow, low); col = mix(col, uSkin, bare);
  float t = 0.; t = max(t, arm * step(.158, a) * step(a, .17)); t = max(t, step(abs(vP.y - .985 - vP.z * .06), .006) * (1. - arm));
  float leg = low * step(vP.y, .9) * step(.055, ax); t = max(t, leg * step(abs(vP.z), .0055)); 
  t = max(t, (1. - low) * (1. - arm) * step(abs(ax - .115 + (vP.y - 1.2) * .22), .0038) * step(0., vP.z) * step(vP.y, 1.42));
  float plate = step(3., uGear) * (1. - arm) * step(0., vP.z) * step(ax, .118) * step(1.235 + ax * .28, vP.y) * step(vP.y, 1.425 - ax * .12);
  col = mix(col, uTop * 1.9 + uAcc * .05, plate); float seam = step(3., uGear) * (1. - arm) * step(0., vP.z) * step(ax, .118) * max(step(abs(vP.y - 1.235 - ax * .28), .0032), step(ax, .0026) * plate);
  float ribs = step(4., uGear) * (1. - arm) * step(0., vP.z) * step(ax, .07) * step(1.03, vP.y) * step(vP.y, 1.22) * step(abs(mod(vP.y + ax * .4, .055) - .0275), .002); t = max(t, max(seam, ribs)); t *= min(1., uTrim);
  col = mix(col, uAcc * .8, t); glow += uAcc * t * .55 * uTrim;
  float cuff = arm * step(.485, a); col = mix(col, uLow * 1.25, cuff);
  float hot = clamp(dot(vM1, uM1) + dot(vM2, uM2) + vM3 * uM3, 0., 1.); hot = smoothstep(.3, .62, hot);
  col = mix(col, vec3(1., .34, .1), hot * .82); glow += vec3(1., .2, .02) * hot * uPulse;`

export function makeHuman(o: HumanOpts) {
  const sex = o.sex ?? 'h', look = o.look ?? 'hunter', pal = PAL[look], shape = o.shape ?? BASE[sex], gear = look === 'hunter' ? min(5, max(0, o.gear ?? 2)) : 2, N = GEAR[min(5, gear + 1)], g0 = GEAR[gear], gl = o.glow ?? 0, G = { ...g0, trim: g0.trim + (N.trim - g0.trim) * gl * .7, eye: g0.eye + (N.eye - g0.eye) * gl * .7 }, mine = look === 'hunter', trash: { dispose(): void }[] = []
  const acc = new T.Color(o.accent), has = (m: Muscle) => (o.muscles?.includes(m) ? 1 : 0)
  const uni = {
    uAcc: { value: acc }, uSkin: { value: new T.Color(mine ? o.skin ?? pal.skin : pal.skin) }, uTop: { value: new T.Color(mine ? o.top ?? G.top : pal.top) }, uLow: { value: new T.Color(mine ? o.low ?? G.low : pal.low) }, uHair: { value: new T.Color(mine ? o.hair ?? pal.hair : pal.hair) }, uSmile: { value: o.smile ?? 0 }, uMark: { value: o.mark ?? 0 }, uGear: { value: mine ? gear : 0 }, uTrim: { value: mine ? G.trim : 1 }, uPulse: { value: .35 }, uEye: { value: mine ? G.eye : 2.5 }, uRim: { value: look === 'shadow' ? 1.5 : look === 'boss' ? .9 : .16 + .13 * G.trim },
    uM1: { value: new T.Vector4(has('quadriceps'), has('fessiers'), has('ischios'), has('mollets')) }, uM2: { value: new T.Vector4(has('pectoraux'), has('dos'), has('epaules'), has('bras')) }, uM3: { value: has('abdos') },
  }
  const mat = (kind: string, paint: string, side: T.Side = T.FrontSide) => {
    const m = new T.MeshToonMaterial({ gradientMap: gradient(), side }); trash.push(m)
    const body = kind === 'body'
    m.customProgramCacheKey = () => 'human-' + kind
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uni)
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;${kind === 'cape' ? 'attribute float edge; varying float vE;' : ''}${body ? 'attribute vec4 m1; attribute vec4 m2; attribute float m3; varying vec4 vM1; varying vec4 vM2; varying float vM3;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = position;${kind === 'cape' ? 'vE = edge;' : ''}${body ? 'vM1 = m1; vM2 = m2; vM3 = m3;' : ''}`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;${kind === 'cape' ? 'varying float vE;' : ''}${body ? 'varying vec4 vM1; varying vec4 vM2; varying float vM3;' : ''} uniform vec3 uAcc, uSkin, uTop, uLow, uHair; uniform vec4 uM1, uM2; uniform float uM3, uPulse, uEye, uRim, uGear, uTrim, uSmile, uMark; vec3 glow;`)
        .replace('#include <color_fragment>', `vec3 col = uSkin; glow = vec3(0.); ${paint}\n diffuseColor.rgb = col;`)
        .replace('#include <emissivemap_fragment>', `float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.6); totalEmissiveRadiance += glow + uAcc * smoothstep(.32, .5, rim) * uRim;`)
    }
    return m
  }
  const ink = new T.MeshBasicMaterial({ color: look === 'hunter' ? '#05070e' : '#000000', side: T.BackSide }); trash.push(ink)
  ink.customProgramCacheKey = () => 'ink'
  ink.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * .0036;').replace('#include <common>', '#include <common>') }
  // MeshBasicMaterial n'expose la normale que si on la demande : l'attribut suffit ici.
  const group = new T.Group()
  const solid = (g: T.BufferGeometry, m: T.Material, line = true) => { const q = new T.Group(), a = new T.Mesh(g, m); a.castShadow = true; q.add(a); if (line) q.add(new T.Mesh(g, ink)); group.add(q); return q }

  const bones = Array.from({ length: 11 }, () => new T.Bone()); group.add(...bones)
  const e = at(.29), piv = [[0, .96, 0], [0, 1.19, 0], [0, 1.46, 0], SH, SH, e, e, HIP, HIP, [HIP[0], KNEE, 0], [HIP[0], KNEE, 0]].map((p, i) => new T.Vector3(i > 2 && i % 2 === 0 ? -p[0] : p[0], p[1], p[2]))
  const skel = new T.Skeleton(bones, piv.map((p) => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z))), geo = bodyGeo(sex, shape)
  for (const m of [mat('body', BODY), ink]) { const k = new T.SkinnedMesh(geo, m); k.frustumCulled = false; k.bind(skel, new T.Matrix4()); if (m !== ink) k.castShadow = true; group.add(k) }
  const head = solid(headGeo(sex), mat('head' + (look === 'hunter' ? '' : 'x'), FACE)), hairMat = mat('hair', 'col = uHair * (1. + .9 * smoothstep(.02, .0, abs(vP.y - .095 + abs(vP.x) * .3)) * step(0., vP.z + .06));', T.DoubleSide)
  const style = (mine && o.style) || (sex === 'f' ? 'long' : 'pics')
  if (style !== 'rase') { const hair = new T.Mesh(hairGeo(style), hairMat); hair.castShadow = true; head.add(hair) }
  const cap = new T.Mesh(once('cap', () => { const g = new T.SphereGeometry(1, 26, 18, 0, Math.PI * 2, 0, Math.PI * .56); g.scale(.0795, .0925, .0945); g.rotateX(-.42); g.translate(0, .044, -.013); return g }), hairMat); head.add(cap)
  if (look === 'boss' || (look === 'shadow' && o.crest != null)) head.add(new T.Mesh(hornGeo((o.crest ?? 0) % 4), mat('horn', `col = mix(uLow * 1.6, uAcc, smoothstep(.12, .34, vP.y)); glow += uAcc * smoothstep(.16, .36, vP.y) * .8;`)))
  // Équipement gagné avec les rangs. Retiré pendant les exercices pour laisser voir le mouvement.
  const metal = `col = uTop * 1.7; float t = step(vP.y, .0) ; col = mix(col, uAcc, t); glow += uAcc * t * .7 * uTrim;`
  const armor = mine && !o.bare, pads = armor && gear >= 2 ? [1, -1].map(() => solid(padGeo(gear), mat('pad', metal, T.DoubleSide))) : []
  if (armor && gear === 5) head.add(new T.Mesh(hornGeo(1), mat('horn', `col = mix(uLow * 1.6, uAcc, smoothstep(.12, .34, vP.y)); glow += uAcc * smoothstep(.16, .36, vP.y) * .8;`)))
  const NX = 14, NY = 18, len = [0, 0, 0, .62, 1.12, 1.2][gear], cape = armor && len ? new T.PlaneGeometry(1, 1, NX, NY) : undefined
  if (cape) {
    trash.push(cape); const uv = cape.attributes.uv; const e = new Float32Array(uv.count); for (let i = 0; i < uv.count; i++) e[i] = max(1 - uv.getY(i), abs(uv.getX(i) - .5) * 2 - .04)
    cape.setAttribute('edge', new T.BufferAttribute(e, 1))
    const cm = mat('cape', `col = uLow * 1.5; float t = step(.955, vE); col = mix(col, uAcc, t); glow += uAcc * t * .6 * uTrim;`, T.DoubleSide), k = new T.Mesh(cape, cm); k.castShadow = true; k.frustumCulled = false; group.add(k)
  }
  const drape = (nk: T.Vector3, Qc: T.Quaternion, time: number) => {
    if (!cape) return; const p = cape.attributes.position, q = new T.Vector3()
    for (let j = 0, i = 0; j <= NY; j++) for (let x = 0; x <= NX; x++, i++) {
      const v = j / NY, u = x / NX - .5, w = .165 + v * .15, a = u * 2.5 * (1 - v * .25)
      q.set(Math.sin(a) * w, .0, -Math.cos(a) * (.1 + v * .1) - .015).applyQuaternion(Qc).add(nk)
      const wind = v * v; q.y += -.005 - v * len; q.z -= wind * (.1 + .045 * Math.sin(time * 1.7 + u * 5 + v * 4)); q.x += wind * .03 * Math.sin(time * 1.3 + v * 5 + u * 3)
      q.z += Math.sin(u * 22) * .012 * v; p.setXYZ(i, q.x, max(.03, q.y), q.z)
    }
    p.needsUpdate = true; cape.computeVertexNormals()
  }
  const glove = `col = mix(uLow * 1.35, uSkin, step(.079, vP.y)); float t = step(abs(vP.y - .076), .004); col = mix(col, uAcc, t); glow += uAcc * t * .5;`
  const hands = [1, -1].map((s) => ({ fist: solid(handGeo('fist', s), mat('hand', glove)), open: solid(handGeo('open', s), mat('hand', glove)) }))
  const feet = [1, -1].map(() => solid(shoeGeo(), mat('shoe', `float so = step(vP.y, -.05); col = mix(uLow * 1.5, vec3(.82, .87, .95), so); float t = step(abs(vP.y + .046), .004) + step(abs(vP.z - .03 - vP.y * .5), .007) * step(vP.y, -.005) * (1. - so); col = mix(col, uAcc, clamp(t, 0., 1.)); glow += uAcc * clamp(t, 0., 1.) * .5; col = mix(col, uLow, step(.03, vP.y));`)))

  const Y = new T.Vector3(0, 1, 0), D = [1, -1].map((s) => new T.Vector3(s * AD[0], AD[1], 0)), DOWN = new T.Vector3(0, -1, 0)
  const restArm = [1, -1].map((_, i) => new T.Quaternion().setFromUnitVectors(Y, D[i]))
  /** Rotation la plus courte, sans torsion, dans le repère du parent. */
  const swing = (parent: T.Quaternion, rest: T.Vector3, a: T.Vector3, b: T.Vector3) => parent.clone().multiply(new T.Quaternion().setFromUnitVectors(rest, b.clone().sub(a).normalize().applyQuaternion(parent.clone().invert())))
  const set = (i: number, p: T.Vector3, q: T.Quaternion) => { bones[i].position.copy(p); bones[i].quaternion.copy(q) }
  const flat = [1, -1].map((s) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0).multiplyScalar(s), new T.Vector3(0, 0, 1), new T.Vector3(s, 0, 0))))

  interface Side { hip: T.Vector3; knee: T.Vector3; ankle: T.Vector3; foot: T.Euler; sh: T.Vector3; elbow: T.Vector3; wrist: T.Vector3 }
  return {
    group, uni,
    /** Renvoie le centre de chaque main. */
    pose(P: T.Vector3, Qp: T.Quaternion, mid: T.Vector3, Qc: T.Quaternion, nk: T.Vector3, hp: T.Vector3, Qh: T.Quaternion, S: Side[], time: number) {
      set(0, P, Qp); set(1, mid, Qc); set(2, nk, Qh)
      head.position.copy(hp); head.quaternion.copy(Qh)
      uni.uPulse.value = .3 + .18 * Math.sin(time * 3.2)
      drape(nk, Qc, time)
      const out = S.map((q, i) => {
        const u = swing(Qc, D[i], q.sh, q.elbow), f = swing(u, D[i], q.elbow, q.wrist), t = swing(Qp, DOWN, q.hip, q.knee), s = swing(t, DOWN, q.knee, q.ankle)
        set(3 + i, q.sh, u); set(5 + i, q.elbow, f); set(7 + i, q.hip, t); set(9 + i, q.knee, s)
        if (pads[i]) { pads[i].position.copy(q.sh).add(new T.Vector3((i ? -1 : 1) * .004, .03, 0).applyQuaternion(Qc)); pads[i].quaternion.copy(Qc).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, i ? Math.PI : 0, (i ? -1 : 1) * -.32, 'ZYX'))) }
        feet[i].position.copy(q.ankle); feet[i].rotation.copy(q.foot)
        const ground = q.wrist.y < .12 && !o.fist, wall = false, h = hands[i], use = o.fist ? h.fist : h.open
        h.fist.visible = !!o.fist; h.open.visible = !o.fist
        const hq = f.clone().multiply(restArm[i])
        if (ground || wall) { const forearmDown = q.elbow.y - q.wrist.y > .1; hq.copy(flat[i]); use.position.copy(q.wrist); if (forearmDown) use.position.y = Math.max(.03, q.wrist.y - .025) } else use.position.copy(q.wrist)
        use.quaternion.copy(hq)
        return use.position.clone().add(new T.Vector3(0, .062, 0).applyQuaternion(hq))
      })
      return out
    },
    dispose: () => { trash.forEach((x) => x.dispose()); skel.dispose() },
  }
}
