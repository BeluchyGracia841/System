import { refresh } from './store'
export type Theme = 'auto' | 'dark' | 'light'
const KEY = 'eveil-theme', mq = matchMedia('(prefers-color-scheme: light)')
export const getTheme = (): Theme => { const t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : 'auto' }
export const isLight = () => { const t = getTheme(); return t === 'light' || (t === 'auto' && mq.matches) }
export function applyTheme() {
  const l = isLight(); document.documentElement.dataset.theme = l ? 'light' : 'dark'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', l ? '#edf0f2' : '#0f1317')
}
export function setTheme(t: Theme) { if (t === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, t); applyTheme(); refresh() }
mq.addEventListener('change', () => { applyTheme(); refresh() })
applyTheme()
