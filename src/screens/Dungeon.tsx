import { KeyRound, Lock, Swords } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { currentWeight } from '../engine/body'
import { sfx, speak } from '../engine/coach'
import { BOSS, BOSSES, gateBlocks, gateLock, gateName, keyGoal, nextBoss, type Boss } from '../engine/game'
import { unlock } from '../engine/quests'
import { blockSeconds } from '../engine/training'
import type { State } from '../engine/types'
import { m } from '../i18n'
import { today, update } from '../lib/store'
import { before } from '../engine/mentors'
import Mentor from '../ui/Mentor'
import { Spaces } from './Forge'
import { Bar, Body, Modal, Panel } from '../ui/kit'

const WHY = {
  limited: 'Les portes restent fermées tant qu’un médecin n’a pas donné son accord.', rest: 'Journée de repos. Aucune porte ne s’ouvre aujourd’hui.',
  done: 'Une seule porte par jour. Le corps se construit aussi au repos.', key: 'Il te faut une clé. Valide des journées complètes pour en gagner.',
}
export function Extraction({ boss, onDone }: { boss: Boss; onDone: () => void }) {
  const [st, setSt] = useState<'wait' | 'hold' | 'up'>('wait'), id = useRef(0)
  const down = () => { if (st !== 'wait') return; setSt('hold'); sfx.arise(); id.current = window.setTimeout(() => { setSt('up'); speak('Lève-toi'); update((s) => { if (!s.shadows.includes(boss.id)) s.shadows.push(boss.id); if (s.shadows.length === 1) unlock(s, 'Celui qui commande'); if (s.shadows.length === 6) unlock(s, 'Maître des Ombres') }) }, 1500) }
  const up = () => { if (st === 'hold') { clearTimeout(id.current); setSt('wait') } }
  useEffect(() => () => clearTimeout(id.current), [])
  return <div className={`extract ${st}`}>
    <div className="ex-f"><Body bust={false} front={false} look={st === 'up' ? 'shadow' : 'boss'} crest={boss.crest} sex={boss.sex} color={st === 'up' ? '#a06bff' : boss.color} label={boss.name} /></div>
    <div className="ex-t"><p className="tag">{st === 'up' ? 'Extraction réussie' : 'Extraction d’ombre possible'}</p><h1>{boss.name}</h1>
      {st === 'up' ? <><p className="lead">Cette ombre t’obéit. Elle renforce chaque effort que tu fais.</p><button className="btn big" autoFocus onClick={onDone}>L’accueillir dans l’armée</button></>
        : <><p className="lead">Il est tombé. Donne-lui un ordre.</p><button className="btn big hold arise" onPointerDown={down} onPointerUp={up} onPointerLeave={up} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); down() } }} onKeyUp={up}><span>Lève-toi</span></button><p className="note">Maintiens le bouton.</p></>}</div>
  </div>
}
const STAT = { force: 'Force', endurance: 'Endurance', agilite: 'Agilité', vitalite: 'Vitalité', volonte: 'Volonté' }
export default function Dungeon({ s, onEnter }: { s: State; onEnter: () => void }) {
  const t = today(s), lock = gateLock(s, t), { boss, rematch } = nextBoss(s, t), [sel, setSel] = useState<Boss>()
  const min = Math.round(gateBlocks(s, t, currentWeight(s)).reduce((a, b) => a + blockSeconds(b), 0) / 60)
  return <><Spaces at="donjon" /><div className="cols">
    <div className="col">
      <section className={`gate ${lock ? 'shut' : ''}`} style={{ '--g': boss.color } as React.CSSProperties}>
        <div className="portal"><i /><i /><i /><Body look="boss" crest={boss.crest} sex={boss.sex} color={boss.color} front={false} label={boss.name} /></div>
        <div className="gate-t"><p className="tag">{gateName(boss)}{rematch && <> · <span>revanche</span></>}</p><h1>{boss.name}</h1><p className="lead">{boss.line}</p>
          <p className="gate-m"><span><Swords />{min} min</span><span><KeyRound />{s.keys} <span>clé(s)</span></span></p>
          <button className="btn big" disabled={!!lock} onClick={() => { sfx.open(); onEnter() }}>{lock ? <><Lock /><span>Porte fermée</span></> : 'Entrer dans la porte'}</button>{lock && <p className="note">{WHY[lock]}</p>}</div>
      </section>
      <Mentor who="sevrin" lines={before('gate', 'sevrin', t)} auto={false} />
      <Panel title="Armée des ombres" side={<b>{s.shadows.length} / {BOSSES.length}</b>}><div className="army">{BOSSES.map((b) => { const on = s.shadows.includes(b.id); return <button key={b.id} disabled={!on} className={on ? 'on' : ''} onClick={() => setSel(b)}><Body bust front={false} look="shadow" crest={b.crest} sex={b.sex} color={on ? '#a06bff' : '#27324f'} label="" /><b>{on ? b.name : '???'}</b><small>{gateName(b)}</small></button> })}</div></Panel>
    </div>
    <div className="col">
      <Panel title="Clés de donjon"><p className="big-n">{s.keys}</p><Bar v={s.keyProg} max={keyGoal(s)} label="Prochaine clé" /><p className="note">{m('Prochaine clé : {0} / {1} journées validées.', s.keyProg, keyGoal(s))}</p></Panel>
      <Panel title="Règles des portes"><ul className="rules"><li>Un combat court, adapté à ton niveau et à ton matériel.</li><li>Chaque série terminée blesse le gardien.</li><li>S’il tombe, il devient ton ombre.</li><li>Fuir ne coûte rien, mais la porte se referme.</li></ul></Panel>
    </div>
    {sel && <Modal title={sel.name} tone="shadow" onClose={() => setSel(undefined)}><div className="center"><Body look="shadow" crest={sel.crest} sex={sel.sex} front={false} color="#a06bff" label={sel.name} className="tall" /></div><p>{BOSS[sel.id].line}</p><p><b>Bonus :</b> <span>{m('+{0} % d’XP · {1}', s.level >= 45 ? 4 : 2, STAT[sel.stat])}</span></p></Modal>}
  </div></>
}
