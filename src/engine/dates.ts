export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export const diff = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5)
export const weekday = (s: string) => parse(s).getDay()
export const fmt = (s: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) =>
  parse(s).toLocaleDateString('fr-FR', o)
export const shiftTime = (t: string, min: number) => {
  const [h, m] = t.split(':').map(Number)
  const x = (((h * 60 + m + min) % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
/** Pseudo-aléatoire stable : même date, même plan. */
export const hash = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
