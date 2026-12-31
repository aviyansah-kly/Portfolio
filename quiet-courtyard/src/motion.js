// All content is visible by default. Animate only the elements crossing into view.
// Read the browser query once, then share its change events. Reading the query
// inside an active render loop can consume a change before the other scenes see it.
const preference=matchMedia('(prefers-reduced-motion: reduce)')
export const reduce=Object.assign(new EventTarget(),{matches:preference.matches})
preference.addEventListener('change',event=>{
  reduce.matches=event.matches
  reduce.dispatchEvent(new Event('change'))
})
const pointer=matchMedia('(hover:hover) and (pointer:fine)')
const ease='cubic-bezier(.19,.82,.21,1)'
const running=new Map()

function play(el,frames,duration,delay=0,easing=ease){
  if(!el?.animate||reduce.matches)return
  running.get(el)?.cancel()
  const motion=el.animate(frames,{duration,delay,easing,fill:'backwards'})
  running.set(el,motion)
  const clean=()=>{if(running.get(el)===motion)running.delete(el)}
  motion.onfinish=motion.oncancel=clean
}
export function refresh(el){
  play(el,[{opacity:.35,translate:'0 9px'},{opacity:1,translate:'0 0'}],420)
}
export function changeView(el){
  play(el,[{opacity:.52,scale:'.963'},{opacity:1,scale:'1'}],540)
}

function reveal(el,kind,delay){
  if(el.matches(':focus-within'))return
  switch(kind){
    case 'title':
      play(el,[
        {opacity:.12,clipPath:'inset(0 0 100% 0)',translate:'0 34px'},
        {opacity:1,clipPath:'inset(-14% -6% -18% -6%)',translate:'0 0'}
      ],945,delay)
      break
    case 'spread':
      play(el,[{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(-1% -1% -1% -1%)'}],980,delay)
      play(el.querySelector('img'),[{scale:'1.11'},{scale:'1'}],1200,delay)
      break
    case 'garden':
      play(el,[
        {clipPath:'inset(0 50% 0 50%)'},
        {clipPath:'inset(0 0 0 0)'}
      ],1120,0,'cubic-bezier(.68,.02,.15,1)')
      play(el.querySelector('img'),[{scale:'1.14'},{scale:'1'}],1580,0,'cubic-bezier(.23,.71,.18,1)')
      break
    case 'line':
      play(el,[{clipPath:'inset(-15% 100% -15% 0)'},{clipPath:'inset(-15% -3% -15% -3%)'}],720,delay)
      break
    default:
      play(el,[{opacity:0,translate:'0 25px'},{opacity:1,translate:'0 0'}],690,delay)
  }
}
const groups=[
  ['.lead .kicker, .opening .kicker, .process .kicker, .studio-text .kicker, .ask .kicker','line',0,0],
  ['h1, .opening h2, .process h2, .studio h2, .ask h2','title',60,0],
  ['.lead .intro, .lead .types, .explore','rise',180,70],
  ['.opening>p, .description>*, .studio-text>p:not(.kicker), .ask>div>p:not(.kicker)','rise',130,0],
  ['.compare, .sequence details','rise',50,64],
  ['.spread figure','spread',30,110],
  ['.studio .view','garden',0,0],
  ['.talk, footer.bar>a','rise',190,50],
  ['#brief label, #brief .copy','rise',25,47]
]

export function interactions(){
  const effects=new Map()
  let arriving=null
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target
      if(!entry.isIntersecting)continue
      observer.unobserve(el)
      const [kind,delay]=effects.get(el)
      // The full-page wipe already unveils a link destination. Keep its copy legible
      // throughout that transition, even if painting the previous frame was slow.
      if(arriving?.contains(el)){
        play(el,[{opacity:.78,translate:'0 16px'},{opacity:1,translate:'0 0'}],740,Math.min(delay,110))
      }else reveal(el,kind,delay)
    }
  },{threshold:0})
  // Re-arm well outside the viewport to avoid flashing at the fold on short scrolls.
  const reset=new IntersectionObserver(entries=>{
    for(const e of entries)if(!e.isIntersecting)observer.observe(e.target)
  },{rootMargin:'180px 0px'})
  for(const [selector,kind,delay,step] of groups){
    document.querySelectorAll(selector).forEach((el,i)=>{
      effects.set(el,[kind,delay+i*step])
      observer.observe(el);reset.observe(el)
    })
  }
  reduce.addEventListener('change',()=>{
    if(reduce.matches)for(const motion of running.values())motion.cancel()
  })
  for(const el of document.querySelectorAll('.copy,.inquiry,.types button,.compare button,.explore,.ring')){
    el.addEventListener('pointerenter',event=>{
      if(!pointer.matches||reduce.matches)return
      const box=el.getBoundingClientRect()
      const x=event.clientX-box.left,y=event.clientY-box.top
      el.style.setProperty('--from-x',x+'px')
      el.style.setProperty('--from-y',y+'px')
      el.style.setProperty('--from-edge',x<box.width/2?'left':'right')
    })
  }

  // Short internal jumps turn the page in one gesture. Normal scrolling remains native.
  let transition
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]')
    if(!link||link.matches('.skip,.bypass')||event.defaultPrevented||event.button!==0||
       event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||reduce.matches||!document.startViewTransition)return
    const target=document.querySelector(link.hash)
    if(!target)return
    event.preventDefault()
    transition?.skipTransition()
    document.documentElement.classList.toggle('going-up',target.getBoundingClientRect().top<0)
    transition=document.startViewTransition(()=>{
      arriving=target
      if(location.hash!==link.hash)history.pushState(null,'',link.hash)
      target.scrollIntoView({block:'start',behavior:'instant'})
      const focus=link.hash==='#top'?document.querySelector('.mast .brand'):target
      focus.focus({preventScroll:true})
    })
    const current=transition
    current.finished.finally(()=>requestAnimationFrame(()=>{
      if(current===transition)arriving=null
    }))
  })
}
