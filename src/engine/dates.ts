import { getLang, locale } from '../i18n'
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export const diff = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5)
export const weekday = (s: string) => parse(s).getDay()
const HT = { m: ['janvye', 'fevriye', 'mas', 'avril', 'me', 'jen', 'jiyè', 'out', 'septanm', 'oktòb', 'novanm', 'desanm'], d: ['dimanch', 'lendi', 'madi', 'mèkredi', 'jedi', 'vandredi', 'samdi'] }
export const fmt = (s: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) => {
  const d = parse(s)
  // Les navigateurs ne connaissent pas les dates en créole haïtien.
  if (getLang() === 'ht') return [o.weekday && HT.d[d.getDay()], d.getDate(), HT.m[d.getMonth()], o.year && d.getFullYear()].filter(Boolean).join(' ')
  return d.toLocaleDateString(locale(), o)
}
export const shiftTime = (t: string, min: number) => {
  const [h, m] = t.split(':').map(Number)
  const x = (((h * 60 + m + min) % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
/** Pseudo-aléatoire stable : même date, même plan. */
export const hash = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
