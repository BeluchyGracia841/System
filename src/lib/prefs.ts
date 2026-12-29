/** Réglages propres à cet appareil, hors de la sauvegarde. */
const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* stockage bloqué */ } }
export type VoiceKind = 'auto' | 'titan' | 'tel'
export const prefs = {
  get voice(): VoiceKind { const v = read('eveil-voix'); return v === 'titan' || v === 'tel' ? v : 'auto' }, set voice(v) { write('eveil-voix', v) },
  /** 0 grave, 1 très grave, 2 abyssale. */
  get depth(): number { const v = read('eveil-grave'); return v === '0' || v === '2' ? +v : 1 }, set depth(v) { write('eveil-grave', String(v)) },
  get count(): boolean { return read('eveil-compte') !== '0' }, set count(v) { write('eveil-compte', v ? '1' : '0') },
  get music(): boolean { return read('eveil-musique') !== '0' }, set music(v) { write('eveil-musique', v ? '1' : '0') },
}
