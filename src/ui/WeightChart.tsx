import { useState } from 'react'
import { m as msg } from '../i18n'
import { addDays, diff, fmt } from '../engine/dates'

interface Props { start: string; points: { date: string; kg: number }[]; band: { slow: number; fast: number }[]; color: string }
/** Poids réel, posé sur la fourchette prévue pour 12 mois. */
export default function WeightChart({ start, points, band, color }: Props) {
  const [hov, setHov] = useState<number>()
  const W = innerWidth < 600 ? 360 : 640, H = 250, L = 34, R = 14, T = 14, B = 26
  const all = [...points.map((p) => p.kg), ...band.flatMap((b) => [b.slow, b.fast])]
  const lo = Math.floor((Math.min(...all) - 1) / 5) * 5, hi = Math.ceil((Math.max(...all) + 1) / 5) * 5
  const x = (days: number) => L + (Math.min(365, days) / 365) * (W - L - R), y = (kg: number) => T + ((hi - kg) / (hi - lo)) * (H - T - B)
  const px = points.map((p) => [x(diff(start, p.date)), y(p.kg)])
  const area = band.map((b, i) => `${i ? 'L' : 'M'}${x(i * 30.4)} ${y(b.slow)}`).join('') + band.map((_, i) => { const j = band.length - 1 - i; return `L${x(j * 30.4)} ${y(band[j].fast)}` }).join('') + 'Z'
  const step = hi - lo > 25 ? 10 : 5, ticks = Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step)
  const h = hov != null ? points[hov] : undefined, last = points.length - 1
  return <div className="chart">
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={msg('Poids de {0} à {1} kg', points[0]?.kg ?? 0, points[last]?.kg ?? 0)} onPointerLeave={() => setHov(undefined)}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(), mx = ((e.clientX - r.left) / r.width) * W; let b = 0; px.forEach((p, i) => { if (Math.abs(p[0] - mx) < Math.abs(px[b][0] - mx)) b = i }); setHov(b) }}>
      {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" /><text x={L - 8} y={y(t) + 4} textAnchor="end">{t}</text></g>)}
      {[0, 3, 6, 9, 12].map((m) => <text key={m} x={x(m * 30.4)} y={H - 6} textAnchor={m === 12 ? 'end' : m ? 'middle' : 'start'}>{m ? (W < 600 ? `M${m}` : msg('Mois {0}', m)) : 'Départ'}</text>)}
      <path d={area} fill="#8fa3c4" opacity=".16" />
      <polyline points={px.map((p) => p.join()).join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      {px.length > 0 && <circle cx={px[last][0]} cy={px[last][1]} r="5" fill={color} stroke="var(--pan)" strokeWidth="2" />}
      {h && <><line x1={px[hov!][0]} x2={px[hov!][0]} y1={T} y2={H - B} stroke="var(--mut)" /><circle cx={px[hov!][0]} cy={px[hov!][1]} r="5" fill={color} stroke="var(--pan)" strokeWidth="2" /></>}
    </svg>
    <p className="chart-read">{h ? `${fmt(h.date)} · ${h.kg} kg` : 'Ligne : ton poids en kg. Zone grise : fourchette réaliste prévue, pas une promesse.'}</p>
    <details><summary>Voir les valeurs</summary><table><tbody>{points.map((p, i) => <tr key={i}><td>{fmt(p.date)}</td><td>{p.kg} kg</td></tr>)}</tbody></table></details>
  </div>
}
export const monthDate = (s: string, m: number) => addDays(s, Math.round(m * 30.4))
