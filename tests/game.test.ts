import { expect, test } from 'vitest'
import { EX } from '../src/data/exercises'
import { demoState } from '../src/engine/demo'
import { BOSSES, gateBlocks, gateLock, makeUrgent, mult, nextBoss } from '../src/engine/game'
import { clearGate } from '../src/engine/quests'

const fresh = () => { const s = demoState('2026-12-29'), t = Object.keys(s.days).sort().at(-1)!; return { s, t } }
test('une porte coûte une clé, donne une ombre à lever et se ferme pour la journée', () => {
  const { s, t } = fresh(); s.days[t].status = 'open'; s.keys = 1
  expect(gateLock(s, t)).toBe(null)
  const b = nextBoss(s, t).boss; expect(s.shadows).not.toContain(b.id)
  expect(clearGate(s, t)?.id).toBe(b.id); expect(s.keys).toBe(0); expect(gateLock(s, t)).toBe('done')
})
test('sans clé, malade ou sans accord médical, la porte reste fermée', () => {
  const { s, t } = fresh(); s.days[t].status = 'open'
  s.keys = 0; expect(gateLock(s, t)).toBe('key')
  s.keys = 1; s.days[t].status = 'excused'; expect(gateLock(s, t)).toBe('rest')
  s.profile!.health = ['coeur']; s.profile!.medicalOk = false; expect(gateLock(s, t)).toBe('limited'); expect(makeUrgent(s, t, 80)).toBeUndefined()
})
test('les combats respectent les limites : aucun saut si le corps est lourd', () => {
  const { s, t } = fresh(); s.profile!.height = 160
  for (let l = 1; l < 60; l += 9) { s.level = l; for (const b of gateBlocks(s, t, 95)) expect(EX[b.ex].impact).toBeLessThan(2) }
})
test('quand tous les gardiens sont vaincus, on a une revanche', () => {
  const { s, t } = fresh(); s.level = 70; s.shadows = BOSSES.map((b) => b.id); expect(nextBoss(s, t).rematch).toBe(true)
  s.days[t].status = 'open'; s.keys = 1; expect(clearGate(s, t)).toBe(null)
  expect(mult(s, 'force')).toBeGreaterThan(1.2)
})
