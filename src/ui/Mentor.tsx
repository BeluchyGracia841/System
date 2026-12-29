import { Play, Volume2 } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { speakAll } from '../engine/coach'
import { CHAPTERS, chapter, lead, MENTORS, opensOn } from '../engine/mentors'
import { fmt } from '../engine/dates'
import type { MentorId, State, SysMsg } from '../engine/types'
import { m } from '../i18n'
import { today } from '../lib/store'
import { isLight } from '../lib/theme'
import { Bar, Body, Modal, Panel } from './kit'

const tint = (w: MentorId) => (isLight() ? MENTORS[w].ink : MENTORS[w].color)
export const Face = ({ who, smile = -1, className = '' }: { who: MentorId; smile?: number; className?: string }) =>
  <Body bust face front={false} color={MENTORS[who].color} wear={{ ...MENTORS[who].wear, smile }} label={MENTORS[who].name} className={className} />
/** Le maître parle : visage, nom, phrases. */
export default function Mentor({ who, lines, auto = true, big, dark, children }: { who: MentorId; lines: string[]; auto?: boolean; big?: boolean; dark?: boolean; children?: ReactNode }) {
  const key = lines.join('|'), M = MENTORS[who]
  useEffect(() => { if (!auto) return; speakAll(lines, false, M.pitch); return () => window.speechSynthesis?.cancel() }, [key]) // eslint-disable-line
  return <div className={`mentor ${big ? 'big' : ''}`} style={{ '--sys': dark ? M.color : tint(who) } as React.CSSProperties}>
    <Face who={who} /><div className="bubble"><p className="tag"><b>{M.name}</b> · <span>{M.role}</span></p><div>{lines.map((l, i) => <p key={i}>{l}</p>)}</div><button className="icon" aria-label="Écouter" onClick={() => speakAll(lines, true, M.pitch)}><Volume2 /></button></div>{children}
  </div>
}
export function Toast({ msg, onDone, onFilm }: { msg: SysMsg; onDone: () => void; onFilm: () => void }) {
  useEffect(() => { const id = setTimeout(onDone, 12000); return () => clearTimeout(id) }, [msg.id]) // eslint-disable-line
  return <div className="toast" role="status" onClick={onDone}><Mentor who={msg.who!} lines={msg.lines}>{msg.shots && <button className="btn sm" onClick={(e) => { e.stopPropagation(); onFilm() }}><Play /><span>Voir pourquoi, en vidéo</span></button>}</Mentor></div>
}
/** Seul moment où les deux maîtres sourient. */
export function Finale({ msg, onDone }: { msg: SysMsg; onDone: () => void }) {
  useEffect(() => { speakAll(msg.lines, false, MENTORS.sevrin.pitch); return () => window.speechSynthesis?.cancel() }, []) // eslint-disable-line
  return <Modal title={msg.title} tone="sys level" onClose={onDone}><div className="duo">{(['sevrin', 'brakka'] as const).map((w) => <figure key={w}><Face who={w} smile={1} /><figcaption>{MENTORS[w].name}</figcaption></figure>)}</div>{msg.lines.map((l) => <p key={l}>{l}</p>)}<button className="btn big" autoFocus onClick={onDone}>Merci, maîtres</button></Modal>
}
export function Road({ s, full }: { s: State; full?: boolean }) {
  const i = Math.min(11, s.road), t = today(s), open = opensOn(s, i) <= t, w = lead(i)
  return <Panel title="La route d’un an" side={<b>{s.road} / 12</b>}>
    {s.road === 12 ? <p className="callout good">Route terminée. Les deux maîtres ont souri.</p> : <><div className="road-h"><Face who={w} /><div><p className="tag">{m('Chapitre {0}', i + 1)}</p><b>{CHAPTERS[i]}</b><small>{open ? m('Avec {0}', MENTORS[w].name) : m('S’ouvre le {0}', fmt(opensOn(s, i)))}</small></div></div>
      <ul className="road-g">{chapter(s, i).map(([n, v, g]) => <li key={n}><span>{n}</span><b>{m('{0} / {1}', Math.min(v, g), g)}</b><Bar v={v} max={g} label={n} /></li>)}</ul></>}
    {full && <ol className="road">{CHAPTERS.map((c, k) => <li key={c} className={k < s.road ? 'on' : k === s.road ? 'now' : ''}><i>{k + 1}</i><b>{c}</b><small>{MENTORS[lead(k)].name}</small></li>)}</ol>}
    <p className="note">Termine les 12 chapitres sur un an. Ce jour-là seulement, tes maîtres souriront.</p>
  </Panel>
}
