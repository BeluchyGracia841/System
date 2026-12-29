import { describe, expect, it } from 'vitest'
import { EXERCISES, EX, GYM_SET, available, parseEquipment } from '../src/data/exercises'
import { FOOD, FOODS } from '../src/data/foods'
import { energy, healthyRange, isLimited, projection } from '../src/engine/body'
import { addDays } from '../src/engine/dates'
import { demoState } from '../src/engine/demo'
import { applyEval, judge } from '../src/engine/evaluation'
import { buildMeals, portion, slots } from '../src/engine/nutrition'
import { createDay, evalDue, excuse, need, rollover, settle } from '../src/engine/quests'
import { blankState } from '../src/engine/state'
import { buildWorkout, workoutMinutes } from '../src/engine/training'
import type { Profile, State } from '../src/engine/types'

const D = '2027-01-04'
const prof = (o: Partial<Profile> = {}): Profile => ({
  name: 'T', sex: 'h', age: 25, height: 170, weight: 100, health: [], medicalOk: true, guardianOk: true, goal: 'athletique', why: '', place: 'maison',
  equipment: ['chaise'], customEquipment: [], equipmentPhotos: [], days: [1, 3, 5], minutes: 30, wake: '06:30', sleep: '22:30', train: '18:00', experience: 0,
  foods: FOODS.map((f) => f.id), avoid: [], budget: 3, snack: true, ...o,
})
const st = (p = prof()): State => { const s = blankState(); s.profile = p; s.start = D; s.weights = [{ date: D, kg: p.weight }]; s.evals = [{ date: D, month: 0, weight: p.weight }]; return s }

