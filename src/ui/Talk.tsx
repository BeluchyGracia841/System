import { Volume2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { speakAll } from '../engine/coach'
import { hush } from '../lib/voice'
import type { State } from '../engine/types'
import { auraColor, Body } from './kit'

/** L'avatar parle : les phrases apparaissent une par une, lues à voix haute si la voix est active. */
export default function Talk({ s, lines, auto = true, face = true, children }: { s: State; lines: string[]; auto?: boolean; face?: boolean; children?: ReactNode }) {
  const [n, setN] = useState(1), key = lines.join('|')
  useEffect(() => { setN(1); if (auto) speakAll(lines); return () => { if (auto) hush() } }, [key]) // eslint-disable-line
  useEffect(() => { if (n >= lines.length) return; const id = setTimeout(() => setN(n + 1), 1500); return () => clearTimeout(id) }, [n, key]) // eslint-disable-line
  return <div className={`talk ${face ? '' : 'solo'}`}>
    {face && <Body bust front={false} color={auraColor(s)} label="Ton avatar" />}
    <div className="bubble" onClick={() => setN(lines.length)}><div aria-live="polite">{lines.slice(0, n).map((l, i) => <p key={i}>{l}</p>)}</div>
      {n < lines.length ? <span className="dots3" aria-hidden="true"><i /><i /><i /></span> : <button className="icon" aria-label="Écouter" onClick={(e) => { e.stopPropagation(); speakAll(lines, true) }}><Volume2 /></button>}</div>
    {children}
  </div>
}
