import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ImagePlus, X } from 'lucide-react'
import type { Shape, State } from '../engine/types'
import { getPhoto, shrink } from '../lib/photos'

export const AURAS: Record<string, { name: string; color: string; price: number }> = {
  azur: { name: 'Azur', color: '#4fb4ff', price: 0 }, jade: { name: 'Jade', color: '#3ddc97', price: 400 }, rubis: { name: 'Rubis', color: '#ff5d73', price: 700 },
  ombre: { name: 'Ombre', color: '#a78bfa', price: 1200 }, solaire: { name: 'Solaire', color: '#ffc24b', price: 2500 },
}
export const auraColor = (s: State) => AURAS[s.aura]?.color ?? AURAS.azur.color

export function Panel({ title, tone = '', side, children, className = '' }: { title?: ReactNode; tone?: '' | 'warn' | 'bad' | 'gold'; side?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`panel ${tone} ${className}`}>{title && <header className="panel-h"><h2>{title}</h2>{side && <div className="panel-side">{side}</div>}</header>}{children}</section>
}
export const Bar = ({ v, max, tone = '', label }: { v: number; max: number; tone?: string; label: string }) =>
  <div className={`bar ${tone}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(v * 10) / 10} aria-valuemin={0} aria-valuemax={max}><i style={{ width: `${Math.min(100, (v / max) * 100)}%` }} /></div>

export const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) =>
  <button type="button" className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>{children}</button>

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error ? <em className="err">{error}</em> : hint && <em>{hint}</em>}</label>
}
export function Modal({ title, tone = '', onClose, children }: { title: string; tone?: string; onClose?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return <dialog ref={ref} className={`modal ${tone}`} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose?.() }}>
    <header><h2>{title}</h2>{onClose && <button className="icon" aria-label="Fermer" onClick={onClose}><X /></button>}</header>
    <div className="modal-b">{children}</div>
  </dialog>
}
export function Photo({ id, alt }: { id?: string; alt: string }) {
  const [src, set] = useState<string>()
  useEffect(() => { let on = true; set(undefined); if (id) getPhoto(id).then((d) => on && set(d)).catch(() => {}); return () => { on = false } }, [id])
  return src ? <img src={src} alt={alt} className="photo" /> : null
}
export function PhotoInput({ label, onPhoto, preview, disabled }: { label: string; onPhoto: (d: string) => void; preview?: string; disabled?: boolean }) {
  const [err, setErr] = useState('')
  return <div className="photo-in">
    <label className={`drop ${disabled ? 'off' : ''}`}>
      {preview ? <img src={preview} alt="Aperçu de ta photo" /> : <span><ImagePlus />{label}</span>}
      <input type="file" accept="image/*" disabled={disabled} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { setErr(''); onPhoto(await shrink(f)) } catch { setErr('Image illisible. Essaie une photo JPG ou PNG.') } }} />
    </label>{err && <p className="err" role="alert">{err}</p>}
  </div>
}

export function Silhouette({ shape, color, ghost, label, size = 220 }: { shape: Shape; color: string; ghost?: Shape; label: string; size?: number }) {
  const body = (s: Shape) => {
    const k = 300, cx = 75, half = (v: number, y: number): [number, number] => [v * k, y * k]
    const th = Math.max(.052, s.hip / 2 - .012), r: [number, number][] = [half(.027, .125), half(.03, .148), half(s.shoulder / 2 * .92, .175), half(s.shoulder / 2, .2), half((s.shoulder * .42 + s.waist * .08), .27), half(s.waist / 2, .385), half(s.hip / 2, .49), half(s.hip / 2 * .97, .55), half(th * .82, .7), half(th * .74, .79), half(.034, .93), half(.044, .975)]
    const inner: [number, number][] = [half(.012, .975), half(.012, .93), half(.012, .79), half(.01, .7), half(.004, .54)]
    const side = (m: number) => [...r, ...inner].map(([x, y]) => [cx + m * x, y] as const)
    const curve = (p: (readonly [number, number])[]) => p.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const a = p[Math.max(0, i - 2)], b = p[i - 1], c = p[i], d = p[Math.min(p.length - 1, i + 1)]; return `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (d[0] - b[0]) / 6} ${c[1] - (d[1] - b[1]) / 6} ${x} ${y}` }).join('')
    const arm = (m: number) => `M${cx + m * (s.shoulder / 2 - .022) * k} ${.2 * k}Q${cx + m * (s.shoulder / 2 + .02) * k} ${.32 * k} ${cx + m * (s.shoulder / 2 + .045) * k} ${.48 * k}`
    return { l: curve(side(-1)) + `L${cx} ${.5 * k}L${cx} ${.125 * k}Z`, r: curve(side(1)) + `L${cx} ${.5 * k}L${cx} ${.125 * k}Z`, arms: [arm(-1), arm(1)], w: Math.max(9, s.waist * 62) }
  }
  const B = body(shape), G = ghost && body(ghost)
  return <svg viewBox="0 0 150 300" height={size} role="img" aria-label={label} className="sil">
    {G && <g fill="none" stroke="#8fa3c4" strokeWidth="1" strokeDasharray="3 3"><path d={G.l} /><path d={G.r} /></g>}
    <g fill={color} opacity={G ? .5 : .85}><path d={B.l} /><path d={B.r} /><ellipse cx="75" cy="19" rx="13" ry="17" />{B.arms.map((d) => <path key={d} d={d} stroke={color} strokeWidth={B.w} fill="none" strokeLinecap="round" />)}</g>
  </svg>
}
