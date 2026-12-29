import { useSyncExternalStore } from 'react'
import { addDays, iso } from '../engine/dates'
import { demoState } from '../engine/demo'
import { rollover, settle } from '../engine/quests'
import { blankState } from '../engine/state'
import type { State } from '../engine/types'

const KEY = 'eveil-v1', DEMO = 'eveil-demo-v1'
const read = (k: string): State | null => { try { const t = localStorage.getItem(k); return t ? { ...blankState(), ...JSON.parse(t) } : null } catch { return null } }

let state: State = localStorage.getItem('eveil-mode') === 'demo' ? read(DEMO) ?? blankState() : read(KEY) ?? blankState()
export let saveError = false
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

function save() {
  try { localStorage.setItem(state.demo ? DEMO : KEY, JSON.stringify(state)); saveError = false } catch { saveError = true }
}
export const get = () => state
export const today = (s: State = state) => addDays(iso(new Date()), s.offset)
export function update(fn: (s: State) => void) {
  const n = structuredClone(state); fn(n)
  const d = n.days[today(n)]; if (d) settle(n, d)
  state = n; save(); emit()
}
export function tick() { if (state.profile && !state.days[today()]) update((s) => rollover(s, today(s))) }
export function useStore() { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, get) }

export function enterDemo() { state = demoState(iso(new Date())); localStorage.setItem('eveil-mode', 'demo'); save(); emit() }
export function exitDemo() { localStorage.removeItem('eveil-mode'); localStorage.removeItem(DEMO); state = read(KEY) ?? blankState(); emit(); tick() }
export function replace(s: State) { state = { ...blankState(), ...s, demo: false }; save(); emit(); tick() }
export function wipe() { localStorage.removeItem(state.demo ? DEMO : KEY); state = blankState(); emit() }
