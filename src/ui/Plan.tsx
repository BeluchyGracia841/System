import { useMemo } from 'react'
import { EX } from '../data/exercises'
import { fmt } from '../engine/dates'
import { nameOf, TINT } from '../engine/pillars'
import { ahead, lifts } from '../engine/strength'
import type { Lifted, State } from '../engine/types'
import { m } from '../i18n'
import { today } from '../lib/store'
import { Panel } from './kit'

export function Ahead({ s }: { s: State }) {
  const t = today(s), l = useMemo(() => ahead(s, t), [s.profile, s.intensity, s.weights, t]) // eslint-disable-line
  return <Panel title="Tes sept prochains jours"><ul className="ahead">{l.map((d) => <li key={d.date} className={d.train ? 'on' : ''} style={{ '--p': TINT[d.focus] } as React.CSSProperties}><small>{fmt(d.date, { weekday: 'short', day: 'numeric' })}</small><span><b>{d.name}</b><small>{m('{0} min', d.min)} · <span>{nameOf(d.focus, s.profile!)}</span></small></span></li>)}</ul><p className="note">Ce plan s’adapte à tes retours après chaque séance.</p></Panel>
}
export function Lifts({ s }: { s: State }) {
  const l = useMemo(() => lifts(s), [s.days]), v = (b: Lifted) => `${b[1]} × ${b[2]}${EX[b[0]].time ? ' s' : ''}`
  return <Panel title="Ta force, exercice par exercice">{l.length ? <><dl className="kv">{l.map((x) => <div key={x.ex}><dt>{EX[x.ex].name}</dt><dd>{v(x.first)} → {v(x.best)}</dd></div>)}</dl><p className="note">Première séance validée, puis la meilleure.</p></> : <p>Valide quelques séances : tes progrès s’afficheront ici.</p>}</Panel>
}
