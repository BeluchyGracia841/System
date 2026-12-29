import { m } from '../i18n'
import { currentWeight, guessShape, isGentle } from './body'
import { addDays, diff, fmt, hash } from './dates'
import { BOSSES } from './game'
import { nextRank, RANKS, rankOf } from './quests'
import type { Avatar, HairStyle, Shape, State } from './types'

export const SKINS = ['#f3c9a8', '#e8b590', '#c98e62', '#a06a43', '#7a4a2d', '#4e2e1d']
export const HAIRS = ['#1c2130', '#4a2c1b', '#8c3a1c', '#d8b06a', '#c9d3e6', '#5b2f8f']
export const STYLES: [HairStyle, string][] = [['pics', 'En pics'], ['long', 'Longs'], ['afro', 'Afro'], ['tresses', 'Tresses'], ['rase', 'Très courts']]
/** Une forme par rang : l'avatar change de tenue quand le Joueur monte. */
export const FORMS = [
  { name: 'Le Dormeur', text: 'Tenue usée, regard éteint. C’est ici que tout commence.' },
  { name: 'L’Éveillé', text: 'La lumière du Système circule enfin dans la tenue.' },
  { name: 'Le Guerrier', text: 'Premières plaques d’armure, gagnées une journée à la fois.' },
  { name: 'Le Gardien', text: 'Plastron gravé et cape courte. Les portes te reconnaissent.' },
  { name: 'Le Commandant', text: 'Armure complète et longue cape. L’armée marche derrière toi.' },
  { name: 'Le Souverain', text: 'La couronne ne se demande pas. Elle se mérite.' },
]
export const formOf = (level: number) => RANKS.indexOf(rankOf(level))
export const isBad = (s: State, today: string) => s.days[addDays(today, -1)]?.status === 'failed' && s.days[today]?.status === 'open'
export type Mood = 'fatigue' | 'fier' | 'idle'
export const moodOf = (s: State, today: string): Mood => (isBad(s, today) ? 'fatigue' : s.streak >= 5 || s.days[today]?.status === 'complete' ? 'fier' : 'idle')
/** Corps de l'avatar : mesures des photos, sinon estimation depuis le poids. */
export const shapeOf = (s: State): Shape | undefined => (!s.profile || isGentle(s.profile) ? undefined : s.evals.at(-1)?.shape ?? guessShape(s.profile, currentWeight(s)))
export const firstShape = (s: State): Shape | undefined => (!s.profile || isGentle(s.profile) || !s.evals[0] ? undefined : s.evals[0].shape ?? guessShape(s.profile, s.evals[0].weight))
export const skinOf = (a: Avatar, sex: 'h' | 'f') => ({ skin: SKINS[a.skin] ?? SKINS[1], hair: HAIRS[a.hair] ?? HAIRS[0], style: a.style ?? (sex === 'f' ? 'long' : 'pics') as HairStyle })
export function lookOf(s: State) {
  const r = rankOf(s.level), n = nextRank(s.level), sex = s.profile?.sex ?? 'h'
  return { sex, gear: formOf(s.level), glow: n ? (s.level - r.from) / (n.from - r.from) : 1, ...skinOf(s.avatar, sex) }
}

const sum = (s: State, id: string) => Math.round(Object.values(s.days).reduce((a, d) => a + (d.quests.find((q) => q.id === id)?.cur ?? 0), 0))
export function totals(s: State) {
  const d = Object.values(s.days)
  return { days: d.filter((x) => x.status === 'complete').length, sessions: sum(s, 'training'), walk: sum(s, 'walk') + sum(s, 'penalty'), water: sum(s, 'water'), gates: d.filter((x) => x.gate).length, notes: d.filter((x) => x.note).length, xp: d.reduce((a, x) => a + x.xp, 0) }
}

/** Souvenirs vrais : rien n'est inventé, tout vient de l'historique du Joueur. */
export function memories(s: State, today: string): string[] {
  const p = s.profile!, a = s.evals[0], b = s.evals.at(-1), T = totals(s), out: string[] = [], day = diff(s.start, today)
  if (p.why) out.push(m('Le premier jour, tu m’as donné ta raison : « {0} ». Elle est toujours là.', p.why))
  if (a && b && a !== b) {
    if (a.pushups != null && (b.pushups ?? 0) > a.pushups) out.push(m('Au départ, on faisait {0} pompes. Au dernier bilan : {1}.', a.pushups, b.pushups!))
    if (a.plank != null && (b.plank ?? 0) > a.plank) out.push(m('Au départ, on tenait la planche {0} secondes. Au dernier bilan : {1}.', a.plank, b.plank!))
    if (a.squats != null && (b.squats ?? 0) > a.squats) out.push(m('Au départ, on faisait {0} squats en une minute. Au dernier bilan : {1}.', a.squats, b.squats!))
  }
  if (T.days > 1) out.push(m('Depuis le début, on a validé {0} journées. Aucune n’était facile.', T.days))
  if (s.bestStreak >= 3) out.push(m('On a déjà tenu {0} jours d’affilée. On sait faire.', s.bestStreak))
  if (T.walk >= 60) out.push(m('On a marché {0} minutes depuis le premier jour. Personne ne les a faites à ta place.', T.walk))
  if (s.shadows.length) out.push(m('Tu te souviens de notre premier gardien, {0} ? Il marche avec nous maintenant.', BOSSES.find((x) => x.id === s.shadows[0])?.name ?? ''))
  const note = Object.values(s.days).filter((d) => d.note && (d.mood ?? 0) >= 4 && d.date !== today).at(-1)
  if (note) out.push(m('Le {0}, tu as écrit dans ton carnet : « {1} ».', fmt(note.date), note.note!))
  if (s.level > 1) out.push(m('On a commencé au niveau 1, sans armure. Regarde-moi : niveau {0}.', s.level))
  if (day < 3) out.push('On vient à peine de commencer. Le début est la partie la plus dure.')
  return out
}
const origin = (s: State, today: string) => { const n = diff(s.start, today); return n > 0 ? m('Le {0}, tu as ouvert cette app pour la première fois. C’était il y a {1} jours. Personne ne t’y a forcé.', fmt(s.start), n) : 'Aujourd’hui, tu as ouvert cette app pour la première fois. Personne ne t’y a forcé.' }

