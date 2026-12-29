import type { ImageClassifier, PoseLandmarker } from '@mediapipe/tasks-vision'
import { EQUIPMENT } from '../data/exercises'
import type { Shape } from '../engine/types'

const M = 'https://storage.googleapis.com/mediapipe-models'
const POSE = `${M}/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`
const CLS = `${M}/image_classifier/efficientnet_lite0/float32/1/efficientnet_lite0.tflite`
let pose: Promise<PoseLandmarker> | undefined, cls: Promise<ImageClassifier> | undefined

const lib = async () => { const v = await import('@mediapipe/tasks-vision'); return { v, f: await v.FilesetResolver.forVisionTasks('/mediapipe') } }
const getPose = () => (pose ??= lib().then(({ v, f }) => v.PoseLandmarker.createFromOptions(f, { baseOptions: { modelAssetPath: POSE }, runningMode: 'IMAGE', outputSegmentationMasks: true, numPoses: 2 })).catch((e) => { pose = undefined; throw e }))
const getCls = () => (cls ??= lib().then(({ v, f }) => v.ImageClassifier.createFromOptions(f, { baseOptions: { modelAssetPath: CLS }, maxResults: 8, scoreThreshold: .06 })).catch((e) => { cls = undefined; throw e }))

/** Télécharge les modèles à l'avance pour que l'analyse marche ensuite hors-ligne. */
export const warm = () => Promise.all([getPose(), getCls()]).then(() => true, () => false)
const load = async (d: string) => { const i = new Image(); i.src = d; await i.decode(); return i }

export class VisionError extends Error {}

export async function analyseBody(data: string): Promise<Shape> {
  const img = await load(data)
  let lm: PoseLandmarker
  try { lm = await getPose() } catch { throw new VisionError('Le module d’analyse n’est pas encore téléchargé. Connecte-toi une fois à Internet, puis réessaie.') }
  const r = lm.detect(img)
  try {
    if (!r.landmarks.length) throw new VisionError('Aucun corps détecté. Place-toi de face, en entier, avec une bonne lumière.')
    if (r.landmarks.length > 1) throw new VisionError('Plusieurs personnes détectées. Une seule personne sur la photo.')
    const p = r.landmarks[0], mask = r.segmentationMasks![0], w = mask.width, h = mask.height, a = mask.getAsFloat32Array()
    if ((p[27].visibility ?? 0) < .5 || (p[28].visibility ?? 0) < .5) throw new VisionError('Tes pieds ne sont pas visibles. Recule pour être cadré de la tête aux pieds.')
    let top = h, bot = 0
    for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) if (a[y * w + x] > .5) n++; if (n > w * .01) { top = Math.min(top, y); bot = y } }
    const H = bot - top
    if (H < h * .35) throw new VisionError('Tu es trop loin. Rapproche-toi en gardant la tête et les pieds visibles.')
    const sy = (p[11].y + p[12].y) / 2, hy = (p[23].y + p[24].y) / 2, cx = (p[11].x + p[12].x + p[23].x + p[24].x) / 4
    // Largeur continue de la silhouette autour de l'axe du corps.
    const width = (ny: number) => {
      const y = Math.min(h - 1, Math.max(0, Math.round(ny * h))), c = Math.round(cx * w); let l = c, g = c
      while (l > 0 && a[y * w + l - 1] > .5) l--
      while (g < w - 1 && a[y * w + g + 1] > .5) g++
      return g - l
    }
    const band = (from: number, to: number) => Array.from({ length: 7 }, (_, i) => width(sy + (hy - sy) * (from + ((to - from) * i) / 6)))
    const waist = Math.min(...band(.5, .85)) / H, hip = Math.max(...band(.92, 1.12)) / H, shoulder = Math.max(...band(.02, .2)) / H
    const bone = (Math.abs(p[11].x - p[12].x) * w) / H
    if (bone < .13) throw new VisionError('Tu es de profil ou tourné. Mets-toi bien de face.')
    if (waist > .45 || waist < .08 || waist > shoulder * 1.35) throw new VisionError('Tes bras touchent ton torse. Écarte-les un peu du corps et recommence.')
    return { shoulder: +shoulder.toFixed(4), waist: +waist.toFixed(4), hip: +hip.toFixed(4) }
  } finally { r.close() }
}

/** Angle entre l'oreille et l'épaule, vu de profil. 0 = tête bien au-dessus des épaules. */
export async function analyseProfile(data: string): Promise<number> {
  const img = await load(data)
  let lm: PoseLandmarker
  try { lm = await getPose() } catch { throw new VisionError('Le module d’analyse n’est pas encore téléchargé. Connecte-toi une fois à Internet, puis réessaie.') }
  const r = lm.detect(img)
  try {
    if (!r.landmarks.length) throw new VisionError('Aucun corps détecté. Place-toi de profil, en entier, avec une bonne lumière.')
    if (r.landmarks.length > 1) throw new VisionError('Plusieurs personnes détectées. Une seule personne sur la photo.')
    return neckAngle(r.landmarks[0], img.naturalWidth, img.naturalHeight)
  } finally { r.close() }
}
type Pt = { x: number; y: number; visibility?: number }
export function neckAngle(p: Pt[], w: number, h: number) {
  const side = (p[7].visibility ?? 0) + (p[11].visibility ?? 0) >= (p[8].visibility ?? 0) + (p[12].visibility ?? 0) ? 0 : 1, ear = p[7 + side], sh = p[11 + side], hip = p[23 + side]
  const torso = (hip.y - sh.y) * h, wide = Math.abs(p[11].x - p[12].x) * w
  if (torso <= 0 || wide > torso * .45) throw new VisionError('Tu es de face. Tourne-toi bien de profil, regard droit devant.')
  const up = (sh.y - ear.y) * h; if (up <= 0) throw new VisionError('Ta tête n’est pas visible. Recule un peu et recommence.')
  return Math.round((Math.atan2(Math.abs(ear.x - sh.x) * w, up) * 180) / Math.PI)
}

export async function detectEquipment(data: string): Promise<string[]> {
  const img = await load(data)
  let c: ImageClassifier
  try { c = await getCls() } catch { throw new VisionError('Module de reconnaissance non téléchargé. Coche ton matériel à la main.') }
  const names = c.classify(img).classifications[0]?.categories.map((x) => x.categoryName.toLowerCase()) ?? []
  return EQUIPMENT.filter((e) => e.labels?.some((l) => names.some((n) => n.includes(l)))).map((e) => e.id)
}
