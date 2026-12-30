import { load3d } from '../three/load'
import { talk } from '../engine/avatar'
import { after, before, mentorOf } from '../engine/mentors'
import Mentor from '../ui/Mentor'
import Talk from '../ui/Talk'
import { Music, Pause, Play, SkipForward, Volume2, VolumeX, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { EX } from '../data/exercises'
import { beep, REST_LINES, SET_LINES, setVoice, sfx, speak } from '../engine/coach'
import type { Block, State } from '../engine/types'
import { music } from '../lib/music'
import { prefs } from '../lib/prefs'
import { hush } from '../lib/voice'
import { today, update } from '../lib/store'
import type { Boss } from '../engine/game'
import { film, gainXp, say } from '../engine/quests'
import { lessonWorkout } from '../engine/lessons'
import { m } from '../i18n'
import { auraColor, Bar, Body, Modal } from '../ui/kit'
const Viewer = lazy(load3d)
const PH = { warm: 'Échauffement', posture: 'Hauteur et posture', main: 'Force', cardio: 'Cardio', cool: 'Retour au calme' }
interface Step { b: Block; bi: number; set: number }

export interface Fight { kind: 'day' | 'gate' | 'urgent' | 'forge'; name: string; blocks: Block[]; boss?: Boss; trial?: Block }
export default function Session({ s, fight, onClose, onWin }: { s: State; fight: Fight; onClose: () => void; onWin?: () => void }) {
  const t = today(s), color = auraColor(s)
  const [day] = useState({ workout: fight.blocks, workoutName: fight.name }), foe = fight.boss, [hit, setHit] = useState(0)
  const steps = useMemo<Step[]>(() => day.workout.flatMap((b, bi) => Array.from({ length: b.sets }, (_, set) => ({ b, bi, set }))), [day])
  const [i, setI] = useState(0), [mode, setMode] = useState<'ready' | 'work' | 'rest' | 'end'>('ready')
  const [el, setEl] = useState(0), [pause, setPause] = useState(false), [ask, setAsk] = useState<'pain' | 'quit' | null>(null)
  const done = useRef(new Set<number>()), speed = s.demo ? 10 : 1, acc = useRef(0), last = useRef(0)
  const st = steps[Math.min(i, steps.length - 1)], ex = EX[st.b.ex]
  const need = mode === 'rest' ? steps[i - 1]?.b.rest ?? 0 : st.b.time ? st.b.reps : st.b.reps * ex.tempo
  const halted = pause || !!ask

  const [intro, setIntro] = useState(true), [hurt, setHurt] = useState(false)
  const [words, setWords] = useState<string[]>([])
  useEffect(() => { setVoice(s.voice) }, [s.voice])
  useEffect(() => () => { hush(); music(null) }, [])
  useEffect(() => { let l: WakeLockSentinel | undefined, off = false; const get = () => document.visibilityState === 'visible' && navigator.wakeLock?.request('screen').then((x) => { if (off) void x.release(); else l = x }).catch(() => {}); get(); document.addEventListener('visibilitychange', get); return () => { off = true; document.removeEventListener('visibilitychange', get); void l?.release() } }, [])

  const [tune, setTune] = useState(prefs.music)
  useEffect(() => { music(!tune || !s.sound || intro || mode === 'end' || halted ? null : mode === 'work' ? 'fight' : 'calm') }, [tune, s.sound, intro, mode, halted])
  const begin = (m: 'work' | 'rest') => { acc.current = 0; setEl(0); setMode(m) }
  const advance = (ok: boolean) => {
    if (ok) { done.current.add(i); setHit((x) => x + 1); sfx.hit() }
    const n = i + 1
    if (n >= steps.length) { setMode('end'); beep(880, .5); return }
    setI(n)
    if (st.b.rest > 0 && ok) { begin('rest'); beep(520, .3); speak(REST_LINES[n % 3]) } else setMode('ready')
  }
  const skipEx = () => { const n = steps.findIndex((x, k) => k > i && x.bi !== st.bi); if (n < 0) setMode('end'); else { setI(n); setMode('ready') } }
  const start = () => { beep(760); speak(m(st.b.time ? '{0}. {1} secondes.' : '{0}. {1} répétitions.', ex.name, st.b.reps)); begin('work') }

  useEffect(() => {
    if ((mode !== 'work' && mode !== 'rest') || halted) return
    last.current = performance.now()
    const id = setInterval(() => { const n = performance.now(); const prev = acc.current; acc.current += ((n - last.current) / 1000) * speed; last.current = n; setEl(acc.current); const L = Math.ceil(need - acc.current); if (L <= 3 && L > 0 && Math.ceil(need - prev) !== L) beep(440, .07); const reps = !st.b.time && prefs.count && speed === 1; if (mode === 'work' && reps) { const r = Math.floor(acc.current / ex.tempo); if (r > Math.floor(prev / ex.tempo) && r <= st.b.reps) speak(String(r)) } else if (mode === 'work' && prev < need / 2 && acc.current >= need / 2 && need > 24) speak(SET_LINES[i % SET_LINES.length]) }, 100)
    return () => clearInterval(id)
  }, [mode, halted, need, speed, i])
  useEffect(() => { if (need > 0 && el >= need) { if (mode === 'work') advance(true); else if (mode === 'rest') { beep(760); setMode('ready') } } }, [el]) // eslint-disable-line

  const part = fight.kind === 'gate' || fight.kind === 'forge' ? fight.kind : 'day', who = part === 'gate' ? 'sevrin' : part === 'forge' ? 'brakka' : mentorOf(s, t)
  const share = done.current.size / steps.length, pass = share >= .8
  const finish = (fb: 'facile' | 'correct' | 'dur') => {
    update((x) => { const d = x.days[t]; if (!d) return; if (pass && !hurt) film(x, who, t, fight.kind === 'day' ? 'Pourquoi cette séance' : 'Pourquoi ce combat', lessonWorkout(x, t, who, fight.blocks, fight.kind === 'day')); if (fight.kind === 'day') d.feedback = fb; if (fb === 'facile') x.intensity = Math.min(4, x.intensity + .5); if (fb === 'dur') x.intensity = Math.max(-3, x.intensity - 1); if (pass && fight.kind === 'day') d.quests.find((q) => q.id === 'training')!.cur = 1; if (pass && fight.kind === 'urgent' && d.urgent && !d.urgent.done) { d.urgent.done = true; d.xp += 40; x.gold += 15; gainXp(x, 40, 'agilite'); say(x, 'reward', 'Quête urgente accomplie', '+40 XP, +15 or') } })
    onClose(); if (pass) onWin?.()
  }
  const left = Math.max(0, Math.ceil(need - el)), rep = Math.min(st.b.reps, Math.floor(el / ex.tempo) + 1)

  if (intro) return <div className="session end"><div className="end-box"><p className="tag">{fight.name}</p><Mentor who={who} dark big lines={before(part, who, t)} /><button className="btn big" autoFocus onClick={() => setIntro(false)}>J’y vais</button><button className="link" onClick={onClose}>Plus tard</button></div></div>
  if (mode === 'end') return <div className="session end"><div className="end-box"><p className="tag">{day.workoutName}</p><h1>{pass ? (foe ? 'Gardien vaincu.' : 'Séance terminée.') : foe ? 'Le gardien tient encore debout.' : 'Séance incomplète.'}</h1><p className="lead">{m('{0} séries sur {1}.', done.current.size, steps.length)}</p><Mentor who={who} dark lines={after(s, part, who, t, pass, hurt)} /><p className="lead">{pass ? 'Dis-moi la vérité sur l’effort.' : 'Il faut 80 % des séries pour valider. Tu peux recommencer avant minuit.'}</p><div className="stack">{([['facile', 'Trop facile'], ['correct', 'Dur, mais propre'], ['dur', 'Trop dur']] as const).map(([k, n]) => <button key={k} className="btn big ghost" onClick={() => finish(k)}>{n}</button>)}</div></div></div>

  return <div className="session">
    <header className="ses-h"><button className="icon" aria-label="Quitter la séance" onClick={() => { setWords(talk('quit', s, t)); update((x) => { x.talks++ }); setAsk('quit') }}><X /></button><div className={`foe ${hit ? 'hit' : ''}`} key={hit} style={{ '--g': foe?.color ?? color } as React.CSSProperties}><p><b>{foe?.name ?? fight.name}</b><span>{steps.length - done.current.size} / {steps.length} <span>PV</span></span></p><Bar v={steps.length - done.current.size} max={steps.length} label="Points de vie de la porte" />{hit > 0 && <em>{m('−{0} %', Math.round(100 / steps.length))}</em>}</div><button className={`icon ${tune ? '' : 'off'}`} aria-pressed={tune} aria-label="Musique de combat" onClick={() => { prefs.music = !tune; setTune(!tune) }}><Music /></button><button className="icon" aria-label={s.voice ? 'Couper la voix' : 'Activer la voix'} onClick={() => update((x) => { x.voice = !x.voice })}>{s.voice ? <Volume2 /> : <VolumeX />}</button></header>
    <div className={`ses-v ${mode}`}>{foe && <Body look="boss" crest={foe.crest} sex={foe.sex} color={foe.color} front={false} label={foe.name} className={`foe-b ${hit ? 'shake' : ''}`} key={`f${hit}`} />}<Suspense fallback={<p className="viewer-fail">Chargement de la 3D…</p>}><Viewer exercise={ex.id} accent={color} muscles={ex.muscles} paused={halted} runKey={`${i}-${mode}`} label={ex.name} /></Suspense><p className="drag">Fais glisser pour tourner</p></div>
    <div className="ses-p">
      <p className="tag"><span>{mode === 'rest' ? 'Repos. Ensuite :' : PH[st.b.phase]}</span> · {m('série {0} / {1}', st.set + 1, st.b.sets)}</p>
      <h1>{ex.name}</h1>
      {mode !== 'ready' && <Bar v={el} max={need || 1} label="Avancement" />}
      {mode === 'ready' && <><p className="target">{st.b.time ? `${st.b.reps} s` : m('{0} répétitions', st.b.reps)}{!st.b.time && <small> · {m('{0} s chacune', ex.tempo)}</small>}</p><ul className="cues">{ex.cues.map((c) => <li key={c}>{c}</li>)}</ul><p className="note"><b>À éviter :</b> <span>{ex.avoid}</span></p><p className="note"><b>Plus facile :</b> <span>{ex.easier}</span></p></>}
      {mode === 'work' && <><p className="timer" role="timer">{st.b.time ? left : rep}<small>{st.b.time ? 's' : ` / ${st.b.reps}`}</small></p>{!st.b.time && <p className="note">{m('Reste {0} s. Suis le rythme de ton personnage.', left)}</p>}</>}
      {mode === 'rest' && <p className="timer rest" role="timer">{left}<small>s</small></p>}
      <div className="ses-a">
        {mode === 'ready' && <button className="btn big" onClick={start}><Play />Commencer la série</button>}
        {mode === 'work' && <button className="btn big ghost" onClick={() => setPause(!pause)}>{pause ? <><Play />Reprendre</> : <><Pause />Pause</>}</button>}
        {mode === 'rest' && <button className="btn big ghost" onClick={() => setMode('ready')}><SkipForward />Je suis prêt</button>}
        <button className="link danger" onClick={() => (setHurt(true), setAsk('pain'))}>J’ai mal</button>
      </div>
    </div>
    {ask === 'pain' && <Modal title="Arrête le mouvement" tone="penalty" onClose={() => setAsk(null)}><p><b>Poitrine, malaise, vertige ou souffle coupé :</b> stoppe tout, assieds-toi et appelle les secours.</p><p>Douleur vive dans une articulation : passe cet exercice. Un muscle qui chauffe, c’est normal.</p><div className="stack"><button className="btn" onClick={() => { setAsk(null); steps.forEach((x, k) => x.bi === st.bi && done.current.add(k)); skipEx() }}>Passer cet exercice, sans pénalité</button><button className="btn ghost" onClick={() => { setAsk(null); update((x) => { x.days[t].status = x.days[t].status === 'open' ? 'excused' : x.days[t].status; x.days[t].excuse = 'douleur signalée' }); onClose() }}>Arrêter la journée</button><button className="btn ghost" onClick={() => setAsk(null)}>C’est seulement l’effort, je continue</button></div></Modal>}
    {ask === 'quit' && <Modal title="Ton avatar te parle" onClose={() => setAsk(null)}><Talk s={s} lines={words} /><div className="stack"><button className="btn big" autoFocus onClick={() => setAsk(null)}>Une série de plus</button><button className="btn ghost" onClick={() => (setHurt(true), setAsk('pain'))}>J’ai mal ou je me sens mal</button><button className="link" onClick={onClose}>Quitter quand même. La séance sera à refaire.</button></div></Modal>}
  </div>
}
