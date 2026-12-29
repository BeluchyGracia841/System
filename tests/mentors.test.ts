import { expect, test } from 'vitest'
import { addDays } from '../src/engine/dates'
import { demoState } from '../src/engine/demo'
import { gateLock } from '../src/engine/game'
import { after, brief, chapter, checkRoad, forgeLock, forgeTrial, heatOf, mentorOf, winForge } from '../src/engine/mentors'
import { settle } from '../src/engine/quests'
const T = '2026-12-29', fresh = () => { const s = demoState(T); s.days[T].status = 'open'; s.forge.last = undefined; return s }
const complete = (s: ReturnType<typeof fresh>, n: number) => { for (let i = 0; i < n; i++) { const d = addDays(s.start, i); s.days[d] = { date: d, status: 'complete', quests: [], workout: [], workoutName: '', meals: [], xp: 0, gate: i < 24 ? 'os' : undefined } } s.forge.wins = 24; while (s.evals.length < 13) s.evals.push({ ...s.evals[0], month: s.evals.length }) }
test('un maître par jour, en alternance, présenté une seule fois', () => {
  const s = fresh(); expect(mentorOf(s, T)).not.toBe(mentorOf(s, addDays(T, 1)))
  s.msgs = []; s.met = undefined; brief(s, T); brief(s, T); expect(s.msgs).toHaveLength(1); expect(s.msgs[0].who).toBe(mentorOf(s, T))
  const N = addDays(T, 1); s.days[N] = { ...s.days[T], date: N }; brief(s, N); expect(s.msgs).toHaveLength(1); expect(s.msgs[0].who).toBe(mentorOf(s, N))
})
test('après une quête : un mot dur et un rendez-vous, sans empiler les messages', () => {
  const s = fresh(), d = s.days[T]; s.msgs = []
  for (const id of ['water', 'walk']) { d.quests.find((q) => q.id === id)!.cur = 99; settle(s, d) }
  const l = s.msgs.filter((x) => x.tone === 'toast'); expect(l).toHaveLength(1); expect(l[0].lines[1]).toMatch(/^Prochain rendez-vous/)
})
test('la Forge monte d’un cran et respecte le repos et le médecin', () => {
  const s = fresh(), b = forgeTrial(s, T)!; expect(forgeLock(s, T)).toBe(null)
  winForge(s, T, b); expect(forgeLock(s, T)).toBe('done'); s.keys = 1; expect(gateLock(s, T)).toBe('done')
  s.forge.wins += 2; const n = forgeTrial(s, T)!; expect(n.ex).toBe(b.ex); expect(n.reps).toBe(b.reps + (b.time ? 3 : 1))
  delete s.days[T].forge; expect(forgeLock(s, T)).toBe('cool')
  s.profile!.health = ['coeur']; s.profile!.medicalOk = false; expect(forgeLock(s, T)).toBe('limited'); expect(chapter(s, 0).map(([n]) => n)).toEqual(['Journées validées', 'Bilans du mois'])
})
test('le sourire n’arrive qu’après un an, et seulement si tout est fait', () => {
  const s = fresh(); complete(s, 300); s.msgs = []
  checkRoad(s, addDays(s.start, 370)); expect(s.road).toBe(11); expect(s.msgs.some((x) => x.tone === 'finale')).toBe(false)
  s.forge.wins = 23; checkRoad(s, addDays(s.start, 371)); expect(s.road).toBe(11)
  s.forge.wins = 24; checkRoad(s, addDays(s.start, 371)); checkRoad(s, addDays(s.start, 372)); expect(s.msgs.filter((x) => x.tone === 'finale')).toHaveLength(1)
})
test('le feu intérieur suit la série', () => { expect([0, 3, 7, 14, 30].map((n) => heatOf(n).xp)).toEqual([0, 2, 4, 6, 10]) })
test('jamais de reproche à qui s’arrête parce qu’il a mal', () => { const s = fresh(); for (const ok of [true, false]) for (const w of ['sevrin', 'brakka'] as const) expect(after(s, 'day', w, T, ok, true)[0]).toMatch(/raison de t’arrêter/) })
