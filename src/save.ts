import data from '../content/game.json'
export type Save = {
  version:1
  scene:string
  closed:number
  completed:string[]
  skipped:string[]
  opened:number[]
  phase:string
  step:number
  picks:number[]
  time:number
  result:string
  long:boolean
  score:number
  unlocked:boolean
}
export const fresh = ():Save=>({version:1,scene:'intro',closed:0,completed:[],skipped:[],opened:[],phase:"play",step:0,picks:[],time:0,result:"",long:false,score:0,unlocked:false})
const key='december-escape.v1'
function warn(){
  document.querySelector('#warning')!.textContent='Сохранение недоступно. Прогресс может потеряться при перезагрузке.'
}
// The former slideshow-only slot now belongs to the Minsk chapter.
export function withMinsk(s:Save):Save {
  const id=data.levels.find(l=>l.id==='minsk')!.photos[0]
  if(s.completed.includes('minsk')&&!s.opened.includes(id))s.opened.push(id)
  return s
}
export function load():Save|null {
  try {
    const raw=localStorage.getItem(key)
    if(!raw) return null
    const s=JSON.parse(raw)
    if(s.scene==="work")s.scene="work-escape"
    if(!s.opened){s.completed=s.completed.map((v:string)=>v==="work"?"work-escape":v);s.opened=[12];if(s.scene==="minsk"&&!s.completed.includes("work-escape"))s.completed.push("work-escape");if(s.closed===10&&s.scene==="work-escape")s.phase="won"}
    if(s.version===1 && (s.scene==='intro'||data.levels.some(l=>l.id===s.scene)) &&
       Array.isArray(s.completed)&&Array.isArray(s.skipped)&&Number.isInteger(s.closed)&&s.closed>=0) return withMinsk({...fresh(),...s})
    warn()
  }catch{warn()}
  return null
}
export function save(state:Save){
  try{localStorage.setItem(key,JSON.stringify(state))}catch{warn()}
}

export function clearStory(){
 localStorage.removeItem(key)
}
export function onStoryReset(refresh:()=>void){
 window.addEventListener('storage',e=>{
  if(e.storageArea!==localStorage||e.key!==key)return
  if(e.newValue===null)return refresh()
  const next=JSON.parse(e.newValue)
  if(next.scene==='work-escape'&&next.closed===0&&!next.completed?.length)refresh()
 })
}
