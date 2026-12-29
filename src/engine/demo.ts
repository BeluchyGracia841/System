import { FOODS } from '../data/foods'
import { guessShape } from './body'
import { addDays } from './dates'
import { applyEval } from './evaluation'
import { createDay, rollover, settle } from './quests'
import { checkFeats, weekly } from './feats'
import { blankState } from './state'
import type { Profile, State } from './types'

const NOTES: Record<number, [number, string]> = { 0: [2, 'J’ai le souffle court après deux étages. Ça doit changer.'], 24: [2, 'Deux jours ratés. Je m’en veux un peu.'], 44: [5, 'J’ai monté les quatre étages sans m’arrêter !'], 70: [4, 'Mes jambes tiennent mieux. Je dors bien.'] }
/** Joueur fictif avec 92 jours d'historique : le bilan du mois 3 tombe demain. */
export function demoState(today: string): State {
  const s = blankState(true)
  const p: Profile = {
    name: 'Kaïs', sex: 'h', age: 24, height: 172, weight: 92, waist: 101, health: [], medicalOk: true, guardianOk: true,
    goal: 'athletique', why: 'Monter les escaliers sans m’arrêter', place: 'maison',
    equipment: ['chaise', 'halteres', 'elastique', 'sac', 'marche'], customEquipment: [], equipmentPhotos: [],
    days: [1, 2, 4, 6], minutes: 45, wake: '06:30', sleep: '22:30', train: '18:00', experience: 0,
    foods: FOODS.filter((f) => f.price <= 2).map((f) => f.id), avoid: [], budget: 2, snack: true,
  }
  s.profile = p; s.start = addDays(today, -92)
  const shape = guessShape(p, p.weight)
  s.weights = [{ date: s.start, kg: 92 }]
  s.evals = [{ date: s.start, month: 0, weight: 92, waist: 101, height: 172, neck: 27, shape, pushups: 6, squats: 18, plank: 20 }]
  for (let i = 0; i < 92; i++) {
    const d = addDays(s.start, i)
    s.days[d] ??= createDay(s, d)
    const day = s.days[d]
    if (![9, 23, 24, 51].includes(i)) { for (const q of day.quests) q.cur = q.target; settle(s, day) }
    if (i % 7 === 6) s.weights.push({ date: d, kg: +(92 - i * .078 + Math.sin(i) * .35).toFixed(1) })
    if (i === 31) applyEval(s, { date: d, month: 1, height: 172.4, neck: 24, weight: 89.6, waist: 98, shape: { shoulder: shape.shoulder - .001, waist: shape.waist - .007, hip: shape.hip - .004 }, pushups: 10, squats: 26, plank: 35 })
    if (i === 62) applyEval(s, { date: d, month: 2, height: 173, neck: 20, weight: 87.2, waist: 95.5, shape: { shoulder: shape.shoulder, waist: shape.waist - .014, hip: shape.hip - .008 }, pushups: 15, squats: 33, plank: 55 })
    const note = NOTES[i]; if (note) { day.mood = note[0]; day.note = note[1] }
    rollover(s, addDays(d, 1))
  }
  s.breaths = 3; s.letters = [{ date: s.start, due: addDays(today, 1), text: 'Si tu lis ceci, c’est que tu n’as pas lâché. Merci d’avoir tenu.' }]
  checkFeats(s); weekly(s, today); s.msgs = []; s.vids = []; s.keys = 2; s.points = 6; s.job = undefined; s.shadows = ['cendres', 'rouille', 'os']
  Object.values(s.days).filter((d) => d.status === 'complete').forEach((d, i) => { if (i % 14 === 5) d.gate = 'os'; if (i % 14 === 9) d.forge = 'pompe' })
  s.forge = { wins: 6, last: addDays(today, -6), best: {} }; s.road = 2
  return s
}
