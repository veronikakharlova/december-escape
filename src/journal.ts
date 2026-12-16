import data from '../content/adventures.json'
import {button,clearView,screen,leave} from './main'
import {icon} from './art'
import {type Entry,entries,earned,original,eligible,blank,escapeText as esc,update,backup,importFile,today} from './diary-store'
import pair from '../assets/memories/forest-badminton.png?url'
import cabin from '../assets/scenes/cabin-interior.png?url'
import './journal.css'

const moods=Object.entries(data.moodLabels)
const status=['Не начато','Выбрано','Выполнено']
const state=(v:Entry)=>v.date?2:v.active?1:0
const row=(s:string)=>'<div class="row">'+s+'</div>'
const gold=(s:string,f:()=>void)=>button(s,f,'gold')
const progress=()=>entries.filter(v=>original.has(v.id)&&v.date).length
const category=(v:Entry)=>data.categories.find(c=>c.id===v.categoryId)!
const options=(id:string)=>data.categories.map(c=>'<option value="'+c.id+'" '+(c.id===id?'selected':'')+'>'+c.title+'</option>').join('')
const value=(id:string)=>document.querySelector<HTMLInputElement>('#'+id)!.value.trim()
const portrait=(url:string)=>'<img class="portrait" src="'+url+'" alt="Женя и Вероника">'
const badges=()=>'<div class="badges">'+data.awards.map(a=>'<div class="'+(earned.includes(a.n)?'earned':'')+'">'+icon(earned.includes(a.n)?'cup':'lock')+'<b>'+a.n+'</b> '+a.title+'</div>').join('')+'</div>'
let mood='any',cat='',filter='',notice=''
function page(title:string,body:()=>string,back?:()=>void){
 clearView()
 const nav=button('← Меню',leave,'link')+(back?button('К разделу',journal,'link'):'')
 screen('stage diary','<header>'+nav+'<strong>'+progress()+' / 52</strong></header><h2>'+esc(title)+'</h2>'+body())
}
function catalog(mode=''){
 cat='';filter=mode;list()
}
function draw(exclude=''){
 const pool=eligible(mood,exclude)
 if(!pool.length){
 notice='Других приключений для этого настроения нет. Смените настроение или выберите вручную в каталоге.'
 journal();return
 }
 card(pool[Math.floor(Math.random()*pool.length)],true)
}
export function journal(){
 const active=entries.find(v=>v.active)
 const extra=entries.filter(v=>!original.has(v.id))
 const later=entries.filter(v=>v.later&&!v.date)
 page(data.title,()=>'<p class="tagline">'+data.subtitle+'</p>'+
 '<div class="quest">'+portrait(pair)+'<div><b>Пройдено '+progress()+' из 52</b><progress aria-label="Прогресс приключений" value="'+progress()+'" max="52"></progress>'+
 '<small>Своих приключений · '+extra.length+'　Выполнено · '+extra.filter(v=>v.date).length+'</small>'+
 (active?button(icon('star')+'Сейчас · '+esc(active.title),()=>card(active),'current'):'')+
 '<h3>Какое у нас настроение?</h3><div class="moods">'+moods.map(([key,label])=>button(label,()=>{mood=key;notice='';journal()},key===mood?'selected':'')).join('')+'</div>'+
 (notice?'<p role="status">'+notice+'</p>':'')+gold('Что будем делать?',()=>draw())+'</div></div>'+
 row(button('Все приключения',()=>catalog())+button('Выполненные',()=>catalog('2'))+button('+ Своё приключение',()=>edit(blank(),journal)))+
 (later.length?'<details><summary>Отложено · '+later.length+'</summary>'+row(later.map(v=>button(esc(v.title),()=>card(v))).join(''))+'</details>':'')+
 '<h3>Наши награды</h3>'+badges()+
 (progress()===52?row(button('Посмотреть поздравление',finale)):'')+
 '<small>Данные хранятся в этом браузере. Для переноса сохраните файл с заметками и фотографиями.</small>'+
 row(button('Экспорт',backup)+button('Импорт',()=>document.querySelector<HTMLInputElement>('#import')!.click()))+
 '<input hidden type="file" id="import" accept=".json">')
 document.querySelector<HTMLInputElement>('#import')!.onchange=e=>{
 const input=e.target as HTMLInputElement,file=input.files?.[0]
 if(file)importFile(file)
 input.value=''
 }
 notice=''
}
function list(){
 const items=entries.filter(v=>(!cat||cat===v.categoryId)&&(!filter||String(state(v))===filter))
 page('Все приключения',()=>'<div class="filters"><label>Категория<select id="cat"><option value="">Все категории</option>'+options(cat)+'</select></label>'+
 '<label>Статус<select id="status"><option value="">Все статусы</option>'+status.map((s,i)=>'<option value="'+i+'" '+(String(i)===filter?'selected':'')+'>'+s+'</option>').join('')+'</select></label></div>'+
 row(button('+ Своё приключение',()=>edit(blank(),list))+'Найдено · '+items.length)+
 '<div class="list">'+items.map(v=>button('<span>'+esc(v.title)+'</span><small>'+status[state(v)]+(v.date?' · '+esc(v.date):v.later?' · Отложено':'')+'</small>',()=>card(v,false,list),v.date?'done':v.active?'selected':'')).join('')+'</div>',journal)
 document.querySelector('#cat')!.addEventListener('change',()=>{cat=value('cat');list()})
 document.querySelector('#status')!.addEventListener('change',()=>{filter=value('status');list()})
}
function card(v:Entry,suggestion=false,back=journal){
 const other=entries.find(x=>x.active&&x.id!==v.id)
 const accept=()=>{const next={...v,active:true,later:false};update(next,()=>card(next,false,back))}
 const finish=()=>{
 const done={...v,date:today(),active:false,later:false}
 const prev=earned
 update(done,()=>memory(done,true,earned.filter(n=>!prev.includes(n))))
 }
 const photo=v.photo?'<img alt="Наше воспоминание" src="'+v.photo+'">':''
 page(v.title,()=>'<div class="token">'+icon((['heart','star','cup','photo','heart','play','star'] as const)[data.categories.indexOf(category(v))])+'</div>'+
 '<small>'+category(v).title+' · '+esc(v.duration||'Без ограничения времени')+'</small><p>'+esc(v.description)+'</p>'+
 (v.date?'<strong>Выполнено · '+esc(v.date)+'</strong>'+photo+'<p>'+esc(v.note)+'</p>'+
 row(gold('Изменить воспоминание',()=>memory(v,false,[],back))+button('Отменить выполнение',()=>update({...v,date:''},back))):
 v.active?row(gold('Мы это сделали!',finish)+button('Отложить',()=>update({...v,active:false,later:true},back))+button('Отказаться от задания',()=>update({...v,active:false,later:false},back))):
 (other?'<small>Если принять вызов, «'+esc(other.title)+'» перейдёт в отложенные.</small>':'')+
 row(gold('Принимаем вызов',accept)+(suggestion?button('Давай другое',()=>draw(v.id))+button('Выбрать позже',journal):'')))+
 row(button('Редактировать',()=>edit(v,back),'link')+(back===list?button('К списку',back,'link'):'')),journal)
}
function edit(v:Entry,back:()=>void){
 const existing=entries.includes(v)
 function save(){
 const selected=Array.from(document.querySelectorAll<HTMLInputElement>('[name=mood]:checked'),el=>el.value)
 if(!value('title')||!selected.length){
 document.querySelector('#hint')!.textContent='Введите название и отметьте хотя бы одно настроение.';return
 }
 const next={...v,title:value('title'),categoryId:value('category'),duration:value('duration'),description:value('description'),moods:selected}
 update(next,()=>card(next,false,back))
 }
 page(existing?'Редактировать':'Своё приключение',()=>'<label>Название<input id="title" value="'+esc(v.title)+'"></label>'+
 '<label>Описание<textarea id="description">'+esc(v.description)+'</textarea></label>'+
 '<label>Категория<select id="category">'+options(v.categoryId)+'</select></label>'+
 '<label>Продолжительность<input id="duration" placeholder="Например, один вечер" value="'+esc(v.duration)+'"></label>'+
 '<fieldset><legend>Подходящие настроения</legend>'+moods.filter(([k])=>k!=='any').map(([k,label])=>'<label><input type="checkbox" name="mood" value="'+k+'" '+(v.moods.includes(k)?'checked':'')+'>'+label+'</label>').join('')+'</fieldset><small id="hint" role="status"></small>'+
 row(gold('Сохранить',save)+button('Отмена',existing?()=>card(v,false,back):back)),journal)
}
function confetti(){
 return '<div class="sparkles" aria-hidden="true">'+Array.from({length:15},(_,i)=>'<i style="left:'+(4+i*6.5)+'%;animation-delay:'+i%4*.09+'s">'+icon('star')+'</i>').join('')+'</div>'
}
function finale(){
 page(data.title,()=>confetti()+portrait(cabin)+'<p>'+data.finale+'</p>'+row(gold('К приключениям',journal)),journal)
}
function memory(v:Entry,celebrate:boolean,rewards:number[],back=journal){
 let photo=v.photo
 const end=celebrate&&original.has(v.id)&&progress()===52
 const done=end?finale:back
 async function save(){
 const file=document.querySelector<HTMLInputElement>('#file')!.files?.[0]
 const next={...v,note:value('note'),date:value('date')||v.date,photo}
 if(file){
 if(!['image/jpeg','image/webp','image/png'].includes(file.type))return alert('Выберите PNG, JPEG или WebP.')
 try{
 next.photo=await new Promise<string>((resolve,reject)=>{
 const reader=new FileReader()
 reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file)
 })
 }catch{return alert('Не удалось прочитать фотографию.')}
 }
 update(next,done)
 }
 page(celebrate?'Мы это сделали!':v.title,()=>(celebrate?confetti()+'<strong>'+esc(v.title)+' · Уже выполнено</strong>':'')+
 data.awards.filter(a=>rewards.includes(a.n)).map(a=>'<strong>'+icon('cup')+' '+a.title+'</strong>').join('')+
 (end?'<p>'+data.finale+'</p>':'')+
 '<small>Все поля по желанию</small><label>Дата выполнения<input type="date" id="date" value="'+esc(v.date)+'"></label><label>Заметка<textarea id="note">'+esc(v.note)+'</textarea></label>'+
 '<label>Добавить фотографию<input id="file" type="file" accept="image/jpeg,image/png,image/webp"></label>'+
 (v.photo?'<img alt="Наше воспоминание" src="'+photo+'">'+button('Убрать фото',()=>{photo='';document.querySelector('.diary img')?.remove()}):'')+
 row(gold('Сохранить воспоминание',save)+button(celebrate?'Продолжить':'Отмена',done)),journal)
}
