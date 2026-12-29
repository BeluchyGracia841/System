export type V3 = [number, number, number]
/** Pose cible. Unités ≈ mètres. y : haut, z : devant, x : vers l'extérieur (symétrique). */
export interface Pose {
  p: [number, number]      // bassin (y, z)
  t: number                // inclinaison du buste (0 debout, 90 face au sol, -90 sur le dos)
  c?: number; tw?: number; hd?: number
  h?: V3; hl?: V3          // mains, repère monde
  hs?: V3; hsl?: V3        // mains, relatives aux épaules
  f?: V3; fl?: V3; fp?: number; fpl?: number
}
export type Key = [Pose, number, number?] // pose, durée pour y arriver, maintien
export type PropId = 'mat' | 'bench' | 'chair' | 'wall' | 'wallb' | 'pullbar' | 'box' | 'bike' | 'treadmill' | 'press' | 'seat' | 'lowseat'
export type HandProp = 'db' | 'dbz' | 'one' | 'bar' | 'barback' | 'kb' | 'band' | 'latbar' | 'cable' | 'rope'
export interface Anim { keys: Key[]; props?: PropId[]; hand?: HandProp; kp?: V3; kpl?: V3; ep?: V3; view?: number; linear?: boolean }

const F: V3 = [.11, .08, 0]
const REST: V3 = [.05, -.53, .04]
const stand = (o: Partial<Pose> = {}): Pose => ({ p: [.96, 0], t: 2, hs: REST, f: F, ...o })
const flip = (q: Pose): Pose => ({ ...q, h: q.hl ?? q.h, hl: q.h, hs: q.hsl ?? q.hs, hsl: q.hs, f: q.fl ?? q.f, fl: q.f, fp: q.fpl ?? q.fp, fpl: q.fp, tw: -(q.tw ?? 0) })
/** Répète un enchaînement en miroir pour alterner les côtés. */
const both = (k: Key[]): Key[] => [...k, ...k.map(([q, a, b]) => [flip(q), a, b] as Key)]

const PLANK_F: V3 = [.1, .16, -.85]
const pushTop: Pose = { p: [.42, -.04], t: 72, hd: -12, h: [.24, .06, .45], f: PLANK_F, fp: 80 }
const pushBot: Pose = { p: [.2, 0], t: 87, hd: -12, h: [.24, .06, .45], f: PLANK_F, fp: 80 }
const quad = (o: Partial<Pose> = {}): Pose => ({ p: [.5, 0], t: 87, h: [.18, .07, .47], f: [.1, .08, -.43], fp: 160, ...o })
const supine = (o: Partial<Pose> = {}): Pose => ({ p: [.12, 0], t: -90, h: [.3, .06, -.05], f: [.12, .08, .42], ...o })
const DOWN: V3 = [0, -1, .6], UP: V3 = [.12, 1, .2]

const wheel = (cy: number, cz: number, ry: number, rz: number, base: (a: V3, b: V3, i: number) => Pose): Key[] =>
  Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2
    const at = (q: number): V3 => [.1, cy + Math.cos(q) * ry, cz + Math.sin(q) * rz]
    return [base(at(a), at(a + Math.PI), i), .1] as Key
  })
const gait: Key[] = Array.from({ length: 12 }, (_, i) => {
  const ph = i / 12
  const foot = (q: number): { f: V3; fp: number } => {
    const u = ((q % 1) + 1) % 1
    if (u < .55) { const k = u / .55; return { f: [.09, .08 + Math.max(0, k - .75) * .24, .28 - k * .58], fp: k < .1 ? -12 : Math.max(0, k - .7) * 110 } }
    const k = (u - .55) / .45; return { f: [.09, .14 + Math.sin(k * Math.PI) * .1, -.3 + k * .58], fp: 33 - k * 45 }
  }
  const A = foot(ph), B = foot(ph + .5), s = Math.cos(ph * Math.PI * 2)
  return [{ p: [.9, 0], t: 5, f: A.f, fl: B.f, fp: A.fp, fpl: B.fp, hs: [.05, -.45, .08 - s * .24], hsl: [.05, -.45, .08 + s * .24], tw: s * 5 }, .1] as Key
})

