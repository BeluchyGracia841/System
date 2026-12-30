import { expect, test } from 'vitest'
import { DICT } from '../src/i18n/dict'
import { m, setLang, tr } from '../src/i18n'
// @ts-expect-error script sans types
import { strings } from '../scripts/strings.mjs'

const holes = (s: string) => [...new Set(s.match(/\{\d\}/g) ?? [])].sort().join()
test('chaque texte français a ses trois traductions', () => {
  const skip = /^(SU|MO|TU|WE|TH|FR|SA|DAILY|Enter|Éveil|"Sofia Sans( Extra Condensed)?", sans-serif|AbortError|NFD|Kaïs|Sévrin|Brakka|jiyè|oktòb|mèkredi)$|^(BEGIN|END|ACTION|TRIGGER|VERSION|PRODID|TPL )|^\((prefers|pointer|display)|^"Chakra|^400 |^(sac a dos|water|pop|wine|horizontal|parallel|mountain bike|barre |tapis )/
  const miss = [...(strings('src') as Map<string, string>).keys()].filter((s) => /[À-ÿœŒ’ ]|^[A-Z]/.test(s) && !skip.test(s) && !DICT[s])
  expect(miss).toEqual([])
})
test('les traductions gardent les mêmes variables', () => {
  const bad = Object.entries(DICT).filter(([k, v]) => v.length !== 3 || v.some((x) => !x || holes(x) !== holes(k))).map(([k]) => k)
  expect(bad).toEqual([])
})
test('messages avec variables et listes', () => {
  const x = m('Il te manque : {0}. Par exemple : {1}.', 'légumes', 'banane, orange ou pomme')
  setLang('en'); expect(tr(x)).toBe('You\'re missing: vegetables. For example: banana, orange or apple.')
  expect(tr(m('{0}', ['Riz', 'Tomates', 'Œufs']))).toBe('Rice, tomatoes and eggs')
  setLang('ht'); expect(tr('Quêtes')).toBe('Misyon')
  setLang('fr'); expect(tr(m('{0}', ['Riz', 'Œufs']))).toBe('Riz et œufs')
})
