import {config,run,stats} from '../src/model/engine.ts'
export const seeds=Array.from({length:30},(_,i)=>config.seed+i)
export function grid(seed,options={}) {
  const rows=[]
  for(let meetings=0;meetings<=8;meetings++) for(let automation=0;automation<=100;automation+=10) for(let approvals=0;approvals<=4;approvals++){
    const initial={meetings,automation,approvals}
    const s=run({seed,initial,trace:false,...options})
    rows.push({seed,...initial,...stats(s)})
  }
  return rows
}
