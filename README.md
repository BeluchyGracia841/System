# Éveil · Le Système

Coach d'entraînement et de nutrition sur un an, sous forme de jeu : quêtes quotidiennes, exercices en 3D, donjons, armée d'ombres, repas à heure fixe et bilan mensuel. En français, anglais, espagnol et créole haïtien. Tout reste dans le navigateur, sans compte ni base de données.

## Lancer

```
npm install
npm run dev
```

`npm test` vérifie le moteur (sécurité, plans, récompenses). `npm run build` crée la version de production dans `dist/`.

## Mettre en ligne

1. Pousse ce dossier sur GitHub.
2. Dans Vercel : Add New, Project, choisis le dépôt, Deploy. `vercel.json` contient déjà les réglages. Aucune variable d'environnement.

## Où changer quoi

| Fichier | Contenu |
|---|---|
| `src/data/exercises.ts` | Exercices, consignes, matériel |
| `src/three/anims.ts` | Mouvements 3D (positions clés) |
| `src/data/foods.ts` | Aliments, valeurs, préparation |
| `src/engine/body.ts` | Besoins, planchers de sécurité, projection |
| `src/engine/quests.ts` | Quêtes, XP, rangs, pénalités |
| `src/engine/evaluation.ts` | Notation du bilan mensuel |
| `src/engine/coach.ts` | Phrases du coach, voix et sons |
| `src/engine/game.ts` | Gardiens, compétences, classes, quêtes urgentes |
| `src/three/human.ts` | Corps et visage du personnage |
| `src/i18n/dict.ts` | Traductions |

## Avatar et thème

- `src/engine/avatar.ts` : formes par rang, humeur, souvenirs et paroles. Les souvenirs viennent de l'historique, rien n'est inventé.
- `src/engine/feats.ts` : hauts faits, rapport du lundi, lettres au futur toi.
- `src/three/human.ts` : tenues (`GEAR`), coiffures, cape, couronne.
- Couleurs, polices et formes : variables en tête de `src/styles.css`. `--sys` est la couleur d’action (aura), `--kit` l’aplat de maillot, `--p` la couleur d’un pilier.

## Traduire

Les écrans s'écrivent en français : le texte français sert de clé dans `src/i18n/dict.ts`. Pour un texte avec des valeurs : `m('Niveau {0}', n)`. `npm test` échoue si une traduction manque.

## Données et hors-ligne

- Progression dans `localStorage`, photos dans IndexedDB. Rien n'est envoyé.
- L'app s'ouvre hors-ligne après une première visite.
- L'analyse photo télécharge une fois ses modèles depuis Google (environ 25 Mo avec le moteur). Joueur, « Préparer l'analyse photo hors-ligne ».
- Vider les données du navigateur efface tout : utiliser la sauvegarde.

## Règles de sécurité à garder

Pas de déficit calorique avant 18 ans, en cas de grossesse ou de trouble alimentaire. Jamais sous le métabolisme de base. Plan doux sans avis médical quand il est demandé. Aucune pénalité ne touche à la nourriture. L'app ne remplace pas un médecin.
- L'avatar ne parle jamais de poids, et ne pousse jamais quelqu'un qui signale une douleur, une maladie ou qui va mal.

## Instructeurs, Forge et route d'un an

- Deux instructeurs originaux, dessinés et écrits pour cette app : **Sévrin, le Passeur** (donjons) et **Brakka, maître de la Forge**. Ils alternent chaque jour.
- L'instructeur du jour annonce les missions à la connexion, parle avant et après chaque séance, puis donne le rendez-vous suivant.
- **La Forge** : tous les trois jours, trois séries pour dépasser son propre record. Fermée sans accord médical.
- **Feu intérieur** : la série de jours donne jusqu'à 10 % d'XP en plus.
- **Route d'un an** : 12 chapitres, un tous les 30 jours. Les maîtres ne sourient qu'au bout, après un an et tous les objectifs remplis.
- Les reproches portent sur l'effort, jamais sur le corps. Une personne qui s'arrête par douleur n'est pas grondée.

## Trois piliers et mois de 31 jours

- **Hauteur** (posture, hanches, sommeil), **perte de poids** (marche, cardio, repas) et **musculation**. Chaque séance travaille les trois ; une priorité tourne chaque jour.
- L'app ne promet pas de faire grandir un adulte : elle mesure la posture et la taille debout, sans jamais baisser la note.
- Après chaque séance, une **vidéo 3D** du maître explique les exercices faits ce jour-là. Elle est jouée en direct sur l'appareil, donc hors ligne. Les autres quêtes proposent la leur dans un bouton.
- Un mois dure **31 jours**. Le maître demande ensuite photo, taille, poids et tests, analyse le tout sur l'appareil, puis ouvre le mois suivant.
- Photo de profil facultative : angle entre l'oreille et l'épaule. C'est une estimation, pas un avis médical.

## Voix, musique et plan

- `src/lib/voice.ts` : voix d'homme grave. Automatique prend une voix d'homme installée sur l'appareil ; sinon l'app crée la sienne, « Titan de métal ». Les voix en ligne sont exclues : aucune phrase ne quitte l'appareil.
- Titan de métal utilise [eSpeak NG](https://github.com/espeak-ng/espeak-ng), sous licence **GPL-3.0** (`public/voice/COPYING.txt`, copié au build). À vérifier avant de vendre l'app ou d'en fermer le code.
- `src/i18n/creole.ts` : réécrit le créole en sons français pour qu'il soit prononcé correctement.
- `src/lib/music.ts` : musique de combat jouée en direct, sans fichier.
- `src/engine/strength.ts` : sept prochains jours et progrès de force par exercice.
