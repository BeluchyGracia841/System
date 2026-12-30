import { load3d } from '../three/load'
import { Check, Clock, Droplets, Dumbbell, Flame, Footprints, Minus, Moon, MoveVertical, PersonStanding, Play, Plus, Scale, ShieldAlert, TriangleAlert, Utensils, Zap } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { currentWeight, isLimited } from '../engine/body'
import { coachLine } from '../engine/coach'
import { fmt } from '../engine/dates'
import { dayDone, evalDue, excuse, questDone, rebuildToday } from '../engine/quests'
import { workoutMinutes } from '../engine/training'
import { isBad, moodOf, shapeOf, talk } from '../engine/avatar'
import { mentorOf, orderOf, MENTORS } from '../engine/mentors'
import Mentor, { Road } from '../ui/Mentor'
import { Ahead } from '../ui/Plan'
import { Films, MonthPanel, Pillars } from '../ui/Month'
import { monthDay } from '../engine/pillars'
import Talk from '../ui/Talk'
import type { Quest, State } from '../engine/types'
import { today, update } from '../lib/store'
import { EX } from '../data/exercises'
import { gateLock, gateName, nextBoss, power } from '../engine/game'
import { locale, m } from '../i18n'
import { auraColor, Bar, Body, Modal, Panel } from '../ui/kit'
const Viewer = lazy(load3d)
const n1 = (x: number) => x.toLocaleString(locale(), { maximumFractionDigits: 2 })

