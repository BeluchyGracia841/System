import { refresh } from './store'
type Ask = Event & { prompt: () => Promise<unknown> }
let ask: Ask | undefined
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e as Ask; refresh() })
addEventListener('appinstalled', () => { ask = undefined; refresh() })
export const canInstall = () => !!ask
export const installed = () => matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone
export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
export async function install() { const a = ask; ask = undefined; await a?.prompt(); refresh() }
