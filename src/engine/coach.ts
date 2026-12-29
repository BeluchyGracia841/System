import { getLang, t as say } from '../i18n'
import { hash } from './dates'
import { dayDone, questDone } from './quests'
import type { Day, State } from './types'

const L = {
  morning: ['Lève-toi. Bois un verre d’eau. La journée a commencé sans toi.', 'Je ne te demande pas d’avoir envie. Je te demande d’exécuter.', 'Ton futur corps se construit aujourd’hui, pas lundi.', 'Aucune excuse n’a jamais construit un muscle.', 'Les faibles attendent la motivation. Toi, tu as des quêtes.', 'Hier, tu étais plus faible. Prouve-le encore aujourd’hui.', 'Le Système t’observe. Commence.'],
  mid: ['Il reste des quêtes. Pose ce téléphone dès que tu as lu ceci.', 'Tu as commencé. Maintenant, tu finis.', 'La moitié du travail ne donne pas la moitié du résultat.'],
  late: ['La journée se ferme à minuit. Termine ce qui est à ta portée.', 'Il est tard. Fais tes quêtes, puis dors à l’heure.'],
  done: ['Quêtes terminées. Mange, dors, recommence.', 'Bien. C’est le minimum que tu t’étais promis.'],
  excused: ['Repos accordé. Soigne-toi sérieusement, c’est un ordre.'],
}
export function coachLine(s: State, d: Day, hour: number) {
  const k = d.status === 'excused' ? 'excused' : dayDone(d) ? 'done' : hour >= 20 ? 'late' : d.quests.some(questDone) ? 'mid' : 'morning'
  return L[k][hash(d.date + k) % L[k].length]
}
export const SET_LINES = ['Encore.', 'Tiens la forme.', 'Souffle. Continue.', 'Ne ralentis pas.', 'Contrôle la descente.']
export const REST_LINES = ['Respire. Tu repars au signal.', 'Bois une gorgée. Reste debout.', 'Récupère, ne t’assieds pas.']

let on = true
export const setVoice = (v: boolean) => { on = v; if (!v && 'speechSynthesis' in window) speechSynthesis.cancel() }
/** Lit plusieurs phrases à la suite. `force` : demande explicite, même si la voix est coupée. */
export const speakAll = (l: string[], force = false, pitch = .75) => speak(l.map((x) => say(x)).join(' '), force, pitch)
export function speak(t: string, force = false, pitch = .75) {
  if ((!on && !force) || !('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(say(t))
  const code = { fr: 'fr', en: 'en', es: 'es', ht: 'fr' }[getLang()] // aucune voix créole dans les navigateurs
  u.lang = code; u.rate = 1.02; u.pitch = pitch
  const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith(code)); if (v) u.voice = v
  speechSynthesis.speak(u)
}
let sound = true
export const setSound = (v: boolean) => { sound = v }
let ctx: AudioContext | undefined
export function beep(f = 660, d = .12, type: OscillatorType = 'sine', delay = 0, vol = .15) {
  if (!sound) return
  try {
    ctx ??= new AudioContext(); void ctx.resume()
    const o = ctx.createOscillator(), g = ctx.createGain()
    const n = ctx.currentTime + delay
    o.type = type; o.frequency.setValueAtTime(f, n); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + d)
    if (type === 'sawtooth') o.frequency.exponentialRampToValueAtTime(f / 4, n + d)
    o.connect(g).connect(ctx.destination); o.start(n); o.stop(n + d)
  } catch { /* son indisponible */ }
}
export const sfx = {
  open: () => { beep(880, .12, 'triangle'); beep(1320, .3, 'triangle', .09) },
  level: () => [523, 659, 784, 1047, 1568].forEach((f, i) => beep(f, .5, 'triangle', i * .09, .13)),
  bad: () => { beep(196, .4, 'triangle'); beep(147, .7, 'triangle', .2) },
  hit: () => { beep(260, .16, 'sawtooth', 0, .1); beep(90, .25, 'square', .02, .06); navigator.vibrate?.(35) },
  arise: () => { [55, 82, 110].forEach((f, i) => beep(f, 1.8, 'sawtooth', i * .15, .07)); [440, 554, 659].forEach((f, i) => beep(f, 1.2, 'triangle', .9 + i * .12, .08)); navigator.vibrate?.([60, 40, 160]) },
}
