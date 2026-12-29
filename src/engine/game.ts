import { m } from '../i18n'
import { isBlocked, isLimited } from './body'
import { hash } from './dates'
import { heatOf } from './mentors'
import { choose, weekOf } from './training'
import type { Block, Sex, State, StatKey } from './types'

export interface Boss { id: string; name: string; from: number; rank: string; stat: StatKey; crest: number; sex: Sex; line: string; color: string }
const B = (id: string, name: string, rank: string, from: number, stat: StatKey, crest: number, sex: Sex, color: string, line: string): Boss => ({ id, name, rank, from, stat, crest, sex, color, line })
/** Gardiens des portes. Vaincus par l'effort, ils rejoignent l'armée. */
export const BOSSES: Boss[] = [
  B('cendres', 'Rôdeur des Cendres', 'E', 1, 'endurance', 0, 'h', '#ff6a4b', 'Il se nourrit de ceux qui remettent à demain.'),
  B('rouille', 'Portier de Rouille', 'E', 4, 'force', 2, 'h', '#ff8c3a', 'Personne n’a poussé sa porte depuis cent ans.'),
  B('os', 'Brise-Os', 'D', 8, 'force', 3, 'h', '#ff4b5c', 'Il compte les répétitions que tu ne fais pas.'),
  B('pale', 'Veilleuse Pâle', 'D', 13, 'volonte', 1, 'f', '#ff5fa2', 'Elle reste éveillée pour voler ton sommeil.'),
  B('moine', 'Moine Sans Visage', 'C', 18, 'agilite', 2, 'h', '#ffb13a', 'Son souffle ne s’accélère jamais.'),
  B('fauve', 'Fauve Écarlate', 'C', 24, 'endurance', 0, 'h', '#ff3b3b', 'Il court depuis toujours. Rattrape-le.'),
  B('givre', 'Dame des Givres', 'B', 30, 'vitalite', 1, 'f', '#6fe0ff', 'Son palais gèle ceux qui s’arrêtent.'),
  B('airain', 'Bourreau d’Airain', 'B', 36, 'force', 3, 'h', '#ff7a2e', 'Sa hache pèse le poids de tes excuses.'),
  B('braises', 'Duc des Braises', 'A', 42, 'vitalite', 0, 'h', '#ff5a1f', 'Il brûle tout, sauf la discipline.'),
  B('muette', 'Faucheuse Muette', 'A', 48, 'agilite', 2, 'f', '#c04bff', 'On ne l’entend qu’à la dernière série.'),
  B('roi', 'Roi Sans Trône', 'S', 55, 'volonte', 1, 'h', '#ffd23a', 'Il a tout conquis, sauf lui-même.'),
  B('autre', 'L’Autre Toi', 'S', 60, 'volonte', 3, 'h', '#ffffff', 'Celui qui n’a jamais commencé.'),
]
export const BOSS = Object.fromEntries(BOSSES.map((b) => [b.id, b])) as Record<string, Boss>

export const SKILLS = [
  { id: 'pas', level: 3, name: 'Pas Léger', text: '+10 % d’XP d’endurance.' },
  { id: 'feu', level: 7, name: 'Feu Intérieur', text: '+10 % d’XP de vitalité.' },
  { id: 'acier', level: 12, name: 'Peau d’Acier', text: 'Les pénalités d’XP sont divisées par deux.' },
  { id: 'fer', level: 18, name: 'Instinct du Fer', text: '+15 % d’XP de force.' },
  { id: 'cles', level: 25, name: 'Maître des Clés', text: 'Une clé tous les 2 jours validés au lieu de 3.' },
  { id: 'absolue', level: 35, name: 'Volonté Absolue', text: '+20 % d’XP de volonté.' },
  { id: 'domaine', level: 45, name: 'Domaine de l’Ombre', text: 'Le bonus de chaque ombre est doublé.' },
] as const
export const hasSkill = (s: State, id: (typeof SKILLS)[number]['id']) => s.level >= SKILLS.find((k) => k.id === id)!.level

