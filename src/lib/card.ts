import { FORMS, formOf, moodOf, totals } from '../engine/avatar'
import { diff } from '../engine/dates'
import { rankOf } from '../engine/quests'
import type { State } from '../engine/types'
import { t as tl } from '../i18n'
import { portrait } from '../three/stage'

/** Carte de progression. Aucune mesure du corps n'y figure. */
export async function makeCard(s: State, today: string, color: string): Promise<Blob> {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!, D = '"Chakra Petch", sans-serif', bg = g.createRadialGradient(540, 560, 40, 540, 560, 900)
  await Promise.all([document.fonts.load(`700 60px ${D}`), document.fonts.load('400 32px Barlow')])
  bg.addColorStop(0, '#12316e'); bg.addColorStop(1, '#03060f'); g.fillStyle = bg; g.fillRect(0, 0, W, H)
  g.strokeStyle = color; g.lineWidth = 4; g.strokeRect(44, 44, W - 88, H - 88)
  const img = new Image(); img.src = portrait({ accent: color, pose: moodOf(s, today) === 'fier' ? 'fier' : 'idle' }); await img.decode()
  const h = 860, w = h * img.width / img.height; g.drawImage(img, W / 2 - w / 2, 130, w, h)
  const fade = g.createLinearGradient(0, 760, 0, 1010); fade.addColorStop(0, '#03060f00'); fade.addColorStop(1, '#03060fee'); g.fillStyle = fade; g.fillRect(48, 760, W - 96, H - 812)
  const text = (x: string, px: number, py: number, size: number, fill = '#fff', font = D, weight = 700, align: CanvasTextAlign = 'center', max = 900) => { g.textAlign = align; g.fillStyle = fill; g.font = `${weight} ${size}px ${font}`; g.fillText(x, px, py, max) }
  text(tl('Rang {0}', rankOf(s.level).r), 90, 130, 52, color, D, 700, 'left', 400); text(tl('Niveau {0}', s.level), W - 90, 130, 52, '#fff', D, 700, 'right', 480)
  text(s.profile!.name, W / 2, 985, 84); text(tl(FORMS[formOf(s.level)].name), W / 2, 1040, 38, color, D, 500)
  const T = totals(s)
  ;[[diff(s.start, today) + 1, 'Jours de chemin'], [T.days, 'Journées validées'], [s.bestStreak, 'Meilleure série']].forEach(([n, l], i) => { const x = 230 + i * 310; text(String(n), x, 1170, 82); text(tl(String(l)), x, 1218, 30, '#a3b2cd', 'Barlow', 400, 'center', 290) })
  text('system-seven-psi.vercel.app', W / 2, 1282, 28, '#7f8ca8', 'Barlow', 400)
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('Image impossible à créer.'))), 'image/png'))
}
export async function shareCard(s: State, today: string, color: string) {
  const b = await makeCard(s, today, color), f = new File([b], 'eveil-progression.png', { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return } catch (e) { if ((e as Error).name === 'AbortError') return } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
