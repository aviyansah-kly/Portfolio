import {exercise,moves} from './exercises'
import {icon} from './icons'

export interface Entry {id:string,sets:boolean[]}
interface Session {entries:Entry[],duration:number,remaining:number,until:number}
const storageKey='ruang-latih.sesi.1'
function fresh():Session {return {entries:[],duration:60,remaining:60000,until:0}}
function read(){
 try{
   const raw=JSON.parse(localStorage.getItem(storageKey)||'null')
   if(!raw||!Array.isArray(raw.entries))return fresh()
   const entries:Entry[]=raw.entries.filter((e:Entry)=>moves.some(m=>m.id===e?.id)&&Array.isArray(e.sets)&&e.sets.length===3&&e.sets.every(s=>typeof s==='boolean'))
   if(![30,60,90].includes(raw.duration)||!Number.isFinite(raw.remaining)||!Number.isFinite(raw.until))return {...fresh(),entries}
   return {entries,duration:Number(raw.duration),remaining:Number(raw.remaining),until:Number(raw.until)}
 }catch{return fresh()}
}
export const session:Session=read()
export const hasMove=(id:string)=>session.entries.some(e=>e.id===id)
let persistent=true
export function save(){
 try{localStorage.setItem(storageKey,JSON.stringify(session))}
 catch{persistent=false}
 document.getElementById('badge')!.textContent=String(session.entries.length)
 document.getElementById('badge')!.toggleAttribute('data-zero',session.entries.length===0)
}
export function add(id:string){
 if(!hasMove(id)&&exercise(id))session.entries.push({id,sets:[false,false,false]})
 save()
}
const left=()=>session.until?Math.max(0,session.until-Date.now()):session.remaining
const total=()=>session.entries.reduce((a,e)=>a+e.sets.filter(Boolean).length,0)
const progress=()=>total()+' dari '+session.entries.length*3+' set selesai'
export const heading=(title:string,back=false)=>`<div class="sheet-head">${back?'<button class="icon-btn" aria-label="Kembali ke sesi" data-back>'+icon('back')+'</button>':''}<h2 id="sheet-title">${title}</h2><button class="icon-btn" aria-label="Tutup" data-close autofocus>${icon('close')}</button></div>`
export function sessionView(){
 const items=session.entries.map(({id,sets})=>{
   const move=exercise(id)
   return `<article class="saved"><div class="saved-head">
    <button class="saved-link" data-detail="${id}"><img src="/moves/${id}-${move.cover}.webp" alt="">${move.name} ${icon('next')}</button>
    <button data-delete="${id}" class="icon-btn" aria-label="Hapus ${move.name} dari sesi">${icon('trash')}</button></div>
    <div class="sets" role="group" aria-label="${move.name}">${sets.map((done,i)=>`<label><input type="checkbox" data-set="${id}" value="${i}" ${done?'checked':''}/><span>${icon('check')} Set ${i+1}</span></label>`).join('')}</div>
   </article>`
 }).join('')
 return heading('Sesi Saya')+`<div class="sheet-body">
 ${!items?`<div class="empty-session">${icon('clip')}<h3>Belum ada gerakan</h3><p>Pilih otot, buka panduan gerakan, lalu tekan “Tambah ke sesi”.</p><button class="primary" data-close>Pilih gerakan ${icon('more')}</button></div>`:
 `<div class="session-meta"><h3 id="progress">${progress()}</h3><p>${persistent?'Tersimpan di browser ini.':'Penyimpanan browser tidak tersedia. Sesi hanya bertahan di tab ini.'}</p></div>`}
 ${items||session.until||session.remaining!==session.duration*1000?`<section class="timer">
   <h3>${icon('watch')} Istirahat</h3>
   <div class="clock-row"><time role="timer" id="time"></time><button class="icon-btn" data-clock="reset" aria-label="Reset timer">${icon('reset')}</button><button class="timer-cta" data-clock="toggle"></button></div>
   <div class="durations" role="group" aria-label="Durasi istirahat">${[30,60,90].map(d=>`<button data-duration="${d}" aria-pressed="${d===session.duration}">${d} detik</button>`).join('')}</div>
 </section>`:''}
 ${items}</div>`+(items?`<div class="sheet-foot"><button class="secondary" data-close>${icon('plus')} Tambah gerakan lain</button></div>`:'')
}
export function clock(action:string){
 if(action==='toggle'){
   if(session.until&&left()>0){session.remaining=left();session.until=0}
   else session.until=Date.now()+(left()||session.duration*1000)
 }else{
   if(['30','60','90'].includes(action))session.duration=Number(action)
   session.until=0;session.remaining=session.duration*1000
 }
 save();tick()
}
export function tick(){
 if(session.until&&left()===0){
   session.until=0;session.remaining=0;save()
   document.querySelector('#announce')!.textContent='Waktu istirahat selesai.'
 }
 const el=document.querySelector('#time')
 if(!el)return
 const n=Math.ceil(left()/1000)
 el.textContent=[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':')
 const button=document.querySelector<HTMLButtonElement>('[data-clock=toggle]')!
 const label=session.until?'Jeda':n===0?'Ulangi':n<session.duration?'Lanjut':'Mulai'
 if(button.textContent!==label)button.innerHTML=icon(session.until?'pause':'play')+label
 document.querySelectorAll<HTMLButtonElement>('[data-duration]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.duration)===session.duration)))
}
export function setDone(id:string,i:number,checked:boolean){
 const entry=session.entries.find(e=>e.id===id)!
 entry.sets[i]=checked;save()
 document.getElementById('progress')!.textContent=progress()
}
