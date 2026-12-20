import { cues } from './timeline'
import config from '../../model.json' with { type: 'json' }
import { snapshot } from '../model/preview'

export type Mode = 'preview' | 'film'
export class Session {
  mode: Mode = 'preview'
  local = config.initial.approvals
  elapsed = 1650
  filmTime = 0
  reduced = false
  adjust(n: number) {
    if (this.mode === 'preview') this.local = Math.min(4, Math.max(0, n))
  }
  begin() {
    this.mode = 'film'
    this.filmTime = 0
  }
  restore() {
    this.mode = 'preview'
    this.filmTime = 0
  }
  tick(dt: number) {
    if (this.mode === 'film') this.filmTime = Math.min(cues.end,this.filmTime+dt)
    else if (!this.reduced) this.elapsed += dt
  }
  frame() {
    return snapshot(this.elapsed, this.local, 0, this.reduced)
  }
}
