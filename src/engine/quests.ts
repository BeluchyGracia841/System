import { bmi, currentWeight, energy, isBlocked, isGentle, isLimited, isMinor } from './body'
import { addDays, diff, weekday } from './dates'
import { buildMeals } from './nutrition'
import { buildRecovery, buildWorkout, weekOf } from './training'
import { liftsOf } from './strength'
import { BOSSES, hasSkill, keyGoal, makeUrgent, mult, nextBoss, type Boss } from './game'
import { FORMS, formOf, talk } from './avatar'
import { mentorOf, verdict } from './mentors'
import { lessonQuests } from './lessons'
import { MONTH } from './pillars'
import { m } from '../i18n'
import type { Day, Profile, MentorId, Quest, Shot, State, StatKey, SysMsg } from './types'

export const need = (level: number) => 100 + level * 40
export const RANKS = [
  { r: 'E', from: 1, name: 'Éveillé' }, { r: 'D', from: 8, name: 'Initié' }, { r: 'C', from: 18, name: 'Combattant' },
  { r: 'B', from: 30, name: 'Vétéran' }, { r: 'A', from: 42, name: 'Élite' }, { r: 'S', from: 55, name: 'Souverain' },
]
export const rankOf = (level: number) => RANKS.filter((r) => level >= r.from).at(-1)!
export const nextRank = (level: number) => RANKS.find((r) => r.from > level)

let mid = Date.now()
export const say = (s: State, tone: SysMsg['tone'], title: string, ...lines: string[]) => { s.msgs.push({ id: ++mid, tone, title, lines }) }

/** Met une vidéo du maître en file et la garde pour la revoir. */
export function film(s: State, who: MentorId, date: string, title: string, shots: Shot[]) {
  say(s, 'video', title); Object.assign(s.msgs.at(-1)!, { who, shots }); s.vids = [...s.vids, { date, title, shots }].slice(-6)
}
export function gainXp(s: State, n: number, stat?: StatKey) {
  const form = formOf(s.level)
  s.xp += Math.round(n * mult(s, stat))
  if (stat) s.stats[stat] += 1
  while (s.xp >= need(s.level)) {
    s.xp -= need(s.level); s.level++; s.gold += 10; s.points += 3
    const r = RANKS.find((x) => x.from === s.level)
    if (r) { s.gold += 200; s.restPass++; unlock(s, r.name); say(s, 'level', m('Rang {0} atteint', r.r), m('Tu es maintenant « {0} ».', r.name), '+200 or, +1 passe de repos', '+3 points d’attribut') }
    else say(s, 'level', m('Niveau {0}', s.level), 'Ton corps a changé. Le Système l’a vu.', '+3 points d’attribut, +10 or')
  }
  if (s.start && formOf(s.level) > form) say(s, 'avatar', m('Nouvelle forme : {0}', FORMS[formOf(s.level)].name), ...talk('form', s, Object.keys(s.days).sort().at(-1) ?? s.start))
}
export function unlock(s: State, t: string) { if (!s.titles.includes(t)) s.titles.push(t) }

export const isTraining = (p: Profile, date: string) => p.days.includes(weekday(date))

