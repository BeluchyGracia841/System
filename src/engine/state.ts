import type { State } from './types'
export const blankState = (demo = false): State => ({
  v: 1, demo, offset: 0, profile: null, start: '', xp: 0, level: 1, gold: 0,
  stats: { force: 10, endurance: 10, agilite: 10, vitalite: 10, volonte: 10 }, streak: 0, bestStreak: 0, days: {}, evals: [], weights: [],
  intensity: 0, kcalAdj: 0, walkAdj: 0, owned: ['azur'], aura: 'azur', title: 'Éveillé', titles: ['Éveillé'], restPass: 1, freeMeal: 0, voice: true, sound: true, points: 0, keys: 1, keyProg: 0, shadows: [], msgs: [],
  avatar: { skin: 1, hair: 0 }, talks: 0, feats: [], breaths: 0, letters: [], vids: [], road: 0, forge: { wins: 0, best: {} },
})
