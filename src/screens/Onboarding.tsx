import { useEffect, useRef, useState } from 'react'
import { GYM_SET } from '../data/exercises'
import { aim, bmi, GOALS, guessShape, HEALTH, healthyRange, isGentle, isLimited, isMinor, needsDoctor, projection } from '../engine/body'
import { gaps, suggested } from '../engine/nutrition'
import { rollover, say } from '../engine/quests'
import { blankState } from '../engine/state'
import { m } from '../i18n'
import type { Goal, Profile, Shape } from '../engine/types'
import { putPhoto } from '../lib/photos'
import { today, update } from '../lib/store'
import { analyseBody } from '../lib/vision'
import { EquipmentForm, FoodForm, TimeForm, toggle } from '../ui/forms'
import { Bar, Chip, Field, Panel, PhotoInput, Body, LangPicker } from '../ui/kit'

const STEPS = ['Identité', 'Santé', 'Objectif', 'Arsenal', 'Temps', 'Vivres', 'Scan', 'Contrat']
const init: Profile = { name: '', sex: 'h', age: 0, height: 0, weight: 0, health: [], medicalOk: false, guardianOk: false, goal: 'athletique', why: '', place: 'maison', equipment: [], customEquipment: [], equipmentPhotos: [], days: [1, 3, 5], minutes: 30, wake: '06:30', sleep: '22:30', train: '18:00', experience: 0, foods: suggested(1, []), avoid: [], budget: 1, snack: true }
type Draft = { step: number; p: Profile }
const load = (): Draft => { try { const d = JSON.parse(sessionStorage.getItem('eveil-draft')!); return d?.p ? d : { step: 0, p: init } } catch { return { step: 0, p: init } } }

