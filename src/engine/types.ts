export type Sex = 'h' | 'f'
export type Goal = 'seche' | 'athletique' | 'muscle'
export type StatKey = 'force' | 'endurance' | 'agilite' | 'vitalite' | 'volonte'

export type HairStyle = 'pics' | 'long' | 'afro' | 'tresses' | 'rase'
export interface Avatar { skin: number; hair: number; style?: HairStyle }
export interface Shape { shoulder: number; waist: number; hip: number }

export interface Profile {
  name: string; sex: Sex; age: number; height: number; weight: number; waist?: number
  health: string[]; medicalOk: boolean; guardianOk: boolean
  goal: Goal; why: string; goalShape?: Shape; goalPhoto?: string
  place: 'maison' | 'gym' | 'deux'; equipment: string[]; customEquipment: string[]; equipmentPhotos: string[]
  days: number[]; minutes: number; wake: string; sleep: string; train: string; experience: 0 | 1 | 2
  foods: string[]; avoid: string[]; budget: 1 | 2 | 3; snack: boolean
}
export type Pillar = 'hauteur' | 'perte' | 'muscle'
/** Un plan de la vidéo du maître : un geste et sa phrase. */
export interface Shot { who: MentorId; anim: string; text: string; tag?: Pillar }
export interface Quest {
  id: string; kind: 'training' | 'walk' | 'meals' | 'water' | 'sleep' | 'mobility' | 'weigh' | 'penalty' | 'posture'
  title: string; detail: string; cur: number; target: number; unit: string; step: number
  xp: number; stat: StatKey; mandatory: boolean; paid: boolean
}
export interface Block { ex: string; sets: number; reps: number; time: boolean; rest: number; phase: 'warm' | 'posture' | 'main' | 'cardio' | 'cool' }
/** Exercice de force validé : nom, séries, répétitions ou secondes. */
export type Lifted = [ex: string, sets: number, reps: number]
export interface MealItem { food: string; grams: number }
export interface Meal {
  id: string; slot: string; time: string; title: string; items: MealItem[]
  kcal: number; prot: number; done: boolean; free?: boolean; variant: number
}
export interface Day {
  date: string; status: 'open' | 'complete' | 'failed' | 'excused'
  quests: Quest[]; workout: Block[]; lifts?: Lifted[]; workoutName: string; meals: Meal[]
  gate?: string; forge?: string; urgent?: { from: number; to: number; done: boolean; block: Block }
  xp: number; walkStart?: number; excuse?: string; feedback?: string; mood?: number; note?: string
}
export interface Eval {
  date: string; month: number; weight: number; waist?: number; photo?: string; shape?: Shape
  height?: number; side?: string; neck?: number
  pushups?: number; squats?: number; plank?: number
  adherence?: number; grade?: 'S' | 'A' | 'B' | 'C'; verdict?: string; notes?: string[]; reward?: number
}
export interface SysMsg { id: number; tone: 'info' | 'reward' | 'penalty' | 'level' | 'awaken' | 'avatar' | 'mentor' | 'toast' | 'finale' | 'video'; shots?: Shot[]; photo?: boolean; who?: MentorId; title: string; lines: string[] }
export type MentorId = 'sevrin' | 'brakka'
export interface Letter { date: string; due: string; text: string; read?: boolean }
export interface State {
  v: 1; demo: boolean; offset: number; profile: Profile | null; start: string
  xp: number; level: number; gold: number; stats: Record<StatKey, number>
  streak: number; bestStreak: number; days: Record<string, Day>; evals: Eval[]
  weights: { date: string; kg: number }[]; intensity: number; kcalAdj: number; walkAdj: number
  owned: string[]; aura: string; title: string; titles: string[]; restPass: number; freeMeal: number
  points: number; keys: number; keyProg: number; shadows: string[]; job?: string; sound: boolean
  voice: boolean; msgs: SysMsg[]; lastExport?: string
  avatar: Avatar; talks: number; feats: string[]; breaths: number; letters: Letter[]; lastWeek?: string
  asked?: number; vids: { date: string; title: string; shots: Shot[] }[]
  met?: string; road: number; forge: { wins: number; last?: string; best: Record<string, number> }
}
