import { addDays, parse, shiftTime, weekday } from '../engine/dates'
import { slots } from '../engine/nutrition'
import { t as tl } from '../i18n'
import type { State } from '../engine/types'
import { getPhoto, setPhoto } from './photos'

export function download(name: string, text: string, type: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
const photoIds = (s: State) => [...s.evals.flatMap((e) => [e.photo, e.side]), s.profile?.goalPhoto, ...(s.profile?.equipmentPhotos ?? [])].filter((x): x is string => !!x)

export async function exportBackup(s: State) {
  const photos: Record<string, string> = {}
  for (const id of photoIds(s)) { const d = await getPhoto(id); if (d) photos[id] = d }
  return JSON.stringify({ app: 'eveil', state: s, photos })
}
export async function readBackup(text: string): Promise<State> {
  const j = JSON.parse(text)
  if (j?.app !== 'eveil' || j.state?.v !== 1 || !j.state.profile || typeof j.state.days !== 'object') throw new Error('Ce fichier n’est pas une sauvegarde Éveil.')
  for (const [id, d] of Object.entries(j.photos ?? {})) if (typeof d === 'string' && d.startsWith('data:image/')) await setPhoto(id, d)
  return j.state
}

const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
/** Calendrier avec alarmes : les rappels sonnent même quand l'app est fermée. */
export function calendar(s: State, from: string) {
  const p = s.profile!, end = addDays(from, 365).replaceAll('-', '')
  const ev = (id: string, name: string, time: string, min: number, days?: number[]) => {
    let d = from; if (days) while (!days.includes(weekday(d))) d = addDays(d, 1)
    const day = d.replaceAll('-', '')
    const t = (x: string) => x.replace(':', '') + '00'
    const stop = shiftTime(time, min), endDay = stop < time ? addDays(d, 1).replaceAll('-', '') : day
    return ['BEGIN:VEVENT', `UID:${id}@eveil`, `DTSTAMP:${parse(from).toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${day}T${t(time)}`, `DTEND:${endDay}T${t(stop)}`,
      `RRULE:FREQ=${days ? `WEEKLY;BYDAY=${days.map((x) => BY[x]).join(',')}` : 'DAILY'};UNTIL=${end}T235959`, `SUMMARY:${name}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${name}`, 'TRIGGER:-PT5M', 'END:VALARM', 'END:VEVENT']
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Eveil//FR', ...slots(p).flatMap((x) => ev(x.id, `${tl('Système')} · ${tl(x.slot)}`, x.time, 30)),
    ...ev('train', `${tl('Système')} · ${tl('Entraînement')}`, p.train, p.minutes, p.days), ...ev('sleep', `${tl('Système')} · ${tl('Au lit')}`, p.sleep, 15), 'END:VCALENDAR'].join('\r\n')
}
