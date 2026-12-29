import type { Goal, Profile, Shape, State } from './types'

export const HEALTH = [
  ['coeur', 'Problème cardiaque ou tension élevée'],
  ['poitrine', 'Douleur à la poitrine, malaise ou essoufflement anormal à l’effort'],
  ['diabete', 'Diabète'],
  ['articulations', 'Douleur aux genoux, au dos ou aux articulations'],
  ['medicaments', 'Traitement médical régulier'],
  ['grossesse', 'Grossesse ou accouchement récent'],
  ['tca', 'Trouble alimentaire, actuel ou passé'],
] as const

export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2
export const isMinor = (p: Profile) => p.age < 18

/** Pas de calories, pas d'objectif de poids, pas de jugement sur photo. */
export const isGentle = (p: Profile) => isMinor(p) || p.health.includes('tca') || p.health.includes('grossesse') || bmi(p.weight, p.height) < 18.5
export const needsDoctor = (p: Profile) => p.health.length > 0 || bmi(p.weight, p.height) >= 35 || (p.age >= 50 && p.experience === 0)
export const isLimited = (p: Profile) => needsDoctor(p) && !p.medicalOk

/** Cœur ou douleur thoracique sans feu vert médical : mobilité et marche seulement. */
export const isBlocked = (p: Profile) => !p.medicalOk && (p.health.includes('coeur') || p.health.includes('poitrine'))

export function healthyRange(p: Profile) {
  const m = (p.height / 100) ** 2
  return { min: Math.ceil(18.5 * m), max: Math.floor(24.9 * m) }
}

export function energy(p: Profile, kg: number, adj = 0) {
  const bmr = 10 * kg + 6.25 * p.height - 5 * p.age + (p.sex === 'h' ? 5 : -161)
  const tdee = bmr * (p.days.length >= 4 ? 1.45 : 1.375)
  const b = bmi(kg, p.height)
  let kcal = tdee
  if (!isGentle(p) && !(p.health.length > 0 && !p.medicalOk)) {
    if (b >= 25) kcal = tdee - Math.min(tdee * 0.2, 550)
    else if (p.goal === 'seche' && b >= 21) kcal = tdee * 0.9
    else if (p.goal === 'muscle') kcal = tdee * 1.08
    kcal += adj
  }
  // Plancher : jamais sous le métabolisme de base, ni sous le minimum de sécurité.
  const floor = Math.max(bmr, p.sex === 'h' ? 1500 : 1300)
  kcal = Math.max(kcal, floor)
  const ideal = 24 * (p.height / 100) ** 2
  const ref = kg > ideal ? ideal + (kg - ideal) * 0.25 : kg
  const prot = ref * (isGentle(p) ? 1.2 : 1.7)
  const water = Math.min(3, Math.max(1.5, Math.round(kg * 0.032 * 4) / 4))
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal: Math.round(kcal / 10) * 10, prot: Math.round(prot), water, floor: Math.round(floor) }
}

export type Aim = 'perte' | 'maintien' | 'prise'
export function aim(p: Profile, kg: number): Aim {
  if (isGentle(p)) return 'maintien'
  const b = bmi(kg, p.height)
  if (b >= 25 || (p.goal === 'seche' && b >= 21)) return 'perte'
  return p.goal === 'muscle' ? 'prise' : 'maintien'
}

/** Fourchette réaliste mois par mois : [prudent, idéal]. Jamais sous le poids de forme. */
export function projection(p: Profile, kg0: number, months = 12) {
  const { max, min } = healthyRange(p)
  const target = p.goal === 'seche' ? (max + min) / 2 : max
  const a = aim(p, kg0)
  const out = [{ slow: kg0, fast: kg0 }]
  let s = kg0, f = kg0
  for (let i = 0; i < months; i++) {
    if (a === 'perte') { s = Math.max(target, s * 0.988); f = Math.max(target, f * 0.973) }
    if (a === 'prise') { s = Math.min(max, s * 1.002); f = Math.min(max, f * 1.008) }
    out.push({ slow: +s.toFixed(1), fast: +f.toFixed(1) })
  }
  return out
}

export const GOALS: Record<Goal, { name: string; text: string; shape: Record<'h' | 'f', Shape> }> = {
  seche: { name: 'Lame', text: 'Silhouette fine et sèche. Priorité : perdre la graisse, garder le muscle.', shape: { h: { shoulder: .25, waist: .158, hip: .175 }, f: { shoulder: .222, waist: .145, hip: .19 } } },
  athletique: { name: 'Chasseur', text: 'Corps athlétique, épaules dessinées, taille nette. Équilibre force et cardio.', shape: { h: { shoulder: .265, waist: .165, hip: .182 }, f: { shoulder: .23, waist: .15, hip: .196 } } },
  muscle: { name: 'Titan', text: 'Carrure large et puissante. Priorité : force et volume musculaire.', shape: { h: { shoulder: .285, waist: .178, hip: .19 }, f: { shoulder: .24, waist: .158, hip: .205 } } },
}
export const targetShape = (p: Profile) => p.goalShape ?? GOALS[p.goal].shape[p.sex]
/** Silhouette estimée depuis l'IMC, tant qu'aucune photo n'a été analysée. */
export function guessShape(p: Profile, kg: number): Shape {
  const x = bmi(kg, p.height) - 22
  const b = GOALS.athletique.shape[p.sex]
  return { shoulder: b.shoulder - .012 + x * .0025, waist: b.waist + .008 + x * .0068, hip: b.hip + .004 + x * .0048 }
}
export const currentWeight = (s: State) => s.weights.at(-1)?.kg ?? s.profile!.weight
