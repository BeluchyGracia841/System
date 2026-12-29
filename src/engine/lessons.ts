import { EX, type Pattern } from '../data/exercises'
import { m } from '../i18n'
import { isGentle, isMinor } from './body'
import { hash } from './dates'
import { focusOf, nameOf, PILLARS, pillarOf } from './pillars'
import type { Block, Eval, MentorId, Pillar, Shot, State } from './types'

/** Raison de chaque famille de gestes. Une phrase, vraie, sans promesse. */
const WHY: Partial<Record<Pattern, string>> = {
  squat: 'Les cuisses et les fessiers sont tes plus gros muscles. Les garder forts protège ton corps pendant toute l’année.',
  fente: 'Une jambe à la fois : tu gagnes en force et en équilibre, et ton bassin reste droit.',
  hanche: 'Des fessiers forts tiennent ton bassin. Ton dos arrête de compenser.',
  pousse_h: 'La poitrine et les bras poussent. C’est ce qui dessine le haut de ton corps.',
  pousse_v: 'Des épaules solides élargissent ta carrure et font paraître ta taille plus fine.',
  tire_h: 'Le dos ramène tes épaules en arrière. Il élargit ta carrure et il te redresse.',
  tire_v: 'Le grand dorsal donne la forme en V. Il se gagne en tirant.',
  bras: 'Les bras aident chaque poussée et chaque tirage. Plus forts, ils te laissent progresser partout.',
  tronc: 'Ton gainage relie tout. Sans lui, le dos s’affaisse et la force se perd.',
  mollets: 'Les mollets te portent toute la journée. Ils rendent ta marche plus solide.',
}
const TALL: Record<string, string> = {
  ange: 'Dos au mur, bras qui montent : tes épaules réapprennent à rester ouvertes.', nuque: 'Rentrer le menton remet la tête au-dessus des épaules. Le téléphone la tire en avant toute la journée.',
  cobra: 'Ouvrir le dos corrige les heures passées en position assise.', ciel: 'S’étirer vers le ciel t’apprend à utiliser toute ta hauteur.', suspension: 'En suspension, ton dos se relâche et tes épaules s’ouvrent.',
  psoas: 'Des hanches raides te penchent en avant. Les étirer te laisse te tenir droit.', enfant: 'Relâcher le dos après l’effort l’aide à se poser.', chat_vache: 'Une colonne qui bouge bien se redresse plus facilement.', flexion: 'Des ischios souples libèrent ton bassin et ton dos.',
}
const pick = <T,>(l: T[], seed: string) => l[hash(seed) % l.length]
const names = (l: Block[]) => [...new Set(l.map((b) => EX[b.ex].name))].slice(0, 3)

