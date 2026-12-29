import { useState } from 'react'
import { EQUIPMENT, parseEquipment } from '../data/exercises'
import { AVOID, CAT_NAMES, FOODS, type Cat } from '../data/foods'
import { suggested } from '../engine/nutrition'
import { m } from '../i18n'
import type { Profile } from '../engine/types'
import { putPhoto } from '../lib/photos'
import { detectEquipment } from '../lib/vision'
import { Chip, Photo, PhotoInput } from './kit'

type P = { p: Profile; set: (o: Partial<Profile>) => void }
export const toggle = <X,>(l: X[], x: X) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x])
export const DAYS = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Jeu'], [5, 'Ven'], [6, 'Sam'], [0, 'Dim']] as const

export function EquipmentForm({ p, set }: P) {
  const [txt, setTxt] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const readText = () => { const r = parseEquipment(txt); set({ equipment: [...new Set([...p.equipment, ...r.known])], customEquipment: [...new Set([...p.customEquipment, ...r.unknown])] }); setMsg(r.unknown.length ? m('Non reconnu, noté à part : {0}.', r.unknown.join(', ')) : r.known.length ? 'Matériel ajouté.' : ''); setTxt('') }
  const photo = async (d: string) => {
    setBusy(true); setMsg('Analyse de la photo…')
    const id = await putPhoto(d)
    try { const f = await detectEquipment(d); set({ equipment: [...new Set([...p.equipment, ...f])], equipmentPhotos: [...p.equipmentPhotos, id] }); setMsg(f.length ? m('Reconnu : {0}. Vérifie et corrige si besoin.', f.map((x) => EQUIPMENT.find((e) => e.id === x)!.name)) : 'Rien de reconnu avec certitude. Photo gardée : coche le matériel toi-même.') }
    catch (e) { set({ equipmentPhotos: [...p.equipmentPhotos, id] }); setMsg((e as Error).message) }
    setBusy(false)
  }
  return <>
    <div className="chips">{EQUIPMENT.map((e) => <Chip key={e.id} on={p.equipment.includes(e.id)} onClick={() => set({ equipment: toggle(p.equipment, e.id) })}>{e.name}</Chip>)}</div>
    <form className="row" onSubmit={(e) => { e.preventDefault(); readText() }}><input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Ex. : 2 haltères de 5 kg, une corde" aria-label="Écrire mon matériel" /><button className="btn ghost" disabled={!txt.trim()}>Ajouter</button></form>
    <div className="thumbs">{p.equipmentPhotos.map((id) => <Photo key={id} id={id} alt="Photo de matériel" />)}<PhotoInput label="Photo du matériel" onPhoto={photo} disabled={busy} /></div>
    <p className="note" aria-live="polite">{msg || 'Aucun matériel ? Le Système te construit un plan au poids du corps.'}</p>
    {p.customEquipment.length > 0 && <div className="chips">{p.customEquipment.map((c) => <Chip key={c} on onClick={() => set({ customEquipment: p.customEquipment.filter((x) => x !== c) })}>{c} ×</Chip>)}</div>}
  </>
}
export function FoodForm({ p, set }: P) {
  return <>
    <h3>Ce que tu ne manges pas</h3>
    <div className="chips">{AVOID.map(([id, n]) => <Chip key={id} on={p.avoid.includes(id)} onClick={() => set({ avoid: toggle(p.avoid, id) })}>{n}</Chip>)}</div>
    <h3>Ton budget</h3>
    <div className="chips">{([1, 2, 3] as const).map((b) => <Chip key={b} on={p.budget === b} onClick={() => set({ budget: b, foods: suggested(b, p.avoid) })}>{['Serré', 'Moyen', 'Confortable'][b - 1]}</Chip>)}</div>
    <h3>Ce que tu peux te procurer</h3>
    <p className="note">Le coach compose tes repas uniquement avec ces aliments.</p>
    {(Object.keys(CAT_NAMES) as Cat[]).map((c) => <div key={c}><h4>{CAT_NAMES[c]}</h4><div className="chips">{FOODS.filter((f) => f.cat === c && !f.tags.some((t) => p.avoid.includes(t))).map((f) => <Chip key={f.id} on={p.foods.includes(f.id)} onClick={() => set({ foods: toggle(p.foods, f.id) })}>{f.name}</Chip>)}</div></div>)}
  </>
}
export function TimeForm({ p, set }: P) {
  return <>
    <h3>Jours d’entraînement</h3>
    <div className="chips">{DAYS.map(([d, n]) => <Chip key={d} on={p.days.includes(d)} onClick={() => set({ days: toggle(p.days, d) })}>{n}</Chip>)}</div>
    <p className="note">{p.days.length < 2 ? 'Choisis au moins 2 jours.' : p.days.length > 6 ? 'Garde au moins 1 jour de récupération.' : 'Les autres jours : marche et mobilité.'}</p>
    <h3>Durée d’une séance</h3>
    <div className="chips">{[20, 30, 45, 60].map((m) => <Chip key={m} on={p.minutes === m} onClick={() => set({ minutes: m })}>{m} min</Chip>)}</div>
    <div className="grid3">{([['wake', 'Réveil'], ['train', 'Entraînement'], ['sleep', 'Coucher']] as const).map(([k, n]) => <label className="field" key={k}><span>{n}</span><input type="time" value={p[k]} onChange={(e) => e.target.value && set({ [k]: e.target.value })} /></label>)}</div>
  </>
}
