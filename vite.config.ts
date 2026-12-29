import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

/** Génère dist/sw.js avec la liste exacte des fichiers à garder hors-ligne. */
function serviceWorker(): Plugin {
  return {
    name: 'eveil-sw',
    apply: 'build',
    closeBundle() {
      const assets = readdirSync('dist/assets')
        .filter((f) => !f.endsWith('.woff'))
        .map((f) => `/assets/${f}`)
      const files = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/voice/worker.js', '/voice/espeak-ng.js', '/voice/espeak-ng.data', ...assets]
      const version = createHash('sha1').update(files.join() + readFileSync('dist/index.html') + readFileSync('scripts/sw.template.js') + readFileSync('public/voice/espeak-ng.data', 'latin1') + readFileSync('public/voice/worker.js')).digest('hex').slice(0, 10)
      const src = readFileSync('scripts/sw.template.js', 'utf8')
      writeFileSync('dist/sw.js', src.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)))
    },
  }
}

/** Pré-empaqueté en développement, ce module aurait sa propre copie de la langue choisie. */
const oneLanguage: Plugin = { name: 'eveil-lang', enforce: 'post', config(c) { const o = c.optimizeDeps; if (o?.include) o.include = o.include.map((x) => x.replace('@i18n/', 'react/')) } }

export default defineConfig({
  plugins: [react({ jsxImportSource: '@i18n' }), oneLanguage, serviceWorker()],
  resolve: { alias: { '@i18n': fileURLToPath(new URL('./src/i18n', import.meta.url)) } },
  build: { chunkSizeWarningLimit: 900 },
})
