import { EX } from '../data/exercises'
import { isGentle } from './body'
import { diff, weekday } from './dates'
import type { Block, Day, Pillar, Profile, Quest, State } from './types'

/** Un mois dure 31 jours dans l'app, puis attend le bilan. */
export const MONTH = 31
export const YEAR = MONTH * 12
export const PILLARS: Pillar[] = ['hauteur', 'perte', 'muscle']
export const TINT: Record<Pillar, string> = { hauteur: '#12b3a6', perte: '#ff7a33', muscle: '#a07bff' }
/** Mineur, grossesse ou trouble alimentaire : on parle de souffle, jamais de poids. */
export const nameOf = (x: Pillar, p: Profile) => (x === 'hauteur' ? 'Hauteur' : x === 'muscle' ? 'Musculation' : isGentle(p) ? 'Souffle' : 'Perte de poids')
export const pillarOf = (b: Block): Pillar => { const k = EX[b.ex].pattern; return k === 'posture' || k === 'mobilite' ? 'hauteur' : k === 'cardio' ? 'perte' : 'muscle' }
/** Priorité du jour : elle tourne, et le repos travaille toujours la posture. */
export function focusOf(s: Pick<State, 'start' | 'profile'>, date: string): Pillar {
  return s.profile!.days.includes(weekday(date)) ? PILLARS[((diff(s.start, date) % 3) + 3) % 3] : 'hauteur'
}
const PARTS: Record<Pillar, Quest['id'][]> = { hauteur: ['training', 'posture', 'sleep'], perte: ['walk', 'meals'], muscle: ['training', 'water'] }
export const partsOf = (d: Day, x: Pillar) => d.quests.filter((q) => PARTS[x].includes(q.id))
export const shareOf = (d: Day, x: Pillar) => { const l = partsOf(d, x); return l.length ? l.reduce((a, q) => a + Math.min(1, q.cur / q.target), 0) / l.length : 0 }
export const monthStart = (s: State) => s.evals.at(-1)?.date ?? s.start
export const monthDay = (s: State, date: string) => Math.min(MONTH, diff(monthStart(s), date) + 1)
