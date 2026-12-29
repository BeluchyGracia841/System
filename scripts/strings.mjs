// Liste les textes français du code : base du dictionnaire et du test de traduction.
import fs from 'node:fs'
import path from 'node:path'
import { parseAst } from 'rolldown/parseAst'
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []))
const ATTR = new Set(['className', 'style', 'href', 'id', 'type', 'accept', 'viewBox', 'd', 'tone', 'color', 'accent', 'look', 'data-raw', 'inputMode', 'role', 'autoComplete', 'look', 'key', 'capture', 'loading', 'aria-current', 'exercise', 'sex', 'fill', 'stroke', 'aria-live'])
export function strings(root = 'src') {
  const out = new Map(), add = (s, f) => { s = s.trim(); if (!out.has(s)) out.set(s, f) }
  for (const f of walk(root)) {
    if (/i18n|three[\\/]|vision|\.d\.ts/.test(f)) continue
    const code = fs.readFileSync(f, 'utf8'), ast = parseAst(code, { lang: f.endsWith('x') ? 'tsx' : 'ts' })
    const go = (n, p) => {
      if (!n || typeof n !== 'object') return
      if (Array.isArray(n)) return n.forEach((x) => go(x, p))
      if (n.type === 'ImportDeclaration' || n.type?.startsWith('TS') && !['TSAsExpression', 'TSNonNullExpression', 'TSSatisfiesExpression'].includes(n.type)) return
      if (n.type === 'JSXAttribute' && ATTR.has(n.name.name)) return
      if (n.type === 'JSXText') { const s = n.value.split('\n').map((x) => x.trim()).filter(Boolean).join(' '); if (/\p{L}{2}/u.test(s)) add(s, f) }
      else if (n.type === 'Literal' && typeof n.value === 'string') { if (/\p{L}{2}/u.test(n.value)) add(n.value, f) }
      else if (n.type === 'TemplateLiteral' && n.expressions.length === 0) add(n.quasis[0].value.cooked, f)
      else if (n.type === 'TemplateLiteral') { const s = n.quasis.map((q) => q.value.cooked).join('{}'); if (/[a-zà-ÿ]{3,} |[à-ÿ]/.test(s)) add('TPL ' + s, f) }
      for (const k in n) if (k !== 'type' && k !== 'typeAnnotation' && k !== 'typeArguments') go(n[k], n)
    }
    go(ast.body)
  }
  return out
}
