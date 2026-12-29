import { Check, Play } from 'lucide-react'
import { addDays, diff, fmt } from '../engine/dates'
import { focusOf, MONTH, monthDay, monthStart, nameOf, partsOf, PILLARS, shareOf, TINT } from '../engine/pillars'
import { evalDue, questDone } from '../engine/quests'
import type { State } from '../engine/types'
import { m } from '../i18n'
import { today, update } from '../lib/store'
import { Bar, Panel } from './kit'

/** Les trois piliers du jour : ce qui compte pour chacun, et la priorité. */
export function Pillars({ s }: { s: State }) {
  const t = today(s), d = s.days[t], f = focusOf(s, t)
  return <Panel title="Tes trois piliers"><ul className="pillars">{PILLARS.map((x) => <li key={x} className={x === f ? 'on' : ''} style={{ '--p': TINT[x] } as React.CSSProperties}>
    <div><b>{nameOf(x, s.profile!)}</b>{x === f && <i>Priorité du jour</i>}</div><Bar v={shareOf(d, x)} max={1} label={nameOf(x, s.profile!)} />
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
