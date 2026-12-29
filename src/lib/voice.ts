import { getLang, type Lang } from '../i18n'
import { sayCreole } from '../i18n/creole'
import { prefs } from './prefs'

/** Le navigateur ne dit pas si une voix est celle d'un homme : on reconnaît les noms des voix livrées avec les appareils. */
const MEN = /\b(paul|claude|henri|thomas|nicolas|guillaume|antoine|jean|daniel|david|mark|guy|george|james|richard|ryan|aaron|arthur|gordon|alex|fred|eric|christopher|andrew|brian|jorge|juan|diego|carlos|pablo|ra[uú]l|enrique|[aá]lvaro|male|homme|hombre)\b/i
const CODE: Record<Lang, string> = { fr: 'fr', en: 'en', es: 'es', ht: 'fr' } // aucune voix créole dans les navigateurs
const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : undefined)
/** Voix d'homme installée sur l'appareil. Les voix en ligne sont exclues : les phrases ne doivent pas quitter le téléphone. */
export function pickMan(l: readonly SpeechSynthesisVoice[], lang: Lang) { return l.find((v) => v.lang.toLowerCase().startsWith(CODE[lang]) && v.localService !== false && MEN.test(v.name)) }
const canTitan = () => typeof Worker !== 'undefined' && typeof AudioContext !== 'undefined' && !broken
/** Voix réellement utilisée : jamais une voix de femme par défaut. */
export function voiceNow(): { kind: 'titan' | 'tel'; name?: string } {
  const lang = getLang(), man = synth() && pickMan(synth()!.getVoices(), lang), k = prefs.voice
  if (canTitan() && (k === 'titan' || (k === 'auto' && !man))) return { kind: 'titan' }
  return { kind: 'tel', name: man?.name }
}

let broken = false, worker: Worker | undefined, ctx: AudioContext | undefined, bus: AudioNode | undefined
let job = 0, busy = false, endAt = 0, speed = 1, held = false, play: AudioBufferSourceNode[] = [], last: (() => void) | undefined

/** Coffre de métal : graves renforcés, léger écho court, grain et salle. */
function chain(c: AudioContext) {
  const f = (type: BiquadFilterType, hz: number, gain = 0, q = .8) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.gain.value = gain; n.Q.value = q; return n }
  const g = (v: number) => { const n = c.createGain(); n.gain.value = v; return n }
  const cut = f('highpass', 45), low = f('lowshelf', 170, 7), mid = f('peaking', 2600, 5), hiss = f('lowpass', 7000), grain = g(.9), out = c.createDynamicsCompressor()
  out.threshold.value = -20; out.ratio.value = 5
  const lfo = c.createOscillator(), amt = g(.1); lfo.frequency.value = 43; lfo.connect(amt).connect(grain.gain); lfo.start()
  cut.connect(low).connect(mid).connect(hiss).connect(grain).connect(out)
  for (const [t, v] of [[.007, .34], [.013, .2]]) { const d = c.createDelay(.05); d.delayTime.value = t; grain.connect(d).connect(g(v)).connect(out) }
  const room = c.createConvolver(), n = Math.floor(c.sampleRate * .9), b = c.createBuffer(2, n, c.sampleRate)
  for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4 }
  room.buffer = b; grain.connect(room).connect(g(.2)).connect(out); out.connect(g(1.25)).connect(c.destination)
  return cut
}
function engine() {
  if (worker) return worker
  worker = new Worker('/voice/worker.js', { type: 'module' })
  const fail = () => { broken = true; busy = false; worker?.terminate(); worker = undefined; last?.() }
  worker.onerror = fail
  worker.onmessage = ({ data }) => {
    if (data.fail) return fail()
    if (data.id !== job || !ctx) return
    if (data.done) { busy = false; return }
    if (!data.pcm.length) return
    const b = ctx.createBuffer(1, data.pcm.length, data.hz); b.copyToChannel(data.pcm, 0)
    const n = ctx.createBufferSource(); n.buffer = b; n.playbackRate.value = speed; n.connect(bus!)
    const at = Math.max(ctx.currentTime + .03, endAt); n.start(at); endAt = at + b.duration / speed + .12; play.push(n)
  }
  return worker
}
export function hush() {
  job++; busy = false; held = false; endAt = 0; last = undefined
  for (const n of play) try { n.stop() } catch { /* déjà fini */ }
  play = []; synth()?.cancel()
}
export function hold(v: boolean) { held = v; if (v) { synth()?.pause(); void ctx?.suspend() } else { synth()?.resume(); if (play.length || busy) void ctx?.resume() } }
export const talking = () => !!synth()?.speaking || busy || (!!ctx && ctx.state === 'running' && ctx.currentTime < endAt)

function phone(text: string, pitch: number) {
  const a = synth(); if (!a) return
  const u = new SpeechSynthesisUtterance(text), lang = getLang(), all = a.getVoices()
  const v = pickMan(all, lang) ?? all.find((x) => x.lang.toLowerCase().startsWith(CODE[lang]) && x.localService !== false)
  u.lang = v?.lang ?? CODE[lang]; if (v) u.voice = v
  u.rate = .94; u.pitch = Math.max(.05, [.8, .5, .2][prefs.depth] * (pitch / .7)); a.speak(u)
}
/** Dit un texte déjà traduit, avec la voix grave choisie. */
export function utter(words: string, pitch: number) {
  const text = getLang() === 'ht' ? sayCreole(words) : words
  hush()
  if (voiceNow().kind === 'tel') return phone(text, pitch)
  const id = job, d = prefs.depth
  last = () => { if (id === job) phone(text, pitch) }
  try {
    if (!ctx) { ctx = new AudioContext(); bus = chain(ctx) }
    const c = ctx; busy = true; speed = [.95, .88, .81][d] * (1 + (pitch - .65) * .2)
    // Sans geste de la personne, le navigateur refuse le son : on se tait plutôt que de parler en retard.
    void c.resume(); setTimeout(() => { if (id === job && !held && c.state !== 'running') hush() }, 700)
    engine().postMessage({ id, lang: { fr: 'fr', en: 'en-us', es: 'es', ht: 'fr' }[getLang()], pitch: [30, 16, 4][d], rate: Math.round(158 / speed), parts: text.match(/[^.!?…]+[.!?…]*\s*/g) ?? [text] })
  } catch { broken = true; last() }
}
