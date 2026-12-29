import { Pause, Play, SkipForward, Volume2, VolumeX, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { EX } from '../data/exercises'
import { beep, REST_LINES, SET_LINES, setVoice, speak } from '../engine/coach'
import type { Block, State } from '../engine/types'
import { today, update } from '../lib/store'
import { auraColor, Modal } from '../ui/kit'
const Viewer = lazy(() => import('../three/Viewer'))
const PH = { warm: 'Échauffement', main: 'Force', cardio: 'Cardio', cool: 'Retour au calme' }
interface Step { b: Block; bi: number; set: number }

export default function Session({ s, onClose }: { s: State; onClose: () => void }) {
  const t = today(s), color = auraColor(s)
  const [day] = useState(s.days[t])
  const steps = useMemo<Step[]>(() => day.workout.flatMap((b, bi) => Array.from({ length: b.sets }, (_, set) => ({ b, bi, set }))), [day])
  const [i, setI] = useState(0), [mode, setMode] = useState<'ready' | 'work' | 'rest' | 'end'>('ready')
  const [el, setEl] = useState(0), [pause, setPause] = useState(false), [ask, setAsk] = useState<'pain' | 'quit' | null>(null)
  const done = useRef(new Set<number>()), speed = s.demo ? 10 : 1, acc = useRef(0), last = useRef(0)
  const st = steps[Math.min(i, steps.length - 1)], ex = EX[st.b.ex]
  const need = mode === 'rest' ? steps[i - 1]?.b.rest ?? 0 : st.b.time ? st.b.reps : st.b.reps * ex.tempo
  const halted = pause || !!ask

  useEffect(() => { setVoice(s.voice) }, [s.voice])
  useEffect(() => () => window.speechSynthesis?.cancel(), [])
  useEffect(() => { let l: WakeLockSentinel | undefined, off = false; const get = () => document.visibilityState === 'visible' && navigator.wakeLock?.request('screen').then((x) => { if (off) void x.release(); else l = x }).catch(() => {}); get(); document.addEventListener('visibilitychange', get); return () => { off = true; document.removeEventListener('visibilitychange', get); void l?.release() } }, [])

  const begin = (m: 'work' | 'rest') => { acc.current = 0; setEl(0); setMode(m) }
  const advance = (ok: boolean) => {
    if (ok) done.current.add(i)
    const n = i + 1
    if (n >= steps.length) { setMode('end'); beep(880, .5); return }
    setI(n)
    if (st.b.rest > 0 && ok) { begin('rest'); beep(520, .3); speak(REST_LINES[n % 3]) } else setMode('ready')
  }
  const skipEx = () => { const n = steps.findIndex((x, k) => k > i && x.bi !== st.bi); if (n < 0) setMode('end'); else { setI(n); setMode('ready') } }
  const start = () => { beep(760); speak(st.b.time ? `${ex.name}. ${st.b.reps} secondes.` : `${ex.name}. ${st.b.reps} répétitions.`); begin('work') }

  useEffect(() => {
    if ((mode !== 'work' && mode !== 'rest') || halted) return
    last.current = performance.now()
    const id = setInterval(() => { const n = performance.now(); const prev = acc.current; acc.current += ((n - last.current) / 1000) * speed; last.current = n; setEl(acc.current); const L = Math.ceil(need - acc.current); if (L <= 3 && L > 0 && Math.ceil(need - prev) !== L) beep(440, .07); if (mode === 'work' && prev < need / 2 && acc.current >= need / 2 && need > 24) speak(SET_LINES[i % SET_LINES.length]) }, 100)
    return () => clearInterval(id)
  }, [mode, halted, need, speed, i])
  useEffect(() => { if (need > 0 && el >= need) { if (mode === 'work') advance(true); else if (mode === 'rest') { beep(760); setMode('ready') } } }, [el]) // eslint-disable-line

  const share = done.current.size / steps.length, pass = share >= .8
  const finish = (fb: 'facile' | 'correct' | 'dur') => {
    update((x) => { const d = x.days[t]; if (!d) return; d.feedback = fb; if (fb === 'facile') x.intensity = Math.min(4, x.intensity + .5); if (fb === 'dur') x.intensity = Math.max(-3, x.intensity - 1); if (pass) d.quests.find((q) => q.id === 'training')!.cur = 1 })
    onClose()
  }
  const left = Math.max(0, Math.ceil(need - el)), rep = Math.min(st.b.reps, Math.floor(el / ex.tempo) + 1)

  if (mode === 'end') return <div className="session end"><div className="end-box"><p className="tag">{day.workoutName}</p><h1>{pass ? 'Séance terminée.' : 'Séance incomplète.'}</h1><p className="lead">{done.current.size} séries sur {steps.length}. {pass ? 'Dis-moi la vérité sur l’effort.' : 'Il faut 80 % des séries pour valider la quête. Tu peux recommencer avant minuit.'}</p><div className="stack">{([['facile', 'Trop facile'], ['correct', 'Dur, mais propre'], ['dur', 'Trop dur']] as const).map(([k, n]) => <button key={k} className="btn big ghost" onClick={() => finish(k)}>{n}</button>)}</div></div></div>

  return <div className="session">
    <header className="ses-h"><button className="icon" aria-label="Quitter la séance" onClick={() => setAsk('quit')}><X /></button><div className="dots" aria-label={`Série ${i + 1} sur ${steps.length}`}>{steps.map((_, k) => <i key={k} className={done.current.has(k) ? 'd' : k === i ? 'c' : ''} />)}</div><button className="icon" aria-label={s.voice ? 'Couper la voix' : 'Activer la voix'} onClick={() => update((x) => { x.voice = !x.voice })}>{s.voice ? <Volume2 /> : <VolumeX />}</button></header>
    <div className="ses-v"><Suspense fallback={<p className="viewer-fail">Chargement de la 3D…</p>}><Viewer exercise={ex.id} accent={color} muscles={ex.muscles} paused={halted} runKey={`${i}-${mode}`} label={`Démonstration 3D : ${ex.name}`} /></Suspense><p className="drag">Fais glisser pour tourner</p></div>
    <div className="ses-p">
      <p className="tag">{mode === 'rest' ? 'Repos. Ensuite :' : PH[st.b.phase]} · série {st.set + 1} / {st.b.sets}</p>
      <h1>{ex.name}</h1>
      {mode === 'ready' && <><p className="target">{st.b.time ? `${st.b.reps} s` : `${st.b.reps} répétitions`}{!st.b.time && <small> · {ex.tempo} s chacune</small>}</p><ul className="cues">{ex.cues.map((c) => <li key={c}>{c}</li>)}</ul><p className="note"><b>À éviter :</b> {ex.avoid}. <b>Plus facile :</b> {ex.easier}.</p></>}
      {mode === 'work' && <><p className="timer" role="timer">{st.b.time ? left : rep}<small>{st.b.time ? 's' : ` / ${st.b.reps}`}</small></p>{!st.b.time && <p className="note">Reste {left} s. Suis le rythme du mannequin.</p>}</>}
      {mode === 'rest' && <p className="timer rest" role="timer">{left}<small>s</small></p>}
      <div className="ses-a">
        {mode === 'ready' && <button className="btn big" onClick={start}><Play />Commencer la série</button>}
        {mode === 'work' && <button className="btn big ghost" onClick={() => setPause(!pause)}>{pause ? <><Play />Reprendre</> : <><Pause />Pause</>}</button>}
        {mode === 'rest' && <button className="btn big ghost" onClick={() => setMode('ready')}><SkipForward />Je suis prêt</button>}
        <button className="link danger" onClick={() => setAsk('pain')}>J’ai mal</button>
      </div>
    </div>
    {ask === 'pain' && <Modal title="Arrête le mouvement" tone="penalty" onClose={() => setAsk(null)}><p><b>Poitrine, malaise, vertige ou souffle coupé :</b> stoppe tout, assieds-toi et appelle les secours.</p><p>Douleur vive dans une articulation : passe cet exercice. Un muscle qui chauffe, c’est normal.</p><div className="stack"><button className="btn" onClick={() => { setAsk(null); steps.forEach((x, k) => x.bi === st.bi && done.current.add(k)); skipEx() }}>Passer cet exercice, sans pénalité</button><button className="btn ghost" onClick={() => { setAsk(null); update((x) => { x.days[t].status = x.days[t].status === 'open' ? 'excused' : x.days[t].status; x.days[t].excuse = 'douleur signalée' }); onClose() }}>Arrêter la journée</button><button className="btn ghost" onClick={() => setAsk(null)}>C’est seulement l’effort, je continue</button></div></Modal>}
    {ask === 'quit' && <Modal title="Tu abandonnes ?" onClose={() => setAsk(null)}><p>{s.profile!.why ? `Tu m’as dit : « ${s.profile!.why} ».` : 'Tu as signé.'} La séance sera à refaire depuis le début.</p><div className="stack"><button className="btn" onClick={() => setAsk(null)}>Je continue</button><button className="btn ghost" onClick={onClose}>Quitter la séance</button></div></Modal>}
  </div>
}
