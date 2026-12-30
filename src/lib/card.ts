import { FORMS, formOf, moodOf, totals } from '../engine/avatar'
import { diff } from '../engine/dates'
import { rankOf } from '../engine/quests'
import type { State } from '../engine/types'
import { auraKit } from '../ui/kit'
import { t as tl } from '../i18n'
import { portrait } from '../three/stage'

/** Carte de progression. Aucune mesure du corps n'y figure. */
export async function makeCard(s: State, today: string, color: string): Promise<Blob> {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!, D = '"Sofia Sans Extra Condensed", sans-serif', B = '"Sofia Sans", sans-serif', kit = auraKit(s)
  await Promise.all([document.fonts.load(`800 60px ${D}`), document.fonts.load(`400 32px ${B}`)])
  g.fillStyle = kit; g.fillRect(0, 0, W, H); g.strokeStyle = '#ffffff26'; g.lineWidth = 6; for (let r = 260; r < 1700; r += 120) { g.beginPath(); g.arc(860, 1560, r, 0, 7); g.stroke() }
  const img = new Image(); img.src = portrait({ accent: color, pose: moodOf(s, today) === 'fier' ? 'fier' : 'idle' }); await img.decode()
  const h = 860, w = h * img.width / img.height; g.drawImage(img, W / 2 - w / 2, 130, w, h)
  g.fillStyle = '#0f1317'; g.beginPath(); g.roundRect(0, 900, W, 520, 64); g.fill()
  const text = (x: string, px: number, py: number, size: number, fill = '#fff', font = D, weight = 800, align: CanvasTextAlign = 'center', max = 900) => { g.textAlign = align; g.fillStyle = fill; g.font = `${weight} ${size}px ${font}`; g.fillText(x, px, py, max) }
  text(tl('Rang {0}', rankOf(s.level).r), 90, 130, 72, '#fff', D, 800, 'left', 400); text(tl('Niveau {0}', s.level), W - 90, 130, 72, '#fff', D, 800, 'right', 480)
  text(s.profile!.name, W / 2, 1000, 100); text(tl(FORMS[formOf(s.level)].name), W / 2, 1056, 46, color, D, 700)
  const T = totals(s)
  ;[[diff(s.start, today) + 1, 'Jours de chemin'], [T.days, 'Journées validées'], [s.bestStreak, 'Meilleure série']].forEach(([n, l], i) => { const x = 230 + i * 310; text(String(n), x, 1172, 100); text(tl(String(l)), x, 1218, 30, '#c3ccd4', B, 400, 'center', 290) })
  text('system-seven-psi.vercel.app', W / 2, 1282, 28, '#a5b1bc', B, 400)
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('Image impossible à créer.'))), 'image/png'))
}
export async function shareCard(s: State, today: string, color: string) {
  const b = await makeCard(s, today, color), f = new File([b], 'eveil-progression.png', { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return } catch (e) { if ((e as Error).name === 'AbortError') return } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
