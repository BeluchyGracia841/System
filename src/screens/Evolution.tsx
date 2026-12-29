import { useState } from 'react'
import { currentWeight, guessShape, isGentle, projection, targetShape } from '../engine/body'
import { addDays, diff, fmt, weekday } from '../engine/dates'
import { applyEval } from '../engine/evaluation'
import { evalDue, nextEval, rebuildToday } from '../engine/quests'
import { locale, m } from '../i18n'
import type { Eval, Shape, State } from '../engine/types'
import { putPhoto } from '../lib/photos'
import { today, update } from '../lib/store'
import { analyseBody } from '../lib/vision'
import { auraColor, Field, Panel, Photo, PhotoInput, Body } from '../ui/kit'
import { Road } from '../ui/Mentor'
import WeightChart from '../ui/WeightChart'

function EvalForm({ s }: { s: State }) {
  const p = s.profile!, gentle = isGentle(p), t = today(s)
  const [f, setF] = useState({ weight: String(currentWeight(s)), waist: '', pushups: '', squats: '', plank: '' })
  const [scan, setScan] = useState<{ data?: string; shape?: Shape; msg?: string; busy?: boolean }>({}), [saving, setSaving] = useState(false)
  const n = (x: string) => { const v = Number(x.replace(',', '.')); return x.trim() && Number.isFinite(v) && v >= 0 ? v : undefined }
  const photo = async (data: string) => { if (gentle) return setScan({ data, msg: 'Photo gardée. Elle n’est pas notée.' }); setScan({ data, busy: true, msg: 'Scan en cours…' }); try { setScan({ data, shape: await analyseBody(data), msg: 'Scan réussi.' }) } catch (e) { setScan({ data, msg: (e as Error).message }) } }
  const w = n(f.weight), wa = n(f.waist), ok = !!w && w >= 30 && w <= 300 && (wa == null || (wa >= 40 && wa <= 220)) && !scan.busy && !saving
  const submit = async () => {
    setSaving(true)
    const id = scan.data ? await putPhoto(scan.data).catch(() => undefined) : undefined
    const e: Eval = { date: t, month: 0, weight: w!, waist: wa, photo: id, shape: scan.shape, pushups: n(f.pushups), squats: n(f.squats), plank: n(f.plank) }
    update((x) => { applyEval(x, e); rebuildToday(x, t) })
  }
  const demo = () => { const l = s.evals.at(-1)!, b = l.shape ?? guessShape(p, l.weight); update((x) => { applyEval(x, { date: t, month: 0, weight: +(l.weight - 2.1).toFixed(1), waist: (l.waist ?? 95) - 2.5, shape: { shoulder: b.shoulder, waist: b.waist - .006, hip: b.hip - .004 }, pushups: (l.pushups ?? 10) + 4, squats: (l.squats ?? 25) + 6, plank: (l.plank ?? 40) + 15 }); rebuildToday(x, t) }) }
  const inp = (k: keyof typeof f, label: string) => <Field label={label}><input inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>
  return <Panel tone="gold" title={m('Bilan du mois {0}', s.evals.length)}>
    <p>Présente-toi. Même lumière, même pose, même distance que la dernière fois.</p>
    <PhotoInput label="Photo du mois, de face" preview={scan.data} onPhoto={photo} disabled={scan.busy} /><p className="note" aria-live="polite">{scan.msg || 'Analyse sur ton appareil, aucun envoi.'}</p>
    <div className="grid2">{!gentle && inp('weight', 'Poids (kg)')}{!gentle && inp('waist', 'Tour de taille (cm)')}{inp('pushups', 'Pompes (ta version)')}{inp('squats', 'Squats en 1 min')}{inp('plank', 'Planche (s)')}</div>
    <div className="stack"><button className="btn big" disabled={!ok} onClick={submit}>Recevoir le verdict</button>{s.demo && <button className="btn ghost" onClick={demo}>Remplir avec un mois fictif</button>}</div>
  </Panel>
}
function Calendar({ s }: { s: State }) {
  const t = today(s), first = addDays(t, -((weekday(t) + 6) % 7) - 77)
  const N = { complete: 'validé', failed: 'échoué', excused: 'excusé', open: 'en cours' }
  return <><div className="cal">{Array.from({ length: 84 }, (_, i) => { const d = addDays(first, i), x = s.days[d]; return <i key={d} className={x?.status ?? 'none'} title={x ? m('{0} : {1}', fmt(d), N[x.status]) : fmt(d)} /> })}</div><p className="legend"><span><i className="complete" />Validé</span><span><i className="failed" />Échoué</span><span><i className="excused" />Excusé</span></p></>
}
export default function Evolution({ s }: { s: State }) {
  const p = s.profile!, t = today(s), gentle = isGentle(p), color = auraColor(s), l = s.evals.at(-1)!, first = s.evals[0]
  const cur = l.shape ?? guessShape(p, currentWeight(s)), start = first.shape ?? guessShape(p, first.weight), goal = targetShape(p)
  const closed = Object.values(s.days).filter((d) => d.status === 'complete' || d.status === 'failed'), ok = closed.filter((d) => d.status === 'complete').length
  const delta = currentWeight(s) - first.weight
  return <div className="cols">
    <div className="col">
      {evalDue(s, t) && <EvalForm s={s} key={s.evals.length} />}
      {!gentle && <Panel title="Ta forme"><div className="vs three">{([['Départ', start, '#7f8ca8'], ['Actuelle', cur, color], ['Cible', goal, '#ffc24b']] as const).map(([n, sh, c]) => <figure key={n}><Body shape={sh} color={c} label={n} /><figcaption>{n}</figcaption></figure>)}</div><p className="note">{l.shape ? 'Personnage construit avec les mesures de tes photos.' : 'Personnage estimé depuis ton poids. Une photo donnera une vraie mesure.'}</p></Panel>}
      {!gentle && <Panel title="Poids" side={<b>{delta > 0 ? '+' : delta < 0 ? '−' : ''}{Math.abs(delta).toLocaleString(locale(), { maximumFractionDigits: 1 })} kg</b>}><WeightChart start={s.start} points={s.weights} band={projection(p, first.weight)} color="var(--sys)" /></Panel>}
      <Panel title="Bilans">{s.evals.slice().reverse().map((e) => <article key={e.date + e.month} className="eval">
        <div className="eval-h"><b>{e.month ? m('Mois {0}', e.month) : 'Départ'}</b><span>{fmt(e.date, { day: 'numeric', month: 'long', year: 'numeric' })}</span>{e.grade && <strong className={`grade g${e.grade}`}>{e.grade}</strong>}</div>
        <div className="eval-b"><Photo id={e.photo} alt={m('Photo du mois {0}', e.month)} /><div>{e.verdict && <p><b>{e.verdict}</b></p>}{e.notes ? <ul>{e.notes.map((n) => <li key={n} className={n[0] === '✓' ? 'y' : n[0] === '✕' ? 'n' : ''}>{n}</li>)}</ul> : <p>{gentle ? 'Point de départ enregistré.' : e.waist ? m('{0} kg, taille {1} cm. Point de départ enregistré.', e.weight, e.waist) : m('{0} kg. Point de départ enregistré.', e.weight)}</p>}</div></div>
      </article>)}</Panel>
    </div>
    <div className="col">
      <Road s={s} full />
      <Panel title="Régularité" side={<b>{closed.length ? Math.round((ok / closed.length) * 100) : 0} %</b>}><Calendar s={s} /></Panel>
      <Panel title="Performance">{(['pushups', 'squats', 'plank'] as const).some((k) => l[k] != null) ? <dl className="kv">{([['pushups', 'Pompes', ''], ['squats', 'Squats en 1 min', ''], ['plank', 'Planche', ' s']] as const).map(([k, n, u]) => <div key={k}><dt>{n}</dt><dd>{first[k] ?? '–'}{u} → {l[k] ?? '–'}{u}</dd></div>)}</dl> : <p>Aucun test enregistré. Fais-les au prochain bilan.</p>}</Panel>
      {!evalDue(s, t) && <Panel title="Prochain bilan"><p className="big-n">{Math.max(0, diff(t, nextEval(s)))} <small>jours</small></p><p>{fmt(nextEval(s))}</p><p>{gentle ? 'Tests de performance, photo facultative.' : 'Photo, poids, tour de taille et tests.'}</p></Panel>}
    </div>
  </div>
}
