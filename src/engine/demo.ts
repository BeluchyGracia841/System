import { FOODS } from '../data/foods'
import { guessShape } from './body'
import { addDays } from './dates'
import { applyEval } from './evaluation'
import { createDay, rollover, settle } from './quests'
import { blankState } from './state'
import type { Profile, State } from './types'

/** Joueur fictif avec 89 jours d'historique : le bilan du mois 3 tombe demain. */
export function demoState(today: string): State {
  const s = blankState(true)
  const p: Profile = {
    name: 'Kaïs', sex: 'h', age: 24, height: 172, weight: 92, waist: 101, health: [], medicalOk: true, guardianOk: true,
    goal: 'athletique', why: 'Monter les escaliers sans m’arrêter', place: 'maison',
    equipment: ['chaise', 'halteres', 'elastique', 'sac', 'marche'], customEquipment: [], equipmentPhotos: [],
    days: [1, 2, 4, 6], minutes: 45, wake: '06:30', sleep: '22:30', train: '18:00', experience: 0,
    foods: FOODS.filter((f) => f.price <= 2).map((f) => f.id), avoid: [], budget: 2, snack: true,
  }
  s.profile = p; s.start = addDays(today, -89)
  const shape = guessShape(p, p.weight)
  s.weights = [{ date: s.start, kg: 92 }]
  s.evals = [{ date: s.start, month: 0, weight: 92, waist: 101, shape, pushups: 6, squats: 18, plank: 20 }]
  for (let i = 0; i < 89; i++) {
    const d = addDays(s.start, i)
    s.days[d] ??= createDay(s, d)
    const day = s.days[d]
    if (![9, 23, 24, 51].includes(i)) { for (const q of day.quests) q.cur = q.target; settle(s, day) }
    if (i % 7 === 6) s.weights.push({ date: d, kg: +(92 - i * .078 + Math.sin(i) * .35).toFixed(1) })
    if (i === 30) applyEval(s, { date: d, month: 1, weight: 89.6, waist: 98, shape: { shoulder: shape.shoulder - .001, waist: shape.waist - .007, hip: shape.hip - .004 }, pushups: 10, squats: 26, plank: 35 })
    if (i === 60) applyEval(s, { date: d, month: 2, weight: 87.2, waist: 95.5, shape: { shoulder: shape.shoulder, waist: shape.waist - .014, hip: shape.hip - .008 }, pushups: 15, squats: 33, plank: 55 })
    rollover(s, addDays(d, 1))
  }
  s.msgs = []; s.keys = 2; s.points = 6; s.job = undefined; s.shadows = ['cendres', 'rouille', 'os']
  return s
}
