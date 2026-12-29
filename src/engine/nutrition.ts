import { FOOD, FOODS, type Cat, type Food } from '../data/foods'
import { energy, isGentle } from './body'
import { hash, shiftTime } from './dates'
import type { Meal, MealItem, Profile } from './types'

export function usable(p: Profile): Food[] {
  return FOODS.filter((f) => p.foods.includes(f.id) && !f.tags.some((t) => p.avoid.includes(t)))
}
/** Aliments conseillés par défaut selon budget et interdits. */
export const suggested = (budget: number, avoid: string[]) =>
  FOODS.filter((f) => f.price <= budget && !f.tags.some((t) => avoid.includes(t))).map((f) => f.id)

const round = (g: number, s = 10) => Math.max(s, Math.round(g / s) * s)
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

function pick(pool: Food[], cats: Cat[], seed: string, breakfast = false) {
  let l = pool.filter((f) => cats.includes(f.cat) && (!breakfast || f.breakfast))
  if (!l.length && breakfast) l = pool.filter((f) => cats.includes(f.cat))
  return l.length ? l[hash(seed) % l.length] : undefined
}
const snap = (f: Food, g: number) => (f.unit ? Math.max(1, Math.round(g / f.unit[1])) * f.unit[1] : round(g))

interface Slot { id: string; slot: string; time: string; share: number; kind: 'matin' | 'plat' | 'collation' }
export function slots(p: Profile): Slot[] {
  const late = p.train >= '16:00'
  const lunch = p.wake >= '09:00' ? '13:30' : '12:30'
  // Dîner au moins 2 h 30 avant de dormir.
  const dinner = shiftTime(p.sleep, -165)
  const s: Slot[] = [
    { id: 'matin', slot: 'Petit-déjeuner', time: shiftTime(p.wake, 40), share: p.snack ? .25 : .3, kind: 'matin' },
    { id: 'midi', slot: 'Déjeuner', time: lunch, share: p.snack ? .35 : .4, kind: 'plat' },
  ]
  if (p.snack) s.push({ id: 'collation', slot: 'Collation', time: late && shiftTime(p.train, -75) > '14:00' ? shiftTime(p.train, -75) : '16:30', share: .1, kind: 'collation' })
  s.push({ id: 'soir', slot: 'Dîner', time: dinner, share: .3, kind: 'plat' })
  return s
}

export function buildMeal(p: Profile, kg: number, adj: number, date: string, s: Slot, variant = 0): Meal {
  const e = energy(p, kg, adj)
  const pool = usable(p)
  const seed = `${date}-${s.id}-${variant}`
  const kcal = e.kcal * s.share, prot = e.prot * s.share
  const items: MealItem[] = []
  const add = (f: Food | undefined, g: number) => { if (f) items.push({ food: f.id, grams: snap(f, g) }) }
  const sum = (k: 'kcal' | 'prot') => items.reduce((a, i) => a + (FOOD[i.food][k] * i.grams) / 100, 0)

  if (s.kind === 'collation') {
    add(pick(pool, ['laitier'], seed) ?? pick(pool, ['gras'], seed, true), 150)
    const first = items[0]
    if (first && FOOD[first.food].cat === 'gras') first.grams = FOOD[first.food].kcal > 400 ? 20 : 60
    add(pick(pool, ['fruit'], seed + 'f'), 150)
  } else {
    const fatty = pick(pool, ['gras'], seed + 'g', s.kind === 'matin')
    if (s.kind === 'plat') {
      add(pick(pool, ['legume'], seed + 'l'), 180)
      add(fatty, fatty && fatty.kcal > 400 ? 10 : 50)
    } else {
      add(pick(pool, ['fruit'], seed + 'f', true), 120)
    }
    const pr = s.kind === 'matin' ? pick(pool, ['proteine', 'laitier'], seed + 'p', true) : pick(pool, ['proteine'], seed + 'p')
    if (pr) add(pr, clamp(((prot - sum('prot')) * 0.9 / pr.prot) * 100, pr.cat === 'laitier' ? 150 : 80, pr.cat === 'laitier' ? 250 : 230))
    const carb = pick(pool, ['feculent'], seed + 'c', s.kind === 'matin')
    if (carb) add(carb, clamp(((kcal - sum('kcal')) / carb.kcal) * 100, carb.kcal > 300 ? 30 : 60, carb.kcal > 200 ? 110 : 380))
    // Ce qui manque encore est complété par une source de gras mesurée.
    const left = kcal - sum('kcal')
    if (left > 90 && fatty && !items.some((i) => i.food === fatty.id)) add(fatty, clamp((left / fatty.kcal) * 100, 10, fatty.kcal > 400 ? 30 : 100))
  }
  const order: Cat[] = ['proteine', 'laitier', 'feculent', 'legume', 'fruit', 'gras']
  items.sort((a, b) => order.indexOf(FOOD[a.food].cat) - order.indexOf(FOOD[b.food].cat))
  const main = items.filter((i) => FOOD[i.food].cat !== 'gras').map((i) => FOOD[i.food].name)
  const title = main.length ? main.map((n, i) => (i ? n.charAt(0).toLowerCase() + n.slice(1) : n)).join(', ').replace(/, ([^,]*)$/, ' et $1') : 'Ajoute des aliments à ta réserve'
  return { id: s.id, slot: s.slot, time: s.time, title, items, kcal: Math.round(sum('kcal') / 5) * 5, prot: Math.round(sum('prot')), done: false, variant }
}
export const buildMeals = (p: Profile, kg: number, adj: number, date: string) => slots(p).map((s) => buildMeal(p, kg, adj, date, s))

const HAND: Record<Cat, string> = { proteine: 'une paume', feculent: 'un poing', legume: 'deux mains ouvertes', fruit: 'un poing', gras: 'un pouce', laitier: 'un bol' }
export function portion(p: Profile, i: MealItem) {
  const f = FOOD[i.food]
  if (isGentle(p)) return HAND[f.cat]
  if (f.unit) { const n = Math.round(i.grams / f.unit[1]); return `${n} ${f.unit[0]}${n > 1 ? 's' : ''}` }
  return f.id === 'huileolive' ? '1 c. à soupe' : `${i.grams} g`
}
/** Manques dans la réserve du joueur. */
export function gaps(p: Profile) {
  const u = usable(p)
  const need: [Cat[], string, string][] = [
    [['proteine'], 'protéines', 'œufs, sardines, lentilles ou haricots'],
    [['legume'], 'légumes', 'chou, carottes, tomates ou feuilles vertes'],
    [['feculent'], 'féculents', 'riz, patate douce ou avoine'],
    [['fruit'], 'fruits', 'banane, orange ou pomme'],
  ]
  return need.filter(([c]) => !u.some((f) => c.includes(f.cat))).map(([, n, ex]) => ({ name: n, ex }))
}
export function shopping(p: Profile, kg: number, adj: number, dates: string[]) {
  const m = new Map<string, number>()
  for (const d of dates) for (const meal of buildMeals(p, kg, adj, d)) for (const i of meal.items) m.set(i.food, (m.get(i.food) ?? 0) + i.grams)
  return [...m].map(([food, grams]) => ({ food: FOOD[food], grams })).sort((a, b) => a.food.cat.localeCompare(b.food.cat))
}
