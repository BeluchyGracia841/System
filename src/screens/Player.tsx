import { BrainCircuit, Dumbbell, Footprints, HeartPulse, Plus, Wind } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { isLimited } from '../engine/body'
import { sfx } from '../engine/coach'
import { JOB_LEVEL, JOBS, power, SKILLS } from '../engine/game'
import { locale, m } from '../i18n'
import { need, nextRank, rankOf, rebuildToday } from '../engine/quests'
import { shapeOf, talk } from '../engine/avatar'
import Talk from '../ui/Talk'
import type { Profile, State } from '../engine/types'
import { calendar, download, exportBackup } from '../lib/files'
import { clearPhotos } from '../lib/photos'
import { today, update, wipe } from '../lib/store'
import { warm } from '../lib/vision'
import { EquipmentForm, FoodForm, TimeForm } from '../ui/forms'
import { AURAS, auraColor, Bar, Body, LangPicker, Modal, Panel, ThemePicker } from '../ui/kit'
const Viewer = lazy(() => import('../three/Viewer'))
export type Edit = 'equip' | 'food' | 'time' | null
const STATS = [['force', 'Force', Dumbbell], ['endurance', 'Endurance', Wind], ['agilite', 'Agilité', Footprints], ['vitalite', 'Vitalité', HeartPulse], ['volonte', 'Volonté', BrainCircuit]] as const

