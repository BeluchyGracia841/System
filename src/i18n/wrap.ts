import { tr } from './index'
const ATTR = ['aria-label', 'title', 'placeholder', 'alt']
/** Traduit le texte des éléments HTML et des fragments au moment du rendu : les écrans s'écrivent en français. */
export function wrap(type: unknown, props: any) {
  if ((typeof type !== 'string' && typeof type !== 'symbol') || !props || 'data-raw' in props) return props
  let p = props
  const c = props.children
  if (typeof c === 'string') p = { ...p, children: tr(c) }
  else if (Array.isArray(c) && c.some((x) => typeof x === 'string')) p = { ...p, children: c.map((x) => (typeof x === 'string' ? tr(x) : x)) }
  for (const a of ATTR) if (typeof p[a] === 'string') p = { ...p, [a]: tr(p[a]) }
  return p
}
