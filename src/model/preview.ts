import type { Live, Settings } from './engine'
// M1 fixture only. No business clock, queue mutations or measured data.
export const beatMs = 2400
export const sample = { counts: [12, 2, 9] } as const
export type Preview = {
  live?: Live
  settings?: Settings
  executive?: number // new rounds only, distinct from a still-deployed legacy press
  elapsed: number
  local: number
  extra: number // deployment progress of the independent demonstration tool
  counts: readonly number[]
  reduced: boolean
}
export function snapshot(elapsed: number, local: number, extra: number, reduced: boolean): Preview {
  return { elapsed, local, extra, counts: sample.counts, reduced }
}