export function EditModal({ s, edit, onClose }: { s: State; edit: Exclude<Edit, null>; onClose: () => void }) {
  const [p, setP] = useState<Profile>(s.profile!), set = (o: Partial<Profile>) => setP((x) => ({ ...x, ...o }))
  const bad = edit === 'time' ? p.days.length < 2 || p.days.length > 6 : edit === 'food' ? p.foods.length < 4 : false
  return <Modal title={{ equip: 'Mon matériel', food: 'Ma réserve', time: 'Mon emploi du temps' }[edit]} onClose={onClose}>
    {edit === 'equip' ? <EquipmentForm p={p} set={set} /> : edit === 'food' ? <FoodForm p={p} set={set} /> : <TimeForm p={p} set={set} />}
    <button className="btn big" disabled={bad} onClick={() => { update((x) => { x.profile = p; rebuildToday(x, today(x)) }); onClose() }}>Enregistrer et recalculer le plan</button>
  </Modal>
}
export default function Player({ s, onEdit, onTab }: { s: State; onEdit: (e: Edit) => void; onTab: (t: 'arsenal' | 'avatar') => void }) {
  const r = rankOf(s.level), nx = nextRank(s.level), color = auraColor(s), p = s.profile!
  const [farewell] = useState(() => talk('erase', s, today(s)))
  const [job, setJob] = useState<string>(), [del, setDel] = useState(false), [msg, setMsg] = useState('')
  const max = Math.max(60, ...Object.values(s.stats))
  const buy = (cost: number, f: (x: State) => void) => update((x) => { if (x.gold >= cost) { x.gold -= cost; f(x) } })
  return <div className="cols">
    <div className="col">
      <section className="panel status"><header className="sysplate"><b>!</b><h2>Statut</h2></header>
        <div className="st-top"><div className="st-fig"><Suspense fallback={null}><Viewer accent={color} label="Ton avatar" spin shape={shapeOf(s)} /></Suspense></div>
          <div className="st-id"><p className="st-lv"><b>{s.level}</b><small>Niveau</small></p><h1 data-raw="">{p.name}</h1><dl className="kv"><div><dt>Rang</dt><dd style={{ color: "var(--sys)" }}>{r.r}</dd></div><div><dt>Classe</dt><dd>{s.job ? JOBS[s.job].name : 'Aucune'}</dd></div><div><dt>Titre</dt><dd>{s.title}</dd></div><div><dt>Puissance</dt><dd>{power(s).toLocaleString(locale())}</dd></div></dl></div></div>
        <div><div className="lv"><span>XP</span><span>{s.xp} / {need(s.level)}</span></div><Bar v={s.xp} max={need(s.level)} label="Expérience" />{nx && <p className="note">{m('Rang {0} au niveau {1}.', nx.r, nx.from)}</p>}</div>
        <ul className="stats">{STATS.map(([k, n, I]) => <li key={k}><I /><span>{n}</span><Bar v={s.stats[k]} max={max} label={n} /><b>{s.stats[k]}</b><button className="icon" disabled={!s.points} aria-label={m('Ajouter un point : {0}', n)} onClick={() => { sfx.open(); update((x) => { if (x.points > 0) { x.points--; x.stats[k]++ } }) }}><Plus /></button></li>)}</ul>
        <p className="pts"><span>Points disponibles</span><b>{s.points}</b></p>
      </section>
      {!s.job && <Panel title="Choix de classe" tone="gold">{s.level < JOB_LEVEL ? <p>{m('Le Système te proposera une classe au niveau {0}.', JOB_LEVEL)}</p> : <><p>Un seul choix. Il est définitif.</p><div className="jobs">{Object.entries(JOBS).map(([id, j]) => <button key={id} onClick={() => setJob(id)} style={{ '--g': j.color } as React.CSSProperties}><Body bust front={false} color={j.color} label="" /><b>{j.name}</b><small>{j.text}</small></button>)}</div></>}</Panel>}
      <Panel title="Compétences passives"><ul className="skills">{SKILLS.map((k) => <li key={k.id} className={s.level >= k.level ? 'on' : ''}><b>{k.name}</b><span>{k.text}</span><small>{s.level >= k.level ? 'Active' : m('Niveau {0}', k.level)}</small></li>)}</ul></Panel>
      <Panel title="Échoppe" side={<b className="gold-t">{m('{0} or', s.gold)}</b>}>
        <ul className="shop"><li><div><b>Repas libre</b><span>{m('Un repas hors plan, sans pénalité. Tu en as {0}.', s.freeMeal)}</span></div><button className="btn ghost sm" disabled={s.gold < 350} onClick={() => buy(350, (x) => { x.freeMeal++ })}>350 or</button></li>
          <li><div><b>Passe de repos</b><span>{m('Un jour excusé, série protégée. Tu en as {0}.', s.restPass)}</span></div><button className="btn ghost sm" disabled={s.gold < 500} onClick={() => buy(500, (x) => { x.restPass++ })}>500 or</button></li>
          {Object.entries(AURAS).map(([id, a]) => <li key={id}><div><b><i className="dot" style={{ background: a.color }} />{m('Aura {0}', a.name)}</b><span>Change la lumière du Système.</span></div>{s.owned.includes(id) ? <button className="btn ghost sm" disabled={s.aura === id} onClick={() => update((x) => { x.aura = id })}>{s.aura === id ? 'Active' : 'Activer'}</button> : <button className="btn ghost sm" disabled={s.gold < a.price} onClick={() => buy(a.price, (x) => { x.owned.push(id); x.aura = id })}>{m('{0} or', a.price)}</button>}</li>)}</ul>
      </Panel>
    </div>
    <div className="col">
      <Panel title="Titres"><div className="chips">{s.titles.map((t) => <button key={t} className={`chip ${s.title === t ? 'on' : ''}`} aria-pressed={s.title === t} onClick={() => update((x) => { x.title = t })}>{t}</button>)}</div><p className="note">{m('Meilleure série : {0} jours.', s.bestStreak)}</p></Panel>
      <Panel title="Langue"><LangPicker /></Panel>
      <Panel title="Apparence"><ThemePicker /></Panel>
      <Panel title="Arsenal"><p>Tous les exercices en 3D, avec les consignes.</p><button className="btn ghost" onClick={() => onTab('arsenal')}>Ouvrir l’arsenal</button></Panel>
      <Panel title="Réglages"><div className="stack"><button className="btn ghost" onClick={() => onEdit('time')}>Emploi du temps</button><button className="btn ghost" onClick={() => onEdit('equip')}>Matériel</button><button className="btn ghost" onClick={() => onEdit('food')}>Réserve de nourriture</button><button className="btn ghost" onClick={() => update((x) => { x.voice = !x.voice })}>{s.voice ? 'Voix du coach : activée' : 'Voix du coach : coupée'}</button><button className="btn ghost" onClick={() => update((x) => { x.sound = !x.sound })}>{s.sound ? 'Sons : activés' : 'Sons : coupés'}</button>{isLimited(p) && <button className="btn ghost" onClick={() => update((x) => { x.profile!.medicalOk = true; rebuildToday(x, today(x)) })}>J’ai l’accord du médecin</button>}</div></Panel>
      <Panel title="Rappels"><p>Ajoute repas, séances et coucher à ton calendrier. Ton téléphone sonnera même si l’app est fermée.</p><button className="btn ghost" onClick={() => download('eveil-rappels.ics', calendar(s, today(s)), 'text/calendar')}>Télécharger le calendrier</button></Panel>
      <Panel title="Hors-ligne et sauvegarde"><p>Tes données vivent dans ce navigateur. Si tu l’effaces, elles disparaissent. Sauvegarde chaque mois.</p><div className="stack"><button className="btn ghost" onClick={async () => { setMsg('Préparation…'); try { download(`eveil-sauvegarde-${today(s)}.json`, await exportBackup(s), 'application/json'); setMsg('Sauvegarde téléchargée. Elle contient tes photos : garde-la en lieu sûr.') } catch { setMsg('La sauvegarde a échoué. Réessaie.') } }}>Télécharger ma sauvegarde</button><button className="btn ghost" onClick={async () => { setMsg('Téléchargement du module photo…'); setMsg(await warm() ? 'Analyse photo prête hors-ligne.' : 'Échec. Vérifie ta connexion.') }}>Préparer l’analyse photo hors-ligne</button></div><p className="note" aria-live="polite">{msg}</p></Panel>
      {!s.demo && <button className="link danger" onClick={() => setDel(true)}>Effacer mon parcours</button>}
    </div>
    {job && <Modal title={JOBS[job].name} onClose={() => setJob(undefined)}><p>{JOBS[job].text}</p><p>Ce choix est définitif.</p><div className="stack"><button className="btn big" onClick={() => { sfx.level(); update((x) => { x.job = job; if (!x.titles.includes(JOBS[job].name)) x.titles.push(JOBS[job].name) }); setJob(undefined) }}>Devenir cette classe</button><button className="btn ghost" onClick={() => setJob(undefined)}>Pas encore</button></div></Modal>}
    {del && <Modal title="Tout effacer ?" tone="penalty" onClose={() => setDel(false)}><Talk s={s} lines={farewell} /><p>Niveau, bilans et photos seront supprimés de cet appareil. C’est définitif sans sauvegarde.</p><div className="stack"><button className="btn ghost" onClick={() => setDel(false)}>Garder mon parcours</button><button className="btn bad" onClick={async () => { await clearPhotos().catch(() => {}); wipe() }}>Effacer définitivement</button></div></Modal>}
  </div>
}
