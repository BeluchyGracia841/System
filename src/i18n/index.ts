import { DICT } from './dict'
export type Lang = 'fr' | 'en' | 'es' | 'ht'
export const LANGS: [Lang, string][] = [['fr', 'Français'], ['en', 'English'], ['es', 'Español'], ['ht', 'Kreyòl']]
const KEY = 'eveil-lang', SEP = '\u0001'
const store = typeof localStorage === 'undefined' ? undefined : localStorage
const detect = (): Lang => { const s = store?.getItem(KEY) as Lang | null; if (s && LANGS.some(([l]) => l === s)) return s; const n = typeof navigator === 'undefined' ? 'fr' : navigator.language.slice(0, 2); return LANGS.some(([l]) => l === n) ? (n as Lang) : 'fr' }
let lang: Lang = store ? detect() : 'fr'
export const getLang = () => lang
export const setLang = (l: Lang) => { lang = l; store?.setItem(KEY, l); if (typeof document !== 'undefined') document.documentElement.lang = l }
export const locale = () => ({ fr: 'fr-FR', en: 'en-US', es: 'es-ES', ht: 'fr-FR' })[lang]

type Arg = string | number | (string | number)[]
/** Message à traduire plus tard : la clé est la phrase française, les valeurs remplacent {0}, {1}… */
export const m = (key: string, ...args: Arg[]) => (args.length ? key + SEP + JSON.stringify(args) : key)
export const missing = new Set<string>()

const look = (k: string) => {
  if (lang === 'fr') return k
  const v = DICT[k]?.[lang === 'en' ? 0 : lang === 'es' ? 1 : 2]
  if (v == null) { if (/\p{L}{2}/u.test(k)) missing.add(k); return k }
  return v
}
const list = (l: (string | number)[]) => {
  const x = l.map((v, i) => { const s = tr(String(v)); return i ? s.charAt(0).toLowerCase() + s.slice(1) : s })
  return x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} ${look('et')} ${x.at(-1)}`
}
export function tr(s: string): string {
  const i = s.indexOf(SEP)
  if (i >= 0) { const a = JSON.parse(s.slice(i + 1)) as Arg[]; return look(s.slice(0, i)).replace(/\{(\d)\}/g, (_, n) => { const v = a[+n]; return Array.isArray(v) ? list(v) : typeof v === 'number' ? v.toLocaleString(locale(), { maximumFractionDigits: 2 }) : tr(v ?? '') }) }
  if (lang === 'fr') return s
  const k = s.trim(); return k ? s.replace(k, () => look(k)) : s
}
export const t = (key: string, ...args: Arg[]) => tr(m(key, ...args))
