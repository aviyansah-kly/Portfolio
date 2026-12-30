import {muscles,groupInfo,groupId,type Group} from './muscles'
import {equipment,moves,exercise,type Exercise} from './exercises'
import {viewer} from './viewer'
import {session,sessionView,save,add,hasMove,heading,clock,tick,setDone} from './session'
import {icon,gearIcon} from './icons'

const $=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!
const state:{id:Group,gear:number}={id:1,gear:0}
const sheet=$<HTMLDialogElement>('#sheet')
const announce=(text:string)=>$('#announce').textContent=text
const small=()=>matchMedia('(max-width: 800px)').matches
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let inSession=false
let returnTo:HTMLElement|null=null
let restInterval:number|undefined

for(const el of document.querySelectorAll<HTMLElement>('[data-icon]'))el.innerHTML=icon(el.dataset.icon!)
function muscleName(id:Group){
 const m=groupInfo(id)
 return `<span aria-hidden="true" class="anatomy" style="background-position:${(m.id-1)/6*100}% 50%"></span>${m.name}`
}
function selectors(){
 return muscles.map(m=>`<button data-group="${m.id}" aria-pressed="${state.id===m.id}">${muscleName(m.id)}<span class="dot"></span></button>`).join('')
}
$('#names').innerHTML=selectors()
$('#filters').innerHTML=equipment.map((label,i)=>`<button data-filter="${i}">${label}</button>`).join('')
function renderList(){
 const filtered=moves.filter(m=>m.group===state.id&&(state.gear===0||m.gear===state.gear))
 for(const b of document.querySelectorAll<HTMLButtonElement>('[data-filter]'))
   b.setAttribute('aria-pressed',String(Number(b.dataset.filter)===state.gear))
 $('#quantity').textContent=String(filtered.length)
 $('#list').innerHTML=filtered.map(m=>`<button class="move" data-detail="${m.id}" aria-haspopup="dialog">
   <span class="thumb"><img width="160" height="120" alt="" src="/moves/${m.id}-${m.cover}.webp"></span>
   <span class="move-text"><strong>${m.name}</strong><span class="gear">${gearIcon(m.gear)}${equipment[m.gear]}</span>
   ${hasMove(m.id)?'<span class="included">'+icon('check')+' Di sesi</span>':''}</span>
   <span class="next">${icon('next')}</span></button>`).join('')||
   `<div class="empty"><h3>Belum ada gerakan untuk filter ini</h3><p>Coba lihat semua gerakan untuk otot ${groupInfo(state.id).name.toLowerCase()}.</p><button class="secondary" id="clear">${icon('reset')} Reset filter</button></div>`
 announce(groupInfo(state.id).name+', '+filtered.length+' gerakan, '+equipment[state.gear].toLowerCase())
}
function renderGroup(){
 const m=groupInfo(state.id)
 document.querySelectorAll<HTMLButtonElement>('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(m.id===+b.dataset.group!)))
 $('#muscle').textContent=m.name
 $('#summary').textContent=m.summary
 $('#pick').innerHTML=muscleName(m.id)+icon('down')
 $('#pick').setAttribute('aria-label','Pilih otot, saat ini '+m.name)
 renderList()
}
function choose(id:Group,turn=true){
 state.id=id;renderGroup()
 if(turn)map.turn(groupInfo(id).side)
 else map.draw()
}
function show(content:string,kind:string){
 if(!sheet.open)returnTo=document.activeElement as HTMLElement
 sheet.className=kind
 sheet.innerHTML=content
 if(!sheet.open)sheet.showModal()
 sheet.querySelector<HTMLElement>('[autofocus]')?.focus({preventScroll:true})
 sheet.scrollTop=0
 if(restInterval)window.clearInterval(restInterval)
 if(kind==='workout'){
   tick()
   restInterval=window.setInterval(()=>{if(session.until)tick()},300)
 }
}
function showSession(){
 inSession=true
 show(sessionView(),'workout')
}
function detail(m:Exercise){
 const present=hasMove(m.id)
 show(heading(m.name,inSession)+`<div class="sheet-body">
  <div class="part">${groupInfo(m.group).name}<i></i>${gearIcon(m.gear)}${equipment[m.gear]}</div>
  <div class="poses">${['Awal','Akhir'].map((label,i)=>`<figure><img width="320" height="240" src="/moves/${m.id}-${i}.webp" alt="${i?m.end:m.start}"><figcaption>${label}</figcaption></figure>`).join('')}</div>
  <h3>Cara melakukan</h3>
  <ol>${m.steps.map(s=>'<li>'+s+'</li>').join('')}</ol>
  <aside>${icon('info')}<div><h4>Kesalahan umum</h4><p>${m.mistake}</p></div></aside>
  <a class="source" href="https://www.acefitness.org/resources/everyone/exercise-library/${m.ace}/" target="_blank" rel="noopener noreferrer">Rujukan teknik · ACE Exercise Library ${icon('out')}</a>
  </div><div class="sheet-foot"><button class="primary" data-add="${m.id}">${icon(present?'check':'plus')}${present?'Lihat Sesi Saya':'Tambah ke sesi'}</button></div>`,'detail')
}
sheet.addEventListener('close',()=>{
 if(restInterval)window.clearInterval(restInterval)
 inSession=false
 sheet.innerHTML=''
 if(returnTo?.isConnected)returnTo.focus({preventScroll:true})
 else $('#openSession').focus({preventScroll:true})
})
sheet.addEventListener('click',e=>{
 if(e.target!==sheet)return
 const b=sheet.getBoundingClientRect()
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)sheet.close()
})
sheet.addEventListener('change',e=>{
 const input=e.target as HTMLInputElement
 if(input.dataset.set)setDone(input.dataset.set,+input.value,input.checked)
})
document.addEventListener('click',e=>{
 const btn=(e.target as HTMLElement).closest('button')
 if(!btn)return
 const data=btn.dataset
 if('close' in data)sheet.close()
 else if('back' in data||btn.id==='openSession')showSession()
 else if(data.group){
   const id=Number(data.group)
   if(sheet.open)sheet.close()
   if(groupId(id))choose(id)
 }else if(data.filter||btn.id==='clear'){
   state.gear=Number(data.filter||0);renderList()
   if(btn.id==='clear')$('#filters button').focus()
 }else if(btn.id==='pick'){
   show(heading('Pilih otot')+'<div class="picker-list sheet-body">'+selectors()+'</div>','picker')
 }else if(data.detail)detail(exercise(data.detail))
 else if(data.add){
   const fresh=!hasMove(data.add)
   add(data.add)
   if(fresh){
     renderList()
     returnTo=$('#list [data-detail="'+data.add+'"]')
   }
   showSession()
 }else if(data.clock||data.duration)clock((data.clock||data.duration)!)
 else if(data.delete){
   const i=session.entries.findIndex(e=>e.id===data.delete)
   if(i!==-1){
     session.entries.splice(i,1);save();renderList();showSession()
     const links=sheet.querySelectorAll<HTMLElement>('[data-delete]')
     links[Math.min(i,links.length-1)]?.focus()
   }
 }
})
$('#jump').onclick=()=>{
 const results=$('#results')
 results.focus({preventScroll:true})
 results.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'})
}
window.addEventListener('resize',()=>{if(!small()&&sheet.open&&sheet.classList.contains('picker'))sheet.close()})
const map=viewer(state,choose)
save();renderGroup()
