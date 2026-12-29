// Copie le moteur d'analyse d'image dans public/ pour qu'il soit servi par l'app elle-même.
import { copyFileSync, mkdirSync } from 'node:fs'
mkdirSync('public/mediapipe', { recursive: true })
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm'])
  copyFileSync(`node_modules/@mediapipe/tasks-vision/wasm/${f}`, `public/mediapipe/${f}`)
