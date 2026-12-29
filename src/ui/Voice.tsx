import { Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { speakAll } from '../engine/coach'
import { MENTORS } from '../engine/mentors'
import type { State } from '../engine/types'
import { canInstall, install, installed, isApple } from '../lib/install'
import { prefs } from '../lib/prefs'
import { update } from '../lib/store'
import { hush, voiceNow } from '../lib/voice'
import { m } from '../i18n'
import { Chip, Panel } from './kit'

const TEST = ['Je suis ton maître. Lève-toi.', 'Trente et un jours. Pas un de moins.']
/** Choix de la voix des maîtres, avec écoute immédiate. */
export function VoicePanel({ s }: { s: State }) {
  const [, f] = useState(0), again = () => f((x) => x + 1), v = voiceNow()
  useEffect(() => { const a = window.speechSynthesis; a?.addEventListener?.('voiceschanged', again); return () => { a?.removeEventListener?.('voiceschanged', again); hush() } }, [])
  const hear = (w: 'sevrin' | 'brakka') => speakAll(TEST, true, MENTORS[w].pitch), pick = (fn: () => void) => { fn(); again(); hear('brakka') }
  return <Panel title="Voix des maîtres">
    <p>Une voix d’homme, grave et lente.</p>
    <div className="chips">{([['auto', 'Automatique'], ['titan', 'Titan de métal'], ['tel', 'Voix de l’appareil']] as const).map(([k, n]) => <Chip key={k} on={prefs.voice === k} onClick={() => pick(() => { prefs.voice = k })}>{n}</Chip>)}</div>
    <div className="chips">{['Grave', 'Très grave', 'Abyssale'].map((n, i) => <Chip key={n} on={prefs.depth === i} onClick={() => pick(() => { prefs.depth = i })}>{n}</Chip>)}</div>
    <p className="note">{v.kind === 'titan' ? 'Voix utilisée : Titan de métal, créée sur ton appareil.' : v.name ? m('Voix utilisée : {0}.', v.name) : 'Aucune voix d’homme trouvée sur cet appareil. Choisis Titan de métal.'}</p>
    <div className="row">{(['sevrin', 'brakka'] as const).map((w) => <button key={w} className="btn ghost sm" onClick={() => hear(w)}><Volume2 /><span>{m('Écouter {0}', MENTORS[w].name)}</span></button>)}</div>
    <div className="stack"><button className="btn ghost" onClick={() => update((x) => { x.voice = !x.voice })}>{s.voice ? 'Voix du coach : activée' : 'Voix du coach : coupée'}</button>
      <button className="btn ghost" onClick={() => { prefs.count = !prefs.count; again() }}>{prefs.count ? 'Le maître compte tes répétitions : oui' : 'Le maître compte tes répétitions : non'}</button>
      <button className="btn ghost" onClick={() => { prefs.music = !prefs.music; again() }}>{prefs.music ? 'Musique de combat : activée' : 'Musique de combat : coupée'}</button></div>
  </Panel>
}
export function InstallPanel() {
  if (installed()) return null
  return <Panel title="Installer l’app"><p>Elle s’ouvre en plein écran, comme les autres apps, même sans Internet.</p>
    {canInstall() ? <button className="btn" onClick={() => void install()}>Installer maintenant</button> : <p className="note">{isApple() ? 'Dans Safari, touche Partager, puis « Sur l’écran d’accueil ».' : 'Ouvre le menu du navigateur, puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».'}</p>}</Panel>
}
