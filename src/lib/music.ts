import { talking } from './voice'
/** Musique de combat composée et jouée par l'app : tambours, basse et nappe. Aucun fichier, donc hors ligne. */
export type Beat = 'calm' | 'fight'
const ROOTS = [55, 55, 43.65, 49] // la, la, fa, sol
let c: AudioContext | undefined, out: GainNode | undefined, noise: AudioBuffer | undefined, id = 0, step = 0, next = 0, mode: Beat = 'calm'
function env(v: number, t: number, d: number) { const g = c!.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(out!); return g }
function drum(t: number, f: number, v: number) { const o = c!.createOscillator(); o.frequency.setValueAtTime(f * 2.4, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); o.connect(env(v, t, .42)); o.start(t); o.stop(t + .45) }
function tick(t: number, v: number) { const n = c!.createBufferSource(), h = c!.createBiquadFilter(); n.buffer = noise!; h.type = 'highpass'; h.frequency.value = 6500; n.connect(h).connect(env(v, t, .06)); n.start(t); n.stop(t + .07) }
function tone(t: number, f: number, d: number, v: number, cut: number) { const o = c!.createOscillator(), l = c!.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = cut; o.connect(l).connect(env(v, t, d)); o.start(t); o.stop(t + d) }
function schedule() {
  if (!c || !out) return
  out.gain.setTargetAtTime(document.hidden ? 0 : talking() ? .1 : mode === 'fight' ? .34 : .2, c.currentTime, .15)
  if (next < c.currentTime) next = c.currentTime + .05
  while (next < c.currentTime + .35) {
    const s = step % 16, r = ROOTS[Math.floor(step / 16) % 4], fight = mode === 'fight', d = 60 / (fight ? 128 : 84) / 4
    if (fight ? [0, 3, 6, 8, 11, 14].includes(s) : s === 0 || s === 10) drum(next, 48, fight && s % 8 === 0 ? .9 : .55)
    if (fight && (s === 4 || s === 12)) drum(next, 92, .5)
    if (fight && s % 2 === 0) { tick(next, s % 4 === 2 ? .16 : .08); tone(next, r * (s === 14 ? 1.5 : 1), d * 1.8, .3, 320) }
    if (s === 0) for (const k of [2, 2.4, 3]) tone(next, r * k, d * 17, .07, fight ? 900 : 500)
    next += d; step++
  }
}
export function music(on: Beat | null) {
  if (!on) { clearInterval(id); id = 0; if (c) void c.close(); c = undefined; return }
  mode = on; if (c) return
  try {
    c = new AudioContext(); out = c.createGain(); out.gain.value = 0; out.connect(c.destination); c.resume().catch(() => {})
    noise = c.createBuffer(1, 4410, 44100); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    step = 0; next = 0; id = window.setInterval(schedule, 100)
  } catch { c = undefined }
}
