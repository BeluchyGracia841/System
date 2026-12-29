import { ChartSpline, Dumbbell, ScrollText, UserRound, Utensils } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { need, rankOf } from './engine/quests'
import { readBackup } from './lib/files'
import { enterDemo, exitDemo, replace, saveError, tick, today, update, useStore } from './lib/store'
import Arsenal from './screens/Arsenal'
import Evolution from './screens/Evolution'
import Nutrition from './screens/Nutrition'
import Onboarding from './screens/Onboarding'
import Player, { EditModal, type Edit } from './screens/Player'
import Session from './screens/Session'
import Start from './screens/Start'
import Today from './screens/Today'
import { rollover } from './engine/quests'
import { auraColor, Bar, Modal } from './ui/kit'

const TABS = [['quetes', 'Quêtes', ScrollText], ['nutrition', 'Repas', Utensils], ['evolution', 'Évolution', ChartSpline], ['arsenal', 'Arsenal', Dumbbell], ['joueur', 'Joueur', UserRound]] as const
type Tab = (typeof TABS)[number][0]
const fromHash = (): Tab => TABS.find(([t]) => t === location.hash.slice(1))?.[0] ?? 'quetes'

export default function App() {
  const s = useStore(), [tab, setTab] = useState<Tab>(fromHash), [join, setJoin] = useState(!!sessionStorage.getItem('eveil-draft')), [ses, setSes] = useState(false), [edit, setEdit] = useState<Edit>(null), [err, setErr] = useState('')
  useEffect(() => { tick(); const i = setInterval(tick, 20000), h = () => setTab(fromHash()), v = () => tick(); addEventListener('hashchange', h); document.addEventListener('visibilitychange', v); return () => { clearInterval(i); removeEventListener('hashchange', h); document.removeEventListener('visibilitychange', v) } }, [])
  useEffect(() => { scrollTo(0, 0) }, [tab])
  const go = (t: Tab) => { location.hash = t }
  const t = today(s)

  if (!s.profile) return <>{join ? <Onboarding onCancel={() => setJoin(false)} /> : <Start onStart={() => setJoin(true)} onImport={async (f) => { try { replace(await readBackup(await f.text())) } catch (e) { setErr(e instanceof SyntaxError ? 'Ce fichier n’est pas une sauvegarde Éveil.' : (e as Error).message) } }} />}{err && <Modal title="Restauration impossible" onClose={() => setErr('')}><p>{err}</p></Modal>}</>
  if (!s.days[t]) return null
  const msg = s.msgs[0], rank = rankOf(s.level)
  return <div className="app" style={{ '--sys': auraColor(s) } as CSSProperties}>
    {ses ? <Session s={s} onClose={() => setSes(false)} /> : <>
      <header className="top"><button className="me" onClick={() => go('joueur')}><strong>{rank.r}</strong><span><b>{s.profile.name}</b><small>Niveau {s.level}</small></span></button><div className="top-x"><Bar v={s.xp} max={need(s.level)} label="Expérience" /></div><span className="gold-t">{s.gold} or</span></header>
      {s.demo && <div className="demo"><b>Démo</b><span>Joueur fictif, chrono ×10.</span><button onClick={() => update((x) => { const d = x.days[today(x)]; if (d.status === 'open') { d.meals.forEach((m) => (m.done = true)); d.quests.forEach((q) => (q.cur = Math.max(q.cur, q.target))) } })}>Valider la journée</button><button onClick={() => update((x) => { x.offset++; rollover(x, today(x)) })}>Jour suivant</button><button onClick={enterDemo}>Recommencer</button><button onClick={() => { exitDemo(); go('quetes') }}>Quitter la démo</button></div>}
      {saveError && <p className="demo bad" role="alert">Stockage du navigateur plein ou bloqué : tes progrès ne sont pas enregistrés. Télécharge une sauvegarde.</p>}
      <nav className="tabs" aria-label="Navigation">{TABS.map(([id, n, I]) => <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined}><I /><span>{n}</span></a>)}</nav>
      <main className="page" key={`${tab}-${s.demo}-${t}`}>
        {tab === 'quetes' && <Today s={s} onSession={() => setSes(true)} onTab={go} />}
        {tab === 'nutrition' && <Nutrition s={s} onFood={() => setEdit('food')} />}
        {tab === 'evolution' && <Evolution s={s} />}
        {tab === 'arsenal' && <Arsenal s={s} onEquip={() => setEdit('equip')} />}
        {tab === 'joueur' && <Player s={s} onEdit={setEdit} />}
      </main></>}
    {edit && <EditModal s={s} edit={edit} onClose={() => setEdit(null)} />}
    {msg && !ses && <Modal key={msg.id} title={msg.title} tone={`sys ${msg.tone}`} onClose={() => update((x) => { x.msgs.shift() })}>{msg.lines.map((l) => <p key={l}>{l}</p>)}<button className="btn big" autoFocus onClick={() => update((x) => { x.msgs.shift() })}>{msg.tone === 'penalty' ? 'J’assume' : 'Compris'}</button></Modal>}
  </div>
}
