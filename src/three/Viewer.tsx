import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Muscle } from '../data/exercises'
import type { MealItem, Shape } from '../engine/types'
import { makeFigure } from './figure'
import { makePlate } from './plate'
import type { HumanOpts, Look } from './human'
import { aura, floor, frame, lights, me } from './stage'

interface Props { exercise?: string; plate?: MealItem[]; accent: string; muscles?: Muscle[]; paused?: boolean; runKey?: string | number; label: string; className?: string; spin?: boolean; shape?: Shape; look?: Look; crest?: number; sex?: 'h' | 'f'; wear?: Partial<HumanOpts>; close?: boolean }

export default function Viewer({ exercise, plate, accent, muscles, paused, runKey, label, className = '', spin, shape, look, crest, sex, wear, close }: Props) {
  const host = useRef<HTMLDivElement>(null), pausedRef = useRef(paused), clock = useRef(0)
  const [fail, setFail] = useState(false)
  pausedRef.current = paused
  useEffect(() => { clock.current = 0 }, [runKey, exercise])
  const key = plate ? JSON.stringify(plate) : JSON.stringify([exercise, shape, look, crest, sex, wear, me({ look })])
  useEffect(() => {
    const el = host.current!
    let r: T.WebGLRenderer
    try { r = new T.WebGLRenderer({ antialias: true, alpha: true }) } catch { setFail(true); return }
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap
    el.append(r.domElement)
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 40), ctl = new OrbitControls(cam, r.domElement)
    ctl.enablePan = false; ctl.enableDamping = true; ctl.maxPolarAngle = 1.62; ctl.enableZoom = false
    r.domElement.style.touchAction = 'pan-y'
    lights(scene, accent)
    let turn: ((t: number) => void) | undefined, mana: ReturnType<typeof aura> | undefined
    let rig: ReturnType<typeof makeFigure> | undefined, dish: ReturnType<typeof makePlate> | undefined
    if (plate) { dish = makePlate(plate); scene.add(dish.root); ctl.autoRotate = true; ctl.autoRotateSpeed = 1.2 }
    else { rig = makeFigure(exercise ?? 'idle', { accent, muscles, crest, look, ...me({ look }), ...(shape && { shape }), ...(sex && { sex }), ...wear }); scene.add(rig.root); turn = floor(scene, accent); mana = aura(scene, accent); if (spin) { ctl.autoRotate = true; ctl.autoRotateSpeed = 1.6 } }
    let moved = false; ctl.addEventListener('start', () => { moved = true; ctl.autoRotate = false })
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return
      r.setSize(w, h); cam.aspect = w / h
      if (!moved) { if (rig && close) { const d = Math.max(2.5, 1.75 / cam.aspect); cam.position.set(d * .22, 1.5, d); ctl.target.set(0, 1.36, 0) } else if (rig) ctl.target.copy(frame(cam, rig, spin ? 25 : 52)); else { const d = Math.max(4.1, 4.6 / cam.aspect); cam.position.set(0, d * .62, d * .82); ctl.target.set(0, 0, -.05) } }
      cam.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(fit); ro.observe(el); fit()
    let id = 0, last = performance.now()
    const loop = (n: number) => { id = requestAnimationFrame(loop); const dt = Math.min(.1, (n - last) / 1000); last = n; if (!pausedRef.current) clock.current += dt; rig?.update(clock.current); turn?.(n / 1000); mana?.tick(n / 1000, r.domElement.height); ctl.update(); r.render(scene, cam) }
    id = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(id); ro.disconnect(); ctl.dispose(); rig?.dispose(); mana?.dispose(); dish?.dispose(); r.dispose(); r.forceContextLoss(); r.domElement.remove() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, accent, spin])
  return <div ref={host} className={`viewer ${className}`} role="img" aria-label={label}>{fail && <p className="viewer-fail">La 3D n’est pas disponible sur cet appareil. Suis les consignes écrites.</p>}</div>
}