export const JOBS: Record<string, { name: string; stat: StatKey; text: string; color: string }> = {
  lame: { name: 'Lame Nocturne', stat: 'agilite', text: 'Rapide et précis. +15 % d’XP d’agilité et d’endurance.', color: '#a78bfa' },
  colosse: { name: 'Colosse', stat: 'force', text: 'Force brute. +15 % d’XP de force.', color: '#ff8c3a' },
  oracle: { name: 'Oracle', stat: 'vitalite', text: 'Maître du corps. +15 % d’XP de vitalité et de volonté.', color: '#3ddc97' },
}
export const JOB_LEVEL = 10

export function mult(s: State, stat?: StatKey) {
  if (!stat) return 1
  let x = 1 + s.shadows.filter((b) => BOSS[b]?.stat === stat).length * (hasSkill(s, 'domaine') ? .04 : .02)
  x += heatOf(s.streak).xp / 100
  if (stat === 'endurance' && hasSkill(s, 'pas')) x += .1
  if (stat === 'vitalite' && hasSkill(s, 'feu')) x += .1
  if (stat === 'force' && hasSkill(s, 'fer')) x += .15
  if (stat === 'volonte' && hasSkill(s, 'absolue')) x += .2
  if ((s.job === 'lame' && (stat === 'agilite' || stat === 'endurance')) || (s.job === 'colosse' && stat === 'force') || (s.job === 'oracle' && (stat === 'vitalite' || stat === 'volonte'))) x += .15
  return x
}
export const power = (s: State) => Math.round((Object.values(s.stats).reduce((a, b) => a + b, 0) + s.shadows.length * 25) * (1 + s.level / 20))
export const keyGoal = (s: State) => (hasSkill(s, 'cles') ? 2 : 3)

export function nextBoss(s: State, today: string): { boss: Boss; rematch: boolean } {
  const open = BOSSES.filter((b) => b.from <= s.level), fresh = open.find((b) => !s.shadows.includes(b.id))
  return fresh ? { boss: fresh, rematch: false } : { boss: open[hash(today + 'g') % open.length], rematch: true }
}
export type GateLock = 'limited' | 'rest' | 'done' | 'key' | null
export function gateLock(s: State, today: string): GateLock {
  const d = s.days[today]
  if (isLimited(s.profile!) || isBlocked(s.profile!)) return 'limited'
  if (!d || d.status === 'excused' || d.status === 'failed') return 'rest'
  if (d.gate || d.forge) return 'done'
  return s.keys > 0 ? null : 'key'
}
/** Combat court, avec les mêmes limites de niveau et d'impact que les séances. */
export function gateBlocks(s: State, today: string, kg: number): Block[] {
  const p = s.profile!, w = weekOf(s, today), used: string[] = [], out: Block[] = [], seed = today + 'gate'
  for (const pat of ['squat', 'pousse_h', 'tronc', 'cardio'] as const) {
    const e = choose(p, kg, w, s.intensity, pat, seed, used); if (!e) continue
    used.push(e.id); const time = !!e.time
    out.push({ ex: e.id, sets: 2, reps: time ? 25 : 8 + Math.min(4, Math.floor(w / 6)), time, rest: 35, phase: 'main' })
  }
  return [{ ex: 'marche_place', sets: 1, reps: 45, time: true, rest: 10, phase: 'warm' }, ...out]
}
export function makeUrgent(s: State, date: string, kg: number) {
  const p = s.profile!, h = hash(date + 'urgent')
  if (isLimited(p) || (!s.demo && h % 5 > 1)) return undefined
  const pat = (['squat', 'pousse_h', 'mollets', 'tronc'] as const)[h % 4], e = choose(p, kg, weekOf(s, date), Math.min(0, s.intensity), pat, date, [])
  if (!e) return undefined
  const from = s.demo ? 0 : 10 + (h % 8)
  return { from, to: s.demo ? 24 : from + 3, done: false, block: { ex: e.id, sets: 2, reps: e.time ? 25 : 12, time: !!e.time, rest: 30, phase: 'main' as const } }
}
export const gateName = (b: Boss) => m('Porte de rang {0}', b.rank)