/** Vidéo d'après séance : construite avec les exercices vraiment faits. */
export function lessonWorkout(s: State, date: string, who: MentorId, blocks: Block[], daily = true): Shot[] {
  const p = s.profile!, gentle = isGentle(p), out: Shot[] = [{ who, anim: 'parle', text: who === 'brakka' ? 'Assieds-toi et écoute. Je n’ai rien choisi au hasard aujourd’hui.' : 'Avant de partir, comprends ce que tu viens de faire.' }]
  for (const x of PILLARS) {
    const l = blocks.filter((b) => pillarOf(b) === x && (x !== 'perte' || b.phase !== 'warm' || !daily)); if (!l.length) continue
    const best = l.filter((b) => EX[b.ex].pattern === 'posture'), b = pick(best.length ? best : l, date + x), e = EX[b.ex]
    out.push({ who, anim: e.id, tag: x, text: m('{0} : {1}.', nameOf(x, p), names(x === 'hauteur' && best.length ? best : l)) })
    out.push({ who, anim: e.id, tag: x, text: x === 'hauteur' ? TALL[e.id] : x === 'muscle' ? WHY[e.pattern] ?? WHY.tronc! : gentle ? 'Le cardio entraîne ton cœur et ton souffle. Tu récupères plus vite entre deux efforts.' : 'Le cardio ajoute de la dépense et du souffle. Mais ce sont tes repas qui décident de la balance.' })
  }
  if (daily) out.push({ who, anim: 'parle', tag: focusOf(s, date), text: m('La priorité du jour était : {0}.', nameOf(focusOf(s, date), p)) })
  out.push({ who, anim: 'fier', text: who === 'brakka' ? 'Tu sais pourquoi, maintenant. Demain, tu n’auras plus l’excuse de ne pas savoir.' : 'Un geste compris vaut dix gestes copiés. Va te reposer.' })
  return out
}
/** Vidéo d'après quête : marche, repas, eau, sommeil, posture. */
export function lessonQuests(s: State, who: MentorId, ids: string[]): Shot[] {
  const p = s.profile!, g = isGentle(p)
  const T: Record<string, [Pillar, string, string]> = {
    walk: ['perte', 'marche_place', g ? 'La marche nourrit ton cœur et ton souffle sans fatiguer tes articulations.' : 'La marche dépense de l’énergie chaque jour sans abîmer tes articulations. C’est la base de ta perte de poids.'],
    penalty: ['perte', 'marche_place', 'Tu as payé hier. Ces minutes comptent autant que les autres.'],
    meals: g ? ['muscle', 'parle', 'Des repas réguliers donnent à ton corps de quoi se construire. Ne saute rien.'] : ['perte', 'parle', 'Tes repas décident de ton poids, et leurs protéines gardent ton muscle. Sauter un repas te ralentit.'],
    water: ['muscle', 'parle', 'Un muscle qui manque d’eau se fatigue plus vite. Boire, c’est préparer la prochaine séance.'],
    sleep: ['hauteur', 'ciel', isMinor(p) ? 'À ton âge, le sommeil aide le corps à grandir. Aucun exercice ne le remplace.' : 'La nuit, les disques de ton dos se réhydratent. Tu mesures un peu plus au réveil que le soir.'],
    posture: ['hauteur', 'nuque', 'Se redresser est une habitude. Trois minutes par jour battent une heure le dimanche.'],
    weigh: ['perte', 'parle', 'Un chiffre seul ne dit rien. C’est la courbe des semaines que je regarde.'],
  }
  const l = ids.filter((i) => T[i]).slice(0, 4)
  return l.length ? [...l.map((i): Shot => ({ who, tag: T[i][0], anim: T[i][1], text: T[i][2] })), { who, anim: 'fier', text: 'Voilà pourquoi je te l’ai demandé. Rien de plus.' }] : []
}
/** Vidéo du bilan mensuel. `e` est déjà noté, `prev` est le bilan d'avant. */
export function lessonReview(s: State, who: MentorId, prev: Eval, e: Eval): Shot[] {
  const p = s.profile!, g = isGentle(p), out: Shot[] = [{ who, anim: 'parle', text: g && e.photo ? 'Ta photo est gardée, je ne la note pas. Parlons de tes tests.' : e.photo ? 'J’ai regardé ta photo et tes chiffres. Voici ce que je vois.' : 'Pas de photo ce mois-ci. Je juge donc sur tes chiffres.' }]
  const h = e.height && prev.height ? +(e.height - prev.height).toFixed(1) : undefined, neck = e.neck != null && prev.neck != null ? Math.round(prev.neck - e.neck) : undefined
  out.push({ who, anim: 'ange', tag: 'hauteur', text: h != null && h >= .5 ? m(isMinor(p) ? 'Hauteur : +{0} cm. Tu grandis. Dors et mange assez.' : 'Hauteur : +{0} cm mesurés. Tes os n’ont pas grandi : tu te tiens plus droit.', h) : h != null ? 'Hauteur : pas de centimètre en plus. Mesure-toi toujours le matin, et continue la posture.' : 'Hauteur : tu ne m’as pas donné ta mesure. Prends-la un matin, dos au mur.' })
  if (neck != null) out.push({ who, anim: 'nuque', tag: 'hauteur', text: neck >= 3 ? m('De profil, ta tête est revenue en arrière de {0}°. La posture change.', neck) : neck <= -3 ? m('De profil, ta tête part plus en avant de {0}°. Reprends les pauses posture.', -neck) : 'De profil, pas de différence nette ce mois-ci.' })
  if (!g && e.photo) {
    const r = (x: NonNullable<Eval['shape']>) => x.shoulder / x.waist, c = e.shape && prev.shape ? (r(e.shape) / r(prev.shape) - 1) * 100 : undefined
    out.push({ who, anim: 'parle', tag: 'muscle', text: !e.shape ? 'Ta photo est gardée, mais je n’ai pas pu la mesurer. Recommence de face, en entier, bras écartés.' : c == null ? 'Première photo mesurée. Le mois prochain, je pourrai comparer.' : c >= 2 ? m('Sur ta photo, tes épaules ressortent plus par rapport à ta taille : +{0} %. Ça se voit.', +c.toFixed(1)) : c <= -2 ? m('Sur ta photo, l’écart entre épaules et taille a baissé de {0} %. Vérifie la pose, puis serre le plan.', +(-c).toFixed(1)) : 'Sur ta photo, l’écart est trop petit pour conclure. Un mois, c’est court. Continue.' })
  }
  if (!g) {
    const d = +(e.weight - prev.weight).toFixed(1), wa = e.waist && prev.waist ? +(e.waist - prev.waist).toFixed(1) : undefined
    out.push({ who, anim: 'marche_place', tag: 'perte', text: d < 0 ? m('Poids : {0} kg de moins.', -d) : d > 0 ? m('Poids : {0} kg de plus. Ce n’est pas forcément de la graisse : regarde aussi ta taille.', d) : 'Poids : stable ce mois-ci.' })
    if (wa) out.push({ who, anim: 'parle', tag: 'perte', text: wa < 0 ? m('Tour de taille : {0} cm de moins. Ce chiffre-là compte plus que la balance.', -wa) : m('Tour de taille : {0} cm de plus. On surveille les portions.', wa) })
  }
  const up = (['pushups', 'squats', 'plank'] as const).filter((k) => e[k] != null && prev[k] != null), ok = up.filter((k) => e[k]! > prev[k]!).length
  out.push({ who, anim: 'pompe_genoux', tag: 'muscle', text: up.length ? m('Force : {0} test(s) sur {1} en progrès.', ok, up.length) : 'Force : aucun test à comparer. Le mois prochain, fais les trois.' })
  out.push({ who, anim: 'fier', text: e.month >= 12 ? 'Douze mois. L’année est bouclée.' : m('Le mois {0} est fermé. On passe au mois {1}. Trente et un jours, pas un de moins.', e.month, e.month + 1) })
  return out
}
