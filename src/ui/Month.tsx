import { Check, Play } from 'lucide-react'
import { addDays, diff, fmt } from '../engine/dates'
import { focusOf, MONTH, monthDay, monthStart, nameOf, partsOf, PILLARS, shareOf, TINT } from '../engine/pillars'
import { evalDue, questDone } from '../engine/quests'
import type { State } from '../engine/types'
import { m } from '../i18n'
import { today, update } from '../lib/store'
import { Panel } from './kit'

/** Couloir n° i, parcouru comme sur une piste : départ en bas, vers la droite. */
const lane = (i: number) => { const g = 10 + i * 19, r = 88 - i * 19, a = 98, b = 242; return `M170 ${196 - g}H${b}A${r} ${r} 0 0 0 ${b} ${g}H${a}A${r} ${r} 0 0 0 ${a} ${196 - g}Z` }
/** Les trois piliers du jour : ce qui compte pour chacun, et la priorité. */
export function Pillars({ s }: { s: State }) {
  const t = today(s), d = s.days[t], f = focusOf(s, t), man = d.quests.filter((q) => q.mandatory)
  return <Panel title="Tes trois piliers"><div className="track"><svg viewBox="0 0 340 196" aria-hidden="true">{PILLARS.map((x, i) => <g key={x} style={{ '--p': TINT[x] } as React.CSSProperties}><path className="lane" d={lane(i)} /><path className="run" d={lane(i)} pathLength={100} strokeDasharray={`${Math.min(100, shareOf(d, x) * 100)} 200`} strokeOpacity={shareOf(d, x) ? 1 : 0} /></g>)}<path className="line" d="M170 139V195" /></svg><div><b>{man.filter(questDone).length}/{man.length}</b><span>Quêtes du jour</span></div></div>
    <ul className="pillars">{PILLARS.map((x, i) => <li key={x} style={{ '--p': TINT[x] } as React.CSSProperties}>
    <span className="n" aria-hidden="true">{i + 1}</span><h3><span>{nameOf(x, s.profile!)}</span>{x === f && <i>Priorité du jour</i>}</h3><span className="pct" role="progressbar" aria-label={nameOf(x, s.profile!)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(shareOf(d, x) * 100)}>{Math.round(shareOf(d, x) * 100)} %</span>
    <p>{partsOf(d, x).map((q) => <span key={q.id} className={questDone(q) ? 'fait' : ''}>{questDone(q) && <Check />}<span>{x === 'hauteur' && q.id === 'training' ? 'Gestes de posture' : q.title}</span></span>)}</p></li>)}</ul></Panel>
}
/** Trente et une cases, puis le maître demande la photo. */
export function MonthPanel({ s }: { s: State }) {
  const t = today(s), from = monthStart(s), day = monthDay(s, t), due = evalDue(s, t)
  const N = { complete: 'validé', failed: 'échoué', excused: 'excusé', open: 'en cours' }
  const ok = Array.from({ length: MONTH }, (_, i) => s.days[addDays(from, i)]).filter((d) => d?.status === 'complete').length
  return <Panel title={m('Mois {0} sur 12', Math.min(12, s.evals.length))} side={<b>{m('{0} / {1}', day, MONTH)}</b>}>
    <div className="days31">{Array.from({ length: MONTH }, (_, i) => { const d = addDays(from, i), x = s.days[d]; return <i key={d} className={`${x?.status ?? ''} ${d === t ? 'now' : ''}`} title={x ? m('{0} : {1}', fmt(d), N[x.status]) : fmt(d)}>{i + 1}</i> })}</div>
    <p>{m('{0} journées validées ce mois-ci.', ok)}</p><p className="note">{due ? 'Le mois est complet. Ton maître attend ton bilan.' : m('Encore {0} jours, puis ton maître demande ta photo.', Math.max(1, diff(t, addDays(from, MONTH))))}</p>
  </Panel>
}
export function Films({ s }: { s: State }) {
  if (!s.vids.length) return null
  return <Panel title="Vidéos de tes maîtres"><ul className="films">{s.vids.slice().reverse().map((v, i) => <li key={i}><button onClick={() => update((x) => { x.msgs.push({ id: Date.now(), tone: 'video', title: v.title, lines: [], who: v.shots[0].who, shots: v.shots }) })}><Play /><span><b>{v.title}</b><small>{fmt(v.date)}</small></span></button></li>)}</ul></Panel>
}
