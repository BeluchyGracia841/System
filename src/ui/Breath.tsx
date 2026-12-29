import { useEffect, useState } from 'react'
import { beep } from '../engine/coach'
import { m } from '../i18n'
import { update } from '../lib/store'
import { Modal } from './kit'
const CYCLES = 9
/** Respiration lente : 4 s d'inspiration, 6 s d'expiration, 90 secondes. */
export default function Breath({ onClose }: { onClose: () => void }) {
  const [t, setT] = useState(-3), end = t >= CYCLES * 10, k = ((t % 10) + 10) % 10, inn = k < 4
  useEffect(() => { if (end) { update((x) => { x.breaths++ }); return } const id = setTimeout(() => setT(t + 1), 1000); if (t >= 0 && (k === 0 || k === 4)) beep(k ? 330 : 440, .5, 'sine', 0, .06); return () => clearTimeout(id) }, [t, end]) // eslint-disable-line
  return <Modal title="Respiration guidée" onClose={onClose}>
    <div className="breath"><i className={t >= 0 && !end && inn ? 'in' : ''} /><b>{end ? 'C’est fait.' : t < 0 ? 'Prépare-toi' : inn ? 'Inspire' : 'Expire'}</b>{!end && t >= 0 && <small>{inn ? 4 - k : 10 - k}</small>}</div>
    <p className="note" style={{ textAlign: 'center' }}>{end ? 'Ton souffle est plus lent. Reprends ta journée.' : m('Souffle {0} sur {1}. Si la tête te tourne, arrête et respire normalement.', Math.min(CYCLES, Math.max(1, Math.floor(t / 10) + 1)), CYCLES)}</p>
    <button className={`btn big ${end ? '' : 'ghost'}`} onClick={onClose}>{end ? 'Terminer' : 'Arrêter'}</button>
  </Modal>
}
