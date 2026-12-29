import { m } from '../i18n'
import { currentWeight, isBlocked, isGentle, isLimited } from './body'
import { addDays, diff, hash } from './dates'
import { evalDue, questDone, say } from './quests'
import { focusOf, MONTH, nameOf, YEAR } from './pillars'
import { choose, weekOf } from './training'
import { totals } from './avatar'
import type { Block, HairStyle, MentorId, Quest, Sex, Shape, Shot, State } from './types'

/** Deux instructeurs originaux : l'un garde les portes, l'autre tient la Forge. */
export const MENTORS: Record<MentorId, { name: string; role: string; color: string; ink: string; pitch: number; wear: { sex: Sex; shape: Shape; gear: number; glow: number; skin: string; hair: string; style: HairStyle; top: string; low: string; mark: number } }> = {
  sevrin: { name: 'Sévrin', role: 'Le Passeur', color: '#58e0b8', ink: '#0b6b52', pitch: .8, wear: { sex: 'h', shape: { shoulder: .262, waist: .158, hip: .176 }, gear: 3, glow: 0, skin: '#d9b08c', hair: '#c9d3e6', style: 'tresses', top: '#2f4a45', low: '#16211f', mark: 2 } },
  brakka: { name: 'Brakka', role: 'Maître de la Forge', color: '#ff8a3c', ink: '#a04400', pitch: .5, wear: { sex: 'h', shape: { shoulder: .3, waist: .182, hip: .188 }, gear: 4, glow: 0, skin: '#7a4a2d', hair: '#3a2018', style: 'rase', top: '#6b3420', low: '#2b1a16', mark: 1 } },
}
export const mentorOf = (s: State, date: string): MentorId => (diff(s.start, date) % 2 ? 'brakka' : 'sevrin')
const other = (w: MentorId): MentorId => (w === 'brakka' ? 'sevrin' : 'brakka')
type Lines = Record<MentorId, string[]>
const pick = (l: Lines, w: MentorId, seed: string) => l[w][hash(seed + w) % l[w].length]

const HELLO: Lines = {
  sevrin: ['Tu es là. Bien. Parler ne te rendra pas plus fort.', 'Je t’ai vu hésiter avant d’ouvrir l’app. Moi, je n’attends pas.', 'Aujourd’hui, tu marches dans mes pas. Ne me ralentis pas.'],
  brakka: ['Debout ! Le feu est allumé et tu dors encore ?', 'Tu veux être fort ? Alors arrête de le vouloir et frappe.', 'Regarde-moi dans les yeux. Aujourd’hui, tu dépasses hier.'],
}
const ORDER: Record<Quest['kind'], string> = {
  training: 'Mission : ta séance. Chaque série jusqu’au bout, avec une forme propre.', mobility: 'Mission : récupérer. Le métal qu’on ne laisse pas refroidir casse.',
  walk: 'Mission : marcher. Dehors ou sur place, mais sans t’arrêter.', meals: 'Mission : manger ton plan. Un guerrier affamé ne sert à rien.', water: 'Mission : boire. Une gorgée maintenant, pas ce soir.',
  posture: 'Mission : te redresser. Trois pauses d’une minute, dans la journée.',
  sleep: 'Mission : dormir. La discipline continue quand la lumière s’éteint.', weigh: 'Mission : te peser. Un chiffre, pas un jugement.', penalty: 'Mission : payer hier. Quinze minutes, sans discuter.',
}
const BEFORE: Record<'day' | 'gate' | 'forge', Lines> = {
  day: { sevrin: ['Respire. Regarde le mouvement. Ensuite, exécute.', 'Pas de vitesse inutile. Je regarde ta forme, pas ton courage.'], brakka: ['Montre-moi ta fierté. Pas avec ta bouche, avec tes muscles.', 'La première série est pour ton corps. La dernière est pour ton orgueil.'] },
  gate: { sevrin: ['Derrière cette porte, personne ne t’applaudira. Reste derrière moi, puis passe devant.', 'Le gardien connaît tes excuses. Ne lui en donne pas une nouvelle.'], brakka: ['Entre et finis le travail.'] },
  forge: { sevrin: ['Entre et finis le travail.'], brakka: ['Ici, on ne bat personne d’autre que soi. Bats celui que tu étais.', 'Ton record est une insulte. Efface-le.'] },
}
const AFTER: Lines = {
  sevrin: ['Ne souris pas. Tu as fait ce qui était prévu, rien de plus.', 'C’est terminé. Ce n’est pas une victoire, c’est un début.', 'Garde ta joie. La route est encore longue.'],
  brakka: ['Tu crois que ça suffit ? Moi, je m’échauffe avec ça.', 'Pas de fête. Le métal est chaud, il n’est pas encore forgé.', 'Pas mal. Et « pas mal » n’a jamais forgé personne.'],
}
const FAIL: Lines = { sevrin: ['Incomplet. La porte s’en souvient. Reviens la finir.'], brakka: ['Tu t’es arrêté avant le feu. Relève-toi et reviens.'] }

