import { useSyncExternalStore } from 'react'
import { addDays, iso } from '../engine/dates'
import { demoState } from '../engine/demo'
import { askPhoto, brief, checkRoad } from '../engine/mentors'
import { rebuildToday, rollover, settle } from '../engine/quests'
import { checkFeats, mail, weekly } from '../engine/feats'
import { blankState } from '../engine/state'
import type { State } from '../engine/types'

const KEY = 'eveil-v1', DEMO = 'eveil-demo-v1'
const read = (k: string): State | null => { try { const t = localStorage.getItem(k); return t ? { ...blankState(), ...JSON.parse(t) } : null } catch { return null } }

let state: State = localStorage.getItem('eveil-mode') === 'demo' ? read(DEMO) ?? blankState() : read(KEY) ?? blankState()
export let saveError = false
/** Une partie créée avant les donjons doit recalculer sa journée. */
let stale = !!state.profile && !!state.days[addDays(iso(new Date()), state.offset)] && !localStorage.getItem('eveil-v2')
const subs = new Set<() => void>()
let version = 0
const emit = () => { version++; subs.forEach((f) => f()) }

function save() {
  try { localStorage.setItem(state.demo ? DEMO : KEY, JSON.stringify(state)); saveError = false } catch { saveError = true }
}
export const get = () => state
export const today = (s: State = state) => addDays(iso(new Date()), s.offset)
export function update(fn: (s: State) => void) {
  const n = structuredClone(state); fn(n)
  const d = n.days[today(n)]; if (d) settle(n, d); if (n.profile) { checkFeats(n); checkRoad(n, today(n)) }
  state = n; save(); emit()
}
export function rebuild() { if (state.profile && state.days[today()]) update((s) => rebuildToday(s, today(s))) }
export const refresh = () => emit()
export function tick() {
  if (stale) { stale = false; localStorage.setItem('eveil-v2', '1'); rebuild() }
  if (state.profile && (!state.days[today()] || (state.met !== today() && state.days[today()].status === 'open'))) update((s) => { rollover(s, today(s)); weekly(s, today(s)); mail(s, today(s)); brief(s, today(s)); askPhoto(s, today(s)) }) }
export function useStore() { useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => version); return state }

export function enterDemo() { state = demoState(iso(new Date())); localStorage.setItem('eveil-mode', 'demo'); save(); emit(); tick() }
export function exitDemo() { localStorage.removeItem('eveil-mode'); localStorage.removeItem(DEMO); state = read(KEY) ?? blankState(); emit(); tick() }
export function replace(s: State) { state = { ...blankState(), ...s, demo: false }; save(); emit(); tick() }
export function wipe() { localStorage.removeItem(state.demo ? DEMO : KEY); state = blankState(); emit() }