const curlTop: V3 = [.03, -.07, .2], gob: V3 = [-.13, -.14, .22]
export const ANIMS: Record<string, Anim> = {
  squat_chaise: { props: ['chair'], kp: [.35, 0, 1], keys: [[stand({ h: [.17, 1.36, .5], hs: undefined }), 1.6, .2], [{ p: [.57, -.33], t: 30, h: [.17, 1.0, .42], f: [.14, .08, 0] }, 2, .2]] },
  squat: { kp: [.35, 0, 1], keys: [[{ p: [.96, 0], t: 2, h: [.17, 1.36, .5], f: [.15, .08, 0] }, 1.6, .2], [{ p: [.48, -.24], t: 36, hd: -20, h: [.17, 1, .52], f: [.15, .08, 0] }, 2, .2]] },
  goblet: { hand: 'one', ep: [.25, -1, .1], kp: [.4, 0, 1], keys: [[stand({ hs: gob, f: [.16, .08, 0] }), 1.6, .2], [{ p: [.48, -.22], t: 28, hd: -14, hs: gob, f: [.16, .08, 0] }, 2, .2]] },
  squat_barre: { hand: 'barback', ep: [.3, -1, -.2], kp: [.35, 0, 1], keys: [[stand({ hs: [.14, .02, -.07], f: [.16, .08, 0] }), 1.8, .4], [{ p: [.5, -.26], t: 38, hd: -22, hs: [.14, .02, -.07], f: [.16, .08, 0] }, 2.5, .3]] },
  presse: { props: ['press'], kp: [.25, 1, -.3], keys: [[{ p: [.36, 0], t: -42, h: [.3, .32, .1], f: [.13, .84, .62], fp: -50 }, 1.6, .2], [{ p: [.36, 0], t: -42, h: [.3, .32, .1], f: [.13, .62, .36], fp: -50 }, 2, .2]] },
  fente: { kp: [.05, -.4, 1], keys: both([[stand(), 1.2, .2], [{ p: [.52, -.3], t: 8, hs: REST, f: [.1, .08, .02], fl: [.1, .17, -.74], fpl: 65 }, 1.4, .2]]) },
  step_up: { props: ['box'], keys: both([[stand(), .8, .1], [{ p: [.92, .08], t: 14, hs: REST, f: [.1, .38, .4], fl: F }, .8], [{ p: [1.24, .38], t: 2, hs: REST, f: [.1, .38, .4], fl: [.1, .38, .4] }, 1, .3], [{ p: [.92, .1], t: 14, hs: REST, f: [.1, .38, .4], fl: F }, 1]]) },
  pont: { props: ['mat'], kp: UP, keys: [[supine(), 1.4, .2], [supine({ p: [.38, -.06], t: -119, hd: 29 }), 1.4, 1]] },
  rdl: { hand: 'db', keys: [[{ p: [.955, 0], t: 2, h: [.2, .88, .12], f: F }, 2, .3], [{ p: [.86, -.2], t: 70, hd: -25, h: [.2, .48, .16], f: F }, 2.4, .3]] },
  swing: { hand: 'kb', keys: [[{ p: [.82, -.22], t: 58, hd: -25, h: [.05, .6, -.04], f: [.17, .08, 0] }, .9, .05], [{ p: [.94, .02], t: -2, h: [.05, 1.36, .5], f: [.17, .08, 0] }, .85, .2]] },
  pompe_mur: { props: ['wall'], ep: [1, -.8, -.4], keys: [[{ p: [.92, .05], t: 7, h: [.24, 1.32, .64], f: [.1, .08, 0], fp: 4 }, 1.4, .2], [{ p: [.89, .19], t: 17, h: [.24, 1.32, .64], f: [.1, .1, 0], fp: 14 }, 1.7, .2]] },
  pompe_inclinee: { props: ['bench'], ep: [.9, .4, -1], keys: [[{ p: [.69, -.02], t: 52, hd: -12, h: [.24, .52, .42], f: [.1, .16, -.68], fp: 55 }, 1.4, .2], [{ p: [.5, .09], t: 67, hd: -12, h: [.24, .52, .42], f: [.1, .16, -.68], fp: 65 }, 1.7, .2]] },
  pompe_genoux: { props: ['mat'], ep: [.9, .4, -1], kp: [0, -1, 0], keys: [[{ p: [.33, .02], t: 58, hd: -12, h: [.24, .06, .45], f: [.1, .1, -.76], fp: 130 }, 1.4, .2], [{ p: [.17, .08], t: 83, hd: -12, h: [.24, .06, .45], f: [.1, .1, -.72], fp: 130 }, 1.7, .2]] },
  pompe: { props: ['mat'], ep: [.9, .4, -1], keys: [[pushTop, 1.4, .2], [pushBot, 1.7, .2]] },
  dc_halteres: { props: ['bench'], hand: 'db', ep: [1, -.6, .3], kp: UP, keys: [[{ p: [.56, 0], t: -90, h: [.2, 1.07, -.45], f: [.25, .08, .38] }, 1.6, .2], [{ p: [.56, 0], t: -90, h: [.36, .66, -.4], f: [.25, .08, .38] }, 2, .2]] },
  dc_barre: { props: ['bench'], hand: 'bar', ep: [1, -.6, .3], kp: UP, keys: [[{ p: [.56, 0], t: -90, h: [.3, 1.05, -.45], f: [.25, .08, .38] }, 1.6, .2], [{ p: [.56, 0], t: -90, h: [.34, .7, -.4], f: [.25, .08, .38] }, 2, .2]] },
  dev_epaules: { hand: 'db', ep: [.6, -1, .2], keys: [[stand({ hs: [.09, .06, .08] }), 1.8, .2], [stand({ hs: [-.02, .53, .01] }), 1.7, .3]] },
  elevation: { hand: 'db', ep: [0, 0, -1], keys: [[stand(), 2, .2], [stand({ hs: [.53, 0, .08] }), 1.6, .2]] },
  pike: { props: ['mat'], ep: [1, .3, -.2], keys: [[{ p: [.86, 0], t: 132, h: [.22, .06, .62], f: [.1, .14, -.36], fp: 40 }, 1.8, .2], [{ p: [.82, .02], t: 145, h: [.22, .06, .62], f: [.1, .15, -.34], fp: 45 }, 1.8, .2]] },
  rowing: { hand: 'db', ep: [.2, 1, -1], keys: [[{ p: [.86, -.16], t: 56, hd: -22, h: [.2, .6, .28], f: [.13, .08, 0] }, 1.9, .2], [{ p: [.86, -.16], t: 56, hd: -22, h: [.24, .88, .03], f: [.13, .08, 0] }, 1.6, .3]] },
  tirage_sol: { props: ['mat'], ep: [1, .4, -.4], keys: [[{ p: [.12, 0], t: 86, c: -10, h: [.2, .14, .98], f: [.1, .12, -.86], fp: 160 }, 1.8, .2], [{ p: [.12, 0], t: 86, c: -18, h: [.42, .24, .42], f: [.1, .15, -.86], fp: 165 }, 1.6, .4]] },
  band_pull: { hand: 'band', ep: [.6, -1, -.2], keys: [[stand({ hs: [0, -.02, .53] }), 1.7, .2], [stand({ hs: [.5, -.02, .13] }), 1.4, .2]] },
  tirage_assis: { props: ['lowseat'], hand: 'cable', ep: [.2, -.5, -1], kp: UP, keys: [[{ p: [.46, 0], t: 8, h: [.06, .78, .54], f: [.12, .3, .74], fp: -65 }, 1.9, .2], [{ p: [.46, 0], t: -4, h: [.1, .74, .17], f: [.12, .3, .74], fp: -65 }, 1.6, .3]] },
  tirage_haut: { props: ['seat'], hand: 'latbar', ep: [.6, -1, -.4], kp: [.1, 1, 1], keys: [[{ p: [.58, 0], t: -2, h: [.3, 1.55, .08], f: [.15, .08, .42] }, 1.9, .2], [{ p: [.58, 0], t: -10, h: [.33, 1.13, .1], f: [.15, .08, .42] }, 1.6, .3]] },
  traction: { props: ['pullbar'], ep: [.7, -1, -.1], keys: [[{ p: [1.2, 0], t: 0, h: [.27, 2.2, .04], f: [.08, .42, -.22], fp: 45 }, 2.2, .2], [{ p: [1.56, -.08], t: -8, hd: -10, h: [.27, 2.2, .04], f: [.08, .78, -.32], fp: 45 }, 1.4, .2]] },
  curl: { hand: 'db', ep: [0, -1, -.7], keys: [[stand(), 2, .2], [stand({ hs: curlTop }), 1.6, .2]] },
  triceps: { hand: 'one', ep: [.25, 1, .7], keys: [[stand({ hs: [-.15, .53, -.02] }), 1.7, .2], [stand({ hs: [-.15, .16, -.2] }), 1.9, .2]] },
  planche_genoux: { props: ['mat'], ep: [0, -1, -.4], kp: [0, -1, 0], keys: [[{ p: [.21, .06], t: 74, hd: -8, h: [.12, .06, .8], f: [.1, .1, -.72], fp: 130 }, 2], [{ p: [.225, .06], t: 75, hd: -8, h: [.12, .06, .8], f: [.1, .1, -.72], fp: 130 }, 2]] },
  planche: { props: ['mat'], ep: [0, -1, -.4], keys: [[{ p: [.27, -.01], t: 83, hd: -8, h: [.12, .06, .74], f: PLANK_F, fp: 80 }, 2], [{ p: [.285, -.01], t: 84, hd: -8, h: [.12, .06, .74], f: PLANK_F, fp: 80 }, 2]] },
  dead_bug: { props: ['mat'], kp: [0, 1, -.35], keys: both([[supine({ h: [.19, .66, -.47], f: [.1, .53, .42] }), 1.4, .2], [supine({ h: [.19, .66, -.47], hl: [.19, .22, -.98], f: [.1, .2, .84], fl: [.1, .53, .42] }), 1.4]]) },
  crunch: { props: ['mat'], kp: UP, ep: [1, .1, -.1], keys: [[supine({ c: 0, hs: [-.07, .14, .0], h: undefined }), 1.6, .2], [supine({ c: 38, hs: [-.07, .14, .0], h: undefined }), 1.4, .3]] },
  bird_dog: { props: ['mat'], kp: DOWN, keys: both([[quad(), 1.2, .2], [quad({ hl: [.18, .54, 1.0], f: [.1, .5, -.85], fp: 150 }), 1.4, .3]]) },
  mollets: { keys: [[stand(), 1.4, .2], [stand({ p: [1.01, .03], f: [.11, .155, 0], fp: 36 }), 1, .4]] },
  marche_place: { keys: both([[{ p: [.96, 0], t: 2, hs: [.05, -.36, .22], hsl: [.05, -.42, -.18], f: F, fl: [.1, .52, .16], fpl: 15 }, .45], [stand({ hs: [.05, -.42, .06] }), .45]]) },
  jack_pas: { keys: both([[stand(), .55, .05], [{ p: [.91, 0], t: 0, hs: [.2, .48, .04], f: [.42, .08, 0], fl: F }, .55, .05]]) },
  jack: { keys: [[stand({ p: [.9, 0] }), .25, .03], [{ p: [1.02, 0], t: 0, hs: [.42, .3, .02], f: [.24, .2, 0], fp: 30 }, .25], [{ p: [.86, 0], t: 0, hs: [.12, .51, .02], f: [.38, .08, 0] }, .25, .03], [{ p: [1.02, 0], t: 0, hs: [.42, .3, .02], f: [.24, .2, 0], fp: 30 }, .27]] },
  boxe: { ep: [.4, -1, 0], keys: both([[{ p: [.88, 0], t: 8, hs: [-.08, -.02, .22], f: [.15, .08, .16], fl: [.15, .1, -.18], fpl: 15 }, .35, .08], [{ p: [.88, .03], t: 10, tw: -24, hs: [-.12, .02, .53], hsl: [-.08, -.02, .22], f: [.15, .08, .16], fl: [.15, .1, -.18], fpl: 15 }, .28, .06]]).map(([q, a, b]) => [{ ...q, f: [.15, .08, .16] as V3, fl: [.15, .1, -.18] as V3, fp: 0, fpl: 15 }, a, b] as Key) },
  velo: { props: ['bike'], linear: true, ep: [.5, -1, 0], keys: wheel(.36, .1, .16, .16, (f, fl) => ({ p: [.98, -.2], t: 38, hd: -22, h: [.2, 1.08, .42], f, fl, fp: 12, fpl: 12 })) },
  tapis: { props: ['treadmill'], linear: true, keys: gait },
  climber: { props: ['mat'], kp: [.1, -.5, 1], keys: both([[{ ...pushTop }, .3], [{ ...pushTop, f: [.1, .2, -.22], fl: PLANK_F, fp: 70, fpl: 80 }, .35, .05]]) },
  corde: { hand: 'rope', keys: [[stand({ p: [.9, 0], hs: [.16, -.36, .16] }), .3], [stand({ p: [1.0, 0], hs: [.16, -.37, .16], f: [.09, .16, 0], fp: 28 }), .3]] },
  burpee: { keys: [[{ p: [.96, 0], t: 2, h: [.24, .85, .06], f: F }, .5, .1], [{ p: [.42, -.16], t: 66, h: [.22, .07, .3], f: F, fp: 15 }, .7], [{ ...pushTop, p: [.42, -.19], h: [.22, .07, .3], f: [.1, .16, -1] }, .6, .3], [{ p: [.42, -.16], t: 66, h: [.22, .07, .3], f: F, fp: 15 }, .6], [{ p: [1.12, 0], t: 0, h: [.2, 2.0, .03], f: [.11, .27, 0], fp: 45 }, .5, .05]] },
  ange: { props: ['wallb'], ep: [1, -.5, -.1], keys: [[{ p: [.95, 0], t: -1, hs: [.3, .16, .02], f: [.12, .08, .07] }, 2, .3], [{ p: [.95, 0], t: -1, hs: [.2, .5, .02], f: [.12, .08, .07] }, 2.2, .5]] },
  nuque: { keys: [[stand({ t: 4, c: 10, hd: 16 }), 1.8, .2], [stand({ t: 0, c: -5, hd: -4 }), 1.6, 1.4]] },
  cobra: { props: ['mat'], ep: [.5, .2, -1], keys: [[{ p: [.12, 0], t: 86, c: -4, h: [.24, .06, .42], f: [.1, .1, -.86], fp: 165 }, 2, .3], [{ p: [.13, 0], t: 68, c: -34, hd: -10, h: [.24, .06, .42], f: [.1, .1, -.86], fp: 165 }, 2.4, 1.4]] },
  ciel: { keys: [[stand({ hs: [.12, .3, .1] }), 1.8, .2], [stand({ p: [1.01, .03], t: -1, hs: [-.12, .55, .02], f: [.11, .155, 0], fp: 36 }), 2, 1.3]] },
  suspension: { props: ['pullbar'], ep: [.7, -1, -.1], keys: [[{ p: [1.2, 0], t: 0, h: [.27, 2.2, .04], f: [.08, .42, -.22], fp: 45 }, 2, 1], [{ p: [1.23, .02], t: 3, h: [.27, 2.2, .04], f: [.08, .44, -.2], fp: 45 }, 2, 1]] },
  chat_vache: { props: ['mat'], kp: DOWN, keys: [[quad({ t: 72, c: 38, hd: 28 }), 2.3, .2], [quad({ t: 102, c: -34, hd: -28 }), 2.3, .2]] },
  enfant: { props: ['mat'], kp: [0, -.1, 1], keys: [[quad(), 2.2, .3], [{ p: [.25, -.4], t: 96, h: [.18, .07, .58], f: [.1, .08, -.43], fp: 165 }, 2.5, 2]] },
  psoas: { props: ['mat'], kpl: [0, -1, .5], keys: [[{ p: [.52, -.14], t: 4, hs: [-.02, -.42, .16], f: [.1, .08, .36], fl: [.1, .1, -.62], fpl: 150 }, 2, .5], [{ p: [.44, .04], t: -3, hs: [-.02, -.42, .16], f: [.1, .08, .36], fl: [.1, .1, -.7], fpl: 150 }, 2.5, 2]] },
  flexion: { keys: [[stand(), 2.2, .3], [{ p: [.88, -.14], t: 112, hd: 25, h: [.15, .3, .2], f: F }, 2.6, 1.9]] },
}
export const duration = (a: Anim) => a.keys.reduce((s, [, m, h]) => s + m + (h ?? 0), 0)
