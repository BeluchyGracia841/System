import { aim, currentWeight, isGentle, isLimited, isMinor } from './body'
import { lessonReview } from './lessons'
import { mentorOf } from './mentors'
import { adherence, film, gainXp, say, unlock } from './quests'
import { m } from '../i18n'
import type { Eval, State } from './types'

export interface Signal { ok: boolean; label: string }

export function judge(s: State, cur: Eval): { grade: NonNullable<Eval['grade']>; signals: Signal[]; notes: string[]; adh: number; tooFast: boolean } {
  const p = s.profile!, prev = s.evals.at(-1)!
  const adh = adherence(s, prev.date, cur.date)
  const signals: Signal[] = [{ ok: adh >= .8, label: m('Régularité : {0} % des journées validées', Math.round(adh * 100)) }]
  const notes: string[] = []
  let tooFast = false
  if (!isGentle(p)) {
    const a = aim(p, prev.weight), pct = ((cur.weight - prev.weight) / prev.weight) * 100
    const d = cur.weight - prev.weight, txt = `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d).toFixed(1)} kg`
    tooFast = pct < -5
    if (a === 'perte') signals.push({ ok: pct <= -.6 && !tooFast, label: m('Poids : {0}', txt) })
    else if (a === 'prise') signals.push({ ok: pct >= .1 && pct <= 1.8, label: m('Poids : {0}', txt) })
    else signals.push({ ok: Math.abs(pct) <= 1.5, label: m('Poids stable : {0}', txt) })
    if (cur.waist && prev.waist) signals.push({ ok: a === 'perte' ? cur.waist <= prev.waist - 1 : cur.waist <= prev.waist + 1, label: m('Tour de taille : {0} → {1} cm', prev.waist, cur.waist) })
    if (cur.shape && prev.shape) {
      const r = (x: NonNullable<Eval['shape']>) => x.shoulder / x.waist
      const ch = (r(cur.shape) / r(prev.shape) - 1) * 100
      // Sous 2 %, l'écart vient souvent de la pose ou de la distance.
      signals.push({ ok: ch >= 2, label: Math.abs(ch) < 2 ? 'Photo : pas d’écart mesurable ce mois-ci' : m('Photo : rapport épaules / taille {0} %', `${ch > 0 ? '+' : '−'}${Math.abs(ch).toFixed(1)}`) })
    }
  }
  // La taille ne fait jamais baisser la note : seul un vrai changement de posture compte.
  if (cur.neck != null && prev.neck != null && Math.abs(prev.neck - cur.neck) >= 3) signals.push({ ok: cur.neck < prev.neck, label: m('Posture de profil : {0}° → {1}°', Math.round(prev.neck), Math.round(cur.neck)) })
  if (cur.height && prev.height && cur.height - prev.height >= .5) signals.push({ ok: true, label: m('Hauteur : {0} → {1} cm', prev.height, cur.height) })
  const perf = (['pushups', 'squats', 'plank'] as const).filter((k) => cur[k] != null && prev[k] != null)
  if (perf.length) {
    const up = perf.filter((k) => cur[k]! > prev[k]!).length
    signals.push({ ok: up >= Math.ceil(perf.length / 2), label: m('Performance : {0} test(s) sur {1} en progrès', up, perf.length) })
  }
  const pos = signals.filter((x) => x.ok).length, share = pos / signals.length
  const grade = tooFast ? 'B' : share >= .99 && adh >= .9 ? 'S' : share >= .7 && adh >= .6 ? 'A' : pos >= 2 ? 'B' : 'C'
  if (tooFast) notes.push('Tu perds trop vite. Mange tous tes repas : le Système ajoute 150 kcal. Si tu te sens faible, consulte.')
  if (adh < .6) notes.push('Le plan ne change pas. Le problème est l’exécution : tu n’as pas validé assez de journées.')
  else if (share < .5 && !tooFast) notes.push('Tu as exécuté, le corps répond lentement. Le Système ajuste ta marche et tes portions.')
  if (share >= .7) notes.push('Continue exactement comme ça. Les charges montent.')
  return { grade, signals, notes, adh, tooFast }
}

const TEXT = {
  S: 'Mois exceptionnel. Le changement est réel et mesuré.',
  A: 'Progrès confirmé. Tu tiens ta parole.',
  B: 'Progrès partiel. Tu peux faire mieux, et tu le sais.',
  C: 'Aucun progrès mesuré. Pas de récompense ce mois-ci.',
}
const REWARD = { S: 500, A: 300, B: 100, C: 0 }

export function applyEval(s: State, cur: Eval): Eval {
  const p = s.profile!, prev = s.evals.at(-1)!
  s.evals[0].height ??= p.height; prev.height ??= s.evals.findLast((x) => x.height)?.height
  const j = judge(s, cur)
  const e: Eval = { ...cur, month: s.evals.length, adherence: j.adh, grade: j.grade, verdict: TEXT[j.grade], notes: [...j.signals.map((x) => m(x.ok ? '✓ {0}' : '✕ {0}', x.label)), ...j.notes], reward: REWARD[j.grade] }
  if (currentWeight(s) !== cur.weight || s.weights.at(-1)?.date !== cur.date) s.weights.push({ date: cur.date, kg: cur.weight })
  s.evals.push(e)
  if (isMinor(p) && e.height && e.height > p.height) p.height = e.height
  if (!isGentle(p)) {
    if (j.tooFast) s.kcalAdj += 150
    else if (j.adh >= .8 && j.signals.filter((x) => x.ok).length < 2) {
      s.walkAdj = Math.min(20, s.walkAdj + 10)
      if (aim(p, cur.weight) === 'perte') s.kcalAdj = Math.max(-200, s.kcalAdj - 100)
      if (aim(p, cur.weight) === 'prise') s.kcalAdj = Math.min(300, s.kcalAdj + 100)
    }
  }
  if (j.adh >= .8 && !isLimited(p)) s.intensity = Math.min(4, s.intensity + 1)
  if (e.reward) {
    s.gold += e.reward; gainXp(s, e.reward)
    if (j.grade === 'S' || j.grade === 'A') { s.freeMeal++; unlock(s, m('Mois {0} franchi', e.month)) }
    say(s, 'reward', m('Coffre du mois {0} · Note {1}', e.month, j.grade), m('+{0} XP, +{0} or', e.reward), ...(j.grade === 'S' || j.grade === 'A' ? ['+1 repas libre', m('Titre : Mois {0} franchi', e.month)] : []))
  } else say(s, 'penalty', m('Bilan du mois {0} · Note C', e.month), TEXT.C, 'Un mauvais mois ne te définit pas. Le prochain bilan est dans 31 jours.')
  const who = mentorOf(s, e.date); film(s, who, e.date, m('Analyse du mois {0}', e.month), lessonReview(s, who, prev, e))
  if (e.month === 12) { unlock(s, 'Ascension'); say(s, 'level', 'Un an. Épreuve terminée.', 'Titre : Ascension') }
  return e
}
