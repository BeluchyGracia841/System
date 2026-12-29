import { load3d } from '../three/load'
import { lazy, Suspense, useState } from 'react'
import { sfx } from '../engine/coach'
import { enterDemo } from '../lib/store'
import { LangPicker, ThemeToggle } from '../ui/kit'
const Viewer = lazy(load3d)
export default function Start({ onStart, onImport }: { onStart: () => void; onImport: (f: File) => void }) {
  const [ask, setAsk] = useState(false)
  return <main className="start">
    <div className="start-l"><LangPicker /><ThemeToggle /></div>
    <div className="start-fig"><Suspense fallback={null}><Viewer accent="#4fb4ff" label="Joueur" spin sex="h" /></Suspense></div>
    <div className="start-t">
      {!ask ? <><h1>Le plus faible peut devenir le plus fort.</h1>
        <p className="lead">Un an d’épreuves. Des portes à vaincre, une armée à lever, un corps à transformer. Le Système ne te lâchera pas.</p>
        <div className="stack"><button className="btn big" onClick={() => { sfx.open(); setAsk(true) }}>Éveiller mon pouvoir</button><button className="btn ghost big" onClick={enterDemo}>Voir la démo</button></div>
        <label className="link"><span>Restaurer une sauvegarde</span><input type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onImport(f) }} /></label></>
        : <section className="panel sysbox"><header className="sysplate"><b>!</b><h2>Notification</h2></header><p>Tu remplis les conditions pour devenir <b>Joueur</b>.</p><p>Tes quêtes seront quotidiennes. Tes échecs seront punis. Veux-tu accepter ?</p><div className="row"><button className="btn" autoFocus onClick={() => { sfx.level(); onStart() }}>Oui</button><button className="btn ghost" onClick={() => setAsk(false)}>Non</button></div></section>}
    </div>
  </main>
}
