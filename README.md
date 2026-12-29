# Éveil · Le Système

Coach d'entraînement et de nutrition sur un an, sous forme de jeu : quêtes quotidiennes, exercices en 3D, repas à heure fixe et bilan mensuel. Tout reste dans le navigateur, sans compte ni base de données.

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
| `src/engine/coach.ts` | Phrases du coach |

## Données et hors-ligne

- Progression dans `localStorage`, photos dans IndexedDB. Rien n'est envoyé.
- L'app s'ouvre hors-ligne après une première visite.
- L'analyse photo télécharge une fois ses modèles depuis Google (environ 25 Mo avec le moteur). Joueur, « Préparer l'analyse photo hors-ligne ».
- Vider les données du navigateur efface tout : utiliser la sauvegarde.

## Règles de sécurité à garder

Pas de déficit calorique avant 18 ans, en cas de grossesse ou de trouble alimentaire. Jamais sous le métabolisme de base. Plan doux sans avis médical quand il est demandé. Aucune pénalité ne touche à la nourriture. L'app ne remplace pas un médecin.
