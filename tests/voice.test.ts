import { expect, test } from 'vitest'
import { addDays, weekday } from '../src/engine/dates'
import { demoState } from '../src/engine/demo'
import { createDay } from '../src/engine/quests'
import { ahead, lifts } from '../src/engine/strength'
import { sayCreole } from '../src/i18n/creole'
import { pickMan } from '../src/lib/voice'
const v = (name: string, lang: string, localService = true) => ({ name, lang, localService }) as SpeechSynthesisVoice
test('une voix de femme n’est jamais choisie à la place d’une voix d’homme', () => {
  const pc = [v('Microsoft Hortense - French (France)', 'fr-FR'), v('Microsoft Julie - French (France)', 'fr-FR'), v('Microsoft Paul - French (France)', 'fr-FR'), v('Microsoft Zira', 'en-US'), v('Microsoft David', 'en-US')]
  expect(pickMan(pc, 'fr')!.name).toMatch(/Paul/); expect(pickMan(pc, 'en')!.name).toMatch(/David/); expect(pickMan(pc, 'es')).toBeUndefined()
  expect(pickMan([v('Google UK English Female', 'en-GB'), v('Google français', 'fr-FR'), v('Samantha', 'en-US'), v('Amélie', 'fr-CA')], 'fr')).toBeUndefined()
  expect(pickMan([v('Google UK English Female', 'en-GB'), v('Samantha', 'en-US')], 'en')).toBeUndefined()
  expect(pickMan([v('Microsoft Henri Online (Natural)', 'fr-FR', false)], 'fr')).toBeUndefined()
})
test('les sept jours annoncés sont ceux que le joueur recevra', () => {
  const T = '2026-12-29', s = demoState(T), l = ahead(s, T); expect(l).toHaveLength(7); expect(l[0].date).toBe(addDays(T, 1))
  for (const d of l) { expect(d.train).toBe(s.profile!.days.includes(weekday(d.date))); expect(createDay(s, d.date).workoutName).toBe(d.name) }
})
test('la force affichée vient des séances validées', () => {
  const s = demoState('2026-12-29'), l = lifts(s); expect(l.length).toBeGreaterThan(2)
  expect(l.some((x) => x.best[1] * x.best[2] > x.first[1] * x.first[2])).toBe(true)
  for (const d of Object.values(s.days)) if (d.quests.length && delete d.lifts) d.quests.find((q) => q.id === 'training')!.cur = 0
  expect(lifts(s)).toEqual([])
})
test('le créole est réécrit comme il se prononce', () => {
  expect(sayCreole('Leve kanpe. Jou, kounye a, chak bagay')).toBe('lévé kampé. jou, kounyé a, chake bagaille')
  expect(sayCreole('misyon, manje, tranteyen, moun, fèt, m ap veye w')).toBe("missyon, manjé, trantéyin, moune, fète, m'ape véyé ou")
})
