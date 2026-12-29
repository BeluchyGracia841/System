import * as R from 'react/jsx-dev-runtime'
import { wrap } from './wrap'
export const Fragment = R.Fragment
export const jsxDEV = (t: unknown, p: unknown, k: unknown, s: unknown, a: unknown, b: unknown) => (R as any).jsxDEV(t, wrap(t, p), k, s, a, b)
export type { JSX } from 'react'
