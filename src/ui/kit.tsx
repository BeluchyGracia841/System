import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ImagePlus, Moon, Sun, X } from 'lucide-react'
import { getLang, LANGS, setLang } from '../i18n'
import { get, refresh } from '../lib/store'
import { getTheme, isLight, setTheme } from '../lib/theme'
import type { HairStyle, Sex, Shape, State } from '../engine/types'
import { getPhoto, shrink } from '../lib/photos'

export const AURAS: Record<string, { name: string; color: string; ink: string; kit: string; price: number }> = {
  azur: { name: 'Azur', color: '#7fb0ff', ink: '#1549d8', kit: '#1549d8', price: 0 }, jade: { name: 'Jade', color: '#4fd69a', ink: '#0b7a4f', kit: '#0b7a4f', price: 400 }, rubis: { name: 'Rubis', color: '#ff7d86', ink: '#c01f35', kit: '#c01f35', price: 700 },
  ombre: { name: 'Ombre', color: '#b79bff', ink: '#5b33c9', kit: '#5b33c9', price: 1200 }, solaire: { name: 'Solaire', color: '#ffc94d', ink: '#8a5200', kit: '#b04a00', price: 2500 },
}
export const auraColor = (s: State) => AURAS[s.aura]?.color ?? AURAS.azur.color

/** Couleur du maillot : aplat sous texte blanc. */
export const auraKit = (s: State) => (AURAS[s.aura] ?? AURAS.azur).kit
/** Version foncée de l'aura, lisible sur fond clair. */
export const auraInk = (s: State) => (AURAS[s.aura] ?? AURAS.azur).ink

export function Panel({ title, tone = '', side, children, className = '' }: { title?: ReactNode; tone?: '' | 'warn' | 'bad' | 'gold' | 'urgent'; side?: ReactNode; children: ReactNode; className?: string }) {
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

const getMe = () => { const s = get(); return [s.avatar, s.level] }
/** Personnage 3D rendu en image, aux proportions données. */
export function Body({ color, shape, look, crest, sex, bust, front = true, label, className = '', pose, wear, face }: { pose?: string; face?: boolean; wear?: { gear?: number; skin?: string; hair?: string; style?: HairStyle; glow?: number; sex?: Sex; shape?: Shape; top?: string; low?: string; smile?: number; mark?: number }; color: string; shape?: Shape; look?: 'hunter' | 'shadow' | 'boss'; crest?: number; sex?: Sex; bust?: boolean; front?: boolean; label: string; className?: string }) {
  const [src, set] = useState<string>(), key = JSON.stringify([color, shape, look, crest, sex, bust, front, pose, wear, face, getMe()])
  useEffect(() => { let on = true; const id = setTimeout(() => import('../three/stage').then((m) => on && set(m.portrait({ accent: color, shape, look, crest, bust, front, pose, face, ...wear, ...(sex ? { sex } : {}) }))).catch(() => {}), 20); return () => { on = false; clearTimeout(id) } }, [key]) // eslint-disable-line
  return <span className={`body ${bust ? 'bust' : ''} ${className}`}>{src && <img src={src} alt={label} />}</span>
}
export function ThemePicker() {
  return <div className="langs" role="group" aria-label="Apparence">{([['auto', 'Automatique'], ['dark', 'Sombre'], ['light', 'Clair']] as const).map(([t, n]) => <button key={t} type="button" aria-pressed={getTheme() === t} className={getTheme() === t ? 'on' : ''} onClick={() => setTheme(t)}>{n}</button>)}</div>
}
export function ThemeToggle() {
  const l = isLight()
  return <button type="button" className="icon theme" aria-label={l ? 'Passer en mode sombre' : 'Passer en mode clair'} onClick={() => setTheme(l ? 'dark' : 'light')}>{l ? <Moon /> : <Sun />}</button>
}
export function LangPicker() {
  return <div className="langs" role="group" aria-label="Langue">{LANGS.map(([l, n]) => <button key={l} type="button" aria-pressed={getLang() === l} className={getLang() === l ? 'on' : ''} onClick={() => { setLang(l); refresh() }} title={n}><span data-raw="">{n}</span></button>)}</div>
}
