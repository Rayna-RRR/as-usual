import type { Mount } from '../controller/timeline'
import type { Dial } from '../model/engine'
import type { Preview } from '../model/preview'

export interface Controls {
  changeLanguage(): void
  openTasks(): void
  selectTask(id:number):void
  adjust(key:Dial,value: number): void
}
export interface Skin {
  mount(host: HTMLElement, controls: Controls): void
  render(frame: Preview & {mount:Mount,first?:boolean}, alpha: number): void
  localize(): void
  dispose(): void
}
