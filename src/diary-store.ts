import data from '../content/adventures.json'
import game from '../content/game.json'
import {restore,snapshot} from './main'

export type Entry=typeof data.adventures[number]&{
 note:string,date:string,photo:string,active:boolean,later:boolean
}
export const blank=():Entry=>({id:'custom-'+crypto.randomUUID(),title:'',description:'',duration:'',categoryId:data.categories[0].id,moods:[],note:'',date:'',photo:'',active:false,later:false})
export const original=new Set(data.adventures.map(v=>v.id))
const defaults=()=>data.adventures.map(v=>({...blank(),...v,moods:[...v.moods]}))
export let entries:Entry[]=defaults()
export let earned:number[]=[]
const allowed=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/
export function escapeText(text:string){const d=document.createElement('div');d.textContent=text;return d.innerHTML.replaceAll('"','&quot;')}
export function today(){
 const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
export function eligible(mood:string,exclude=''){
 return entries.filter(v=>!v.date&&!v.active&&v.id!==exclude&&(mood==='any'||v.moods.includes(mood)))
}
function migrate(list:Entry[]){
 if(!Array.isArray(list)||list.length<original.size)throw Error()
 const ids=new Set<string>()
 const result=list.map((v,i)=>{
 if(!v||!['title','note','date','photo'].every(k=>typeof v[k as keyof Entry]==='string')||
 (v.photo&&!allowed.test(v.photo)))throw Error()
 if(!v.id){
 const source=data.adventures[i]
 const cat=game.categories.indexOf((v as Entry&{category:string}).category)
 if(cat<0)throw Error()
 const legacy=source??{categoryId:['sport','creative','travel','food','small-joys'][cat],moods:['evening']}
 v={...blank(),...legacy,title:source&&v.title==='Черновик №'+(i+1)?source.title:v.title,note:v.note,date:v.date,photo:v.photo}
 }
 if(typeof v.id!=='string'||ids.has(v.id)||!v.title.trim()||typeof v.description!=='string'||typeof v.duration!=='string'||
 typeof v.active!=='boolean'||typeof v.later!=='boolean'||(v.date&&v.active)||
 !data.categories.some(c=>c.id===v.categoryId)||!Array.isArray(v.moods)||!v.moods.length||
 !v.moods.every(m=>Object.hasOwn(data.moodLabels,m)&&m!=='any'))throw Error()
 ids.add(v.id)
 return v
 })
 if([...original].some(id=>!ids.has(id))||result.filter(v=>v.active).length>1)throw Error()
 return result
}
function awards(list:Entry[],prev:number[]){
 const count=list.filter(v=>v.date).length
 return data.awards.filter(a=>count>=a.n||prev.includes(a.n)).map(a=>a.n)
}
let db:IDBDatabase
export async function init(){
 try{
 db=await new Promise<IDBDatabase>((resolve,reject)=>{
 const req=indexedDB.open('december-diary',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('lists')
 req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result)
 })
 const store=db.transaction('lists').objectStore('lists')
 const read=(key:string)=>new Promise<any>((resolve,reject)=>{
 const req=store.get(key)
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
 })
 const [list,badges]=await Promise.all([read('entries'),read('earned')])
 if(list){
 entries=migrate(list)
 earned=awards(entries,badges??[])
 if(list.some((v:Entry)=>!v.id))await commit(entries)
 }
 }catch{alert('Локальный дневник недоступен. Проверь настройки хранилища.')}
}
export async function clearDiary(){
 await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('lists','readwrite')
  tx.oncomplete=()=>resolve()
  tx.onabort=()=>reject(tx.error)
  const store=tx.objectStore('lists')
  store.delete('entries')
  store.delete('earned')
 })
 entries=defaults()
 earned=[]
}
async function commit(list:Entry[],prev=earned){
 const badges=awards(list,prev)
 await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction('lists','readwrite')
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error)
 const store=tx.objectStore('lists')
 store.put(list,'entries');store.put(badges,'earned')
 })
 entries=list;earned=badges
}
export async function update(item:Entry,after:()=>void){
 const list=entries.map(v=>v.id===item.id?item:item.active&&v.active?{...v,active:false,later:true}:v)
 if(!list.includes(item))list.push(item)
 const main=document.querySelector('main')!
 main.inert=true
 try{await commit(list);after()}catch{alert('Не удалось сохранить. Проверь свободное место.')}
 finally{main.inert=false}
}
export function backup(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({entries,earned,state:snapshot()})],{type:'application/json'}))
 a.download='december-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
export function chooseBackup(){
 const input=document.createElement('input')
 input.type='file';input.accept='.json'
 input.onchange=()=>{if(input.files?.[0])importFile(input.files[0])}
 input.click()
}
export async function importFile(file:File){
 try{
 const {state:s,entries:list,earned:badges=[]}=JSON.parse(await file.text())
 const validated=migrate(list)
 if(!Array.isArray(badges)||s?.version!==1||s.unlocked!==true||
 !game.levels.some(l=>l.id===s.scene)||!['won','play'].includes(s.phase)||
 ![s.picks,s.completed,s.skipped,s.opened].every(Array.isArray)||
 ![s.step,s.closed,s.score,s.time].every(v=>Number.isFinite(v)&&v>=0)||
 typeof s.result!=='string')throw Error()
 if(!confirm('Заменить текущий прогресс и дневник данными из файла?'))return
 await commit(validated,badges);s.result=escapeText(s.result);restore(s)
 }catch{alert('Не удалось импортировать сохранение. Проверь файл и свободное место.')}
}
