import * as R from 'react/jsx-runtime'
import { wrap } from './wrap'
export const Fragment = R.Fragment
export const jsx: typeof R.jsx = (t, p, k) => R.jsx(t, wrap(t, p) as any, k)
export const jsxs: typeof R.jsxs = (t, p, k) => R.jsxs(t, wrap(t, p) as any, k)
export type { JSX } from 'react'