const ICON = { training: Dumbbell, mobility: PersonStanding, walk: Footprints, meals: Utensils, water: Droplets, sleep: Moon, weigh: Scale, penalty: TriangleAlert, posture: MoveVertical }
function Countdown() {
  const [, f] = useState(0)
  useEffect(() => { const i = setInterval(() => f((x) => x + 1), 1000); return () => clearInterval(i) }, [])
  const n = new Date(), end = new Date(n); end.setHours(24, 0, 0, 0); const s = Math.floor((+end - +n) / 1000)
  return <time className="count">{[Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((x) => String(x).padStart(2, '0')).join(':')}</time>
}
function WalkTimer({ start }: { start: number }) {
  const [now, set] = useState(Date.now()); useEffect(() => { const i = setInterval(() => set(Date.now()), 1000); return () => clearInterval(i) }, [])
  const s = Math.max(0, Math.floor((now - start) / 1000)); return <>{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</>
}

export default function Today({ s, onSession, onUrgent, onTab }: { s: State; onSession: () => void; onUrgent: () => void; onTab: (t: 'nutrition' | 'evolution' | 'donjon' | 'arsenal' | 'avatar') => void }) {
  const t = today(s), d = s.days[t], p = s.profile!, color = auraColor(s)
  const [rest, setRest] = useState(false), [weigh, setWeigh] = useState(false), [kg, setKg] = useState('')
  const open = d.status !== 'excused'
  const change = (id: string, delta: number) => update((x) => { const q = x.days[t].quests.find((y) => y.id === id)!; if (!q.paid) q.cur = Math.max(0, Math.min(q.target * 2, +(q.cur + delta).toFixed(2))) })
  const walk = () => update((x) => { const y = x.days[t]; if (y.walkStart) { const mins = Math.floor((Date.now() - y.walkStart) / 60000); delete y.walkStart; const pen = y.quests.find((q) => q.id === 'penalty'), w = y.quests.find((q) => q.id === 'walk')!; let left = Math.min(mins, 180); if (pen && !questDone(pen)) { const u = Math.min(left, pen.target - pen.cur); pen.cur += u; left -= u } if (!w.paid) w.cur += left } else y.walkStart = Date.now() })
  const action = (q: Quest) => {
    if (questDone(q)) return <span className="ok"><Check aria-label="Terminé" /></span>
    if (!open) return null
    if (q.kind === 'training' || q.kind === 'mobility') return <button className="btn sm" onClick={onSession}><Play /><span>Lancer</span></button>
    if (q.kind === 'meals') return <button className="btn ghost sm" onClick={() => onTab('nutrition')}>Voir</button>
    if (q.kind === 'weigh') return <button className="btn ghost sm" onClick={() => { setKg(String(currentWeight(s))); setWeigh(true) }}>Peser</button>
    return <span className="step"><button className="icon" aria-label={m('Retirer : {0}', q.title)} onClick={() => change(q.id, -q.step)} disabled={!q.cur}><Minus /></button><button className="icon" aria-label={m('Ajouter : {0}', q.title)} onClick={() => change(q.id, q.kind === 'sleep' && !q.cur ? q.target - 1 : q.step)}><Plus /></button></span>
  }
  const hr = new Date().getHours(), ug = open && d.urgent && !d.urgent.done && hr >= d.urgent.from && hr < d.urgent.to ? d.urgent : undefined, lock = gateLock(s, t), boss = nextBoss(s, t).boss
  const late = open && d.status === 'open' && hr >= 20, bad = isBad(s, t)
  const whisper = useMemo(() => (bad ? talk('missed', s, t).slice(0, 3) : late ? talk('late', s, t) : null), [bad, late, t]) // eslint-disable-line
  const who = mentorOf(s, t), todo = d.quests.find((q) => q.mandatory && !questDone(q))
  const main = d.quests.find((q) => q.id === 'training')
  const man = d.quests.filter((q) => q.mandatory), done = man.filter(questDone).length, limited = isLimited(p)
  const w = Number(kg.replace(',', '.'))
  return <div className="cols">
    <div className="col">
      <section className="hero">
        <div className="hero-t"><p className="tag">{fmt(t, { weekday: 'long', day: 'numeric', month: 'long' })} · {m('Mois {0} · Jour {1} sur 31', Math.min(12, s.evals.length), monthDay(s, t))}</p><h1>{coachLine(s, d, new Date().getHours())}</h1>
          <div className="hero-m"><span><Clock /><Countdown /></span><span><Flame /><b>{m('{0} j', s.streak)}</b></span><span><Zap /><b>{power(s).toLocaleString(locale())}</b></span></div></div>
        <div className="hero-fig"><Suspense fallback={null}><Viewer exercise={moodOf(s, t)} accent={color} label="Ton avatar" shape={shapeOf(s)} /></Suspense></div>
        <div className="hero-a">{open && main && !questDone(main) && <button className="btn go" onClick={onSession}><Play /><span>Lancer la séance</span><small>{m('{0} min', workoutMinutes(d.workout))}</small></button>}<button className="btn" onClick={() => onTab('avatar')}>Lui parler</button></div>
      </section>
      {evalDue(s, t) && <Panel tone="gold" title="Bilan du mois exigé"><p>Les 31 jours sont passés. Ton maître attend ta photo et tes mesures.</p><button className="btn" onClick={() => onTab('evolution')}>Passer le bilan</button></Panel>}
      {whisper && <Panel title="Ton avatar te parle"><Talk s={s} lines={whisper} auto={false} /></Panel>}
      {ug && <Panel tone="urgent" title="Quête urgente" side={<b>+40 XP</b>}><p>{m('{0} : {1} séries de {2}. La porte se ferme à {3} h.', EX[ug.block.ex].name, ug.block.sets, ug.block.time ? `${ug.block.reps} s` : ug.block.reps, ug.to)}</p><button className="btn" onClick={onUrgent}>Répondre à l’appel</button></Panel>}
      {open && <Mentor who={who} auto={false} lines={todo ? [orderOf(todo)] : [m('Rendez-vous demain avec {0}.', MENTORS[who === 'brakka' ? 'sevrin' : 'brakka'].name)]} />}
      {open && <Pillars s={s} />}
      <Panel title="Quêtes du jour" side={<b>{done} / {man.length}</b>}>
        <ul className="quests">{d.quests.map((q) => <li key={q.id} className={`${q.kind === 'penalty' ? 'pen' : ''} ${questDone(q) ? 'done' : ''}`}>
          <span className="q-i" aria-hidden="true">{((I) => <I />)(ICON[q.kind])}</span>
          <div className="q-t"><b>{q.title}</b>{!q.mandatory && <i>bonus</i>}<span className="xp">+{q.xp} XP</span></div>
          <p>{q.kind === 'training' ? m('{0} min. {1}', workoutMinutes(d.workout), q.detail) : q.detail}</p>
          <div className="q-b"><Bar v={q.cur} max={q.target} label={q.title} tone={q.kind === 'penalty' ? 'bad' : ''} /><span>{n1(q.cur)} / {n1(q.target)} <span>{q.unit}</span></span></div>
          <div className="q-a">{action(q)}</div>
        </li>)}</ul>
        {d.status === 'excused' && <p className="callout">{m('Journée excusée : {0}. Ta série est protégée.', d.excuse ?? '')}</p>}
        {dayDone(d) && d.status === 'complete' && <p className="callout good">{m('Journée validée. +{0} XP au total.', d.xp)}</p>}
      </Panel>
    </div>
    <div className="col">
      <button className={`gate-card ${lock ? 'shut' : ''}`} style={{ '--g': boss.color } as React.CSSProperties} onClick={() => onTab('donjon')}><Body bust front={false} look="boss" crest={boss.crest} sex={boss.sex} color={boss.color} label="" /><span><small>{gateName(boss)}</small><b>{boss.name}</b><small>{lock === 'done' ? 'Porte déjà franchie' : lock ? 'Porte fermée' : 'Porte ouverte'}</small></span></button>
      <MonthPanel s={s} />
      <Ahead s={s} />
      <Films s={s} />
      <Road s={s} />
      {open && <Panel title="Chrono de marche"><p>{d.walkStart ? 'Le chrono continue même écran éteint.' : 'Lance-le en partant, arrête-le au retour. Les minutes vont dans ta quête.'}</p><button className={`btn ${d.walkStart ? '' : 'ghost'}`} onClick={walk}>{d.walkStart ? <><span>Arrêter</span> · <WalkTimer start={d.walkStart} /></> : 'Démarrer la marche'}</button></Panel>}
      {limited && <Panel tone="warn" title="Avis médical en attente"><p>Ton plan reste doux tant qu’un médecin n’a pas donné son accord. Prends ce rendez-vous cette semaine.</p><button className="btn ghost" onClick={() => update((x) => { x.profile!.medicalOk = true; rebuildToday(x, t) })}>J’ai l’accord du médecin</button></Panel>}
      {p.why && <Panel title="Ta raison"><p className="why">{p.why}</p></Panel>}
      {open && d.status === 'open' && <button className="link danger" onClick={() => setRest(true)}><ShieldAlert /><span>Je suis malade ou blessé</span></button>}
    </div>
    {rest && <Modal title="Demande de repos" onClose={() => setRest(false)}><p>La maladie et la blessure ne sont pas des échecs.</p><Talk s={s} lines={talk('rest', s, t)} auto={false} /><div className="stack">{['malade', 'blessé'].map((r) => <button key={r} className="btn" onClick={() => { update((x) => excuse(x, t, r)); setRest(false) }}>{r === 'malade' ? 'Je suis malade' : 'Je suis blessé'}</button>)}<button className="btn ghost" disabled={!s.restPass} onClick={() => { update((x) => { x.restPass--; excuse(x, t, 'passe de repos utilisé') }); setRest(false) }}>{m('Utiliser un passe de repos ({0})', s.restPass)}</button></div><p className="note">Douleur à la poitrine, malaise ou essoufflement au repos : appelle les secours, pas le Système.</p></Modal>}
    {weigh && <Modal title="Pesée du dimanche" onClose={() => setWeigh(false)}><form onSubmit={(e) => { e.preventDefault(); update((x) => { x.weights.push({ date: t, kg: w }); x.days[t].quests.find((q) => q.id === 'weigh')!.cur = 1 }); setWeigh(false) }}><label className="field"><span>Poids (kg)</span><input inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} autoFocus /></label><button className="btn" disabled={!(w >= 30 && w <= 300)}>Enregistrer</button></form><p className="note">Un seul chiffre ne veut rien dire. C’est la tendance qui compte.</p></Modal>}
  </div>
}
