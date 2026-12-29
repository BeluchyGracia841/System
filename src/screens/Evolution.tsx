import { Lifts } from '../ui/Plan'
import { useState } from 'react'
import { currentWeight, guessShape, isGentle, isMinor, projection, targetShape } from '../engine/body'
import { addDays, diff, fmt, weekday } from '../engine/dates'
import { applyEval } from '../engine/evaluation'
import { evalDue, nextEval, rebuildToday } from '../engine/quests'
import { locale, m } from '../i18n'
import type { Eval, Shape, State } from '../engine/types'
import { putPhoto } from '../lib/photos'
import { today, update } from '../lib/store'
import { analyseBody, analyseProfile } from '../lib/vision'
import { auraColor, Field, Panel, Photo, PhotoInput, Body } from '../ui/kit'
import Mentor, { Road } from '../ui/Mentor'
import { Films } from '../ui/Month'
import { mentorOf } from '../engine/mentors'
import WeightChart from '../ui/WeightChart'

function EvalForm({ s }: { s: State }) {
  const p = s.profile!, gentle = isGentle(p), t = today(s)
  const [f, setF] = useState({ weight: String(currentWeight(s)), height: '', waist: '', pushups: '', squats: '', plank: '' })
  const [scan, setScan] = useState<{ data?: string; shape?: Shape; msg?: string; busy?: boolean }>({}), [prof, setProf] = useState<{ data?: string; neck?: number; msg?: string; busy?: boolean }>({}), [saving, setSaving] = useState(false)
  const who = mentorOf(s, t)
  const side = async (data: string) => { setProf({ data, busy: true, msg: 'Scan en cours…' }); try { const k = await analyseProfile(data); setProf({ data, neck: k, msg: m('Tête à {0}° en avant des épaules.', k) }) } catch (e) { setProf({ data, msg: (e as Error).message }) } }
  const n = (x: string) => { const v = Number(x.replace(',', '.')); return x.trim() && Number.isFinite(v) && v >= 0 ? v : undefined }
  const photo = async (data: string) => { if (gentle) return setScan({ data, msg: 'Photo gardée. Elle n’est pas notée.' }); setScan({ data, busy: true, msg: 'Scan en cours…' }); try { setScan({ data, shape: await analyseBody(data), msg: 'Scan réussi.' }) } catch (e) { setScan({ data, msg: (e as Error).message }) } }
  const w = n(f.weight), wa = n(f.waist), hh = n(f.height), ok = !prof.busy && (hh == null || (hh >= 100 && hh <= 230)) && !!w && w >= 30 && w <= 300 && (wa == null || (wa >= 40 && wa <= 220)) && !scan.busy && !saving
  const submit = async () => {
    setSaving(true)
    const id = scan.data ? await putPhoto(scan.data).catch(() => undefined) : undefined
    const sid = prof.data ? await putPhoto(prof.data).catch(() => undefined) : undefined
    const e: Eval = { height: hh, side: sid, neck: prof.neck, date: t, month: 0, weight: w!, waist: wa, photo: id, shape: scan.shape, pushups: n(f.pushups), squats: n(f.squats), plank: n(f.plank) }
    update((x) => { applyEval(x, e); rebuildToday(x, t) })
  }
  const demo = () => { const l = s.evals.at(-1)!, b = l.shape ?? guessShape(p, l.weight); update((x) => { applyEval(x, { date: t, month: 0, height: 173.6, neck: 16, weight: +(l.weight - 2.1).toFixed(1), waist: (l.waist ?? 95) - 2.5, shape: { shoulder: b.shoulder, waist: b.waist - .006, hip: b.hip - .004 }, pushups: (l.pushups ?? 10) + 4, squats: (l.squats ?? 25) + 6, plank: (l.plank ?? 40) + 15 }); rebuildToday(x, t) }) }
  const inp = (k: keyof typeof f, label: string) => <Field label={label}><input inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>
  return <Panel tone="gold" title={m('Bilan du mois {0}', s.evals.length)}>
    <Mentor who={who} auto={false} lines={['Présente-toi. Même lumière, même pose, même distance que la dernière fois.', 'Mesure ta taille le matin, dos au mur, sans chaussures.']} />
    <PhotoInput label="Photo du mois, de face" preview={scan.data} onPhoto={photo} disabled={scan.busy} /><p className="note" aria-live="polite">{scan.msg || 'Analyse sur ton appareil, aucun envoi.'}</p>
    <PhotoInput label="Photo de profil, pour la posture" preview={prof.data} onPhoto={side} disabled={prof.busy} /><p className="note" aria-live="polite">{prof.msg || 'Facultative. Elle mesure si ta tête part en avant.'}</p>
    <div className="grid2">{inp('height', 'Taille debout (cm)')}{!gentle && inp('weight', 'Poids (kg)')}{!gentle && inp('waist', 'Tour de taille (cm)')}{inp('pushups', 'Pompes (ta version)')}{inp('squats', 'Squats en 1 min')}{inp('plank', 'Planche (s)')}</div>
    <div className="stack"><button className="btn big" disabled={!ok} onClick={submit}>{scan.data ? 'Recevoir le verdict' : 'Continuer sans photo'}</button>{s.demo && <button className="btn ghost" onClick={demo}>Remplir avec un mois fictif</button>}</div>
  </Panel>
}
/** Avant / après : on glisse pour comparer deux photos gardées sur l'appareil. */
function Compare({ a, b }: { a: Eval; b: Eval }) {
  const [v, set] = useState(50)
  return <Panel title="Avant et après"><div className="cmp" style={{ '--v': `${v}%` } as React.CSSProperties}><Photo id={b.photo} alt={m('Photo du mois {0}', b.month)} /><div><Photo id={a.photo} alt={m('Photo du mois {0}', a.month)} /></div><i /></div><input type="range" min="0" max="100" value={v} aria-label="Comparer les deux photos" onChange={(e) => set(+e.target.value)} /><p className="cmp-l"><span>{a.month ? m('Mois {0}', a.month) : 'Départ'}</span><span>{m('Mois {0}', b.month)}</span></p></Panel>
}
function Height({ s }: { s: State }) {
  const p = s.profile!, hs = s.evals.filter((e) => e.height), ns = s.evals.filter((e) => e.neck != null), h0 = hs[0]?.height ?? p.height, h1 = hs.at(-1)?.height ?? p.height, d = +(h1 - h0).toFixed(1)
  return <Panel title="Hauteur et posture" side={<b>{d > 0 ? '+' : d < 0 ? '−' : ''}{n1(Math.abs(d))} cm</b>}><dl className="kv"><div><dt>Taille debout</dt><dd>{n1(h0)} → {n1(h1)} cm</dd></div><div><dt>Tête en avant, de profil</dt><dd>{ns.length ? `${ns[0].neck}° → ${ns.at(-1)!.neck}°` : '–'}</dd></div></dl><p className="note">{isMinor(p) ? 'Tu peux encore grandir. Ce sont le sommeil et les repas qui comptent, pas les étirements.' : 'À l’âge adulte, les os ne s’allongent plus. Mieux se tenir peut rendre un ou deux centimètres à un dos voûté, pas davantage.'}</p></Panel>
}
const n1 = (x: number) => x.toLocaleString(locale(), { maximumFractionDigits: 1 })
function Calendar({ s }: { s: State }) {
  const t = today(s), first = addDays(t, -((weekday(t) + 6) % 7) - 77)
  const N = { complete: 'validé', failed: 'échoué', excused: 'excusé', open: 'en cours' }
  return <><div className="cal">{Array.from({ length: 84 }, (_, i) => { const d = addDays(first, i), x = s.days[d]; return <i key={d} className={x?.status ?? 'none'} title={x ? m('{0} : {1}', fmt(d), N[x.status]) : fmt(d)} /> })}</div><p className="legend"><span><i className="complete" />Validé</span><span><i className="failed" />Échoué</span><span><i className="excused" />Excusé</span></p></>
}
export default function Evolution({ s }: { s: State }) {
  const p = s.profile!, t = today(s), gentle = isGentle(p), color = auraColor(s), l = s.evals.at(-1)!, first = s.evals[0]
  const cur = l.shape ?? guessShape(p, currentWeight(s)), start = first.shape ?? guessShape(p, first.weight), goal = targetShape(p)
  const closed = Object.values(s.days).filter((d) => d.status === 'complete' || d.status === 'failed'), ok = closed.filter((d) => d.status === 'complete').length
  const pics = s.evals.filter((e) => e.photo)
  const delta = currentWeight(s) - first.weight
  return <div className="cols">
    <div className="col">
      {evalDue(s, t) && <EvalForm s={s} key={s.evals.length} />}
      {!gentle && <Panel title="Ta forme"><div className="vs three">{([['Départ', start, '#7f8ca8'], ['Actuelle', cur, color], ['Cible', goal, '#ffc24b']] as const).map(([n, sh, c]) => <figure key={n}><Body shape={sh} color={c} label={n} /><figcaption>{n}</figcaption></figure>)}</div><p className="note">{l.shape ? 'Personnage construit avec les mesures de tes photos.' : 'Personnage estimé depuis ton poids. Une photo donnera une vraie mesure.'}</p></Panel>}
      {!gentle && pics.length > 1 && <Compare a={pics[0]} b={pics.at(-1)!} />}
      <Height s={s} />
      <Lifts s={s} />
      {!gentle && <Panel title="Poids" side={<b>{delta > 0 ? '+' : delta < 0 ? '−' : ''}{Math.abs(delta).toLocaleString(locale(), { maximumFractionDigits: 1 })} kg</b>}><WeightChart start={s.start} points={s.weights} band={projection(p, first.weight)} color="var(--sys)" /></Panel>}
      <Panel title="Bilans">{s.evals.slice().reverse().map((e) => <article key={e.date + e.month} className="eval">
        <div className="eval-h"><b>{e.month ? m('Mois {0}', e.month) : 'Départ'}</b><span>{fmt(e.date, { day: 'numeric', month: 'long', year: 'numeric' })}</span>{e.grade && <strong className={`grade g${e.grade}`}>{e.grade}</strong>}</div>
        <div className="eval-b"><Photo id={e.photo} alt={m('Photo du mois {0}', e.month)} /><div>{e.verdict && <p><b>{e.verdict}</b></p>}{e.notes ? <ul>{e.notes.map((n) => <li key={n} className={n[0] === '✓' ? 'y' : n[0] === '✕' ? 'n' : ''}>{n}</li>)}</ul> : <p>{gentle ? 'Point de départ enregistré.' : e.waist ? m('{0} kg, taille {1} cm. Point de départ enregistré.', e.weight, e.waist) : m('{0} kg. Point de départ enregistré.', e.weight)}</p>}</div></div>
      </article>)}</Panel>
    </div>
    <div className="col">
      <Films s={s} />
      <Road s={s} full />
      <Panel title="Régularité" side={<b>{closed.length ? Math.round((ok / closed.length) * 100) : 0} %</b>}><Calendar s={s} /></Panel>
      <Panel title="Performance">{(['pushups', 'squats', 'plank'] as const).some((k) => l[k] != null) ? <dl className="kv">{([['pushups', 'Pompes', ''], ['squats', 'Squats en 1 min', ''], ['plank', 'Planche', ' s']] as const).map(([k, n, u]) => <div key={k}><dt>{n}</dt><dd>{first[k] ?? '–'}{u} → {l[k] ?? '–'}{u}</dd></div>)}</dl> : <p>Aucun test enregistré. Fais-les au prochain bilan.</p>}</Panel>
      {!evalDue(s, t) && <Panel title="Prochain bilan"><p className="big-n">{Math.max(0, diff(t, nextEval(s)))} <small>jours</small></p><p>{fmt(nextEval(s))}</p><p>{gentle ? 'Tests de performance, photo facultative.' : 'Photo, taille, poids, tour de taille et tests.'}</p></Panel>}
    </div>
  </div>
}