export function createDay(s: State, date: string, penalty = false): Day {
  const p = s.profile!, kg = currentWeight(s), week = weekOf(s, date)
  const training = isTraining(p, date) && !isBlocked(p)
  const w = training ? buildWorkout(p, s, date, kg) : buildRecovery(p, date)
  const meals = buildMeals(p, kg, s.kcalAdj, date)
  const e = energy(p, kg, s.kcalAdj)
  const limited = isLimited(p)
  const walk = Math.min(limited ? 30 : 60, (training ? 15 : 25) + Math.min(20, Math.floor(week / 2) * 5) + s.walkAdj)
  const q: Quest[] = []
  const add = (x: Omit<Quest, 'cur' | 'paid'>) => q.push({ ...x, cur: 0, paid: false })
  if (penalty) add({ id: 'penalty', kind: 'penalty', title: 'Zone de pénalité', detail: 'Tu as manqué hier. 15 minutes de marche en plus, sans négocier.', target: 15, unit: 'min', step: 5, xp: 20, stat: 'volonte', mandatory: true })
  add({ id: 'training', kind: training ? 'training' : 'mobility', title: training ? w.name : 'Récupération active', detail: training ? 'Séance guidée en 3D, chronométrée.' : 'Mobilité guidée. Le repos construit aussi le muscle.', target: 1, unit: 'séance', step: 0, xp: training ? 60 : 30, stat: training ? 'force' : 'agilite', mandatory: true })
  add({ id: 'walk', kind: 'walk', title: 'Marche rapide', detail: 'Tu dois pouvoir parler, mais pas chanter.', target: walk, unit: 'min', step: 5, xp: 30, stat: 'endurance', mandatory: true })
  add({ id: 'meals', kind: 'meals', title: 'Repas du plan', detail: 'Chaque repas, à son heure. Aucun repas sauté.', target: meals.length, unit: 'repas', step: 0, xp: 30, stat: 'vitalite', mandatory: true })
  add({ id: 'water', kind: 'water', title: 'Hydratation', detail: 'Répartis l’eau sur la journée.', target: e.water, unit: 'L', step: 0.25, xp: 15, stat: 'vitalite', mandatory: true })
  add({ id: 'sleep', kind: 'sleep', title: 'Sommeil de la nuit', detail: m('Au lit à {0}. {1}', p.sleep, isMinor(p) ? 'À ton âge, le corps grandit la nuit.' : 'Le muscle se construit la nuit.'), target: isMinor(p) ? 8.5 : 7, unit: 'h', step: 0.5, xp: 15, stat: 'volonte', mandatory: false })
  add({ id: 'posture', kind: 'posture', title: 'Pauses posture', detail: 'Une minute debout : menton rentré, épaules basses, dos long.', target: 3, unit: 'pauses', step: 1, xp: 10, stat: 'agilite', mandatory: false })
  if (weekday(date) === 0 && !isGentle(p)) add({ id: 'weigh', kind: 'weigh', title: 'Pesée du dimanche', detail: 'Le matin, à jeun, une seule fois par semaine.', target: 1, unit: 'pesée', step: 0, xp: 15, stat: 'volonte', mandatory: false })
  return { date, status: 'open', quests: q, workout: w.blocks, workoutName: w.name, meals, xp: 0, urgent: training || s.demo ? makeUrgent(s, date, kg) : undefined }
}

export const questDone = (q: Quest) => q.cur >= q.target - 1e-6
export const dayDone = (d: Day) => d.quests.filter((q) => q.mandatory).every(questDone)

/** Verse l'XP des quêtes terminées et le bonus de journée parfaite. */
export function settle(s: State, d: Day) {
  if (d.status === 'excused' || d.status === 'failed') return
  const said: string[] = []
  for (const q of d.quests) if (questDone(q) && !q.paid) {
    if (q.id !== 'training') said.push(q.id)
    q.paid = true; d.xp += q.xp; s.gold += 2; gainXp(s, q.xp, q.stat)
  }
  const shots = said.length ? lessonQuests(s, mentorOf(s, d.date), said) : undefined
  if (said.length && !(d.status === 'open' && dayDone(d))) verdict(s, d.date, false, shots)
  if (d.status === 'open' && dayDone(d)) {
    d.status = 'complete'; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak)
    const bonus = 40 + Math.min(30, s.streak * 2)
    d.xp += bonus; s.gold += 10; gainXp(s, bonus, 'volonte')
    say(s, 'reward', 'Journée validée', m('+{0} XP, +10 or', bonus), m('Série : {0} j. Demain, même exigence.', s.streak))
    verdict(s, d.date, true, shots)
    if (++s.keyProg >= keyGoal(s)) { s.keyProg = 0; s.keys++; say(s, 'reward', 'Clé de donjon obtenue', 'Une porte s’est ouverte près de toi.', 'Entre quand tu es prêt.') }
    if (s.streak === 7) { unlock(s, 'Sept portes'); s.freeMeal++; say(s, 'reward', 'Titre débloqué : Sept portes', '7 jours sans faillir.', '+1 repas libre') }
    if (s.streak === 30) { unlock(s, 'Volonté de fer'); s.restPass++; say(s, 'reward', 'Titre débloqué : Volonté de fer', '30 jours sans faillir.', '+1 passe de repos') }
  }
}

