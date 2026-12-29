import { useEffect, useState } from 'react'
import { sfx } from '../engine/coach'
import type { SysMsg } from '../engine/types'
import { Body } from './kit'

/** Scène d'éveil : le Système se présente ligne par ligne, puis le Joueur apparaît. */
export default function Awakening({ msg, color, onDone }: { msg: SysMsg; color: string; onDone: () => void }) {
  const [n, setN] = useState(0), all = n > msg.lines.length
  useEffect(() => { if (all) return; const id = setTimeout(() => { setN(n + 1); n < msg.lines.length ? sfx.open() : sfx.arise() }, n ? 1300 : 700); return () => clearTimeout(id) }, [n, all, msg])
  return <div className="awake" onClick={() => !all && setN(msg.lines.length + 1)}>
    {all && <div className="awake-f"><Body color={color} front={false} label="Ton personnage" /></div>}
    <div className="awake-t" aria-live="polite">{msg.lines.slice(0, n).map((l, i) => <p key={i}>{l}</p>)}{all && <><h1>{msg.title}</h1><button className="btn big" autoFocus onClick={onDone}>Commencer l’ascension</button></>}</div>
  </div>
}