export default function Onboarding({ onCancel }: { onCancel: () => void }) {
  const [d, setD] = useState<Draft>(load), { step, p } = d
  const [touched, setTouched] = useState(false)
  const [scan, setScan] = useState<{ data?: string; shape?: Shape; msg?: string; busy?: boolean }>({})
  const [goalMsg, setGoalMsg] = useState(''), [goalPic, setGoalPic] = useState<string>()
  const [tests, setTests] = useState({ pushups: '', squats: '', plank: '' })
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => { sessionStorage.setItem('eveil-draft', JSON.stringify(d)) }, [d])
  const set = (o: Partial<Profile>) => setD((x) => ({ ...x, p: { ...x.p, ...o } }))
  const go = (n: number) => { setTouched(false); setD((x) => ({ ...x, step: n })); requestAnimationFrame(() => top.current?.scrollIntoView()) }
  const num = (k: 'age' | 'height' | 'weight' | 'waist') => <input type="number" inputMode="decimal" value={p[k] || ''} onChange={(e) => set({ [k]: e.target.value ? Number(e.target.value) : 0 })} />
  const e = {
    name: !p.name.trim() && 'Donne un nom de Joueur.', age: !p.age ? 'Indique ton âge.' : p.age < 13 ? 'Le Système est réservé aux 13 ans et plus.' : p.age > 90 && 'Vérifie ton âge.',
    height: (p.height < 120 || p.height > 230) && 'Entre 120 et 230 cm.', weight: (p.weight < 30 || p.weight > 300) && 'Entre 30 et 300 kg.', waist: !!p.waist && (p.waist < 40 || p.waist > 220) && 'Entre 40 et 220 cm.',
  }
  const err = (k: keyof typeof e) => (touched && e[k]) || undefined
  const minor = p.age > 0 && isMinor(p), gentle = isGentle(p)
  const valid = [Object.values(e).every((x) => !x) && (!minor || p.guardianOk), true, true, true, p.days.length >= 2 && p.days.length <= 6, p.foods.length >= 4, !scan.busy, true][step]
  const next = () => { setTouched(true); if (valid) go(step + 1) }

  const goalPhoto = async (data: string) => {
    setGoalPic(data); setGoalMsg('Analyse de la silhouette…')
    try { const s = await analyseBody(data); set({ goalShape: s, goalPhoto: await putPhoto(data) }); setGoalMsg('Silhouette mesurée. Le Système vise ces proportions, dans la limite de ta morphologie.') }
    catch (x) { set({ goalShape: undefined }); setGoalMsg((x as Error).message) }
  }
  const bodyPhoto = async (data: string) => {
    if (gentle) { setScan({ data, msg: 'Photo gardée comme souvenir. Elle n’est ni mesurée ni notée.' }); return }
    setScan({ data, busy: true, msg: 'Scan en cours sur ton appareil…' })
    try { const shape = await analyseBody(data); setScan({ data, shape, msg: 'Scan réussi. Reprends la même pose chaque mois.' }) } catch (x) { setScan({ data, msg: (x as Error).message }) }
  }
  const sign = async () => {
    const photo = scan.data ? await putPhoto(scan.data).catch(() => undefined) : undefined
    const n = (v: string) => (v === '' ? undefined : Number(v))
    update((s) => {
      Object.assign(s, blankState()); s.profile = { ...p, name: p.name.trim() }; s.start = today(s)
      s.weights = [{ date: s.start, kg: p.weight }]
      s.evals = [{ date: s.start, month: 0, weight: p.weight, waist: p.waist || undefined, photo, shape: scan.shape, pushups: n(tests.pushups), squats: n(tests.squats), plank: n(tests.plank) }]
      rollover(s, s.start)
      say(s, 'awaken', m('Lève-toi, {0}', s.profile.name), 'Analyse du corps terminée.', 'Le plus faible des chasseurs a demandé la force.', 'Demande acceptée. Rang actuel : E.', 'Tes quêtes se ferment à minuit. Échouer a un prix.')
    })
    sessionStorage.removeItem('eveil-draft'); void navigator.storage?.persist?.()
  }
  const range = p.height ? healthyRange(p) : undefined, pr = projection(p, p.weight)

  return <main className="onb" ref={top}>
    <div className="onb-h"><div className="onb-top"><p className="tag">{m('Étape {0} sur {1}', step + 1, STEPS.length)}</p><LangPicker /></div><h1>{STEPS[step]}</h1><Bar v={step + 1} max={STEPS.length} label="Avancement de l’inscription" /></div>
    <Panel>
      {step === 0 && <>
        <Field label="Nom de Joueur" error={err('name')}><input value={p.name} maxLength={24} onChange={(x) => set({ name: x.target.value })} autoComplete="nickname" /></Field>
        <div className="grid2"><Field label="Âge" error={err('age')}>{num('age')}</Field><Field label="Taille (cm)" error={err('height')}>{num('height')}</Field><Field label="Poids (kg)" error={err('weight')}>{num('weight')}</Field><Field label="Tour de taille (cm)" error={err('waist')} hint="Facultatif, au nombril">{num('waist')}</Field></div>
        <h3>Sexe, pour le calcul des besoins</h3><div className="chips"><Chip on={p.sex === 'h'} onClick={() => set({ sex: 'h' })}>Homme</Chip><Chip on={p.sex === 'f'} onClick={() => set({ sex: 'f' })}>Femme</Chip></div>
        <h3>Expérience</h3><div className="chips">{['Je débute', 'Je m’entraîne parfois', 'Je m’entraîne souvent'].map((x, i) => <Chip key={x} on={p.experience === i} onClick={() => set({ experience: i as 0 | 1 | 2 })}>{x}</Chip>)}</div>
        {minor && p.age >= 13 && <div className="callout"><p><b>Mode croissance.</b> Avant 18 ans, pas de régime ni de compte de calories : ton corps a besoin d’énergie pour grandir. Tu progresses par la force, le mouvement et de vrais repas.</p><label className="check"><input type="checkbox" checked={p.guardianOk} onChange={(x) => set({ guardianOk: x.target.checked })} />Un parent ou tuteur est au courant et d’accord.</label>{touched && !p.guardianOk && <p className="err">Cet accord est nécessaire pour continuer.</p>}</div>}
      </>}
      {step === 1 && <>
        <p>Coche tout ce qui te concerne. Le Système est strict, pas inconscient.</p>
        <div className="checks">{HEALTH.map(([id, n]) => <label className="check" key={id}><input type="checkbox" checked={p.health.includes(id)} onChange={() => set({ health: toggle(p.health, id), medicalOk: false })} />{n}</label>)}</div>
        {needsDoctor(p) && <div className="callout warn"><p><b>Avis médical demandé.</b> Tu peux commencer, avec un plan doux. L’intensité complète s’ouvre quand un médecin a donné son accord.</p><label className="check"><input type="checkbox" checked={p.medicalOk} onChange={(x) => set({ medicalOk: x.target.checked })} />Un médecin m’a déjà autorisé l’exercice.</label></div>}
        {p.health.includes('poitrine') && !p.medicalOk && <p className="err">Avec ce symptôme, consulte avant tout effort. Jusque-là, seulement marche douce et mobilité.</p>}
      </>}
      {step === 2 && <>
        <div className="goals">{(Object.keys(GOALS) as Goal[]).map((g) => <button key={g} type="button" className={`goal ${p.goal === g ? 'on' : ''}`} aria-pressed={p.goal === g} onClick={() => set({ goal: g })}><Body shape={GOALS[g].shape[p.sex]} sex={p.sex} color="#7fb0ff" label={GOALS[g].name} /><b>{GOALS[g].name}</b><span>{GOALS[g].text}</span></button>)}</div>
        {!gentle && <><h3>Une photo du corps que tu vises, si tu en as une</h3><PhotoInput label="Photo objectif, de face" preview={goalPic} onPhoto={goalPhoto} /><p className="note" aria-live="polite">{goalMsg || 'Le Système en tire des proportions. L’ossature, la taille et la génétique ne se copient pas.'}</p></>}
        <Field label="Pourquoi tu le fais" hint="Le coach te le rappellera les mauvais jours."><input value={p.why} maxLength={90} onChange={(x) => set({ why: x.target.value })} /></Field>
      </>}
      {step === 3 && <>
        <h3>Où tu t’entraînes</h3><div className="chips">{([['maison', 'Chez moi'], ['gym', 'En salle'], ['deux', 'Les deux']] as const).map(([k, n]) => <Chip key={k} on={p.place === k} onClick={() => set({ place: k, equipment: k === 'maison' ? p.equipment.filter((x) => !GYM_SET.includes(x) || p.place === 'maison') : [...new Set([...p.equipment, ...GYM_SET])] })}>{n}</Chip>)}</div>
        <h3>Ton matériel</h3><EquipmentForm p={p} set={set} />
      </>}
      {step === 4 && <TimeForm p={p} set={set} />}
      {step === 5 && <><FoodForm p={p} set={set} />{gaps(p).map((g) => <p key={g.name} className="err">{m('Il te manque : {0}. Par exemple : {1}.', g.name, g.ex)}</p>)}{p.foods.length < 4 && <p className="err">Choisis au moins 4 aliments.</p>}</>}
      {step === 6 && <>
        <p>De face, de la tête aux pieds, en tenue de sport ajustée, bras légèrement écartés. {gentle ? 'La photo est facultative et ne sera pas notée.' : 'Facultatif, mais sans photo le bilan mensuel sera moins complet.'}</p>
        <PhotoInput label="Ma photo de départ" preview={scan.data} onPhoto={bodyPhoto} disabled={scan.busy} />
        <p className="note" aria-live="polite">{scan.msg || 'L’analyse se fait sur ton appareil. La photo n’est envoyée nulle part.'}</p>
        <h3>Test de départ, si tu peux</h3><p className="note">Arrête-toi avant que la forme se dégrade.</p>
        <div className="grid3">{([['pushups', 'Pompes (ta version)'], ['squats', 'Squats en 1 min'], ['plank', 'Planche (s)']] as const).map(([k, n]) => <Field key={k} label={n}><input type="number" min={0} inputMode="numeric" value={tests[k]} onChange={(x) => setTests({ ...tests, [k]: x.target.value })} /></Field>)}</div>
      </>}
      {step === 7 && <div className="contract">
        {!gentle ? <>
          <div className="vs"><figure><Body shape={scan.shape ?? guessShape(p, p.weight)} sex={p.sex} color="#8fa3c4" label="Silhouette actuelle estimée" /><figcaption>Aujourd’hui</figcaption></figure><figure><Body shape={p.goalShape ?? GOALS[p.goal].shape[p.sex]} sex={p.sex} color="#7fb0ff" label="Silhouette visée" /><figcaption>Cible</figcaption></figure></div>
          {aim(p, p.weight) === 'perte' && <><p>{pr[12].fast === pr[12].slow ? m('Dans 12 mois, avec un plan suivi : environ {0} kg.', pr[12].fast) : m('Dans 12 mois, avec un plan suivi : entre {0} et {1} kg.', pr[12].fast, pr[12].slow)}</p><p>{m('Poids de santé pour {0} cm : {1} à {2} kg.', p.height, range!.min, range!.max)}</p>{pr[12].slow > range!.max && <p>La cible complète peut demander plus d’un an.</p>}</>}
          {aim(p, p.weight) === 'prise' && <p>{pr[12].slow === pr[12].fast ? m('Dans 12 mois, avec un plan suivi : environ {0} kg.', pr[12].slow) : m('Dans 12 mois, avec un plan suivi : entre {0} et {1} kg.', pr[12].slow, pr[12].fast)}</p>}
          {bmi(p.weight, p.height) >= 30 && <p className="note">Aucun saut au programme pour l’instant : tes genoux doivent tenir toute l’année.</p>}
        </> : <p>Ton année se mesure en force, en souffle et en régularité. Pas de poids cible, pas de calories.</p>}
        {isLimited(p) && <p className="callout warn">Plan doux actif jusqu’à l’accord d’un médecin.</p>}
        <ul className="rules"><li>Je remplis mes quêtes chaque jour avant minuit.</li><li>Je mange tous mes repas. Sauter un repas est un échec, pas un exploit.</li><li>Je m’arrête si j’ai une vraie douleur, et je le signale.</li><li>Je ne mens pas au Système : c’est à moi que je mentirais.</li></ul>
        <Hold onDone={sign} />
      </div>}
    </Panel>
    <div className="onb-nav"><button className="btn ghost" onClick={() => (step ? go(step - 1) : onCancel())}>Retour</button>{step < 7 && <button className="btn" onClick={next}>Continuer</button>}</div>
  </main>
}
function Hold({ onDone }: { onDone: () => void }) {
  const [on, setOn] = useState(false), t = useRef(0), fired = useRef(false)
  const down = () => { if (fired.current) return; setOn(true); clearTimeout(t.current); t.current = window.setTimeout(() => { fired.current = true; onDone() }, 1200) }
  const up = () => { if (!fired.current) { setOn(false); clearTimeout(t.current) } }
  return <button className={`btn big hold ${on ? 'on' : ''}`} onPointerDown={down} onPointerUp={up} onPointerLeave={up} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); down() } }} onKeyUp={up}><span>Maintiens pour signer</span></button>
}
