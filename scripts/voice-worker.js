// Fabrique la voix hors de l'écran principal. Ce fichier et eSpeak NG sont sous licence GPL-3.0 (COPYING.txt).
import load from './espeak-ng.js'
const ready = load().then((m) => new m.eSpeakNGWorker())
ready.then(() => postMessage({ ready: true }), () => postMessage({ fail: true }))
let last = 0
onmessage = async ({ data }) => {
  last = Math.max(last, data.id)
  const w = await ready
  for (const text of data.parts) {
    await new Promise((r) => setTimeout(r)) // laisse passer une phrase plus récente
    if (data.id !== last) return
    w.set_voice(data.lang); w.set_pitch(data.pitch); w.set_range(34); w.set_rate(data.rate)
    const l = []; w.synthesize(text, (a) => { if (a?.length) l.push(a); return false })
    const pcm = new Float32Array(l.reduce((n, a) => n + a.length, 0)); let o = 0
    for (const a of l) { for (let i = 0; i < a.length; i++) pcm[o + i] = a[i] / 32768; o += a.length }
    postMessage({ id: data.id, pcm, hz: w.get_samplerate() }, [pcm.buffer])
  }
  postMessage({ id: data.id, done: true })
}
