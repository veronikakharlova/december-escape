import '@fontsource/press-start-2p/cyrillic.css'
import '@fontsource/press-start-2p/latin.css'
import '@fontsource/pt-sans/cyrillic.css'
import '@fontsource/pt-sans/latin.css'
import './style.css'
import game from '../content/game.json'
import {icon,skyline} from './art'
import {fresh,load,withMinsk,save,clearStory,onStoryReset} from './save'

const images=import.meta.glob<string>('../assets/{memories,scenes}/*.png',{eager:true,query:'?url',import:'default'})
function picture(path:string,alt:string){
  const url=images['../assets/'+path]
  return url ? `<img src="${url}" alt="${alt}">` : '<canvas aria-label="Временная иллюстрация"></canvas>'
}
const main=document.querySelector('main')!
const modal=document.querySelector('dialog')!
let progress=load()
import {paint} from './paint'
import {clearDiary,chooseBackup,entries,escapeText,init} from './diary-store'
import {journal} from './journal'
let state=progress??fresh()
let timer=0, paused=false
let keys:(k:string)=>void=()=>{}
let actions:Array<()=>void>=[]
const levels=game.levels
const idx=()=>levels.findIndex(l=>l.id===state.scene)
const energy=()=>10+levels.reduce((n,l)=>n+(state.completed.includes(l.id)?l.reward:0),0)
export function button(label:string,fn:()=>void,cls=''){
 return '<button class="'+cls+'" data-action="'+(actions.push(fn)-1)+'">'+label+'</button>'
}
const gold=(label:string,fn:()=>void)=>button(label,fn,'gold')
const back='<button class="link" data-do="menu">← Меню</button>'
function reset(){
 clearInterval(timer);timer=0;keys=()=>{};actions=[];paused=false
}
export function screen(name:string,html:string){
 main.innerHTML='<section class="'+name+'" tabindex="-1">'+html+'</section>'
 main.querySelectorAll<HTMLImageElement>('img:not([src^="data:"])').forEach(watchImage)
 main.querySelector('section')!.focus({preventScroll:true})
 window.scrollTo(0,0)
}
function watchImage(img:HTMLImageElement){
 if(img.complete&&img.naturalWidth)return
 const url=img.src
 const card=img.closest('button')
 const frame=document.createElement('span')
 frame.className='image-loading'
 const status=document.createElement('span')
 status.setAttribute('role','status')
 img.replaceWith(frame)
 frame.append(img,status)
 let timeout:number
 function retry(e:MouseEvent){
  e.stopPropagation()
  loading()
  // Bypass a failed cached response only on explicit retry.
  const next=new URL(url)
  next.searchParams.set('retry',String(Date.now()))
  img.src=next.href
 }
 function offerRetry(message:string){
  clearTimeout(timeout)
  if(!frame.isConnected)return
  status.textContent=message
  // A gallery tile is already a button. Reuse it instead of nesting buttons.
  const control=card??document.createElement('button')
  const label=document.createElement('span')
  label.textContent='Повторить загрузку'
  control.onclick=retry
  if(card)status.append(label)
  else{control.append(label);status.append(control)}
 }
 function loading(){
  if(card)card.onclick=null
  status.textContent='Загрузка…'
  timeout=window.setTimeout(()=>offerRetry('Загрузка затянулась'),12000)
 }
 img.onload=()=>{
  clearTimeout(timeout)
  if(card)card.onclick=null
  img.onload=img.onerror=null
  frame.replaceWith(img)
 }
 img.onerror=()=>offerRetry('Не удалось загрузить')
 loading()
 if(img.complete&&!img.naturalWidth)offerRetry('Не удалось загрузить')
}
function persist(){progress=state;save(state)}
function unlock(ids:number[]){state.opened=[...new Set([...state.opened,...ids])]}
function enter(i:number){
 Object.assign(state,{scene:levels[i].id,step:0,picks:[],time:0,result:'',closed:0,phase:'play',long:false,score:0})
 if(i===1)unlock(levels[0].photos)
 if(i===14)state.score=levels[i].startCalm!
 if(i>=16)unlock(game.memories.map((_,j)=>j))
 if(i===19)state.unlocked=true
 resume()
}
function win(result=''){
 const l=levels[idx()]
 if(!state.completed.includes(l.id))state.completed.push(l.id)
 state.phase='won';state.result=result;state.step=0
 unlock(l.photos);resume()
}
// Preview the intro without replacing the active save, even on pagehide.
function start(){
 reset()
 function begin(){
  state={...fresh(),unlocked:state.unlocked}
  enter(1)
 }
 screen('split intro','<figure>'+picture('scenes/'+game.intro.image,'Встреча у стены')+'<canvas width="240" height="32" class="meet"></canvas></figure><div class="copy">'+back+game.intro.lines.map(para).join('')+gold(game.intro.action,begin)+'</div>')
 const meet=main.querySelector('canvas')!
 const origin=performance.now()
 function greet(){
  if(!meet.isConnected)return
  const dt=matchMedia('(prefers-reduced-motion: reduce)').matches?1800:performance.now()-origin
  paint(meet,'meet',Math.min(96,Math.round(dt/18)),0,dt>=1728?0:dt)
  if(dt<1728)requestAnimationFrame(greet)
 }
 greet()
}
function hasStory(){return progress!==null&&progress.scene!=='intro'}
const erase=document.querySelector<HTMLDialogElement>('#erase')!
document.querySelector<HTMLButtonElement>('#full-reset')!.onclick=()=>{
 modal.close('cancel')
 erase.returnValue=''
 erase.showModal()
}
let erasing=false
erase.onclose=async()=>{
 if(erase.returnValue!=='erase')return
 erasing=true
 main.inert=true
 try{
  await clearDiary()
  clearStory()
  localStorage.removeItem(futureKey)
  futureOpen=false
  state=fresh()
  progress=null
  menu()
 }catch{
  alert('Полный сброс не завершён. Проверь доступ к хранилищу браузера.')
 }finally{
  erasing=false
  main.inert=false
 }
}
// Other tabs must not restore the old story when closed after a reset.
onStoryReset(()=>{progress=null;location.reload()})
modal.onclose=()=>{if(modal.returnValue==='reset')start()}
main.onclick=e=>{
 const b=(e.target as Element).closest('button')
 if(!b)return
 if(b.dataset.action!==undefined)return actions[+b.dataset.action]?.()
 switch(b.dataset.do){
 case 'menu':menu();break
 case 'start':if(hasStory()){modal.returnValue='';modal.showModal()}else start();break
 case 'gallery':collection();break
 case 'continue':resume();break
 }
}
window.onkeydown=e=>{
 if(erasing||erase.open||secret.open||modal.open||/INPUT|TEXTAREA|SELECT/.test((e.target as Element).tagName))return
 if(paused)return
 if(e.key==='Escape'){menu();return}
 if(e.key.startsWith('Arrow')&&main.querySelector('.chapter,.viewer'))e.preventDefault()
 if(!paused)keys(e.key)
}
function pause(){
 paused=!paused
 if(!paused){document.querySelector('.pause')?.remove();main.inert=false;return}
 persist()
 const d=document.createElement('dialog');d.className='pause'
 d.innerHTML='<h2>Пауза</h2><button class="gold">Продолжить</button><button>В меню</button>'
 d.oncancel=e=>{e.preventDefault();pause()}
 d.onclick=e=>{if((e.target as Element).tagName==='BUTTON'){pause();if(e.target===d.lastElementChild)menu()}}
 document.body.append(d);d.showModal()
}
window.addEventListener('pagehide',()=>{if(hasStory()&&!erasing&&!main.querySelector('.intro'))persist()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer&&!paused)pause()})
function menu(){
 reset()
  screen('split home',`
    <div class="copy">
      <div class="date">${icon('star')} ${game.date} ${icon('star')}</div>
      <h1>${game.title}</h1>
      <p class="subtitle">${game.subtitle}</p>
      <nav>
        ${hasStory()?`<button class="gold" data-do="continue">${icon('play')}Продолжить</button>`:''}
        <button class="${hasStory()?'':'gold'}" data-do="start">${icon(hasStory()?'star':'play')}${hasStory()?'Начать приключение заново':'Начать приключение'}</button>
        <button data-do="gallery">${icon('photo')}Наши воспоминания</button>
        ${state.unlocked?button("52 повода жить",journal):'<button disabled>52 повода жить</button><small>Откроется после финала</small>'}
        ${state.unlocked?button('Наше будущее',()=>requestFuture(()=>future(journal))):''}
        ${button('Импорт сохранения',chooseBackup,'link')}
      </nav>
    </div>
    <figure>${picture('scenes/'+game.cover,'Зимний трейл')}</figure>`)
}
function work(){const level=levels[1],target=level.target!
  const board=main.querySelector('.board')!
  const counter=main.querySelector('strong')!
  let cursor=state.closed
  function fill(){
    counter.textContent=state.closed+' / '+target
    while(board.childElementCount<=3 && cursor<target){
      const n=cursor++
      const btn=document.createElement('button')
      btn.className='notice'
      btn.style.setProperty('--pos',String([12,90,35,78,3,68,31,96,10,57][n%10])+'%')
      btn.innerHTML=`${level.messages![n%level.messages!.length]}<b aria-hidden="true">×</b>`
      btn.setAttribute('aria-label','Закрыть: '+btn.firstChild!.textContent)
      btn.onclick=()=>{
        if(!btn.isConnected)return
        btn.remove()
        state.closed++
        if(state.closed===target){
          win()
        }else{
          persist()
          fill()
          board.querySelector('button')?.focus({preventScroll:true})
        }
      }
      board.append(btn)
    }
  }
  fill()
  board.querySelector('button')?.focus({preventScroll:true})
}
const minsk=levels.find(l=>l.id==='minsk')!.photos[0]
const caption=(i:number)=>i===minsk?'<strong>Минск</strong><br>Весь город изгуляли. Пончиков съели больше, чем планировали':''
const photo=(i:number)=>picture(game.memories[i],i===minsk?'Минск':'Воспоминание '+(i+1))
const row=(s:string)=>'<div class="row">'+s+'</div>'
const para=(s:string)=>'<p>'+s+'</p>'
function collection(newer=false,at=-1){
 reset()
 const unlocked=game.memories.map((_,i)=>i).filter(i=>state.opened.includes(i))
 const notes=entries.filter(x=>x.date&&(x.note||x.photo))
 const ids=newer?notes.map((_,i)=>i):unlocked
 function card(i:number){
 if(!newer)return photo(i)
 const n=notes[i]
 return (n.photo?'<img alt="Новое приключение" src="'+n.photo+'">':'')+para(escapeText(n.title+' · '+n.date))+para(escapeText(n.note))
 }
 const show=(i:number)=>collection(newer,i)
 if(at>=0){
 const move=(d:number)=>show((at+d+ids.length)%ids.length)
 keys=k=>{if(k==='ArrowLeft')move(-1);if(k==='ArrowRight')move(1)}
 screen('viewer',row(button('× Закрыть',()=>show(-1))+(at+1)+' / '+ids.length)+'<div>'+card(ids[at])+(!newer&&caption(ids[at])?'<p class="memory-caption">'+caption(ids[at])+'</p>':'')+'</div>'+row(button('← Назад',()=>move(-1))+button('Вперёд →',()=>move(1))))
 let x=0,y=0
 main.querySelector('section')!.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
 main.querySelector('section')!.ontouchend=e=>{const d=x-e.changedTouches[0].clientX;if(Math.abs(d)>55&&Math.abs(d)>Math.abs(y-e.changedTouches[0].clientY))move(Math.sign(d))}
 return
 }
 const tabs=row(button('Наши воспоминания',()=>collection(),newer?'':'gold')+button('Новые приключения',()=>collection(true),newer?'gold':''))
 screen('stage center',back+tabs+para(newer?'Записей: '+ids.length:'Открыто '+ids.length+' / '+game.memories.length)+
 (newer&&!ids.length?para('Здесь появятся фотографии и заметки из «52 повода жить».'):'')+
 '<div class="cards">'+(newer?ids:game.memories.map((_,i)=>i)).map(i=>ids.includes(i)?button(card(i),()=>show(ids.indexOf(i))):'<div aria-label="Закрыто">?</div>').join('')+'</div>')
}
// Map a tap inside the painted area, excluding the CSS border and page scroll.
function canvasTap(fn:(x:number,y:number)=>void){
 const field=main.querySelector<HTMLCanvasElement>('canvas.land')!
 field.style.cursor='pointer'
 field.onclick=e=>{
 const rect=field.getBoundingClientRect()
 const x=(e.clientX-rect.left-field.clientLeft)/field.clientWidth
 const y=(e.clientY-rect.top-field.clientTop)/field.clientHeight
 if(x>=0&&x<1&&y>=0&&y<1)fn(x*field.width,y*field.height)
 }
}
const futureKey='december-escape.future.v1'
const secret=document.querySelector<HTMLDialogElement>('#secret')!
const code=secret.querySelector('input')!
const feedback=secret.querySelector('#secret-error')!
let futureOpen=false
try{futureOpen=localStorage.getItem(futureKey)==='1'}catch{/* Session only */}
secret.querySelector<HTMLButtonElement>('.link')!.onclick=()=>secret.close()
code.oninput=()=>{
 code.value=code.value.replace(/[^0-9]/g,'')
 feedback.textContent=''
}
function requestFuture(open:()=>void){
 if(futureOpen)return open()
 code.value=''
 feedback.textContent=''
 secret.querySelector('form')!.onsubmit=e=>{
  e.preventDefault()
  if(code.value!=='1712'){
   feedback.textContent='Попробуй ещё раз'
   code.value=''
   code.focus()
   return
  }
  futureOpen=true
  try{localStorage.setItem(futureKey,'1')}catch{
   document.querySelector('#warning')!.textContent='Код принят, но после перезагрузки его придётся ввести снова.'
  }
  code.value=''
  secret.close()
  open()
 }
 secret.showModal()
}
function future(done:()=>void){
 reset()
 screen('split future',picture(game.future,'Женя и Вероника с малышом и котёнком у дома в горах')+
   '<div class="copy"><h2>Однажды. В декабре.</h2>'+
   para('Я не знаю, каким будет наше будущее.<br>Но мне очень хочется, чтобы оно было нашим')+
   row(gold('Продолжение следует…',done))+'</div>')
}
function resume(){
 reset();persist()
 const s=state,i=idx(),l=levels[i],a=l.lines,n=s.step,c=s.closed,p=s.picks
 const next=()=>enter(i+1),again=()=>enter(i)
 const step=(v=n+1)=>{s.step=v;resume()}
 const inc=()=>{s.closed++;resume()}
 const finish=()=>win()
 if(i===19)return journal()
 const header='<header>'+back+button('Ⅱ Пауза',pause,'link')+'<div class="energy">'+icon('heart')+energy()+'%<meter max="100" value="'+energy()+'" aria-label="Энергия"></meter></div></header>'
 const skip=()=>{if(!s.skipped.includes(l.id))s.skipped.push(l.id);win('Задание пропущено')}
 function page(body:string,controls=i<16&&s.phase==='play'){
 screen('stage center chapter ch'+i,header+'<small>Глава '+(i+1)+' / 20</small><h2>'+l.title+'</h2>'+body+(controls?'<footer>'+button('Сначала',again,'link')+button('Пропустить задание →',skip,'link')+'</footer>':''))
 }
 const canvas='<canvas class="land" width="240" height="112"></canvas>'
 function animate(fn:(t:number)=>void){
 let last=performance.now()
 timer=window.setInterval(()=>{
 const now=performance.now(),dt=Math.min(100,now-last);last=now
 if(paused)return
 const prev=s.time;s.time+=dt
 if(Math.floor(prev/1000)!==Math.floor(s.time/1000))persist()
 fn(s.time)
 },40)
 }
 function draw(mode:string,x=0,y=0,t=0,last=0){paint(main.querySelector('canvas')!,mode,x,y,t,last)}
 if(s.phase==='won'){
 const pic=(i===4?canvas:"")+(l.photos.length?photo(l.photos[n]):l.image?picture(l.image,l.title):canvas)
 const more=l.photos.length>1?row(button('←',()=>step((n+l.photos.length-1)%l.photos.length))+(n+1)+' / '+l.photos.length+button('→',()=>step((n+1)%l.photos.length))):''
 page('<div class="prize"><div>'+pic+more+(i===2?para(caption(minsk)):'')+'</div><div>'+icon('cup')+'<h3>'+l.achievement+'</h3>'+para(s.result||l.success)+(s.result&&s.result!=='Задание пропущено'?para(l.success):'')+(l.photos.length?para('Воспоминание добавлено в коллекцию'):'')+(l.question?'<details><summary>Вопрос на двоих</summary>'+para(l.question)+'</details>':'')+row(button('Повторить',again)+gold('Следующая глава →',next))+'</div></div>',false)
 if(main.querySelector('canvas'))draw(i===4?'snowend':i===2?'donut':i===3?'park':i===1?'night':'hill',210)
 return
 }
 if(i===1){
 page(para(a[0])+'<p class="task">Закрой уведомления <strong aria-live="polite"></strong></p><div class="board"><canvas></canvas></div>')
 skyline(main.querySelector('canvas')!);work();return
 }
 const choices=(labels:string[],fn:(j:number)=>void)=>row(labels.map((label,j)=>button(label,()=>fn(j),p.includes(j)?'selected':'')).join(''))
 const speech=(who:string[])=>who.map((v,j)=>para(v+': '+a[j])).join('')
 const lead=['Вероника','Женя']
 const meter=(v:number,max:number)=>'<progress value="'+v+'" max="'+max+'"></progress>'
 if(i===2||i===3){
 const donut=i===2,end=donut?l.target!:l.stops!.length
 const stops=l.locations!
 const label=donut?'Минск · Сытость '+c*20+'% · '+c+' / 6':'Выборг · '+c+' / 3 · '+l.stops![Math.min(c,2)]
 page((donut?speech(['Женя','Вероника','Женя']):'')+canvas+para(label)+(donut?meter(c*20,120):'')+para(donut?l.messages![c-1]||'Собери шесть пончиков':a[c-1]||'Пройди три точки парка')+row(c===end?gold('Завершить',finish):gold(donut?'Взять пончик':'К точке '+(c+1),move)))
 draw(donut?'donut':'park',stops[c],stops[c+1]||0)
 if(c<end){
 canvasTap(x=>{if(Math.abs(x-stops[c+1])<24)move()})
 }
 function move(){
 if(timer)return
 const moveButton=main.querySelector<HTMLButtonElement>('.row button')!;moveButton.disabled=true
 let elapsed=0
 animate(()=>{elapsed+=40;const f=Math.min(1,elapsed/(donut?Math.abs(stops[c+1]-stops[c])*game.settings.donutMs/(1-c*.18):game.settings.parkMs))
 draw(donut?'donut':'park',Math.round(stops[c]+f*(stops[c+1]-stops[c])),stops[c+1],elapsed)
 if(f===1)inc()})
 }
 return
 }
 if(i===5){
 page(canvas+para('Кисловодск · условный маршрут · '+(n+1)*5+' км')+para(a[n+2])+row((n<4?gold(a[0],()=>step()):'')+button(a[1],()=>win('Пройдено в игре: '+(n+1)*5+' км'))))
 draw('hill',25+45*n);return
 }
 if(i===6&&n<2){
 page(canvas+para(a[n])+row(button(n?'Всё-таки короткий':'Короткий путь',()=>step(n?2:1))+gold('Через две вершины',()=>{s.long=true;step(2)})))
 draw('hill',30);return
 }
 if(i===7){
 const day='Архыз · День '+(n+1)+' из 5'
 const info=para(day)+(n===0?para(l.context!):'')+para(a[n])
 if(n===0||n===2){
 const pack=n===0,items=pack?l.gear!:l.parts!,goal=pack?5:4
 const done=p.length===goal
 page(info+(done&&!pack?photo(l.tentPhoto!):canvas)+para((pack?'Собери рюкзак':'Собери палатку')+' · '+p.length+' / '+goal)+
 (done?row(gold('Следующий день',()=>{s.picks=[];s.result='';step()})):choices(items,j=>{
 if(p.includes(j))s.result=pack?l.hints![0]:'Уже установлено'
 else if(pack&&l.extra!.includes(j))s.result=l.hints![1]
 else if(!pack&&j!==l.assembly![p.length])s.result=l.hints![2]+items[l.assembly![p.length]]
 else{s.result='';p.push(j);if(!pack&&p.length===4)unlock([l.tentPhoto!])}
 resume()})+para(s.result)))
 if(pack||!done)draw(pack?'pack':'tent',p.length)
 return
 }
 if(n===4){page(info+photo(l.gallery![c])+row(gold(c<3?'Дальше':'Завершить поход',c<3?inc:finish)));return}
 if(n===3&&s.score===game.settings.routeStars){page(info+photo(l.lakePhoto!)+row(gold('День 5',()=>{unlock(l.gallery!);s.score=0;s.closed=0;step()})));return}
 }

 if(i===6||i===7){
 const goal=game.settings.routeStars
 const parts=i===6&&s.long?2:1
 const route=i===7?'Архыз · День '+(n+1)+' · '+a[n]:'Участок '+(n-1)+' / '+parts
 const safe=i===7&&n===3
 const lane=(s.score*s.score+Math.floor(s.score/2)+n+c)%3,rock=(lane+1)%3
 function choose(j:number){
 if(j===rock){s.result='Камни! Выбери другую тропу.';resume();return}
 s.result='';s.closed++
 if(j===lane)s.score++
 if(s.score===goal){
 if(safe){unlock([l.lakePhoto!]);resume();return}
 if(i===6&&n-1===parts)return win()
 s.score=0;s.closed=0;step();return
 }
 resume()
 }
 page(para(route)+canvas+para('Выбирай тропу со звездой, обходи камни · '+s.score+' / '+goal)+choices(['Слева','Прямо','Справа'],choose)+para(s.result))
 canvasTap(x=>choose(Math.floor(x/80)))
 draw(safe?'lake':'route',lane,rock);keys=k=>{const j=['ArrowLeft','ArrowUp','ArrowRight'].indexOf(k);if(j>=0)choose(j)}
 return
 }
 if(i===4||i===11){
 const hockey=i===11,goal=l.target!
 let pos=120,last=-1000,aim=120
 function shoot(x:number){
 if(s.time-last<game.settings.cooldown)return
 last=s.time;aim=x
 const hit=hockey?Math.abs(x-pos)>game.settings.keeperRadius&&x>29&&x<211:Math.abs(x-pos)<game.settings.hitRadius
 if(hit)s.closed++
 if(s.closed>=goal)return win()
 main.querySelector('output')!.textContent=(hit?'Попадание! ':'Ещё раз! ')+s.closed+' / '+goal
 persist()
 }
 page((hockey?'':para(l.context!))+para(a[0])+canvas+para(hockey?'Выбери свободный угол ворот и бросай.':'Нажми на движущуюся мишень, чтобы бросить снежок.')+'<output>'+c+' / '+goal+'</output>'+choices(hockey?['Левый угол','По центру','Правый угол']:['Бросок в центр'],j=>shoot(hockey?55+65*j:120)))
 canvasTap(shoot)
 main.querySelector('canvas')!.style.cursor='crosshair'
 keys=k=>{if(k==='ArrowLeft'||k==='ArrowRight')shoot(k==='ArrowLeft'?55:185)}
 draw(hockey?'ice':'snow',pos)
 animate(t=>{pos=120+Math.round(75*Math.sin(t*(hockey?game.settings.goalSpeed:game.settings.snowSpeed)));draw(hockey?'ice':'snow',pos,t-last<300?aim:0,t,last)})
 return
 }
 if([8,9,12].includes(i)){
 const car=i===12,bike=i===8,duration=l.seconds!*1000
 const move=(d:number)=>{s.closed=Math.min(2,Math.max(0,s.closed+d));persist()}
 page((car?para(a[0]):speech([bike?'Вероника':'Рассказчик','Система']))+canvas+
 para(car?'Объезжай конусы до финиша. Разгон автоматический.':bike?'Собирай воду и перекусы, объезжай камни.':'Собирай энергию, обходи камни.')+'<output></output>'+row(button(car?'← Влево':'↑ Выше',()=>move(-1))+button(car?'Вправо →':'↓ Ниже',()=>move(1))))
 canvasTap((x,y)=>move(car?(x<120?-1:1):Math.floor((y-42)/23)-s.closed))
 keys=k=>{if(k.startsWith('Arrow'))move(['ArrowLeft','ArrowUp'].includes(k)?-1:1)}
 const output=main.querySelector('output')!
 const cycle=s.time/game.settings.spawnMs
 draw(car?'car':bike?'bike':'run',s.closed,(Math.floor(cycle)+Math.floor(cycle/3))%3,s.time)
 let last=Math.floor(cycle)-(cycle%1>=.77?0:1)
 animate(t=>{
 const period=game.settings.spawnMs,j=Math.floor(t/period),f=t/period-j,lane=(j+Math.floor(j/3))%3,bad=car||j%3===2
 if(f>=.77&&last!==j){last=j;if(lane===s.closed){s.score=Math.max(0,s.score+(bad?-1:1));s.result=bad?'Столкновение':' +1'}else s.result=car?'Чисто!':'';if(car&&lane!==s.closed)s.score++;persist()}
 output.textContent=Math.max(0,Math.ceil((duration-t)/1000))+' с · Очки '+s.score+' '+s.result
 draw(car?'car':bike?'bike':'run',s.closed,lane,t)
 if(t>=duration)win('Очки: '+s.score)
 })
 return
 }
 if(i===10){
 const has=(...ids:number[])=>ids.every(j=>p.includes(j))
 page(speech(lead)+canvas+para('Выбери 4 ингредиента · '+p.length+' / 4')+choices(l.food!,j=>{
 if(has(j))p.splice(p.indexOf(j),1);else if(p.length<4)p.push(j);resume()
 })+(p.length===4?row(gold(a[2],()=>win(a[has(5)?4:has(3,6)?5:has(0,1,3,4)?3:6]))):''))
 draw('cook',p.length);return
 }
 if(i===13){
 page(para(a[0])+'<div class="room">'+canvas+choices(l.objects!,j=>{if(j===4)return win();s.result=l.finds![j];if(!p.includes(j))p.push(j);resume()})+'</div>'+para(s.result))
 draw('room',p.length);return
 }
 if(i===14){
 page(para(a[0])+canvas+para(l.rewardText+' · '+s.score+'%')+meter(s.score,100)+para(l.questions![n])+choices(a.slice(1+n*2,3+n*2),j=>{s.score+=l.calm![n][j];s.result=a[1+n*2+j];if(n===2)win(s.result+' · '+l.rewardText+' '+s.score+'%');else step()})+para(s.result))
 draw('traffic',n);return
 }
 if(i===15){
 const topics=l.topics!
 function random(){s.closed=c?1+(c+Math.floor(Math.random()*(topics.length-1)))%topics.length:1+Math.floor(Math.random()*topics.length);resume()}
 page(para(a[0])+canvas+para(c?topics[c-1]:'30 секунд вслух · без записи')+row(!c?gold('Получить тему',random):!n?button('Другая тема',random)+gold('Начать выступление',()=>step()):'<output></output>'+gold('Завершить',finish)))
 draw('theater')
 if(n)animate(t=>{main.querySelector('output')!.textContent=Math.ceil(l.seconds!-t/1000)+' с';if(t>=l.seconds!*1000)finish()})
 return
 }
 if(i===16){
 const order=l.order!
 const advance=()=>{if(n===order.length-1){if(!s.completed.includes(l.id))s.completed.push(l.id);enter(17)}else {s.time=0;step()}}
 const previous=()=>{s.time=0;step(Math.max(0,n-1))}
 const end=order.length-1
 if(n<end){const preload=new Image();preload.src=images['../assets/'+game.memories[order[n+1]]]}
 page('<div class="film">'+photo(order[n])+'</div>'+para(caption(order[n])||a[Math.floor(n/7)])+row((n?button('← Назад',previous):'')+(n+1)+' / 35'+gold(n===end?'К сундуку':'Далее →',advance))+(n<end?row(button(s.long?'Автопоказ':'Остановить показ',()=>{s.long=!s.long;resume()}),)+row(button('К завершению истории',()=>step(end),'link')):''))
 keys=k=>{if(k==='ArrowLeft')previous();if(k==='ArrowRight')advance()}
 if(!s.long&&n<end){animate(t=>{if(t>=l.seconds!*1000)advance()})}
 return
 }
 if(i===17){
 if(n===2){page('<article class="letter">'+para(a[4])+row(gold('Дальше',next))+'</article>');return}
 page('<strong>'+icon('cup')+' '+levels[16].achievement+'</strong>'+canvas+para(a[n*2])+row(gold(a[n*2+1],()=>step())))
 draw('chest',n,0,s.time)
 animate(t=>draw('chest',n,0,t));return
 }
 if(i===18){
 if(n===2||n===3&&!futureOpen){
 screen('stage center',para('Наше прошлое ты уже видел.<br>А хочешь заглянуть немного вперёд?')+
   row(gold('Посмотреть наше будущее',()=>requestFuture(()=>step(3))))+row(button('Пропустить → 52 повода жить',next,'link')))
 return
 }
 if(n===3)return future(next)
 page(picture(l.images![n],l.title)+para(a[0].split('\n\n').slice(n?3:0,n?undefined:3).join('\n\n'))+row(gold(n?a[1]:'Войти в домик',()=>step())))
 }
}
export function leave(){reset();menu()}
export function restore(v:typeof state){state=withMinsk(v);persist();menu()}
export function snapshot(){return progress}
export function clearView(){reset()}
init().finally(menu)
