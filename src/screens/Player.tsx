import { lazy, Suspense, useState } from 'react'
import { isLimited } from '../engine/body'
import { need, nextRank, rankOf, rebuildToday } from '../engine/quests'
import type { Profile, State } from '../engine/types'
import { calendar, download, exportBackup } from '../lib/files'
import { clearPhotos } from '../lib/photos'
import { today, update, wipe } from '../lib/store'
import { warm } from '../lib/vision'
import { EquipmentForm, FoodForm, TimeForm } from '../ui/forms'
import { AURAS, auraColor, Bar, Modal, Panel } from '../ui/kit'
const Viewer = lazy(() => import('../three/Viewer'))
export type Edit = 'equip' | 'food' | 'time' | null
const STATS = [['force', 'Force'], ['endurance', 'Endurance'], ['agilite', 'Agilité'], ['vitalite', 'Vitalité'], ['volonte', 'Volonté']] as const

export function EditModal({ s, edit, onClose }: { s: State; edit: Exclude<Edit, null>; onClose: () => void }) {
  const [p, setP] = useState<Profile>(s.profile!), set = (o: Partial<Profile>) => setP((x) => ({ ...x, ...o }))
  const bad = edit === 'time' ? p.days.length < 2 || p.days.length > 6 : edit === 'food' ? p.foods.length < 4 : false
  return <Modal title={{ equip: 'Mon matériel', food: 'Ma réserve', time: 'Mon emploi du temps' }[edit]} onClose={onClose}>
    {edit === 'equip' ? <EquipmentForm p={p} set={set} /> : edit === 'food' ? <FoodForm p={p} set={set} /> : <TimeForm p={p} set={set} />}
    <button className="btn big" disabled={bad} onClick={() => { update((x) => { x.profile = p; rebuildToday(x, today(x)) }); onClose() }}>Enregistrer et recalculer le plan</button>
  </Modal>
}
export default function Player({ s, onEdit }: { s: State; onEdit: (e: Edit) => void }) {
  const r = rankOf(s.level), nx = nextRank(s.level), color = auraColor(s), p = s.profile!
  const [del, setDel] = useState(false), [msg, setMsg] = useState('')
  const max = Math.max(60, ...Object.values(s.stats))
  const buy = (cost: number, f: (x: State) => void) => update((x) => { if (x.gold >= cost) { x.gold -= cost; f(x) } })
  return <div className="cols">
    <div className="col">
      <section className="hero player"><div className="hero-t"><p className="tag">{s.title}</p><h1>{p.name}</h1><p className="rank" style={{ color }}>Rang {r.r}</p><div className="lv"><span>Niveau {s.level}</span><span>{s.xp} / {need(s.level)} XP</span></div><Bar v={s.xp} max={need(s.level)} label="Expérience" /><p className="note">{nx ? `Rang ${nx.r} au niveau ${nx.from}.` : 'Rang maximal atteint.'}</p></div>
        <div className="hero-fig"><Suspense fallback={null}><Viewer accent={color} label="Ton avatar" spin /></Suspense></div></section>
      <Panel title="Attributs"><p className="note">Ils montent avec le travail fait, pas avec des points à distribuer.</p><ul className="stats">{STATS.map(([k, n]) => <li key={k}><span>{n}</span><Bar v={s.stats[k]} max={max} label={n} /><b>{s.stats[k]}</b></li>)}</ul></Panel>
      <Panel title="Échoppe" side={<b className="gold-t">{s.gold} or</b>}>
        <ul className="shop"><li><div><b>Repas libre</b><span>Un repas hors plan, sans pénalité. Tu en as {s.freeMeal}.</span></div><button className="btn ghost sm" disabled={s.gold < 350} onClick={() => buy(350, (x) => { x.freeMeal++ })}>350 or</button></li>
          <li><div><b>Passe de repos</b><span>Un jour excusé, série protégée. Tu en as {s.restPass}.</span></div><button className="btn ghost sm" disabled={s.gold < 500} onClick={() => buy(500, (x) => { x.restPass++ })}>500 or</button></li>
          {Object.entries(AURAS).map(([id, a]) => <li key={id}><div><b><i className="dot" style={{ background: a.color }} />Aura {a.name}</b><span>Change la lumière du Système.</span></div>{s.owned.includes(id) ? <button className="btn ghost sm" disabled={s.aura === id} onClick={() => update((x) => { x.aura = id })}>{s.aura === id ? 'Active' : 'Activer'}</button> : <button className="btn ghost sm" disabled={s.gold < a.price} onClick={() => buy(a.price, (x) => { x.owned.push(id); x.aura = id })}>{a.price} or</button>}</li>)}</ul>
      </Panel>
    </div>
    <div className="col">
      <Panel title="Titres"><div className="chips">{s.titles.map((t) => <button key={t} className={`chip ${s.title === t ? 'on' : ''}`} aria-pressed={s.title === t} onClick={() => update((x) => { x.title = t })}>{t}</button>)}</div><p className="note">Meilleure série : {s.bestStreak} jours.</p></Panel>
      <Panel title="Réglages"><div className="stack"><button className="btn ghost" onClick={() => onEdit('time')}>Emploi du temps</button><button className="btn ghost" onClick={() => onEdit('equip')}>Matériel</button><button className="btn ghost" onClick={() => onEdit('food')}>Réserve de nourriture</button><button className="btn ghost" onClick={() => update((x) => { x.voice = !x.voice })}>Voix du coach : {s.voice ? 'activée' : 'coupée'}</button>{isLimited(p) && <button className="btn ghost" onClick={() => update((x) => { x.profile!.medicalOk = true; rebuildToday(x, today(x)) })}>J’ai l’accord du médecin</button>}</div></Panel>
      <Panel title="Rappels"><p>Ajoute repas, séances et coucher à ton calendrier. Ton téléphone sonnera même si l’app est fermée.</p><button className="btn ghost" onClick={() => download('eveil-rappels.ics', calendar(s, today(s)), 'text/calendar')}>Télécharger le calendrier</button></Panel>
      <Panel title="Hors-ligne et sauvegarde"><p>Tes données vivent dans ce navigateur. Si tu l’effaces, elles disparaissent. Sauvegarde chaque mois.</p><div className="stack"><button className="btn ghost" onClick={async () => { setMsg('Préparation…'); try { download(`eveil-sauvegarde-${today(s)}.json`, await exportBackup(s), 'application/json'); setMsg('Sauvegarde téléchargée. Elle contient tes photos : garde-la en lieu sûr.') } catch { setMsg('La sauvegarde a échoué. Réessaie.') } }}>Télécharger ma sauvegarde</button><button className="btn ghost" onClick={async () => { setMsg('Téléchargement du module photo…'); setMsg(await warm() ? 'Analyse photo prête hors-ligne.' : 'Échec. Vérifie ta connexion.') }}>Préparer l’analyse photo hors-ligne</button></div><p className="note" aria-live="polite">{msg}</p></Panel>
      {!s.demo && <button className="link danger" onClick={() => setDel(true)}>Effacer mon parcours</button>}
    </div>
    {del && <Modal title="Tout effacer ?" tone="penalty" onClose={() => setDel(false)}><p>Niveau, bilans et photos seront supprimés de cet appareil. C’est définitif sans sauvegarde.</p><div className="stack"><button className="btn ghost" onClick={() => setDel(false)}>Garder mon parcours</button><button className="btn bad" onClick={async () => { await clearPhotos().catch(() => {}); wipe() }}>Effacer définitivement</button></div></Modal>}
  </div>
}
