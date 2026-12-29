import { load3d } from '../three/load'
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { speakAll } from '../engine/coach'
import { MENTORS } from '../engine/mentors'
import { nameOf, TINT } from '../engine/pillars'
import type { Shot, State } from '../engine/types'
import { EX } from '../data/exercises'
import { tr } from '../i18n'
import { hold, hush, talking } from '../lib/voice'
import { update } from '../lib/store'
const Viewer = lazy(load3d)

/** Durée d'un plan : le temps de lire la phrase à voix haute. */
const long = (t: string) => Math.max(3.4, tr(t).length / 12.5 + 1.3)
/** Petite vidéo jouée en 3D sur l'appareil : le maître parle et montre les gestes. */
export default function Film({ s, title, shots, onDone }: { s: State; title: string; shots: Shot[]; onDone: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), [i, setI] = useState(0), [el, setEl] = useState(0), [stop, setStop] = useState(false)
  const end = i >= shots.length, sh = shots[Math.min(i, shots.length - 1)], M = MENTORS[sh.who], need = long(sh.text), talks = !EX[sh.anim]
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => { d.close(); hush() } }, [])
  useEffect(() => { setEl(0); if (!end && s.voice) speakAll([sh.text], false, M.pitch); else hush() }, [i, s.voice]) // eslint-disable-line
  useEffect(() => {
    if (stop || end) { hold(true); return }
    hold(false); let last = performance.now()
    const id = setInterval(() => { const n = performance.now(), dt = (n - last) / 1000; last = n; if (!document.hidden) setEl((x) => x + dt) }, 100)
    return () => clearInterval(id)
  }, [stop, end, i])
  useEffect(() => { if (!end && !stop && el >= need && (!s.voice || !talking() || el >= need + 8)) setI(i + 1) }, [el]) // eslint-disable-line
  return <dialog ref={ref} className="film" aria-label={title} style={{ '--sys': M.color, '--p': sh.tag ? TINT[sh.tag] : M.color } as React.CSSProperties} onCancel={(e) => { e.preventDefault(); onDone() }}>
    <div className="film-bar">{shots.map((_, k) => <i key={k}><b style={{ width: `${k < i ? 100 : k === i ? Math.min(100, (el / need) * 100) : 0}%` }} /></i>)}</div>
    <header><p><b>{M.name}</b><small>{title}</small></p><button className="icon" aria-label={s.voice ? 'Couper la voix' : 'Activer la voix'} onClick={() => update((x) => { x.voice = !x.voice })}>{s.voice ? <Volume2 /> : <VolumeX />}</button><button className="icon" aria-label="Fermer la vidéo" onClick={onDone}><X /></button></header>
    <div className="film-v"><Suspense fallback={<p className="viewer-fail">Chargement de la 3D…</p>}><Viewer exercise={sh.anim} close={talks} accent={M.color} muscles={talks ? undefined : EX[sh.anim].muscles} wear={{ ...M.wear, smile: -1 }} paused={stop || end} label={M.name} /></Suspense></div>
    <div className="film-t">{sh.tag && <p className="film-tag">{nameOf(sh.tag, s.profile!)}</p>}<p className="film-s" aria-live="polite">{sh.text}</p>
      <div className="film-a">{end ? <><button className="btn ghost" onClick={() => setI(0)}><RotateCcw /><span>Revoir</span></button><button className="btn" autoFocus onClick={onDone}>J’ai compris</button></> : <><button className="btn ghost" onClick={() => setStop(!stop)}>{stop ? <><Play /><span>Reprendre</span></> : <><Pause /><span>Pause</span></>}</button><button className="btn ghost" onClick={() => setI(i + 1)}><SkipForward /><span>Suivant</span></button></>}</div></div>
  </dialog>
}
