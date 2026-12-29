import { Component, type ReactNode } from 'react'
import { download, exportBackup } from '../lib/files'
import { get, update } from '../lib/store'

/** Si un écran plante, le Joueur garde l'accès à ses données. */
export default class Rescue extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() {
    if (!this.state.bad) return this.props.children
    return <main className="onb"><section className="panel"><h1>Le Système a trébuché.</h1><p>Tes données sont toujours là. Relance l’app. Si ça recommence, télécharge ta sauvegarde.</p><div className="stack"><button className="btn big" onClick={() => { update((s) => { s.msgs = [] }); location.reload() }}>Relancer</button><button className="btn ghost" onClick={async () => download('eveil-sauvegarde.json', await exportBackup(get()), 'application/json')}>Télécharger ma sauvegarde</button></div></section></main>
  }
}
