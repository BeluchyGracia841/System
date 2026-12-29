import { load3d } from '../three/load'
import { Check, RefreshCw, ShoppingBasket } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { CAT_NAMES, FOOD, FORBIDDEN } from '../data/foods'
import { currentWeight, energy, isGentle } from '../engine/body'
import { addDays } from '../engine/dates'
import { buildMeal, gaps, portion, shopping, slots } from '../engine/nutrition'
import { locale, m } from '../i18n'
import type { State } from '../engine/types'
import { today, update } from '../lib/store'
import { auraColor, Modal, Panel } from '../ui/kit'
const Viewer = lazy(load3d)

export default function Nutrition({ s, onFood }: { s: State; onFood: () => void }) {
  const t = today(s), d = s.days[t], p = s.profile!, kg = currentWeight(s), gentle = isGentle(p), e = energy(p, kg, s.kcalAdj)
  const now = new Date().toTimeString().slice(0, 5)
  const [sel, setSel] = useState(() => (d.meals.find((m) => !m.done && m.time >= now) ?? d.meals.find((m) => !m.done) ?? d.meals[0]).id)
  const [shop, setShop] = useState(false)
  const meal = d.meals.find((x) => x.id === sel)!, time = Math.max(0, ...meal.items.map((i) => FOOD[i.food].min)), open = d.status !== 'excused'
  const mark = (free = false) => update((x) => { const y = x.days[t].meals.find((z) => z.id === sel)!; y.done = !y.done; if (free) { y.free = true; x.freeMeal-- } const q = x.days[t].quests.find((z) => z.id === 'meals')!; q.cur = x.days[t].meals.filter((z) => z.done).length })
  const swap = () => update((x) => { const y = x.days[t], i = y.meals.findIndex((z) => z.id === sel), sl = slots(p).find((z) => z.id === sel); if (sl) y.meals[i] = buildMeal(p, kg, s.kcalAdj, t, { ...sl, time: y.meals[i].time }, y.meals[i].variant + 1) })
  const paid = d.quests.find((q) => q.id === 'meals')!.paid
  return <div className="cols">
    <div className="col">
      <nav className="meals" aria-label="Repas du jour">{d.meals.map((x) => <button key={x.id} aria-pressed={x.id === sel} className={x.id === sel ? 'on' : ''} onClick={() => setSel(x.id)}><time>{x.time}</time><span>{x.slot}</span>{x.done && <Check aria-label="Mangé" />}</button>)}</nav>
      <Panel className="meal">
        <div className="plate">{meal.items.length > 0 && <Suspense fallback={null}><Viewer plate={meal.items} accent={auraColor(s)} label="Assiette 3D" /></Suspense>}</div>
        <h1>{meal.free ? 'Repas libre utilisé' : meal.title}</h1>
        {!gentle && meal.items.length > 0 && <p className="macro"><span><b>{meal.kcal}</b> kcal</span><span><b>{meal.prot} g</b> <span>protéines</span></span><span><b>{time} min</b> <span>cuisson</span></span></p>}
        <ul className="ing">{meal.items.map((i) => <li key={i.food}><i style={{ background: FOOD[i.food].color }} /><span>{FOOD[i.food].name}</span><b>{portion(p, i)}</b></li>)}</ul>
        <h2>Préparation</h2><ol className="prep">{meal.items.map((i) => <li key={i.food}>{FOOD[i.food].prep}</li>)}</ol>
        <p className="note">Quantités pesées cuites. Mange lentement, sans écran.</p>
        {open && <div className="stack"><button className={`btn big ${meal.done ? 'ghost' : ''}`} disabled={paid || !meal.items.length} onClick={() => mark()}>{meal.done ? 'Annuler' : 'J’ai mangé ce repas'}</button>{!meal.done && <div className="row"><button className="btn ghost" onClick={swap}><RefreshCw />Changer ce repas</button><button className="btn ghost" disabled={!s.freeMeal} onClick={() => mark(true)}>{m('Repas libre ({0})', s.freeMeal)}</button></div>}</div>}
      </Panel>
    </div>
    <div className="col">
      {gaps(p).map((g) => <Panel key={g.name} tone="warn" title={m('Réserve sans {0}', g.name)}><p>{m('Trouve au moins une source : {0}.', g.ex)}</p><button className="btn ghost" onClick={onFood}>Modifier ma réserve</button></Panel>)}
      {!gentle ? <Panel title="Ordres du jour"><dl className="kv"><div><dt>Énergie</dt><dd>{e.kcal} kcal</dd></div><div><dt>Protéines</dt><dd>{e.prot} g</dd></div><div><dt>Eau</dt><dd>{e.water.toLocaleString(locale())} L</dd></div></dl><p className="note">{m('Plancher de sécurité : {0} kcal. Le Système ne descend jamais dessous. Manger moins ralentit tes résultats.', e.floor)}</p></Panel>
        : <Panel title="Ordres du jour"><p>Mange à ta faim, trois vrais repas et une collation. Ta main sert de mesure. Aucun compte de calories.</p><p>{m('Eau : {0} L.', e.water)}</p></Panel>}
      {!gentle && <Panel title="Interdits de la semaine"><ul className="ban">{FORBIDDEN.map((f) => <li key={f}>{f}</li>)}</ul><p className="note">Seule exception : un repas libre, gagné par tes résultats.</p></Panel>}
      <button className="btn ghost" onClick={() => setShop(true)}><ShoppingBasket />Liste de courses, 7 jours</button>
      <button className="btn ghost" onClick={onFood}>Modifier ma réserve</button>
    </div>
    {shop && <Modal title="Courses pour 7 jours" onClose={() => setShop(false)}><ul className="ing">{shopping(p, kg, s.kcalAdj, Array.from({ length: 7 }, (_, i) => addDays(t, i + 1))).map(({ food, grams }) => <li key={food.id}><i style={{ background: food.color }} /><span>{food.name} <small>{CAT_NAMES[food.cat]}</small></span><b>{food.unit ? m('{0} × {1}', Math.ceil(grams / food.unit[1]), food.unit[0]) : grams >= 1000 ? `${(grams / 1000).toLocaleString(locale(), { maximumFractionDigits: 1 })} kg` : `${grams} g`}</b></li>)}</ul><p className="note">Poids cuits pour riz, pâtes et légumes secs : achète environ 2,5 fois moins en sec.</p></Modal>}
  </div>
}
