import { hash } from './dates'
import { dayDone, questDone } from './quests'
import type { Day, State } from './types'

const L = {
  morning: ['Lève-toi. Bois un verre d’eau. La journée a commencé sans toi.', 'Je ne te demande pas d’avoir envie. Je te demande d’exécuter.', 'Ton futur corps se construit aujourd’hui, pas lundi.', 'Aucune excuse n’a jamais construit un muscle.'],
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
export function speak(t: string) {
  if (!on || !('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(t)
  u.lang = 'fr-FR'; u.rate = 1.02; u.pitch = .75
  const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith('fr')); if (v) u.voice = v
  speechSynthesis.speak(u)
}
let ctx: AudioContext | undefined
export function beep(f = 660, d = .12) {
  try {
    ctx ??= new AudioContext(); void ctx.resume()
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.value = f; g.gain.setValueAtTime(.15, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + d)
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + d)
  } catch { /* son indisponible */ }
}
