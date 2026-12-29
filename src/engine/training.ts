import { EXERCISES, EX, available, type Exercise, type Pattern } from '../data/exercises'
import { bmi, isLimited, isMinor } from './body'
import { diff, hash, weekday } from './dates'
import { focusOf } from './pillars'
import { m } from '../i18n'
import type { Block, Profile, State } from './types'

const SPLITS: { name: string; slots: Pattern[] }[] = [
  { name: 'Porte A · Fondations', slots: ['squat', 'pousse_h', 'tire_h', 'hanche', 'tronc', 'mollets'] },
  { name: 'Porte B · Puissance', slots: ['fente', 'pousse_v', 'tire_v', 'hanche', 'bras', 'tronc'] },
  { name: 'Porte C · Résistance', slots: ['squat', 'pousse_h', 'tire_h', 'fente', 'tronc', 'bras'] },
]
const FALLBACK: Partial<Record<Pattern, Pattern[]>> = { tire_v: ['tire_h'], pousse_v: ['pousse_h'], fente: ['squat', 'hanche'], bras: ['pousse_h', 'tronc'], squat: ['fente'] }

export function caps(p: Profile, weight: number, week: number, intensity: number) {
  if (isLimited(p)) return { level: 0, impact: 0 }
  const joints = p.health.includes('articulations')
  const heavy = bmi(weight, p.height) >= 30
  const level = Math.min(2, Math.max(0, p.experience + Math.floor(week / 10) + (intensity >= 3 ? 1 : intensity <= -2 ? -1 : 0)))
  // Surpoids marqué ou douleurs articulaires : aucun saut.
  const impact = joints || heavy ? 0 : Math.min(level + 1, week < 4 ? 1 : 2)
  return { level: isMinor(p) ? Math.min(level, 1) : level, impact }
}

export function choose(p: Profile, weight: number, week: number, intensity: number, pattern: Pattern, seed: string, used: string[]): Exercise | undefined {
  const c = caps(p, weight, week, intensity)
  for (const pat of [pattern, ...(FALLBACK[pattern] ?? [])]) {
    const ok = EXERCISES.filter((e) => e.pattern === pat && e.level <= c.level && e.impact <= c.impact && available(e, p.equipment) && !used.includes(e.id))
    if (!ok.length) continue
    // Préférence au niveau le plus élevé autorisé et au matériel possédé.
    const score = (e: Exercise) => e.level * 2 + (e.needs.length ? 1.5 : 0) + (hash(seed + e.id) % 100) / 70
    return ok.sort((a, b) => score(b) - score(a))[0]
  }
}

export const weekOf = (s: Pick<State, 'start'>, date: string) => Math.max(0, Math.floor(diff(s.start, date) / 7))
export const blockSeconds = (b: Block) => b.sets * ((b.time ? b.reps : b.reps * EX[b.ex].tempo) + b.rest)
export const workoutMinutes = (w: Block[]) => Math.round(w.reduce((a, b) => a + blockSeconds(b), 0) / 60)

export function buildWorkout(p: Profile, s: State, date: string, weight: number): { name: string; blocks: Block[] } {
  const week = weekOf(s, date)
  const cycle = Math.floor(week / 4)
  const seed = `${cycle}`
  const limited = isLimited(p)
  const deload = week % 4 === 3
  const cool: Block[] = [
    { ex: 'psoas', sets: 1, reps: 40, time: true, rest: 5, phase: 'cool' },
    { ex: 'enfant', sets: 1, reps: 40, time: true, rest: 0, phase: 'cool' },
  ]
  const warm: Block[] = [
    { ex: 'marche_place', sets: 1, reps: 60, time: true, rest: 10, phase: 'warm' },
    { ex: 'chat_vache', sets: 1, reps: 40, time: true, rest: 10, phase: 'warm' },
  ]
  const focus = focusOf(s, date), posture = postureSet(p, date, focus === 'hauteur' ? 3 : 2, caps(p, weight, week, s.intensity).level, limited ? 25 : 35)
  const order = p.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
  const nth = Math.max(0, order.indexOf(weekday(date))) + week * order.length
  const split = SPLITS[nth % SPLITS.length]
  const sets = limited ? 2 : Math.max(2, Math.min(4, 2 + (week >= 3 ? 1 : 0) + (week >= 20 && s.intensity > 0 ? 1 : 0)) - (deload ? 1 : 0))
  const reps = (p.goal === 'muscle' ? 9 : p.goal === 'seche' ? 12 : 10) + (week % 4) + Math.max(-2, Math.min(3, s.intensity)) - (limited ? 2 : 0)
  const hold = Math.min(60, 20 + week * 2 + s.intensity * 3)
  const rest = p.goal === 'muscle' ? 75 : 50
  const main: Block[] = []
  const used: string[] = []
  const budget = p.minutes * 60 - [...warm, ...posture, ...cool].reduce((a, b) => a + blockSeconds(b), 0)
  const cardioShare = (p.goal === 'muscle' ? .12 : p.goal === 'seche' ? .3 : .2) + (focus === 'perte' ? .08 : focus === 'muscle' ? -.05 : 0)
  for (const pat of split.slots) {
    const e = choose(p, weight, week, s.intensity, pat, seed + split.name, used)
    if (!e) continue
    const b: Block = { ex: e.id, sets, reps: e.time ? Math.max(15, hold) : Math.max(6, reps), time: !!e.time, rest: rest + (limited ? 15 : 0), phase: 'main' }
    const total = main.reduce((a, x) => a + blockSeconds(x), 0) + blockSeconds(b)
    if (total > budget * (1 - cardioShare) && main.length >= 2) break
    main.push(b); used.push(e.id)
  }
  const left = budget - main.reduce((a, x) => a + blockSeconds(x), 0)
  const rounds = Math.max(2, Math.min(10, Math.floor(left / 60)))
  const c1 = choose(p, weight, week, s.intensity, 'cardio', seed + date, used)
  const cardio: Block[] = c1 ? [{ ex: c1.id, sets: rounds, reps: limited || week < 4 ? 30 : 40, time: true, rest: limited || week < 4 ? 30 : 20, phase: 'cardio' }] : []
  return { name: deload ? m('Semaine légère · {0}', split.name) : split.name, blocks: [...warm, ...posture, ...main, ...cardio, ...cool] }
}
/** Gestes de posture du jour. Ils redressent, ils n'allongent pas les os. */
export function postureSet(p: Profile, date: string, n: number, level: number, reps: number): Block[] {
  const l = EXERCISES.filter((e) => e.pattern === 'posture' && e.level <= level && available(e, p.equipment) && !(e.id === 'cobra' && p.health.includes('grossesse')))
  return l.sort((a, b) => hash(date + a.id) - hash(date + b.id)).slice(0, n).map((e) => ({ ex: e.id, sets: 1, reps, time: true, rest: 5, phase: 'posture' as const }))
}
export function buildRecovery(p: Profile, date: string): { name: string; blocks: Block[] } {
  return { name: 'Récupération active', blocks: [{ ex: 'chat_vache', sets: 2, reps: 40, time: true, rest: 8, phase: 'warm' }, ...postureSet(p, date, 3, 0, 40).map((b) => ({ ...b, sets: 2, rest: 8 })), ...['psoas', 'enfant'].map((ex) => ({ ex, sets: 2, reps: 40, time: true, rest: 8, phase: 'cool' as const }))] }
}