/** Prochain rendez-vous : une quête du jour s'il en reste, sinon le jour suivant avec ce maître. */
export function meet(s: State, date: string, w: MentorId): string {
  const left = (s.days[date]?.status === 'open' ? s.days[date].quests : []).filter((q) => q.mandatory && !questDone(q)).map((q) => q.title)
  if (left.length) return m('Prochain rendez-vous, aujourd’hui : {0}.', left.slice(0, 3))
  return mentorOf(s, date) === w ? m('Rendez-vous avec moi dans deux jours. Demain, {0} t’attend.', MENTORS[other(w)].name) : 'Rendez-vous demain. Je serai là avant toi.'
}
export const before = (kind: 'day' | 'gate' | 'forge', w: MentorId, date: string) => [pick(BEFORE[kind], w, date + kind)]
export function after(s: State, kind: 'day' | 'gate' | 'forge', w: MentorId, date: string, ok: boolean, hurt = false) {
  if (hurt) return ['Tu as eu raison de t’arrêter. Écouter son corps n’est pas fuir.', 'Soigne-toi d’abord. La route attendra.']
  if (!ok) return [pick(FAIL, w, date)]
  const l = [pick(AFTER, w, date + kind)]
  l.push(kind === 'gate' ? 'Rendez-vous à la prochaine porte. Apporte une clé.' : kind === 'forge' ? 'Rendez-vous à la Forge dans trois jours. Pas avant.' : 'Dis-moi comment c’était, puis passe à la suite.')
  return l
}
export function brief(s: State, date: string) {
  const d = s.days[date]; if (s.met === date || !d || d.status !== 'open') return
  s.met = date; const w = mentorOf(s, date)
  s.msgs = s.msgs.filter((x) => !/^Ton instructeur du jour/.test(x.title))
  say(s, 'mentor', m('Ton instructeur du jour : {0}', MENTORS[w].name), pick(HELLO, w, date), ...(isLimited(s.profile!) ? ['Tant que le médecin n’a pas parlé, tu y vas doucement. C’est un ordre.'] : []), m('Priorité du jour : {0}. Je surveille aussi les deux autres.', nameOf(focusOf(s, date), s.profile!)), m('Tes missions : {0}.', d.quests.filter((q) => q.mandatory).map((q) => q.title)))
  s.msgs.at(-1)!.who = w
}
/** Mot du maître après une quête. Bref et sans fenêtre, sauf quand la journée est finie. */
export function verdict(s: State, date: string, full: boolean, shots?: Shot[]) {
  const w = mentorOf(s, date); s.msgs = s.msgs.filter((x) => x.tone !== 'toast')
  say(s, full ? 'mentor' : 'toast', full ? m('Le mot de {0}', MENTORS[w].name) : MENTORS[w].name, pick(AFTER, w, date + s.xp), meet(s, date, w)); Object.assign(s.msgs.at(-1)!, { who: w, shots })
}
/** Jour 31 passé : le maître réclame la photo, une seule fois. */
export function askPhoto(s: State, date: string) {
  if (!s.profile || !evalDue(s, date) || s.asked === s.evals.length) return
  s.asked = s.evals.length; const w = mentorOf(s, date)
  say(s, 'mentor', m('Mois {0} terminé', s.evals.length), 'Trente et un jours. Maintenant, montre-moi.', isGentle(s.profile) ? 'Fais tes tests. La photo est facultative, et je ne la noterai pas.' : 'Donne-moi ta photo, ta taille, ton poids et tes tests. Je compare avec le mois d’avant.', 'Ensuite, on passe au mois suivant.')
  Object.assign(s.msgs.at(-1)!, { who: w, photo: true })
}
export const orderOf = (q: Quest) => ORDER[q.kind]

