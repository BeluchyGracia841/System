export type Cat = 'proteine' | 'feculent' | 'legume' | 'fruit' | 'gras' | 'laitier'
export type Look = 'grain' | 'slab' | 'chunk' | 'leaf' | 'egg' | 'bean' | 'slice' | 'bowl'
export interface Food {
  id: string; name: string; cat: Cat; kcal: number; prot: number; price: 1 | 2 | 3; tags: string[]
  look: Look; color: string; prep: string; min: number; breakfast?: boolean; unit?: [string, number]
}
const F = (id: string, name: string, cat: Cat, kcal: number, prot: number, price: 1 | 2 | 3, look: Look, color: string, min: number, prep: string, tags: string[] = [], o: Partial<Food> = {}): Food =>
  ({ id, name, cat, kcal, prot, price, tags, look, color, prep, min, ...o })
// Valeurs moyennes pour 100 g d'aliment prêt à manger (cuit quand il se mange cuit).
export const FOODS: Food[] = [
  F('oeufs', 'Œufs', 'proteine', 145, 12.5, 1, 'egg', '#fff6e0', 10, 'Cuis les œufs durs 9 min, ou à la poêle avec très peu d’huile.', ['oeuf'], { breakfast: true, unit: ['œuf', 55] }),
  F('poulet', 'Poulet sans peau', 'proteine', 165, 30, 2, 'slab', '#c98a4b', 20, 'Retire la peau. Grille ou mijote le poulet jusqu’à ce que le jus soit clair.', ['viande']),
  F('dinde', 'Dinde', 'proteine', 150, 29, 2, 'slab', '#d0a070', 15, 'Saisis la dinde à la poêle, puis termine à feu doux.', ['viande']),
  F('boeuf', 'Bœuf maigre', 'proteine', 190, 28, 3, 'slab', '#7a3b2a', 15, 'Coupe le bœuf en lamelles et saisis-le à feu vif.', ['viande']),
  F('porc', 'Porc maigre', 'proteine', 195, 27, 2, 'slab', '#c07a58', 25, 'Retire le gras visible. Cuis le porc à cœur.', ['viande', 'porc']),
  F('poisson', 'Poisson frais', 'proteine', 120, 23, 2, 'slab', '#cfd6d2', 15, 'Cuis le poisson vapeur, grillé ou en court-bouillon, pas frit.', ['poisson']),
  F('thon', 'Thon en boîte au naturel', 'proteine', 115, 26, 2, 'chunk', '#c79b86', 2, 'Égoutte le thon.', ['poisson']),
  F('sardines', 'Sardines', 'proteine', 190, 24, 1, 'slab', '#8d9aa5', 3, 'Égoutte l’huile des sardines.', ['poisson']),
  F('lentilles', 'Lentilles', 'proteine', 116, 9, 1, 'bean', '#7d5a34', 25, 'Cuis les lentilles 25 min à l’eau avec ail et oignon.'),
  F('haricots', 'Haricots rouges ou noirs', 'proteine', 127, 8.7, 1, 'bean', '#5d1f22', 60, 'Trempe les haricots la veille, puis cuis-les jusqu’à ce qu’ils soient tendres.'),
  F('poischiches', 'Pois chiches', 'proteine', 164, 8.9, 1, 'bean', '#dcb96f', 10, 'Rince les pois chiches cuits et réchauffe-les avec des épices.'),
  F('tofu', 'Tofu', 'proteine', 130, 14, 2, 'chunk', '#f0e8d2', 10, 'Coupe le tofu en dés et dore-le à la poêle.', ['soja']),
  F('yaourt', 'Yaourt nature', 'laitier', 62, 4.5, 1, 'bowl', '#f7f5f0', 1, 'Sers le yaourt sans sucre ajouté.', ['lactose'], { breakfast: true }),
  F('fromageblanc', 'Fromage blanc', 'laitier', 75, 8, 2, 'bowl', '#fbf9f4', 1, 'Sers le fromage blanc nature.', ['lactose'], { breakfast: true }),
  F('lait', 'Lait demi-écrémé', 'laitier', 47, 3.3, 1, 'bowl', '#ffffff', 1, 'Verse le lait, sans sucre.', ['lactose'], { breakfast: true }),
  F('riz', 'Riz', 'feculent', 130, 2.7, 1, 'grain', '#f4efe2', 18, 'Rince le riz et cuis-le à l’eau. Pèse-le cuit.'),
  F('pates', 'Pâtes', 'feculent', 150, 5.5, 1, 'grain', '#e8c873', 10, 'Cuis les pâtes al dente et égoutte-les.', ['gluten']),
  F('patatedouce', 'Patate douce', 'feculent', 86, 1.6, 1, 'chunk', '#d9762e', 25, 'Cuis la patate douce au four ou à la vapeur.', [], { breakfast: true }),
  F('pommedeterre', 'Pommes de terre', 'feculent', 86, 2, 1, 'chunk', '#e5cf8a', 25, 'Cuis les pommes de terre à l’eau ou au four, pas en frites.'),
  F('plantain', 'Banane plantain', 'feculent', 122, 1, 1, 'slice', '#e2b13c', 15, 'Fais bouillir ou griller la plantain, pas frire.', [], { breakfast: true }),
  F('manioc', 'Manioc', 'feculent', 160, 1.4, 1, 'chunk', '#f2ead4', 30, 'Épluche le manioc et cuis-le longtemps à l’eau.'),
  F('igname', 'Igname', 'feculent', 118, 1.5, 1, 'chunk', '#efe0c0', 25, 'Cuis l’igname à l’eau.'),
  F('semoule', 'Semoule ou couscous', 'feculent', 112, 3.8, 1, 'grain', '#ecd08c', 6, 'Verse de l’eau bouillante, couvre 5 min et égraine.', ['gluten']),
  F('mais', 'Maïs moulu ou polenta', 'feculent', 85, 2, 1, 'bowl', '#f0c84a', 15, 'Cuis le maïs moulu à l’eau en remuant.', [], { breakfast: true }),
  F('avoine', 'Flocons d’avoine', 'feculent', 375, 13, 1, 'bowl', '#d8c19a', 5, 'Cuis l’avoine 5 min avec de l’eau ou du lait.', ['gluten'], { breakfast: true }),
  F('pain', 'Pain complet', 'feculent', 245, 9, 1, 'slice', '#a8743f', 2, 'Fais griller le pain, sans beurre.', ['gluten'], { breakfast: true, unit: ['tranche', 35] }),
  F('brocoli', 'Brocoli', 'legume', 35, 2.8, 2, 'leaf', '#3f8f46', 8, 'Cuis le brocoli vapeur 6 à 8 min.'),
  F('epinards', 'Épinards ou feuilles vertes', 'legume', 25, 2.9, 1, 'leaf', '#2f7a3a', 5, 'Fais tomber les feuilles à la poêle avec de l’ail.'),
  F('chou', 'Chou', 'legume', 25, 1.3, 1, 'leaf', '#b6d58a', 12, 'Émince le chou, cru en salade ou sauté.'),
  F('carottes', 'Carottes', 'legume', 38, .9, 1, 'slice', '#ef7f24', 12, 'Sers les carottes râpées crues ou à la vapeur.'),
  F('tomates', 'Tomates', 'legume', 18, .9, 1, 'slice', '#d8392c', 2, 'Coupe les tomates et ajoute sel, citron et herbes.'),
  F('concombre', 'Concombre', 'legume', 14, .7, 1, 'slice', '#a7d38a', 2, 'Coupe le concombre en rondelles.'),
  F('gombo', 'Gombo', 'legume', 30, 1.9, 1, 'slice', '#5f9a3c', 12, 'Fais sauter le gombo avec tomate et oignon.'),
  F('courgette', 'Courgette', 'legume', 18, 1.2, 1, 'slice', '#8fbf5a', 8, 'Poêle la courgette avec très peu d’huile.'),
  F('haricotsverts', 'Haricots verts', 'legume', 32, 1.9, 1, 'leaf', '#4b9a45', 10, 'Cuis les haricots verts 10 min à l’eau salée.'),
  F('salade', 'Salade verte', 'legume', 16, 1.3, 1, 'leaf', '#79b84a', 3, 'Lave la salade et assaisonne au citron.'),
  F('banane', 'Banane', 'fruit', 90, 1.1, 1, 'slice', '#f3dc78', 0, 'Coupe la banane.', [], { breakfast: true, unit: ['banane', 110] }),
  F('pomme', 'Pomme', 'fruit', 53, .3, 1, 'chunk', '#d64a3a', 0, 'Mange la pomme avec la peau.', [], { breakfast: true, unit: ['pomme', 150] }),
  F('orange', 'Orange', 'fruit', 47, .9, 1, 'chunk', '#f59324', 0, 'Mange l’orange entière, pas en jus.', [], { breakfast: true, unit: ['orange', 150] }),
  F('mangue', 'Mangue', 'fruit', 62, .7, 1, 'chunk', '#f6a723', 0, 'Coupe la mangue en dés.', [], { breakfast: true }),
  F('papaye', 'Papaye', 'fruit', 43, .5, 1, 'chunk', '#f2793a', 0, 'Coupe la papaye en dés.', [], { breakfast: true }),
  F('ananas', 'Ananas', 'fruit', 50, .5, 2, 'chunk', '#f5d742', 0, 'Coupe l’ananas en morceaux.', [], { breakfast: true }),
  F('avocat', 'Avocat', 'gras', 160, 2, 2, 'slice', '#a6c25c', 1, 'Coupe l’avocat en tranches.', [], { breakfast: true }),
  F('arachide', 'Beurre d’arachide', 'gras', 600, 24, 1, 'bowl', '#b8803f', 0, 'Mesure le beurre d’arachide, ne mange pas au pot.', ['arachide'], { breakfast: true }),
  F('noix', 'Noix ou amandes', 'gras', 620, 18, 3, 'bean', '#b88a56', 0, 'Pèse une petite poignée de noix.', ['noix'], { breakfast: true }),
  F('huileolive', 'Huile d’olive ou végétale', 'gras', 900, 0, 1, 'bowl', '#d9c24a', 0, 'Mesure l’huile à la cuillère, jamais au goulot.'),
]
export const FOOD = Object.fromEntries(FOODS.map((f) => [f.id, f])) as Record<string, Food>
export const CAT_NAMES: Record<Cat, string> = { proteine: 'Protéines', feculent: 'Féculents', legume: 'Légumes', fruit: 'Fruits', gras: 'Bons gras', laitier: 'Produits laitiers' }
export const AVOID = [['porc', 'Porc'], ['viande', 'Viande'], ['poisson', 'Poisson'], ['oeuf', 'Œufs'], ['lactose', 'Lactose'], ['gluten', 'Gluten'], ['arachide', 'Arachide'], ['noix', 'Fruits à coque'], ['soja', 'Soja']] as const
export const FORBIDDEN = ['Sodas, jus et boissons sucrées', 'Fritures et chips', 'Biscuits, gâteaux et bonbons', 'Alcool', 'Fast-food et charcuterie']
