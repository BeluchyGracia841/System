import { Check, Clock, Minus, Play, Plus, ShieldAlert } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { currentWeight, isGentle, isLimited } from '../engine/body'
import { coachLine } from '../engine/coach'
import { diff, fmt } from '../engine/dates'
import { dayDone, evalDue, excuse, nextEval, questDone, rebuildToday } from '../engine/quests'
import { workoutMinutes } from '../engine/training'
import type { Quest, State } from '../engine/types'
import { today, update } from '../lib/store'
import { auraColor, Bar, Modal, Panel } from '../ui/kit'
const Viewer = lazy(() => import('../three/Viewer'))
const n1 = (x: number) => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 })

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

export default function Today({ s, onSession, onTab }: { s: State; onSession: () => void; onTab: (t: 'nutrition' | 'evolution') => void }) {
  const t = today(s), d = s.days[t], p = s.profile!, color = auraColor(s)
  const [rest, setRest] = useState(false), [weigh, setWeigh] = useState(false), [kg, setKg] = useState('')
  const open = d.status !== 'excused'
  const change = (id: string, delta: number) => update((x) => { const q = x.days[t].quests.find((y) => y.id === id)!; if (!q.paid) q.cur = Math.max(0, Math.min(q.target * 2, +(q.cur + delta).toFixed(2))) })
  const walk = () => update((x) => { const y = x.days[t]; if (y.walkStart) { const m = Math.floor((Date.now() - y.walkStart) / 60000); delete y.walkStart; const pen = y.quests.find((q) => q.id === 'penalty'), w = y.quests.find((q) => q.id === 'walk')!; let left = Math.min(m, 180); if (pen && !questDone(pen)) { const u = Math.min(left, pen.target - pen.cur); pen.cur += u; left -= u } if (!w.paid) w.cur += left } else y.walkStart = Date.now() })
  const action = (q: Quest) => {
    if (questDone(q)) return <span className="ok"><Check aria-label="Terminé" /></span>
    if (!open) return null
    if (q.kind === 'training' || q.kind === 'mobility') return <button className="btn sm" onClick={onSession}><Play />Lancer</button>
    if (q.kind === 'meals') return <button className="btn ghost sm" onClick={() => onTab('nutrition')}>Voir</button>
    if (q.kind === 'weigh') return <button className="btn ghost sm" onClick={() => { setKg(String(currentWeight(s))); setWeigh(true) }}>Peser</button>
    return <span className="step"><button className="icon" aria-label={`Retirer, ${q.title}`} onClick={() => change(q.id, -q.step)} disabled={!q.cur}><Minus /></button><button className="icon" aria-label={`Ajouter, ${q.title}`} onClick={() => change(q.id, q.kind === 'sleep' && !q.cur ? q.target - 1 : q.step)}><Plus /></button></span>
  }
  const man = d.quests.filter((q) => q.mandatory), done = man.filter(questDone).length, limited = isLimited(p)
  const w = Number(kg.replace(',', '.'))
  return <div className="cols">
    <div className="col">
      <section className="hero">
        <div className="hero-t"><p className="tag">{fmt(t, { weekday: 'long', day: 'numeric', month: 'long' })} · Jour {diff(s.start, t) + 1} sur 365</p><h1>{coachLine(s, d, new Date().getHours())}</h1>
          <div className="hero-m"><span><Clock /><Countdown /> avant la fermeture</span><span>Série : <b>{s.streak} j</b></span></div></div>
        <div className="hero-fig"><Suspense fallback={null}><Viewer accent={color} exercise={d.workout.find((b) => b.phase === 'main')?.ex ?? 'chat_vache'} label="Démonstration du premier exercice" /></Suspense></div>
      </section>
      {evalDue(s, t) && <Panel tone="gold" title="Bilan du mois exigé"><p>30 jours sont passés. Présente-toi : poids, mesures, photo.</p><button className="btn" onClick={() => onTab('evolution')}>Passer le bilan</button></Panel>}
      <Panel title="Quêtes du jour" side={<b>{done} / {man.length}</b>}>
        <ul className="quests">{d.quests.map((q) => <li key={q.id} className={`${q.kind === 'penalty' ? 'pen' : ''} ${questDone(q) ? 'done' : ''}`}>
          <div className="q-t"><b>{q.title}</b>{!q.mandatory && <i>bonus</i>}<span className="xp">+{q.xp} XP</span></div>
          <p>{q.kind === 'training' ? `${workoutMinutes(d.workout)} min. ${q.detail}` : q.detail}</p>
          <div className="q-b"><Bar v={q.cur} max={q.target} label={q.title} tone={q.kind === 'penalty' ? 'bad' : ''} /><span>{n1(q.cur)} / {n1(q.target)} {q.unit}</span></div>
          <div className="q-a">{action(q)}</div>
        </li>)}</ul>
        {d.status === 'excused' && <p className="callout">Journée excusée : {d.excuse}. Ta série est protégée.</p>}
        {dayDone(d) && d.status === 'complete' && <p className="callout good">Journée validée. +{d.xp} XP au total.</p>}
      </Panel>
    </div>
    <div className="col">
      {open && <Panel title="Chrono de marche"><p>{d.walkStart ? 'Le chrono continue même écran éteint.' : 'Lance-le en partant, arrête-le au retour. Les minutes vont dans ta quête.'}</p><button className={`btn ${d.walkStart ? '' : 'ghost'}`} onClick={walk}>{d.walkStart ? <>Arrêter · <WalkTimer start={d.walkStart} /></> : 'Démarrer la marche'}</button></Panel>}
      {limited && <Panel tone="warn" title="Avis médical en attente"><p>Ton plan reste doux tant qu’un médecin n’a pas donné son accord. Prends ce rendez-vous cette semaine.</p><button className="btn ghost" onClick={() => update((x) => { x.profile!.medicalOk = true; rebuildToday(x, t) })}>J’ai l’accord du médecin</button></Panel>}
      <Panel title="Prochain bilan"><p className="big-n">{Math.max(0, diff(t, nextEval(s)))} <small>jours</small></p><p>{isGentle(p) ? 'Régularité et performance.' : 'Photo, poids, mesures et tests. Pas de progrès, pas de coffre.'}</p></Panel>
      {p.why && <Panel title="Ta raison"><p className="why">{p.why}</p></Panel>}
      {open && d.status === 'open' && <button className="link danger" onClick={() => setRest(true)}><ShieldAlert />Je suis malade ou blessé</button>}
    </div>
    {rest && <Modal title="Demande de repos" onClose={() => setRest(false)}><p>La maladie et la blessure ne sont pas des échecs. La flemme, si. Sois honnête.</p><div className="stack">{['malade', 'blessé'].map((r) => <button key={r} className="btn" onClick={() => { update((x) => excuse(x, t, r)); setRest(false) }}>Je suis {r}</button>)}<button className="btn ghost" disabled={!s.restPass} onClick={() => { update((x) => { x.restPass--; excuse(x, t, 'passe de repos utilisé') }); setRest(false) }}>Utiliser un passe de repos ({s.restPass})</button></div><p className="note">Douleur à la poitrine, malaise ou essoufflement au repos : appelle les secours, pas le Système.</p></Modal>}
    {weigh && <Modal title="Pesée du dimanche" onClose={() => setWeigh(false)}><form onSubmit={(e) => { e.preventDefault(); update((x) => { x.weights.push({ date: t, kg: w }); x.days[t].quests.find((q) => q.id === 'weigh')!.cur = 1 }); setWeigh(false) }}><label className="field"><span>Poids (kg)</span><input inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} autoFocus /></label><button className="btn" disabled={!(w >= 30 && w <= 300)}>Enregistrer</button></form><p className="note">Un seul chiffre ne veut rien dire. C’est la tendance qui compte.</p></Modal>}
  </div>
}