describe('sécurité', () => {
  it('ne descend jamais sous le métabolisme de base ni le plancher', () => {
    for (const sex of ['h', 'f'] as const) for (const weight of [45, 60, 85, 140]) for (const height of [145, 150, 170, 195]) for (const adj of [-200, 0]) {
      const p = prof({ sex, weight, height }), e = energy(p, weight, adj)
      expect(e.kcal).toBeGreaterThanOrEqual(Math.max(e.bmr, sex === 'h' ? 1500 : 1300) - 5)
    }
  })
  it('aucun déficit pour un mineur, une grossesse ou un trouble alimentaire', () => {
    for (const o of [{ age: 15 }, { health: ['tca'] }, { health: ['grossesse'] }]) { const e = energy(prof(o), 100, -200); expect(e.kcal).toBeGreaterThanOrEqual(e.tdee - 10) }
    expect(portion(prof({ age: 15 }), { food: 'riz', grams: 200 })).toBe('un poing')
  })
  it('ne projette jamais sous le poids de santé', () => {
    for (const goal of ['seche', 'athletique', 'muscle'] as const) for (const weight of [50, 85, 120]) {
      const p = prof({ goal, weight, height: 150 }); for (const m of projection(p, weight)) expect(m.fast).toBeGreaterThanOrEqual(Math.min(weight, healthyRange(p).min))
    }
  })
  it('sans saut en surpoids marqué, intensité limitée sans avis médical', () => {
    for (let w = 0; w < 52; w++) for (const b of buildWorkout(prof({ equipment: GYM_SET }), { ...st(), intensity: 4 }, addDays(D, w * 7), 110).blocks) expect(EX[b.ex].impact).toBe(0)
    const p = prof({ weight: 110, medicalOk: false }); expect(isLimited(p)).toBe(true)
    for (const b of buildWorkout(p, st(p), addDays(D, 200), 110).blocks) expect(EX[b.ex].level).toBe(0)
  })
})
describe('entraînement', () => {
  it('utilise seulement le matériel possédé et respecte la durée', () => {
    for (const equipment of [[], ['chaise'], ['halteres', 'sac'], GYM_SET]) for (const minutes of [20, 30, 45, 60]) for (let i = 0; i < 60; i++) {
      const p = prof({ equipment, minutes, days: [0, 1, 2, 3, 4, 5, 6] }), w = buildWorkout(p, st(p), addDays(D, i * 5), 75).blocks
      for (const b of w) expect(available(EX[b.ex], equipment)).toBe(true)
      expect(w.filter((b) => b.phase === 'main').length).toBeGreaterThanOrEqual(2)
      expect(workoutMinutes(w)).toBeLessThanOrEqual(minutes + 8)
    }
  })
  it('lit le matériel écrit librement', () => expect(parseEquipment('une chaise, 2 haltères de 5 kg, barre de traction et un pneu')).toEqual({ known: ['chaise', 'halteres', 'traction'], unknown: ['un pneu'] }))
})
describe('nutrition', () => {
  it('respecte interdits et réserve, et atteint environ la cible', () => {
    for (let i = 0; i < 60; i++) {
      const p = prof({ avoid: ['porc', 'lactose', 'poisson'] }), m = buildMeals(p, 100, 0, addDays(D, i))
      for (const x of m) for (const it of x.items) for (const t of FOOD[it.food].tags) expect(p.avoid).not.toContain(t)
      const k = m.reduce((a, x) => a + x.kcal, 0), t = energy(p, 100).kcal
      expect(k / t).toBeGreaterThan(.78); expect(k / t).toBeLessThan(1.15)
    }
  })
  it('horaires dans l’ordre', () => { for (const [wake, train, sleep] of [['06:30', '18:00', '22:30'], ['08:00', '07:00', '23:30'], ['05:00', '19:30', '21:30']]) { const t = slots(prof({ wake, train, sleep })).map((x) => x.time); expect([...t].sort()).toEqual(t) } })
  it('réserve vide : pas de plantage', () => expect(buildMeals(prof({ foods: [] }), 90, 0, D)).toHaveLength(4))
})
describe('quêtes', () => {
  it('valide, paye une seule fois, puis pénalise un jour manqué', () => {
    const s = st(); rollover(s, D); const d = s.days[D]
    for (const q of d.quests) q.cur = q.target
    settle(s, d); const total = s.gold; settle(s, d)
    expect(s.gold).toBe(total); expect(d.status).toBe('complete'); expect(s.streak).toBe(1)
    rollover(s, addDays(D, 1)); expect(s.streak).toBe(1)
    rollover(s, addDays(D, 2)); expect(s.streak).toBe(0); expect(s.days[addDays(D, 2)].quests[0].id).toBe('penalty'); expect(s.xp).toBeGreaterThanOrEqual(0)
  })
  it('un jour malade ne coûte rien', () => { const s = st(); rollover(s, D); s.streak = 5; excuse(s, D, 'malade'); rollover(s, addDays(D, 1)); expect(s.streak).toBe(5) })
  it('le jour d’inscription ne peut pas être perdu', () => { const s = st(); rollover(s, D); rollover(s, addDays(D, 1)); expect(s.days[D].status).toBe('excused'); expect(s.days[addDays(D, 1)].quests[0].id).not.toBe('penalty') })
  it('rang S atteignable en un an assidu', () => {
    const s = st(); for (let i = 0; i < 365; i++) { const d = addDays(D, i); s.days[d] ??= createDay(s, d); if (i % 12) { for (const q of s.days[d].quests) q.cur = q.target; settle(s, s.days[d]) } rollover(s, addDays(d, 1)) }
    expect(s.level).toBeGreaterThanOrEqual(50); expect(s.level).toBeLessThan(80); expect(need(1)).toBe(140)
    expect(JSON.stringify(s).length).toBeLessThan(2_000_000)
  })
})
describe('bilan', () => {
  it('récompense un vrai progrès, pas une perte trop rapide', () => {
    const s = demoState('2027-04-10'); expect(s.level).toBeGreaterThan(10)
    const last = s.evals.at(-1)!, next = { date: addDays(last.date, 31), month: 3 }
    expect(judge(s, { ...next, weight: 85, waist: 93, pushups: 18, squats: 40, plank: 70 }).grade).toMatch(/S|A/)
    const fast = judge(s, { ...next, weight: 78, waist: 85 }); expect(fast.tooFast).toBe(true)
    const k = s.kcalAdj; applyEval(s, { ...next, weight: 78 }); expect(s.kcalAdj).toBeGreaterThan(k)
  })
  it('la démo a son bilan le lendemain', () => { const s = demoState('2027-04-10'); expect(evalDue(s, '2027-04-10')).toBe(false); expect(evalDue(s, '2027-04-11')).toBe(true) })
})
it('chaque exercice a une fiche complète', () => { for (const e of EXERCISES) { expect(e.cues).toHaveLength(3); expect(e.tempo).toBeGreaterThan(0) } })
