import { Flame, Lock } from 'lucide-react'
import { EX } from '../data/exercises'
import { sfx } from '../engine/coach'
import { before, forgeIn, forgeLock, forgeTrial, HEAT, heatOf, LAWS, MENTORS } from '../engine/mentors'
import type { Block, State } from '../engine/types'
import { m } from '../i18n'
import { today } from '../lib/store'
import { Bar, Body, Panel } from '../ui/kit'
import Mentor, { Road } from '../ui/Mentor'

const WHY = { limited: 'La Forge reste fermée tant qu’un médecin n’a pas donné son accord.', rest: 'Journée de repos. Le feu attendra.', done: 'Un seul combat par jour : une porte ou une épreuve.', cool: 'Le métal refroidit. Trois jours entre deux épreuves.' }
export const Spaces = ({ at }: { at: 'donjon' | 'forge' }) => <nav className="spaces" aria-label="Espaces de combat">{([['donjon', 'Donjon', 'Sévrin'], ['forge', 'Forge', 'Brakka']] as const).map(([id, n, w]) => <a key={id} href={`#${id}`} aria-current={at === id ? 'page' : undefined}><b>{n}</b><small>{w}</small></a>)}</nav>
export default function Forge({ s, onEnter }: { s: State; onEnter: (b: Block) => void }) {
  const t = today(s), lock = forgeLock(s, t), b = forgeTrial(s, t), h = heatOf(s.streak), nx = HEAT.find((x) => x.from > s.streak), M = MENTORS.brakka
  const amount = (r: number, time: boolean) => (time ? `${r} s` : m('{0} répétitions', r))
  return <><Spaces at="forge" /><div className="cols">
    <div className="col">
      <section className={`gate forge ${lock ? 'shut' : ''}`} style={{ '--g': M.color } as React.CSSProperties}><div className="portal"><i /><i /><i /><Body front={false} color={M.color} wear={{ ...M.wear, smile: -1 }} pose="fier" label={M.name} /></div>
        <div className="gate-t"><p className="tag">{m('Épreuve {0}', s.forge.wins + 1)}</p><h1>La Forge</h1>{b && <><p className="lead">{EX[b.ex].name}</p><p>{m('3 séries de {0}.', amount(b.reps, b.time))} {s.forge.best[b.ex] ? m('Ton record : {0}.', amount(s.forge.best[b.ex], b.time)) : <span>Premier record à poser.</span>}</p></>}
          <button className="btn big" disabled={!!lock || !b} onClick={() => { sfx.open(); onEnter(b!) }}>{lock ? <><Lock /><span>Forge fermée</span></> : 'Dépasser ma limite'}</button>{lock && <p className="note">{lock === 'cool' ? m('Le métal refroidit. Reviens dans {0} j.', forgeIn(s, t)) : WHY[lock]}</p>}</div></section>
      <Mentor who="brakka" lines={before('forge', 'brakka', t)} auto={false} />
      <Panel title="Les sept lois" side={<b>{LAWS.filter(([n]) => s.forge.wins >= n).length} / 7</b>}><ul className="laws">{LAWS.map(([n, a, c]) => { const on = s.forge.wins >= n; return <li key={a} className={on ? 'on' : ''}>{on ? <><b>{a}</b><span>{c}</span></> : <><b>???</b><span>{m('Se révèle après {0} épreuves.', n)}</span></>}</li> })}</ul></Panel>
    </div>
    <div className="col">
      <Panel title="Feu intérieur" side={<Flame />}><p className="big-n">{h.name}</p><Bar v={s.streak} max={nx?.from ?? 30} label="Feu intérieur" /><p>{m('+{0} % d’XP sur toutes tes quêtes.', h.xp)}</p><p className="note">{nx ? m('{0} à {1} jours de série. Un jour raté éteint le feu.', nx.name, nx.from) : 'Chaleur maximale. Ne laisse pas le feu mourir.'}</p></Panel>
      <Road s={s} />
      <Panel title="Règles de la Forge"><ul className="rules"><li>Une épreuve tous les trois jours.</li><li>Ton seul adversaire est ton propre record.</li><li>La forme compte plus que le nombre.</li><li>Douleur vive : tu t’arrêtes, sans honte.</li></ul></Panel>
    </div>
  </div></>
}
