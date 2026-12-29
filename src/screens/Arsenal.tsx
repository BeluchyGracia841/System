import { load3d } from '../three/load'
import { lazy, Suspense, useEffect, useState } from 'react'
import { available, EQUIPMENT, EXERCISES, PATTERN_NAMES, type Exercise } from '../data/exercises'
import { m, t } from '../i18n'
import type { State } from '../engine/types'
import { auraColor, Chip, Modal } from '../ui/kit'
const Viewer = lazy(load3d)
const GROUPS = [...new Set(EXERCISES.map((e) => PATTERN_NAMES[e.pattern]))]

function Thumb({ e, color }: { e: Exercise; color: string }) {
  const [src, set] = useState<string>()
  useEffect(() => { let on = true; const id = setTimeout(() => import('../three/stage').then((q) => on && set(q.thumb(e.id, color, e.muscles))).catch(() => {}), 30 + EXERCISES.indexOf(e) * 25); return () => { on = false; clearTimeout(id) } }, [e, color])
  return <span className="th">{src && <img src={src} alt="" />}</span>
}
export default function Arsenal({ s, onEquip }: { s: State; onEquip: () => void }) {
  const p = s.profile!, color = auraColor(s), [mine, setMine] = useState(true), [g, setG] = useState(''), [sel, setSel] = useState<Exercise>()
  const l = EXERCISES.filter((e) => (!mine || available(e, p.equipment)) && (!g || PATTERN_NAMES[e.pattern] === g))
  return <div className="lib">
    <header className="lib-h"><div><h1>Arsenal</h1><p>{m('{0} mouvements en 3D. Les zones orange travaillent.', l.length)}</p></div><button className="btn ghost" onClick={onEquip}>{m('Mon matériel ({0})', p.equipment.length)}</button></header>
    <div className="chips"><Chip on={mine} onClick={() => setMine(!mine)}>Avec mon matériel</Chip>{GROUPS.map((x) => <Chip key={x} on={g === x} onClick={() => setG(g === x ? '' : x)}>{x}</Chip>)}</div>
    <div className="lib-g">{l.map((e) => <button key={e.id} onClick={() => setSel(e)}><Thumb e={e} color={color} /><b>{e.name}</b><small>{['Débutant', 'Intermédiaire', 'Avancé'][e.level]}</small></button>)}</div>
    {!l.length && <p>Aucun mouvement avec ce filtre.</p>}
    {sel && <Modal title={sel.name} onClose={() => setSel(undefined)}><div className="mv"><Suspense fallback={null}><Viewer exercise={sel.id} muscles={sel.muscles} accent={color} label={sel.name} /></Suspense></div><p className="tag">{sel.muscles.map((q) => t(({ quadriceps: 'Cuisses', fessiers: 'Fessiers', ischios: 'Arrière des cuisses', mollets: 'Mollets', pectoraux: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', bras: 'Bras', abdos: 'Abdos', coeur: 'Cœur' })[q])).join(' · ')}</p><ul className="cues">{sel.cues.map((c) => <li key={c}>{c}</li>)}</ul><p><b>À éviter :</b> <span>{sel.avoid}</span></p><p><b>Plus facile :</b> <span>{sel.easier}</span></p>{sel.needs.length > 0 && <p className="note">{t('Matériel :')} {sel.needs.map((n) => n.map((x) => t(EQUIPMENT.find((q) => q.id === x)!.name)).join(' + ')).join(' / ')}</p>}</Modal>}
  </div>
}
