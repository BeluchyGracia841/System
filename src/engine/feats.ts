import { m } from '../i18n'
import { totals } from './avatar'
import { addDays, diff, fmt, weekday } from './dates'
import { say } from './quests'
import type { State } from './types'

type Tot = ReturnType<typeof totals>
export interface Feat { id: string; name: string; text: string; goal: number; gold: number; v: (s: State, t: Tot) => number }
const F = (id: string, name: string, text: string, goal: number, gold: number, v: Feat['v']): Feat => ({ id, name, text, goal, gold, v })
export const FEATS: Feat[] = [
  F('j1', 'Premier pas', 'Valide une journée.', 1, 20, (_, t) => t.days),
  F('j30', 'Habitué', 'Valide 30 journées.', 30, 100, (_, t) => t.days),
  F('j150', 'Inarrêtable', 'Valide 150 journées.', 150, 400, (_, t) => t.days),
  F('s14', 'Deux semaines pleines', 'Tiens une série de 14 jours.', 14, 80, (s) => s.bestStreak),
  F('s60', 'Lame trempée', 'Tiens une série de 60 jours.', 60, 300, (s) => s.bestStreak),
  F('w500', 'Marcheur', 'Marche 500 minutes au total.', 500, 60, (_, t) => t.walk),
  F('w5000', 'Traverse-monde', 'Marche 5 000 minutes au total.', 5000, 300, (_, t) => t.walk),
  F('eau', 'Source vive', 'Bois 100 litres d’eau.', 100, 60, (_, t) => t.water),
  F('retour', 'Se relever', 'Valide une journée juste après un échec.', 1, 50, (s) => Object.values(s.days).filter((d) => d.status === 'complete' && s.days[addDays(d.date, -1)]?.status === 'failed').length),
  F('porte', 'Briseur de portes', 'Franchis 10 portes.', 10, 120, (_, t) => t.gates),
  F('armee', 'Meneur d’ombres', 'Lève 6 ombres.', 6, 200, (s) => s.shadows.length),
  F('carnet', 'Mémoire vive', 'Écris 10 fois dans ton carnet.', 10, 50, (_, t) => t.notes),
  F('souffle', 'Souffle calme', 'Termine 5 respirations guidées.', 5, 40, (s) => s.breaths),
  F('bilan', 'Face au miroir', 'Passe 3 bilans mensuels.', 3, 100, (s) => s.evals.length - 1),
]
export function checkFeats(s: State) {
  const t = totals(s), won = FEATS.filter((f) => !s.feats.includes(f.id) && f.v(s, t) >= f.goal)
  if (!won.length) return
  const gold = won.reduce((a, f) => a + f.gold, 0); s.gold += gold; s.feats.push(...won.map((f) => f.id))
  say(s, 'reward', won.length > 1 ? m('{0} hauts faits accomplis', won.length) : 'Haut fait accompli', ...won.slice(0, 5).map((f) => f.name), m('+{0} or', gold))
}

export function week(s: State, end: string) {
  const l = Array.from({ length: 7 }, (_, i) => s.days[addDays(end, i - 6)]).filter((d) => d && d.status !== 'open')
  return { ok: l.filter((d) => d.status === 'complete').length, seen: l.filter((d) => d.status !== 'excused').length, xp: l.reduce((a, d) => a + d.xp, 0), walk: Math.round(l.reduce((a, d) => a + (d.quests.find((q) => q.id === 'walk')?.cur ?? 0), 0)) }
}
/** Chaque lundi, le Système compare la semaine à la précédente. */
export function weekly(s: State, today: string) {
  const monday = addDays(today, -((weekday(today) + 6) % 7))
  if (s.lastWeek === monday || diff(s.start, monday) < 4) return
  s.lastWeek = monday
  const a = week(s, addDays(monday, -1)), b = week(s, addDays(monday, -8)), had = diff(s.start, monday) >= 11
  say(s, 'info', 'Rapport de la semaine', m('Journées validées : {0} sur {1}.', a.ok, a.seen), m('{0} XP gagnés, {1} minutes de marche.', a.xp, a.walk),
    !had ? 'La semaine prochaine, je comparerai.' : a.ok > b.ok ? m('Mieux que la semaine d’avant ({0}). Continue.', b.ok) : a.ok === b.ok ? 'Même score que la semaine d’avant.' : m('La semaine d’avant : {0}. On remonte.', b.ok))
}
/** Lettres écrites par le Joueur à lui-même, remises à la date choisie. */
export function mail(s: State, today: string) {
  for (const l of s.letters) if (!l.read && l.due <= today) { l.read = true; say(s, 'avatar', 'Une lettre de toi', m('Tu l’as écrite le {0}. Je l’ai gardée fermée.', fmt(l.date)), l.text) }
}
