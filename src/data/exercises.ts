export type Pattern = 'squat' | 'fente' | 'hanche' | 'pousse_h' | 'pousse_v' | 'tire_h' | 'tire_v' | 'bras' | 'tronc' | 'mollets' | 'cardio' | 'mobilite' | 'posture'
export type Muscle = 'quadriceps' | 'fessiers' | 'ischios' | 'mollets' | 'pectoraux' | 'dos' | 'epaules' | 'bras' | 'abdos' | 'coeur'
export interface Exercise {
  id: string; name: string; pattern: Pattern; needs: string[][]; level: 0 | 1 | 2; impact: 0 | 1 | 2
  muscles: Muscle[]; time?: boolean; tempo: number; cues: string[]; avoid: string; easier: string
}
/** needs : liste d'alternatives, chacune étant un ensemble de matériel requis. [] = aucun matériel. */
const X = (id: string, name: string, pattern: Pattern, needs: string[][], level: 0 | 1 | 2, impact: 0 | 1 | 2, muscles: Muscle[], tempo: number, cues: string[], avoid: string, easier: string, time = false): Exercise =>
  ({ id, name, pattern, needs, level, impact, muscles, tempo, cues, avoid, easier, time })

export const EXERCISES: Exercise[] = [
  X('squat_chaise', 'Squat sur chaise', 'squat', [['chaise']], 0, 0, ['quadriceps', 'fessiers'], 4, ['Pieds largeur des épaules', 'Descends en contrôlant, effleure la chaise', 'Pousse dans les talons pour remonter'], 'Se laisser tomber sur la chaise', 'Ajoute un coussin pour descendre moins bas'),
  X('squat', 'Squat', 'squat', [], 0, 0, ['quadriceps', 'fessiers'], 4, ['Regard devant, poitrine ouverte', 'Genoux dans l’axe des pieds', 'Descends tant que le dos reste droit'], 'Genoux qui rentrent vers l’intérieur', 'Descends seulement à mi-hauteur'),
  X('goblet', 'Squat goblet', 'squat', [['halteres'], ['kettlebell']], 1, 0, ['quadriceps', 'fessiers', 'abdos'], 4, ['Charge collée à la poitrine', 'Coudes vers le bas', 'Descente lente en 2 secondes'], 'Arrondir le bas du dos', 'Prends une charge plus légère'),
  X('squat_barre', 'Squat à la barre', 'squat', [['barre', 'rack']], 2, 0, ['quadriceps', 'fessiers', 'abdos'], 5, ['Barre posée sur les trapèzes', 'Inspire et gaine avant de descendre', 'Sécurités réglées à la bonne hauteur'], 'Charger lourd sans barres de sécurité', 'Travaille avec la barre à vide'),
  X('presse', 'Presse à cuisses', 'squat', [['presse']], 0, 0, ['quadriceps', 'fessiers'], 4, ['Dos plaqué au dossier', 'Pieds au milieu du plateau', 'Garde les genoux légèrement fléchis en haut'], 'Verrouiller les genoux', 'Réduis la charge et l’amplitude'),
  X('fente', 'Fente arrière', 'fente', [], 1, 0, ['quadriceps', 'fessiers', 'ischios'], 6, ['Recule un pied, genou vers le sol', 'Poids sur le talon avant', 'Alterne les jambes'], 'Genou avant qui s’effondre vers l’intérieur', 'Tiens-toi à un mur'),
  X('step_up', 'Montée sur marche', 'fente', [['marche']], 0, 0, ['quadriceps', 'fessiers', 'mollets'], 5, ['Pied entier sur la marche', 'Monte en poussant avec la jambe du haut', 'Redescends sans bruit'], 'Rebondir sur le pied du bas', 'Choisis une marche plus basse'),
  X('pont', 'Pont fessier', 'hanche', [], 0, 0, ['fessiers', 'ischios'], 4, ['Pieds à plat, près des fesses', 'Monte le bassin, serre les fessiers', 'Tiens une seconde en haut'], 'Creuser le bas du dos', 'Monte moins haut'),
  X('rdl', 'Soulevé roumain haltères', 'hanche', [['halteres'], ['kettlebell'], ['sac']], 1, 0, ['ischios', 'fessiers', 'dos'], 5, ['Recule les hanches, dos plat', 'Charge qui frôle les jambes', 'Remonte en serrant les fessiers'], 'Arrondir le dos', 'Travaille sans charge, mains sur les cuisses'),
  X('swing', 'Swing kettlebell', 'hanche', [['kettlebell']], 2, 1, ['fessiers', 'ischios', 'dos', 'coeur'], 2, ['Le mouvement vient des hanches', 'Bras relâchés', 'Gaine en haut'], 'Tirer avec les bras', 'Fais des soulevés roumains'),
  X('pompe_mur', 'Pompes au mur', 'pousse_h', [], 0, 0, ['pectoraux', 'epaules', 'bras'], 3.5, ['Corps droit de la tête aux talons', 'Mains à hauteur de poitrine', 'Approche la poitrine du mur'], 'Cambrer le dos', 'Rapproche tes pieds du mur'),
  X('pompe_inclinee', 'Pompes inclinées', 'pousse_h', [['chaise'], ['banc'], ['marche']], 0, 0, ['pectoraux', 'epaules', 'bras', 'abdos'], 3.5, ['Appui stable, calé contre un mur', 'Coudes à 45 degrés du corps', 'Corps gainé en bloc'], 'Utiliser une chaise qui glisse', 'Reviens aux pompes au mur'),
  X('pompe_genoux', 'Pompes sur les genoux', 'pousse_h', [], 1, 0, ['pectoraux', 'epaules', 'bras'], 3.5, ['Genoux sur un tapis', 'Ligne droite des genoux à la tête', 'Descends la poitrine entre les mains'], 'Laisser tomber les hanches', 'Reviens aux pompes au mur'),
  X('pompe', 'Pompes', 'pousse_h', [], 2, 0, ['pectoraux', 'epaules', 'bras', 'abdos'], 3.5, ['Mains un peu plus larges que les épaules', 'Fessiers et abdos serrés', 'Amplitude complète'], 'Bassin qui s’affaisse', 'Pose les genoux'),
  X('dc_halteres', 'Développé couché haltères', 'pousse_h', [['halteres', 'banc']], 0, 0, ['pectoraux', 'epaules', 'bras'], 4, ['Omoplates serrées sur le banc', 'Descends jusqu’à la ligne de poitrine', 'Pousse au-dessus des épaules'], 'Coudes écartés à 90 degrés', 'Prends plus léger'),
  X('dc_barre', 'Développé couché barre', 'pousse_h', [['barre', 'banc', 'rack']], 2, 0, ['pectoraux', 'epaules', 'bras'], 4, ['Pieds ancrés au sol', 'Barre contrôlée jusqu’à la poitrine', 'Demande une parade'], 'S’entraîner lourd seul', 'Passe aux haltères'),
  X('dev_epaules', 'Développé épaules', 'pousse_v', [['halteres']], 1, 0, ['epaules', 'bras'], 4, ['Abdos serrés, côtes basses', 'Pousse droit au-dessus de la tête', 'Redescends à hauteur d’oreilles'], 'Cambrer pour pousser', 'Fais-le un bras à la fois'),
  X('elevation', 'Élévations latérales', 'pousse_v', [['halteres'], ['bouteilles']], 0, 0, ['epaules'], 4, ['Coudes à peine fléchis', 'Monte jusqu’à l’horizontale', 'Freine la descente'], 'Balancer le corps', 'Prends des bouteilles d’eau'),
  X('pike', 'Pompes carpées', 'pousse_v', [], 2, 0, ['epaules', 'bras'], 4, ['Hanches hautes, corps en V', 'Tête vers le sol entre les mains', 'Repousse fort'], 'Transformer le geste en pompe classique', 'Fais des pompes inclinées'),
  X('rowing', 'Rowing penché', 'tire_h', [['halteres'], ['kettlebell'], ['barre'], ['sac']], 0, 0, ['dos', 'bras'], 4, ['Buste incliné, dos plat', 'Tire les coudes vers les hanches', 'Serre les omoplates'], 'Tirer avec les épaules', 'Appuie une main sur une chaise'),
  X('tirage_sol', 'Tirage au sol', 'tire_h', [], 0, 0, ['dos', 'epaules', 'fessiers'], 4, ['Allongé sur le ventre, poitrine décollée', 'Tire les coudes vers les côtes', 'Regard vers le sol'], 'Casser la nuque vers l’arrière', 'Garde les pieds au sol'),
  X('band_pull', 'Écarté à l’élastique', 'tire_h', [['elastique']], 0, 0, ['dos', 'epaules'], 3.5, ['Bras tendus devant toi', 'Ouvre jusqu’à la poitrine', 'Retour lent'], 'Hausser les épaules', 'Prends un élastique plus souple'),
  X('tirage_assis', 'Rowing poulie assis', 'tire_h', [['poulie']], 0, 0, ['dos', 'bras'], 4, ['Buste droit et fixe', 'Poignée vers le nombril', 'Étire sans arrondir'], 'Se balancer', 'Réduis la charge'),
  X('tirage_haut', 'Tirage vertical', 'tire_v', [['poulie']], 0, 0, ['dos', 'bras'], 4, ['Cuisses calées', 'Barre vers le haut de la poitrine', 'Coudes vers le bas'], 'Tirer derrière la nuque', 'Réduis la charge'),
  X('traction', 'Tractions', 'tire_v', [['traction']], 2, 0, ['dos', 'bras', 'abdos'], 4, ['Épaules basses avant de tirer', 'Poitrine vers la barre', 'Descente complète et lente'], 'Donner des coups de jambes', 'Fais seulement la descente, en 5 secondes'),
  X('curl', 'Curl biceps', 'bras', [['halteres'], ['bouteilles'], ['sac']], 0, 0, ['bras'], 4, ['Coudes collés au corps', 'Monte sans élan', 'Descends en 2 secondes'], 'Se pencher en arrière', 'Alterne les bras'),
  X('triceps', 'Extension triceps', 'bras', [['halteres'], ['bouteilles']], 0, 0, ['bras'], 4, ['Coudes pointés vers le haut', 'Descends derrière la tête', 'Tends sans claquer les coudes'], 'Écarter les coudes', 'Assieds-toi sur une chaise'),
  X('planche_genoux', 'Planche sur les genoux', 'tronc', [], 0, 0, ['abdos', 'epaules'], 4, ['Coudes sous les épaules', 'Bassin aligné', 'Respire calmement'], 'Retenir sa respiration', 'Tiens moins longtemps', true),
  X('planche', 'Planche', 'tronc', [], 1, 0, ['abdos', 'epaules', 'fessiers'], 4, ['Coudes sous les épaules', 'Fessiers serrés', 'Pousse le sol'], 'Creuser le dos', 'Pose les genoux', true),
  X('dead_bug', 'Dead bug', 'tronc', [], 0, 0, ['abdos'], 6, ['Bas du dos collé au sol', 'Bras et jambe opposés', 'Souffle en tendant'], 'Décoller le bas du dos', 'Bouge seulement les jambes'),
  X('crunch', 'Crunch', 'tronc', [], 0, 0, ['abdos'], 3.5, ['Décolle seulement les omoplates', 'Regard vers le plafond', 'Souffle en montant'], 'Tirer sur la nuque', 'Croise les bras sur la poitrine'),
  X('bird_dog', 'Bird dog', 'tronc', [], 0, 0, ['abdos', 'dos', 'fessiers'], 6, ['À quatre pattes, dos plat', 'Tends bras et jambe opposés', 'Bassin immobile'], 'Tourner les hanches', 'Tends seulement la jambe'),
  X('mollets', 'Montées sur pointes', 'mollets', [], 0, 0, ['mollets'], 3, ['Monte le plus haut possible', 'Marque une pause', 'Descends lentement'], 'Rebondir en bas', 'Tiens-toi à un mur'),
  X('marche_place', 'Marche genoux hauts', 'cardio', [], 0, 0, ['coeur', 'quadriceps', 'abdos'], 1.8, ['Monte les genoux à hauteur de hanches', 'Balance les bras', 'Garde le dos droit'], 'Taper fort du pied', 'Lève les genoux moins haut', true),
  X('jack_pas', 'Jack sans saut', 'cardio', [], 0, 0, ['coeur', 'epaules', 'mollets'], 2.4, ['Un pas de côté, bras en haut', 'Reviens au centre', 'Rythme constant'], 'Verrouiller les genoux', 'Lève les bras à mi-hauteur', true),
  X('boxe', 'Boxe dans le vide', 'cardio', [], 0, 0, ['coeur', 'epaules', 'abdos'], 1.6, ['Garde haute, menton rentré', 'Tourne les hanches à chaque coup', 'Souffle en frappant'], 'Tendre le coude à fond', 'Ralentis la cadence', true),
  X('velo', 'Vélo', 'cardio', [['velo']], 0, 0, ['coeur', 'quadriceps', 'mollets'], 1.2, ['Selle à hauteur de hanche', 'Genou à peine fléchi en bas', 'Tu dois pouvoir parler'], 'Selle trop basse', 'Baisse la résistance', true),
  X('tapis', 'Marche sur tapis', 'cardio', [['tapis']], 0, 0, ['coeur', 'mollets', 'fessiers'], 1.2, ['Pente de 2 à 6 %', 'Lâche les barres', 'Grandes foulées'], 'S’accrocher aux poignées', 'Remets la pente à zéro', true),
  X('climber', 'Mountain climbers', 'cardio', [], 1, 1, ['coeur', 'abdos', 'epaules'], 1.4, ['Épaules au-dessus des mains', 'Genou vers la poitrine', 'Bassin bas'], 'Lever les fesses', 'Pose les mains sur une chaise', true),
  X('jack', 'Jumping jacks', 'cardio', [], 1, 2, ['coeur', 'mollets', 'epaules'], 1.1, ['Réception souple', 'Bras complets', 'Respire régulièrement'], 'Atterrir jambes raides', 'Fais la version sans saut', true),
  X('corde', 'Corde à sauter', 'cardio', [['corde']], 1, 2, ['coeur', 'mollets'], .6, ['Petits sauts', 'Les poignets tournent la corde', 'Coudes près du corps'], 'Sauter trop haut', 'Mime le geste sans corde', true),
  X('burpee', 'Burpees', 'cardio', [], 2, 2, ['coeur', 'pectoraux', 'quadriceps'], 4.5, ['Mains au sol, pieds en arrière', 'Reviens accroupi', 'Saute bras tendus'], 'Laisser le dos s’effondrer', 'Supprime le saut', true),
  X('ange', 'Anges debout', 'posture', [], 0, 0, ['dos', 'epaules'], 5, ['Dos, fesses et tête contre le mur', 'Glisse les bras vers le haut', 'Côtes basses, sans cambrer'], 'Décoller le bas du dos', 'Avance un peu les pieds', true),
  X('nuque', 'Rentrée de menton', 'posture', [], 0, 0, ['dos'], 5, ['Regard à l’horizontale', 'Recule la tête, comme un tiroir', 'Tiens deux secondes, relâche'], 'Baisser ou lever le menton', 'Fais-le allongé sur le dos', true),
  X('cobra', 'Cobra doux', 'posture', [], 0, 0, ['dos', 'abdos'], 6, ['Allongé sur le ventre, mains sous les épaules', 'Ouvre la poitrine vers l’avant', 'Hanches au sol, épaules basses'], 'Forcer dans le bas du dos', 'Reste sur les avant-bras', true),
  X('ciel', 'Étirement vers le ciel', 'posture', [], 0, 0, ['dos', 'epaules', 'mollets'], 5, ['Doigts croisés, paumes vers le haut', 'Monte sur la pointe des pieds', 'Grandis-toi en soufflant'], 'Cambrer pour monter plus haut', 'Garde les talons au sol', true),
  X('suspension', 'Suspension à la barre', 'posture', [['traction']], 1, 0, ['dos', 'epaules', 'bras'], 6, ['Prise ferme, bras tendus', 'Épaules actives, loin des oreilles', 'Respire lentement'], 'Lâcher la barre d’un coup', 'Garde la pointe des pieds au sol', true),
  X('chat_vache', 'Chat-vache', 'mobilite', [], 0, 0, ['dos', 'abdos'], 5, ['Mains sous les épaules', 'Arrondis en soufflant', 'Creuse en inspirant'], 'Aller trop vite', 'Réduis l’amplitude', true),
  X('enfant', 'Posture de l’enfant', 'mobilite', [], 0, 0, ['dos', 'epaules'], 7, ['Fesses vers les talons', 'Bras loin devant', 'Relâche la nuque'], 'Forcer sur les genoux', 'Mets un coussin sous les fesses', true),
  X('psoas', 'Étirement de hanche', 'mobilite', [], 0, 0, ['quadriceps', 'fessiers'], 7, ['Genou arrière sur un tapis', 'Avance le bassin', 'Change de côté à mi-temps'], 'Cambrer le dos', 'Reste debout, une main au mur', true),
  X('flexion', 'Flexion avant', 'mobilite', [], 0, 0, ['ischios', 'dos'], 7, ['Genoux souples', 'Laisse pendre les bras', 'Souffle longuement'], 'Donner des à-coups', 'Pose les mains sur une chaise', true),
]
export const EX = Object.fromEntries(EXERCISES.map((e) => [e.id, e])) as Record<string, Exercise>

