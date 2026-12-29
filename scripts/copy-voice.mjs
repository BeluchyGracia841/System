// Prépare la voix embarquée (eSpeak NG, GPL-3.0) : on ne garde que le français, l'anglais et l'espagnol, 24 Mo deviennent environ 1 Mo.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const src = 'node_modules/@echogarden/espeak-ng-emscripten/', out = 'public/voice/', dir = '/usr/share/espeak-ng-data/'
const keep = ['phondata', 'phonindex', 'phontab', 'intonations', 'fr_dict', 'en_dict', 'es_dict'].map((f) => dir + f)
const js = readFileSync(src + 'espeak-ng.js', 'utf8'), data = readFileSync(src + 'espeak-ng.data')
const table = js.match(/files:\[(\{filename:"[^\]]+)\],remote_package_size:(\d+)/)
if (!table) throw new Error('Table des fichiers eSpeak introuvable : version du paquet changée ?')
const parts = []; let at = 0
for (const [, name, a, b] of table[1].matchAll(/\{filename:"([^"]+)",start:(\d+),end:(\d+)\}/g)) {
  if (!keep.includes(name) && !/\/lang\/(roa\/(fr|es)|gmw\/en-US)$/.test(name)) continue
  const chunk = data.subarray(+a, +b); parts.push([name, at, at + chunk.length, chunk]); at += chunk.length
}
for (const k of keep) if (!parts.some(([n]) => n === k)) throw new Error(`Fichier de voix manquant : ${k}`)
mkdirSync(out, { recursive: true })
writeFileSync(out + 'espeak-ng.data', Buffer.concat(parts.map((p) => p[3])))
writeFileSync(out + 'espeak-ng.js', js.replace(table[0], () => `files:[${parts.map(([n, a, b]) => `{filename:"${n}",start:${a},end:${b}}`).join()}],remote_package_size:${at}`))
copyFileSync(src + 'COPYING', out + 'COPYING.txt'); copyFileSync('scripts/voice-worker.js', out + 'worker.js')
