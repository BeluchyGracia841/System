import { aim, currentWeight, isGentle, isLimited } from './body'
import { adherence, gainXp, say, unlock } from './quests'
import type { Eval, State } from './types'

export interface Signal { ok: boolean; label: string }

export function judge(s: State, cur: Eval): { grade: NonNullable<Eval['grade']>; signals: Signal[]; notes: string[]; adh: number; tooFast: boolean } {
  const p = s.profile!, prev = s.evals.at(-1)!
  const adh = adherence(s, prev.date, cur.date)
  const signals: Signal[] = [{ ok: adh >= .8, label: `Régularité : ${Math.round(adh * 100)} % des journées validées` }]
  const notes: string[] = []
  let tooFast = false
  if (!isGentle(p)) {
    const a = aim(p, prev.weight), pct = ((cur.weight - prev.weight) / prev.weight) * 100
    const d = cur.weight - prev.weight, txt = `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d).toFixed(1)} kg`
    tooFast = pct < -5
    if (a === 'perte') signals.push({ ok: pct <= -.6 && !tooFast, label: `Poids : ${txt}` })
    else if (a === 'prise') signals.push({ ok: pct >= .1 && pct <= 1.8, label: `Poids : ${txt}` })
    else signals.push({ ok: Math.abs(pct) <= 1.5, label: `Poids stable : ${txt}` })
    if (cur.waist && prev.waist) signals.push({ ok: a === 'perte' ? cur.waist <= prev.waist - 1 : cur.waist <= prev.waist + 1, label: `Tour de taille : ${prev.waist} → ${cur.waist} cm` })
    if (cur.shape && prev.shape) {
      const r = (x: NonNullable<Eval['shape']>) => x.shoulder / x.waist
      const ch = (r(cur.shape) / r(prev.shape) - 1) * 100
      // Sous 2 %, l'écart vient souvent de la pose ou de la distance.
      signals.push({ ok: ch >= 2, label: Math.abs(ch) < 2 ? 'Photo : pas d’écart mesurable ce mois-ci' : `Photo : rapport épaules / taille ${ch > 0 ? '+' : '−'}${Math.abs(ch).toFixed(1)} %` })
    }
  }
  const perf = (['pushups', 'squats', 'plank'] as const).filter((k) => cur[k] != null && prev[k] != null)
  if (perf.length) {
    const up = perf.filter((k) => cur[k]! > prev[k]!).length
    signals.push({ ok: up >= Math.ceil(perf.length / 2), label: `Performance : ${up} test${up > 1 ? 's' : ''} sur ${perf.length} en progrès` })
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
  const j = judge(s, cur), p = s.profile!
  const e: Eval = { ...cur, month: s.evals.length, adherence: j.adh, grade: j.grade, verdict: TEXT[j.grade], notes: [...j.signals.map((x) => `${x.ok ? '✓' : '✕'} ${x.label}`), ...j.notes], reward: REWARD[j.grade] }
  if (currentWeight(s) !== cur.weight || s.weights.at(-1)?.date !== cur.date) s.weights.push({ date: cur.date, kg: cur.weight })
  s.evals.push(e)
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
    if (j.grade === 'S' || j.grade === 'A') { s.freeMeal++; unlock(s, `Porte ${e.month} franchie`) }
    say(s, 'reward', `Coffre du mois ${e.month} · Note ${j.grade}`, `+${e.reward} XP, +${e.reward} or`, ...(j.grade === 'S' || j.grade === 'A' ? ['+1 repas libre', `Titre : Porte ${e.month} franchie`] : []))
  } else say(s, 'penalty', `Bilan du mois ${e.month} · Note C`, TEXT.C, 'Un mauvais mois ne te définit pas. Le prochain bilan est dans 30 jours.')
  if (e.month === 12) { unlock(s, 'Ascension'); say(s, 'level', 'Un an. Épreuve terminée.', 'Titre : Ascension') }
  return e
}
