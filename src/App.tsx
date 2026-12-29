import { ChartSpline, DoorOpen, Dumbbell, PersonStanding, ScrollText, UserRound, Utensils } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { currentWeight } from './engine/body'
import { setSound, setVoice, sfx } from './engine/coach'
import { gateBlocks, nextBoss, type Boss } from './engine/game'
import { clearGate, need, rankOf, rollover } from './engine/quests'
import { getLang, m, setLang } from './i18n'
import { readBackup } from './lib/files'
import { enterDemo, exitDemo, replace, saveError, tick, today, update, useStore } from './lib/store'
import Arsenal from './screens/Arsenal'
import Dungeon, { Extraction } from './screens/Dungeon'
import Evolution from './screens/Evolution'
import Nutrition from './screens/Nutrition'
import Onboarding from './screens/Onboarding'
import Player, { EditModal, type Edit } from './screens/Player'
import Session, { type Fight } from './screens/Session'
import Start from './screens/Start'
import Today from './screens/Today'
import Awakening from './ui/Awakening'
import { isLight } from './lib/theme'
import Avatar from './screens/Avatar'
import Talk from './ui/Talk'
import { auraColor, auraInk, Bar, Modal, ThemeToggle } from './ui/kit'
import Motes from './ui/Motes'

const TABS = [['quetes', 'Quêtes', ScrollText], ['donjon', 'Donjon', DoorOpen], ['nutrition', 'Repas', Utensils], ['evolution', 'Évolution', ChartSpline], ['arsenal', 'Arsenal', Dumbbell], ['avatar', 'Avatar', PersonStanding], ['joueur', 'Joueur', UserRound]] as const
type Tab = (typeof TABS)[number][0]
const fromHash = (): Tab => TABS.find(([t]) => t === location.hash.slice(1))?.[0] ?? 'quetes'
setLang(getLang())

export default function App() {
  const s = useStore(), lang = getLang()
  const [tab, setTab] = useState<Tab>(fromHash), [join, setJoin] = useState(!!sessionStorage.getItem('eveil-draft')), [ses, setSes] = useState<Fight>(), [edit, setEdit] = useState<Edit>(null), [err, setErr] = useState(''), [ext, setExt] = useState<Boss>()
  useEffect(() => { tick(); const i = setInterval(tick, 20000), h = () => setTab(fromHash()), v = () => tick(); addEventListener('hashchange', h); document.addEventListener('visibilitychange', v); return () => { clearInterval(i); removeEventListener('hashchange', h); document.removeEventListener('visibilitychange', v) } }, [])
  useEffect(() => { scrollTo(0, 0) }, [tab])
  useEffect(() => { setSound(s.sound); setVoice(s.voice) }, [s.sound, s.voice])
  const msg = s.msgs[0], quiet = !!ses || !!ext
  useEffect(() => { if (!msg || quiet || msg.tone === 'awaken') return; msg.tone === 'level' ? sfx.level() : msg.tone === 'penalty' ? sfx.bad() : sfx.open() }, [msg?.id, quiet]) // eslint-disable-line
  const go = (t: Tab) => { location.hash = t }
  const t = today(s)

  if (!s.profile) return <div className="app-bg" key={lang}><Motes color="#4fb4ff" />{join ? <Onboarding onCancel={() => setJoin(false)} /> : <Start onStart={() => setJoin(true)} onImport={async (f) => { try { replace(await readBackup(await f.text())) } catch (e) { setErr(e instanceof SyntaxError ? 'Ce fichier n’est pas une sauvegarde Éveil.' : (e as Error).message) } }} />}{err && <Modal title="Restauration impossible" onClose={() => setErr('')}><p>{err}</p></Modal>}</div>
  const d = s.days[t]; if (!d) return null
  const rank = rankOf(s.level), color = auraColor(s), next = () => update((x) => { x.msgs.shift() })
  const enter = () => { const b = nextBoss(s, t).boss; setSes({ kind: 'gate', name: b.name, blocks: gateBlocks(s, t, currentWeight(s)), boss: b }) }
  return <div className="app" key={lang} style={{ '--sys': isLight() ? auraInk(s) : color, '--aura': color } as CSSProperties}>
    <Motes color={isLight() ? auraInk(s) : color} />
    {ses ? <Session s={s} fight={ses} onClose={() => setSes(undefined)} onWin={ses.kind === 'gate' ? () => { let b: Boss | null = null; update((x) => { b = clearGate(x, t) }); if (b) setExt(b) } : undefined} />
      : ext ? <Extraction boss={ext} onDone={() => { setExt(undefined); go('donjon') }} /> : <>
      <header className="top"><button className="me" onClick={() => go('joueur')}><strong>{rank.r}</strong><span><b data-raw="">{s.profile.name}</b><small>{m('Niveau {0}', s.level)}{s.points > 0 && <i className="new"> +{s.points}</i>}</small></span></button><div className="top-x"><Bar v={s.xp} max={need(s.level)} label="Expérience" /></div><span className="gold-t">{m('{0} or', s.gold)}</span><ThemeToggle /></header>
      {s.demo && <div className="demo"><b>Démo</b><span>Joueur fictif, chrono ×10.</span><button onClick={() => update((x) => { const y = x.days[today(x)]; if (y.status === 'open') { y.meals.forEach((k) => (k.done = true)); y.quests.forEach((q) => (q.cur = Math.max(q.cur, q.target))) } })}>Valider la journée</button><button onClick={() => update((x) => { x.offset++; rollover(x, today(x)) })}>Jour suivant</button><button onClick={enterDemo}>Recommencer</button><button onClick={() => { exitDemo(); go('quetes') }}>Quitter la démo</button></div>}
      {saveError && <p className="demo bad" role="alert">Stockage du navigateur plein ou bloqué : tes progrès ne sont pas enregistrés. Télécharge une sauvegarde.</p>}
      <nav className="tabs" aria-label="Navigation">{TABS.map(([id, n, I]) => <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined}><I /><span>{n}</span></a>)}</nav>
      <main className="page" key={`${tab}-${s.demo}-${t}`}>
        {tab === 'quetes' && <Today s={s} onSession={() => { sfx.open(); setSes({ kind: 'day', name: d.workoutName, blocks: d.workout }) }} onUrgent={() => d.urgent && setSes({ kind: 'urgent', name: 'Quête urgente', blocks: [d.urgent.block] })} onTab={go} />}
        {tab === 'donjon' && <Dungeon s={s} onEnter={enter} />}
        {tab === 'nutrition' && <Nutrition s={s} onFood={() => setEdit('food')} />}
        {tab === 'evolution' && <Evolution s={s} />}
        {tab === 'arsenal' && <Arsenal s={s} onEquip={() => setEdit('equip')} />}
        {tab === 'avatar' && <Avatar s={s} />}
        {tab === 'joueur' && <Player s={s} onEdit={setEdit} onTab={go} />}
      </main></>}
    {edit && <EditModal s={s} edit={edit} onClose={() => setEdit(null)} />}
    {msg && !quiet && (msg.tone === 'awaken' ? <Awakening key={msg.id} msg={msg} color={color} onDone={next} />
      : <Modal key={msg.id} title={msg.title} tone={`sys ${msg.tone}`} onClose={next}>{msg.tone === 'avatar' ? <Talk s={s} lines={msg.lines} /> : msg.lines.map((l, i) => <p key={i}>{l}</p>)}<button className="btn big" autoFocus onClick={next}>{msg.tone === 'penalty' ? 'J’assume' : msg.tone === 'avatar' ? 'On y va' : 'Compris'}</button></Modal>)}
  </div>
}
