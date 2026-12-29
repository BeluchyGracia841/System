/** Le créole s'écrit comme il se prononce. On le réécrit en sons français, la voix créole n'existant sur aucun appareil. */
const V = 'aeiouéèòàyw', solo: Record<string, string> = { m: 'me', l: 'le', n: 'ne', w: 'ou', k: 'que', t: 'te', s: 'se', y: 'yé' }
function word(w: string) {
  let o = ''
  for (let i = 0; i < w.length;) {
    const two = w.slice(i, i + 2), c = w[i], after = w[i + 2] ?? '', nasal = !after || !(V + 'n').includes(after)
    if (w.startsWith('oun', i) && w[i + 3] !== 'n' && !V.includes(w[i + 3] ?? '-')) { o += 'oune'; i += 3; continue }
    if (two === 'ou') { o += 'ou'; i += 2; continue }
    if (two === 'an' || two === 'on' || two === 'en') {
      const mm = c === 'e' ? 'in' : two
      if (nasal) { o += /[pb]/.test(after) ? mm.replace('n', 'm') : mm; i += 2; continue }
      if (after === 'n' && !V.includes(w[i + 3] ?? '-')) { o += (c === 'e' ? 'è' : c) + 'nne'; i += 3; continue }
    }
    if ('aèeò'.includes(c) && w[i + 1] === 'y' && !V.includes(after || '-')) { o += { a: 'aille', è: 'èye', e: 'éye', ò: 'oye' }[c]; i += 2; continue }
    if (c === 'e') o += 'é'; else if (c === 'ò') o += 'o'; else if (c === 'à') o += 'a'
    else if (c === 'i' && w[i + 1] === 'n' && nasal) { o += 'ine'; i += 2; continue }
    else if (c === 'g' && /[eiè]/.test(w[i + 1] ?? '')) o += 'gu'
    else if (c === 's' && i && V.includes(w[i - 1]) && V.includes(w[i + 1] ?? '-')) o += 'ss'
    else o += c
    i++
  }
  // En créole, la consonne finale s'entend toujours.
  return /[bdfgklmprstvz]$/.test(w) || /[èòà]n$/.test(w) ? o + (/[èòà]n$/.test(w) ? 'ne' : 'e') : o
}
export const sayCreole = (t: string) => t.toLowerCase()
  .replace(/(^|[^\p{L}])([mlnwkt]) (?=a(p|k|l|v|n)?[^\p{L}]|ap |ale)/gu, "$1$2'")
  .replace(/\p{L}+/gu, (w, at: number, all: string) => (w.length > 1 ? word(w) : all[at + 1] === "'" ? w : solo[w] ?? w))
