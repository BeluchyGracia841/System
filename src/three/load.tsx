/** Charge la 3D. Si un fichier manque (mise à jour en cours, réseau coupé), l'app reste utilisable sans elle. */
export async function load3d(): Promise<typeof import('./Viewer')> {
  try { return await import('./Viewer') } catch (e) {
    console.warn(e)
    return { default: ({ label }: { label: string }) => <p className="viewer-fail" role="img" aria-label={label}>La 3D n’a pas pu se charger. Rouvre l’app dans un instant.</p> } as unknown as typeof import('./Viewer')
  }
}
