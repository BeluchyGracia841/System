import { lazy, Suspense } from 'react'
import { enterDemo } from '../lib/store'
const Viewer = lazy(() => import('../three/Viewer'))
export default function Start({ onStart, onImport }: { onStart: () => void; onImport: (f: File) => void }) {
  return <main className="start">
    <div className="start-fig"><Suspense fallback={null}><Viewer exercise="boxe" accent="#4fb4ff" label="Mannequin 3D qui boxe" spin /></Suspense></div>
    <div className="start-t">
      <p className="tag">Notification du Système</p>
      <h1>Tu as été choisi pour devenir Joueur.</h1>
      <p className="lead">Un an. Des quêtes chaque jour, un coach qui ne négocie pas, un bilan photo chaque mois. Tout reste dans ton navigateur, même hors-ligne.</p>
      <div className="stack"><button className="btn big" onClick={onStart}>Accepter l’épreuve</button><button className="btn ghost big" onClick={enterDemo}>Voir la démo</button></div>
      <label className="link">Restaurer une sauvegarde<input type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onImport(f) }} /></label>
    </div>
  </main>
}