/* ----- La Forge ----- */
export const HEAT = [{ from: 0, name: 'Cendre', xp: 0 }, { from: 3, name: 'Braise', xp: 2 }, { from: 7, name: 'Flamme', xp: 4 }, { from: 14, name: 'Fournaise', xp: 6 }, { from: 30, name: 'Métal blanc', xp: 10 }]
export const heatOf = (streak: number) => HEAT.filter((h) => streak >= h.from).at(-1)!
export const LAWS: [number, string, string][] = [
  [0, 'Tu ne te compares qu’à hier.', 'Le seul rival digne de toi porte ton nom.'], [1, 'Tu finis ce que tu commences.', 'La dernière série décide de qui tu es.'], [3, 'Ta fierté se gagne.', 'Elle vient du travail fait, jamais des mots.'],
  [6, 'Tu te relèves plus vite que tu ne tombes.', 'Rater un jour arrive. Rester à terre se choisit.'], [10, 'Tu respectes ton corps.', 'Douleur vive : tu t’arrêtes. Le repos fait partie du combat.'], [15, 'Tu n’attends pas l’envie.', 'L’envie suit le mouvement, pas l’inverse.'], [24, 'Tu relèves les autres.', 'La vraie force laisse quelqu’un plus fort derrière elle.'],
]
export type ForgeLock = 'limited' | 'rest' | 'done' | 'cool' | null
export function forgeLock(s: State, today: string): ForgeLock {
  const d = s.days[today]
  if (isLimited(s.profile!) || isBlocked(s.profile!)) return 'limited'
  if (!d || d.status === 'excused' || d.status === 'failed') return 'rest'
  if (d.gate || d.forge) return 'done'
  return s.forge.last && diff(s.forge.last, today) < 3 ? 'cool' : null
}
export const forgeIn = (s: State, today: string) => (s.forge.last ? Math.max(0, 3 - diff(s.forge.last, today)) : 0)
/** Trois séries, une répétition (ou 3 secondes) de plus que le record. */
export function forgeTrial(s: State, today: string): Block | undefined {
  const pat = (['pousse_h', 'squat', 'tronc'] as const)[s.forge.wins % 3], e = choose(s.profile!, currentWeight(s), weekOf(s, today), s.intensity, pat, `forge${pat}`, [])
  if (!e) return undefined
  const best = s.forge.best[e.id], time = !!e.time
  return { ex: e.id, sets: 3, reps: best ? Math.min(time ? 90 : 25, best + (time ? 3 : 1)) : time ? 25 : 10, time, rest: 60, phase: 'main' }
}
export const forgeBlocks = (b: Block): Block[] => [{ ex: 'marche_place', sets: 1, reps: 45, time: true, rest: 10, phase: 'warm' }, b]
/** Compte la victoire. L'XP est versée par l'appelant. */
export function winForge(s: State, today: string, b: Block) {
  s.forge.best[b.ex] = Math.max(s.forge.best[b.ex] ?? 0, b.reps); s.forge.wins++; s.forge.last = today; s.days[today].forge = b.ex; s.gold += 40
}

/* ----- La route d'un an ----- */
export const CHAPTERS = ['Le premier feu', 'La porte ouverte', 'Le métal chaud', 'Les ombres suivent', 'Le marteau tombe', 'La mi-chemin', 'L’orgueil forgé', 'Le couloir noir', 'La trempe', 'La salle du trône', 'Le dernier coup', 'L’accomplissement']
export const lead = (i: number): MentorId => (i % 2 ? 'sevrin' : 'brakka')
/** Objectifs cumulés : un retard se rattrape. Sans accord médical, seules les journées comptent. */
export function chapter(s: State, i: number) {
  const n = i + 1, T = totals(s), all: [string, number, number][] = [['Journées validées', T.days, 20 * n], ['Bilans du mois', s.evals.length - 1, n]]
  if (!isLimited(s.profile!) && !isBlocked(s.profile!)) all.push(['Portes franchies', T.gates, 2 * n], ['Épreuves de la Forge', s.forge.wins, 2 * n])
  return all
}
export const opensOn = (s: State, i: number) => addDays(s.start, i * MONTH)
export function checkRoad(s: State, today: string) {
  if (!s.profile || !s.start) return
  let won = 0
  while (s.road < 12 && opensOn(s, s.road) <= today && (s.road < 11 || diff(s.start, today) >= YEAR - 1) && chapter(s, s.road).every(([, v, g]) => v >= g)) { s.road++; won++; s.gold += 100 }
  if (!won) return
  if (s.road === 12) {
    if (!s.titles.includes('Accompli')) s.titles.push('Accompli')
    say(s, 'finale', 'Un an. Tu l’as fait.', 'Tu as tout traversé : les portes, la Forge et les jours sans envie.', 'Tu as bien travaillé.', 'Ton objectif de l’année est atteint. Cette fois, tu peux sourire. Nous aussi.'); return
  }
  const w = lead(s.road - 1)
  say(s, 'mentor', m('Chapitre {0} terminé : {1}', s.road, CHAPTERS[s.road - 1]), pick(AFTER, w, today + s.road), m('+{0} or', won * 100), m('Rendez-vous au chapitre suivant : {0}.', CHAPTERS[s.road])); s.msgs.at(-1)!.who = w
}
