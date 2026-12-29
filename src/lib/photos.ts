/** Photos dans IndexedDB : elles ne quittent jamais l'appareil. */
const open = () => new Promise<IDBDatabase>((ok, ko) => {
  const r = indexedDB.open('eveil-photos', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('p')
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error)
})
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((ok, ko) => {
    const tx = db.transaction('p', mode), r = f(tx.objectStore('p'))
    tx.oncomplete = () => { db.close(); ok(r.result) }; tx.onerror = tx.onabort = () => { db.close(); ko(tx.error) }
  })
}
export const putPhoto = async (data: string) => { const id = crypto.randomUUID(); await run('readwrite', (s) => s.put(data, id)); return id }
export const getPhoto = (id: string) => run<string | undefined>('readonly', (s) => s.get(id))
export const setPhoto = (id: string, d: string) => run('readwrite', (s) => s.put(d, id))
export const clearPhotos = () => run('readwrite', (s) => s.clear())

/** Réduit l'image et retire ses métadonnées (lieu, appareil). */
export async function shrink(file: File, max = 1100): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image(); img.src = url; await img.decode()
    const k = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', .82)
  } finally { URL.revokeObjectURL(url) }
}