/** Ferme les jours passés, applique la pénalité, ouvre le jour courant. */
export function rollover(s: State, today: string) {
  if (!s.profile) return
  const dates = Object.keys(s.days).sort()
  const last = dates.at(-1)
  if (last === today || (last && last > today)) return
  let failed = 0
  if (last) {
    for (let d = last; d < today; d = addDays(d, 1)) {
      const day = s.days[d]
      if (!day) { s.days[d] = { date: d, status: 'failed', quests: [], workout: [], workoutName: '', meals: [], xp: 0 }; failed++ }
      else {
        // Le jour d'inscription est souvent entamé : il ne peut pas être perdu.
        if (day.status === 'open' && d === s.start) { day.status = 'excused'; day.excuse = 'jour d’inscription' }
        if (day.status === 'open') { day.status = 'failed'; failed++ }
        // Les jours clos ne gardent que l'essentiel : le stockage du navigateur est limité.
        const w = day.quests.find((q) => q.id === 'training'); if (w?.kind === 'training' && w.cur >= w.target) day.lifts = liftsOf(day.workout)
        day.workout = []; day.meals = []; delete day.walkStart
      }
    }
  }
  if (failed) {
    const loss = Math.min(s.xp, Math.min(failed, 3) * (hasSkill(s, 'acier') ? 20 : 40))
    s.xp -= loss
    const was = s.streak; s.streak = 0
    if (failed >= 3) s.intensity = Math.max(-3, s.intensity - 1)
    say(s, 'penalty', failed > 1 ? m('{0} jours manqués', failed) : 'Quête quotidienne échouée',
      m('−{0} XP. {1}', loss, was ? m('Ta série de {0} j est perdue.', was) : 'Aucune série en cours.'),
      failed >= 3 ? 'Reprise progressive activée : la charge baisse un peu pour éviter la blessure.' : 'Une quête de pénalité t’attend aujourd’hui.',
      'Ne saute aucun repas pour compenser. Exécute le plan, c’est tout.')
  }
  s.days[today] = createDay(s, today, failed > 0)
  if (failed) { say(s, 'avatar', failed >= 3 ? 'Ton avatar t’attendait' : 'Ton avatar te parle', ...talk(failed >= 3 ? 'comeback' : 'missed', s, today)); s.talks++ }
}

export function excuse(s: State, today: string, reason: string) {
  const d = s.days[today]
  if (d.status !== 'open') return
  d.status = 'excused'; d.excuse = reason
}

export function adherence(s: State, from: string, to: string) {
  const l = Object.values(s.days).filter((d) => d.date >= from && d.date < to && d.status !== 'excused' && d.status !== 'open')
  return l.length ? l.filter((d) => d.status === 'complete').length / l.length : 0
}
export const evalDue = (s: State, today: string) => { const l = s.evals.at(-1); return !!l && diff(l.date, today) >= MONTH }
export const nextEval = (s: State) => addDays(s.evals.at(-1)?.date ?? s.start, MONTH)

export function rebuildToday(s: State, today: string) {
  const old = s.days[today]; if (!old || old.status !== 'open') return
  const n = createDay(s, today, old.quests.some((q) => q.id === 'penalty'))
  for (const q of n.quests) { const o = old.quests.find((x) => x.id === q.id); if (o) { q.paid = o.paid; q.cur = o.paid ? Math.max(q.target, o.cur) : o.cur } }
  if (old.quests.find((q) => q.id === 'training')?.paid) { n.workout = old.workout; n.workoutName = old.workoutName }
  n.meals = n.meals.map((m) => { const o = old.meals.find((x) => x.id === m.id); return o?.done ? o : m })
  const mq = n.quests.find((q) => q.id === 'meals')!; mq.cur = n.meals.filter((m) => m.done).length
  n.xp = old.xp; n.mood = old.mood; n.note = old.note; n.gate = old.gate; n.forge = old.forge; if (old.urgent) n.urgent = old.urgent; n.walkStart = old.walkStart; s.days[today] = n
}
export const bmiNow = (s: State) => bmi(currentWeight(s), s.profile!.height)

/** Récompense d'une porte ; renvoie l'ombre à extraire, s'il y en a une. */
export function clearGate(s: State, t: string): Boss | null {
  const { boss, rematch } = nextBoss(s, t), d = s.days[t], i = BOSSES.indexOf(boss)
  d.gate = boss.id; s.keys = Math.max(0, s.keys - 1); s.gold += 40 + i * 10; gainXp(s, 60 + i * 10, boss.stat); d.xp += 60 + i * 10
  say(s, 'reward', 'Porte purifiée', m('{0} est vaincu.', boss.name), m('+{0} XP, +{1} or', 60 + i * 10, 40 + i * 10))
  return rematch ? null : boss
}