export const PATTERN_NAMES: Record<Pattern, string> = {
  squat: 'Jambes', fente: 'Jambes', hanche: 'Hanches et fessiers', pousse_h: 'Poussée', pousse_v: 'Épaules', tire_h: 'Tirage', tire_v: 'Tirage',
  bras: 'Bras', tronc: 'Abdos et gainage', mollets: 'Mollets', cardio: 'Cardio', mobilite: 'Mobilité', posture: 'Posture',
}

export interface Equip { id: string; name: string; gymOnly?: boolean; words: string[]; labels?: string[] }
export const EQUIPMENT: Equip[] = [
  { id: 'chaise', name: 'Chaise solide', words: ['chaise', 'tabouret', 'fauteuil'], labels: ['chair', 'bench', 'throne'] },
  { id: 'sac', name: 'Sac à dos à lester', words: ['sac a dos', 'sac'], labels: ['backpack'] },
  { id: 'bouteilles', name: 'Bouteilles d’eau', words: ['bouteille', 'bidon'], labels: ['water bottle', 'water jug', 'pop bottle', 'wine bottle'] },
  { id: 'marche', name: 'Marche ou escalier', words: ['marche', 'escalier', 'step'], labels: ['banister'] },
  { id: 'halteres', name: 'Haltères', words: ['haltere', 'dumbbell'], labels: ['dumbbell'] },
  { id: 'kettlebell', name: 'Kettlebell', words: ['kettlebell', 'girya'] },
  { id: 'elastique', name: 'Élastique', words: ['elastique', 'bande'] },
  { id: 'corde', name: 'Corde à sauter', words: ['corde'] },
  { id: 'traction', name: 'Barre de traction', words: ['traction', 'barre fixe'], labels: ['horizontal bar', 'parallel bars'] },
  { id: 'banc', name: 'Banc', words: ['banc'] },
  { id: 'barre', name: 'Barre et poids', words: ['barre olympique', 'barre et poids', 'barre de musculation', 'barbell', 'disques'], labels: ['barbell'] },
  { id: 'rack', name: 'Rack avec sécurités', words: ['rack', 'cage'] },
  { id: 'velo', name: 'Vélo', words: ['velo', 'bicyclette'], labels: ['mountain bike', 'bicycle'] },
  { id: 'tapis', name: 'Tapis de course', words: ['tapis de course', 'tapis roulant'], labels: ['treadmill'] },
  { id: 'poulie', name: 'Poulie', words: ['poulie', 'cable'] },
  { id: 'presse', name: 'Presse à cuisses', words: ['presse'] },
]
export const GYM_SET = ['chaise', 'marche', 'halteres', 'kettlebell', 'elastique', 'corde', 'traction', 'banc', 'barre', 'rack', 'velo', 'tapis', 'poulie', 'presse']

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export function parseEquipment(text: string) {
  const known = new Set<string>(), unknown: string[] = []
  for (const part of text.split(/[,;\n]| et /).map((x) => x.trim()).filter(Boolean)) {
    const p = plain(part)
    let best: Equip | undefined, len = 0
    for (const e of EQUIPMENT) for (const w of e.words) if (p.includes(w) && w.length > len) { best = e; len = w.length }
    best ? known.add(best.id) : unknown.push(part)
  }
  return { known: [...known], unknown }
}
export const available = (e: Exercise, equip: string[]) => e.needs.length === 0 || e.needs.some((set) => set.every((n) => equip.includes(n)))