export type Talk = 'hello' | 'motive' | 'quit' | 'missed' | 'comeback' | 'origins' | 'proud' | 'late' | 'rest' | 'erase' | 'low' | 'form'
const OPEN: Record<Talk, string[]> = {
  hello: ['Je suis toi, quelques mois plus loin sur le chemin.', 'Quand tu avances, j’avance. Quand tu t’arrêtes, je m’arrête aussi.', 'Mon armure, c’est tes journées. Rien d’autre.'],
  motive: ['Tu n’as pas besoin d’avoir envie. Tu as besoin de commencer.', 'Fais seulement les deux premières minutes. Ensuite, on verra.', 'Un jour, tu remercieras cette séance que tu ne voulais pas faire.', 'Personne ne regarde. C’est là que ça compte le plus.'],
  quit: ['Attends. Avant de partir, écoute-moi une minute.', 'Je sens que ça brûle. Moi aussi, je le sens.', 'Tu peux partir. Mais laisse-moi te rappeler d’où on vient.'],
  missed: ['Hier, je t’ai attendu. Tu n’étais pas là, et ça arrive.', 'On a perdu une journée. On n’a pas perdu le chemin.', 'Ce matin, l’armure pèse. Mais elle tient encore.'],
  comeback: ['Te voilà. Je savais que tu reviendrais.', 'Ça fait longtemps. L’armure a pris la poussière, mais elle est à ta taille.'],
  origins: ['Assieds-toi. Je vais te raconter le début.'],
  proud: ['Regarde-moi. Tout ça, c’est toi qui l’as fait.', 'Garde ce moment en mémoire. Tu en auras besoin un jour difficile.'],
  late: ['La journée se ferme bientôt. Il reste encore du temps pour nous.', 'Ce soir, c’est dur, je sais. Choisis une seule quête et termine-la.'],
  rest: ['Maladie ou blessure : repose-toi sans honte. Je t’attends.'],
  erase: ['Si tu effaces tout, je disparais avec. Laisse-moi parler une dernière fois.'],
  low: ['Alors on pose l’armure. Aujourd’hui, aucune quête ne compte plus que toi.'],
  form: ['Tu sens la différence ? Moi, je la porte.'],
}
const CLOSE: Partial<Record<Talk, string[]>> = {
  hello: ['Alors, on y va ?'],
  motive: ['Lève-toi. Je suis juste derrière toi.', 'On y va ensemble. Maintenant.'],
  quit: ['Fais encore une série. Une seule. Ensuite, tu décideras.', 'Le toi du premier jour aurait tout donné pour être ici. Termine pour lui.'],
  missed: ['Aujourd’hui, on fait simple : une première quête, puis la suivante.', 'Un jour raté est un accident. On ne laisse pas le deuxième arriver.'],
  comeback: ['On reprend doucement. Pas de rattrapage, pas de punition sur ton corps.'],
  origins: ['Voilà d’où on vient. Le reste, on l’écrit aujourd’hui.'],
  proud: ['Demain, on recommence. C’est comme ça que ça marche.'],
  late: ['Une quête. Puis on dort.'],
  rest: ['La force, c’est aussi savoir quand s’arrêter.'],
  erase: ['Si tu veux seulement souffler, prends un passe de repos. Je serai encore là.'],
  low: ['Parle à quelqu’un en qui tu as confiance, aujourd’hui. Si ça dure, vois un médecin.', 'Si tu penses à te faire du mal, appelle tout de suite les urgences ou une ligne d’écoute de ton pays.'],
  form: ['Prochaine étape : la forme suivante. On ne s’arrête pas là.'],
}
/** Ce que dit l'avatar. `n` fait tourner les phrases d'une fois à l'autre. */
export function talk(kind: Talk, s: State, today: string, n = s.talks): string[] {
  const at = <X,>(l: X[], k = 0) => l[(hash(today + kind) + n + k) % l.length], mem = memories(s, today)
  const two = mem.length ? [at(mem), ...(mem.length > 1 ? [at(mem, 1)] : [])] : []
  if (kind === 'low') return [...OPEN.low, ...CLOSE.low!]
  if (kind === 'rest') return [...OPEN.rest, ...CLOSE.rest!]
  if (kind === 'origins') return [...OPEN.origins, origin(s, today), ...mem.slice(0, 4), ...CLOSE.origins!]
  if (kind === 'quit' || kind === 'erase' || kind === 'missed' || kind === 'comeback') return [at(OPEN[kind]), origin(s, today), ...two.slice(0, 1), at(CLOSE[kind]!)]
  if (kind === 'late') return [at(OPEN.late), at(CLOSE.late!)]
  if (kind === 'form') { const f = formOf(s.level); return [FORMS[f].text, ...OPEN.form, ...two.slice(0, 1), ...(f < 5 ? CLOSE.form! : [])] }
  return [at(OPEN[kind]), ...two.slice(0, kind === 'hello' ? 1 : 2), at(CLOSE[kind]!)]
}
