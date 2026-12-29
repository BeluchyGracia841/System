import { EX } from '../data/exercises'
import { currentWeight } from './body'
import { addDays, weekday } from './dates'
import { focusOf } from './pillars'
import { buildRecovery, buildWorkout, workoutMinutes } from './training'
import type { Block, Lifted, Pillar, State } from './types'

export interface Lift { ex: string; first: Lifted; best: Lifted; n: number }
export const liftsOf = (w: Block[]): Lifted[] => w.filter((b) => b.phase === 'main').map((b) => [b.ex, b.sets, b.reps])
const load = (b: Lifted) => b[1] * b[2]
/** Première et meilleure séance validée, exercice par exercice. Rien n'est estimé. */
export function lifts(s: State): Lift[] {
  const o: Record<string, Lift> = {}
  for (const d of Object.values(s.days).sort((a, b) => a.date.localeCompare(b.date))) {
    const q = d.quests.find((x) => x.id === 'training'), now = q?.kind === 'training' && q.cur >= q.target ? liftsOf(d.workout) : []
    for (const b of d.lifts ?? now) { if (!EX[b[0]]) continue; const l = (o[b[0]] ??= { ex: b[0], first: b, best: b, n: 0 }); l.n++; if (load(b) > load(l.best)) l.best = b }
  }
  return Object.values(o).filter((l) => l.n > 1).sort((a, b) => b.n - a.n).slice(0, 6)
}
export interface Ahead { date: string; train: boolean; name: string; min: number; focus: Pillar }
/** Les sept prochains jours, calculés comme le seront les vraies séances. */
export function ahead(s: State, today: string): Ahead[] {
  const p = s.profile!, kg = currentWeight(s)
  return Array.from({ length: 7 }, (_, i) => { const date = addDays(today, i + 1), train = p.days.includes(weekday(date)), w = train ? buildWorkout(p, s, date, kg) : buildRecovery(p, date); return { date, train, name: w.name, min: workoutMinutes(w.blocks), focus: focusOf(s, date) } })
}
