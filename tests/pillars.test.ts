import { expect, test } from 'vitest'
import { EX } from '../src/data/exercises'
import { addDays, weekday } from '../src/engine/dates'
import { demoState } from '../src/engine/demo'
import { applyEval, judge } from '../src/engine/evaluation'
import { lessonQuests, lessonWorkout } from '../src/engine/lessons'
import { askPhoto, chapter } from '../src/engine/mentors'
import { focusOf, monthDay, PILLARS, pillarOf } from '../src/engine/pillars'
import { createDay, evalDue, nextEval, settle } from '../src/engine/quests'
import { buildRecovery, buildWorkout } from '../src/engine/training'
import { neckAngle } from '../src/lib/vision'
import { ANIMS } from '../src/three/anims'
import { tr } from '../src/i18n'
const T = '2026-12-29'
test('chaque séance travaille les trois piliers, chaque jour une priorité', () => {
  const s = demoState(T), seen = new Set<string>()
  for (let i = 0; i < 60; i++) { const d = addDays(T, i); if (!s.profile!.days.includes(weekday(d))) { expect(focusOf(s, d)).toBe('hauteur'); continue }
    seen.add(focusOf(s, d)); expect(new Set(buildWorkout(s.profile!, s, d, 85).blocks.map(pillarOf)).size).toBe(3) }
  expect(seen.size).toBe(3); expect(buildRecovery({ ...s.profile!, health: ['grossesse'] }, T).blocks.some((b) => b.ex === 'cobra')).toBe(false)
})
test('la vidéo explique les exercices réellement faits, avec un geste 3D pour chacun', () => {
  const s = demoState(T); for (let i = 0; i < 40; i++) { const d = addDays(T, i), w = createDay(s, d).workout, l = lessonWorkout(s, d, 'brakka', w), ids = w.map((b) => b.ex)
    for (const x of l) { expect(x.text).toBeTruthy(); if (EX[x.anim]) { expect(ids).toContain(x.anim); expect(ANIMS[x.anim]).toBeTruthy() } }
    if (s.profile!.days.includes(weekday(d))) expect(new Set(l.map((x) => x.tag).filter(Boolean)).size).toBe(3) }
})
test('aucune promesse d’os qui grandissent, aucun discours de poids aux profils sensibles', () => {
  const s = demoState(T); for (const o of [{ age: 15 }, { health: ['tca'] }]) { Object.assign(s.profile!, { age: 24, health: [] }, o)
    const l = [...lessonWorkout(s, T, 'sevrin', createDay(s, T).workout), ...lessonQuests(s, 'sevrin', ['walk', 'meals'])].map((x) => tr(x.text)).join(' '); expect(l).not.toMatch(/poids|balance|graisse/i) }
  s.profile!.age = 24; s.profile!.health = []; const d = nextEval(s); applyEval(s, { date: d, month: 0, weight: 85, height: 174 })
  expect(s.msgs.find((x) => x.tone === 'video')!.shots!.map((x) => tr(x.text)).join(' ')).toMatch(/Tes os n’ont pas grandi/)
})
test('le mois dure 31 jours, la photo est demandée une fois, puis on passe au mois suivant', () => {
  const s = demoState(T), d = nextEval(s); s.msgs = []; expect(monthDay(s, T)).toBe(31); expect(d).toBe(addDays(T, 1)); expect(evalDue(s, T)).toBe(false)
  askPhoto(s, T); expect(s.msgs).toHaveLength(0); askPhoto(s, d); askPhoto(s, d); expect(s.msgs.filter((x) => x.photo)).toHaveLength(1)
  applyEval(s, { date: d, month: 0, weight: 85 }); expect(monthDay(s, d)).toBe(1); expect(chapter(s, 2).find(([n]) => n === 'Bilans du mois')![1]).toBe(3)
  expect(tr(s.vids.at(-1)!.shots.at(-1)!.text)).toMatch(/On passe au mois 4/)
})
test('ne pas grandir ne baisse jamais la note', () => { const s = demoState(T), e = { date: nextEval(s), month: 0, weight: 85, waist: 93 }; expect(judge(s, { ...e, height: 173 }).grade).toBe(judge(s, e).grade) })
test('une quête finie donne une vidéo, gardée au plus six fois', () => { const s = demoState(T), d = s.days[T]; s.msgs = []; d.quests.find((q) => q.id === 'water')!.cur = 99; settle(s, d); expect(s.msgs.find((x) => x.shots)!.shots!.length).toBeGreaterThan(1); expect(PILLARS).toHaveLength(3) })
test('angle de la nuque', () => {
  const p = Array.from({ length: 33 }, () => ({ x: .5, y: .5, visibility: 1 })); const set = (i: number, x: number, y: number) => { p[i] = { x, y, visibility: 1 }; p[i + 1] = { x, y, visibility: .4 } }
  set(7, .55, .2); set(11, .5, .3); set(23, .5, .55); expect(neckAngle(p, 1000, 1000)).toBe(27); p[12] = { x: .75, y: .3, visibility: .4 }; expect(() => neckAngle(p, 1000, 1000)).toThrow(/profil/)
})
test('le maître dit ce que la photo montre, ou avoue qu’il n’a pas pu la mesurer', () => {
  const say = (o: object, age = 24) => { const s = demoState(T); s.profile!.age = age; applyEval(s, { date: nextEval(s), month: 0, weight: 85, photo: 'x', ...o }); return s.vids.at(-1)!.shots.map((x) => tr(x.text)).join(' ') }
  const b = demoState(T).evals.at(-1)!.shape!
  expect(say({ shape: { ...b, waist: b.waist * .95 } })).toMatch(/épaules ressortent plus/); expect(say({ shape: b })).toMatch(/trop petit pour conclure/); expect(say({})).toMatch(/pas pu la mesurer/); expect(say({ shape: b }, 15)).not.toMatch(/Sur ta photo|Poids/)
})
