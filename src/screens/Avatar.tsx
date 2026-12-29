import { load3d } from '../three/load'
import { HeartHandshake, Lock, Share2, Wind } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { firstShape, FORMS, formOf, HAIRS, moodOf, shapeOf, SKINS, skinOf, STYLES, talk, totals, type Talk as Kind } from '../engine/avatar'
import { addDays, diff, fmt } from '../engine/dates'
import { FEATS } from '../engine/feats'
import { nextRank, RANKS } from '../engine/quests'
import type { State } from '../engine/types'
import { m } from '../i18n'
import { today, update } from '../lib/store'
import Breath from '../ui/Breath'
import { auraColor, Bar, Body, Modal, Panel } from '../ui/kit'
import Talk from '../ui/Talk'
const Viewer = lazy(load3d)
const ASK: [Kind, string][] = [['motive', 'Motive-moi'], ['origins', 'Rappelle-moi mes débuts'], ['quit', 'J’ai envie d’abandonner'], ['proud', 'J’ai réussi aujourd’hui'], ['low', 'Je vais mal']]
export const MOODS = ['À plat', 'Bof', 'Correct', 'Bien', 'En feu']

function Look({ s, onClose }: { s: State; onClose: () => void }) {
  const [a, setA] = useState(s.avatar), sex = s.profile!.sex, style = a.style ?? (sex === 'f' ? 'long' : 'pics')
  return <Modal title="Mon apparence" onClose={onClose}>
    <div className="center"><Body bust color={auraColor(s)} front={false} wear={skinOf(a, sex)} label="Aperçu de ton avatar" className="look" /></div>
    <h3>Teint</h3><div className="swatches">{SKINS.map((c, i) => <button key={c} style={{ background: c }} className={a.skin === i ? 'on' : ''} aria-pressed={a.skin === i} aria-label={m('Teint {0}', i + 1)} onClick={() => setA({ ...a, skin: i })} />)}</div>
    <h3>Coiffure</h3><div className="chips">{STYLES.map(([id, n]) => <button key={id} className={`chip ${style === id ? 'on' : ''}`} aria-pressed={style === id} onClick={() => setA({ ...a, style: id })}>{n}</button>)}</div>
    <h3>Couleur des cheveux</h3><div className="swatches">{HAIRS.map((c, i) => <button key={c} style={{ background: c }} className={a.hair === i ? 'on' : ''} aria-pressed={a.hair === i} aria-label={m('Couleur {0}', i + 1)} onClick={() => setA({ ...a, hair: i })} />)}</div>
    <button className="btn big" onClick={() => { update((x) => { x.avatar = a }); onClose() }}>C’est moi</button>
  </Modal>
}
function Journal({ s }: { s: State }) {
  const t = today(s), d = s.days[t], [text, setText] = useState(d.note ?? ''), [saved, setSaved] = useState(false)
  const old = Object.values(s.days).filter((x) => x.note && x.date !== t).sort((a, b) => b.date.localeCompare(a.date))
  return <Panel title="Carnet du jour">
    <p>Écris une ligne. Les jours difficiles, ton avatar te relira tes bons jours.</p>
    <div className="moods" role="group" aria-label="Énergie du jour">{MOODS.map((n, i) => <button key={n} className={d.mood === i + 1 ? 'on' : ''} aria-pressed={d.mood === i + 1} onClick={() => update((x) => { x.days[t].mood = i + 1 })}><i style={{ height: 6 + i * 5 }} />{n}</button>)}</div>
    <textarea aria-label="Note du jour" rows={2} maxLength={280} value={text} placeholder="Aujourd’hui…" onChange={(e) => { setText(e.target.value); setSaved(false) }} />
    <button className="btn ghost" disabled={text.trim() === (d.note ?? '')} onClick={() => { update((x) => { const y = x.days[t]; if (text.trim()) y.note = text.trim(); else delete y.note }); setSaved(true) }}>Garder cette ligne</button>
    <p className="note" aria-live="polite">{saved ? 'C’est écrit.' : ''}</p>
    {old.length > 0 && <details><summary>{m('Pages précédentes ({0})', old.length)}</summary><ul className="notes">{old.slice(0, 40).map((x) => <li key={x.date}><small>{fmt(x.date)}{x.mood && <> · <span>{MOODS[x.mood - 1]}</span></>}</small><p>{x.note}</p></li>)}</ul></details>}
  </Panel>
}
function Letter({ s }: { s: State }) {
  const t = today(s), [text, setText] = useState(''), [days, setDays] = useState(30), wait = s.letters.filter((l) => !l.read), read = s.letters.filter((l) => l.read)
  return <Panel title="Lettre au futur toi">
    <p>Écris au toi de plus tard. Ton avatar la garde fermée et te la rend à la date choisie.</p>
    {wait.map((l, i) => <p key={i} className="callout"><Lock /> {m('Lettre scellée jusqu’au {0}.', fmt(l.due, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>)}
    {wait.length < 3 && <><textarea aria-label="Ta lettre" rows={3} maxLength={1200} value={text} placeholder="Cher moi…" onChange={(e) => setText(e.target.value)} />
      <div className="chips">{[30, 90, 180, 365].map((n) => <button key={n} className={`chip ${days === n ? 'on' : ''}`} aria-pressed={days === n} onClick={() => setDays(n)}>{m('{0} jours', n)}</button>)}</div>
      <button className="btn ghost" disabled={!text.trim()} onClick={() => { update((x) => { x.letters.push({ date: t, due: addDays(t, days), text: text.trim() }) }); setText('') }}>Sceller la lettre</button></>}
    {read.length > 0 && <details><summary>{m('Lettres reçues ({0})', read.length)}</summary><ul className="notes">{read.map((l, i) => <li key={i}><small>{fmt(l.date)}</small><p>{l.text}</p></li>)}</ul></details>}
  </Panel>
}
export default function Avatar({ s }: { s: State }) {
  const t = today(s), color = auraColor(s), form = formOf(s.level), nx = nextRank(s.level), T = totals(s), mood = moodOf(s, t)
  const [say, setSay] = useState<{ k: Kind; l: string[] }>(() => ({ k: 'hello', l: talk(mood === 'fatigue' ? 'missed' : mood === 'fier' ? 'proud' : 'hello', s, t) }))
  const [look, setLook] = useState(false), [air, setAir] = useState(false), [msg, setMsg] = useState(''), [fresh, setFresh] = useState(false)
  const ask = (k: Kind) => { setFresh(true); setSay({ k, l: talk(k, s, t, s.talks + 1) }); update((x) => { x.talks++ }); scrollTo({ top: 0, behavior: 'smooth' }) }
  return <div className="cols">
    <div className="col">
      <section className="av"><div className="av-fig"><Suspense fallback={null}><Viewer exercise={mood} accent={color} label="Ton avatar" shape={shapeOf(s)} /></Suspense></div>
        <div className="av-t"><p className="tag">{m('Forme {0} sur 6', form + 1)}</p><h1>{FORMS[form].name}</h1><p className="note">{{ fatigue: 'Épuisé. Une journée validée le relèvera.', fier: 'Fier. Ta régularité se voit.', idle: 'Prêt. Il attend ton premier geste.' }[mood]}</p>
          {nx && <div><Bar v={s.level - RANKS[form].from} max={nx.from - RANKS[form].from} label="Progression vers la prochaine forme" /><p className="note">{m('Prochaine forme : {0}, au niveau {1}.', FORMS[form + 1].name, nx.from)}</p></div>}</div></section>
      <Panel title="Parle avec ton avatar"><Talk s={s} lines={say.l} auto={fresh} face={false}>{(say.k === 'quit' || say.k === 'low') && <button className="btn" onClick={() => setAir(true)}><Wind />Respirer avec lui</button>}</Talk>
        <div className="chips">{ASK.map(([k, n]) => <button key={k} className={`chip ${fresh && say.k === k ? 'on' : ''}`} onClick={() => ask(k)}>{k === 'low' && <HeartHandshake />}<span>{n}</span></button>)}</div></Panel>
      <Panel title="Son évolution"><ul className="forms">{FORMS.map((f, i) => <li key={f.name} className={i > form ? 'shut' : i === form ? 'on' : ''}><Body color={color} front={false} wear={{ gear: i, glow: 0 }} pose={i ? undefined : 'fatigue'} label={i > form ? 'Forme verrouillée' : f.name} /><b>{f.name}</b><small>{i > form ? m('Niveau {0}', RANKS[i].from) : i === form ? 'Actuelle' : 'Débloquée'}</small></li>)}</ul></Panel>
      <Journal s={s} key={t} />
    </div>
    <div className="col">
      <Panel title="Jour 1, aujourd’hui"><div className="vs"><figure><Body color="#7f8ca8" shape={firstShape(s)} wear={{ gear: 0, glow: 0 }} pose="fatigue" label="Jour 1" /><figcaption>Jour 1</figcaption></figure><figure><Body color={color} shape={shapeOf(s)} pose={mood === 'fier' ? 'fier' : undefined} label="Aujourd’hui" /><figcaption>{m('Jour {0}', diff(s.start, t) + 1)}</figcaption></figure></div>
        <dl className="kv">{([['Journées validées', T.days], ['Séances', T.sessions], ['Minutes de marche', T.walk], ['Litres d’eau', T.water], ['Portes franchies', T.gates], ['Meilleure série', s.bestStreak]] as const).map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{m('{0}', v)}</dd></div>)}</dl></Panel>
      <div className="stack"><button className="btn ghost" onClick={() => setLook(true)}>Changer son apparence</button><button className="btn ghost" onClick={async () => { setMsg('Création de la carte…'); try { const { shareCard } = await import('../lib/card'); await shareCard(s, t, color); setMsg('Carte prête. Elle ne contient ni poids ni mesures.') } catch { setMsg('La carte n’a pas pu être créée.') } }}><Share2 />Ma carte de progression</button><button className="btn ghost" onClick={() => setAir(true)}><Wind />Respiration guidée</button><p className="note" aria-live="polite">{msg}</p></div>
      <Panel title="Hauts faits" side={<b>{s.feats.length} / {FEATS.length}</b>}><ul className="feats">{FEATS.map((f) => { const ok = s.feats.includes(f.id), v = Math.min(f.goal, f.v(s, T)); return <li key={f.id} className={ok ? 'on' : ''}><div><b>{f.name}</b><span>{f.text}</span>{!ok && <Bar v={v} max={f.goal} label={f.name} />}</div><small>{ok ? 'Accompli' : m('{0} / {1}', v, f.goal)}</small></li> })}</ul></Panel>
      <Letter s={s} />
    </div>
    {look && <Look s={s} onClose={() => setLook(false)} />}{air && <Breath onClose={() => setAir(false)} />}
  </div>
}
