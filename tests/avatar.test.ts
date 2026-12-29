import { expect, test } from 'vitest'
import { formOf, memories, moodOf, talk, totals } from '../src/engine/avatar'
import { addDays } from '../src/engine/dates'
import { demoState } from '../src/engine/demo'
import { checkFeats, mail, weekly } from '../src/engine/feats'
import { gainXp, rollover } from '../src/engine/quests'
import { blankState } from '../src/engine/state'

const T = '2026-12-29', fresh = () => demoState(T)
test('un jour raté : l’avatar rappelle le début, avec des faits vrais', () => {
  const s = fresh(), next = addDays(T, 1); s.streak = 9; s.days[T].status = 'open'; rollover(s, next)
  const a = s.msgs.find((x) => x.tone === 'avatar')!
  expect(a.lines.some((l) => l.startsWith('Le {0}, tu as ouvert cette app') && l.includes('93'))).toBe(true)
  expect(moodOf(s, next)).toBe('fatigue')
})
test('les souvenirs ne citent que ce qui existe', () => {
  const s = blankState(); s.profile = { ...fresh().profile!, why: '' }; s.start = T
  s.evals = [{ date: T, month: 0, weight: 70 }]; rollover(s, T)
  expect(memories(s, T)).toEqual(['On vient à peine de commencer. Le début est la partie la plus dure.'])
  for (const k of ['quit', 'hello', 'motive', 'erase', 'proud', 'late'] as const) expect(talk(k, s, T).every(Boolean)).toBe(true)
})
test('abandon : jamais de poids ni de mesures dans les paroles', () => {
  const s = fresh(); for (let i = 0; i < 40; i++) expect(talk('quit', s, T, i).join(' ')).not.toMatch(/kg|poids|taille/)
})
test('douleur morale ou maladie : aucune pression', () => {
  const s = fresh(); for (const k of ['low', 'rest'] as const) expect(talk(k, s, T).join(' ')).not.toMatch(/série|Termine|encore une/)
  expect(talk('low', s, T).join(' ')).toMatch(/urgences/)
})
test('changer de rang donne une nouvelle forme, une seule fois', () => {
  const s = fresh(); s.level = 29; s.xp = 0; s.msgs = []; gainXp(s, 1300)
  expect(formOf(s.level)).toBe(3); expect(s.msgs.filter((x) => x.tone === 'avatar')).toHaveLength(1)
})
test('hauts faits, rapport du lundi et lettres ne tombent qu’une fois', () => {
  const s = blankState(); Object.assign(s, { ...fresh(), feats: [], lastWeek: undefined, msgs: [] })
  const g = s.gold; checkFeats(s); expect(s.gold).toBeGreaterThan(g); const g2 = s.gold; checkFeats(s); expect(s.gold).toBe(g2)
  weekly(s, T); weekly(s, T); expect(s.msgs.filter((x) => x.title === 'Rapport de la semaine')).toHaveLength(1)
  mail(s, T); expect(s.letters[0].read).toBeFalsy(); mail(s, addDays(T, 1)); mail(s, addDays(T, 2)); expect(s.msgs.filter((x) => x.title === 'Une lettre de toi')).toHaveLength(1)
  expect(totals(s).days).toBe(88)
})
test('la lecture à voix haute traduit chaque phrase, valeurs comprises', async () => {
  const said: string[] = []
  Object.assign(globalThis, { window: globalThis, speechSynthesis: { cancel() {}, speak: (u: { text: string }) => said.push(u.text), getVoices: () => [] }, SpeechSynthesisUtterance: class { constructor(public text: string) {} } })
  const { speakAll } = await import('../src/engine/coach'), s = fresh()
  speakAll(talk('quit', s, T), true)
  expect(said[0]).toMatch(/92|88/); expect(said[0]).not.toMatch(/\{\d\}|\u0001/)
})
