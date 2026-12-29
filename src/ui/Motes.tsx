import { useEffect, useRef } from 'react'
/** Poussière de mana en fond. Coupée si l'utilisateur réduit les animations. */
export default function Motes({ color }: { color: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current!, g = c.getContext('2d')!; let id = 0, last = 0
    const P = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.8, v: .006 + Math.random() * .02, f: Math.random() * 6 }))
    const fit = () => { c.width = innerWidth; c.height = innerHeight }; fit(); addEventListener('resize', fit)
    const loop = (t: number) => { id = requestAnimationFrame(loop); if (t - last < 40) return; const dt = Math.min(.1, (t - last) / 1000); last = t; g.clearRect(0, 0, c.width, c.height); g.fillStyle = color
      for (const p of P) { p.y -= p.v * dt * 1.6; if (p.y < -.02) { p.y = 1.02; p.x = Math.random() } g.globalAlpha = .18 + .3 * Math.abs(Math.sin(t / 1400 + p.f)); g.beginPath(); g.arc((p.x + Math.sin(t / 4000 + p.f) * .01) * c.width, p.y * c.height, p.r, 0, 7); g.fill() } }
    id = requestAnimationFrame(loop); return () => { cancelAnimationFrame(id); removeEventListener('resize', fit) }
  }, [color])
  return <canvas ref={ref} className="motes" aria-hidden="true" />
}
