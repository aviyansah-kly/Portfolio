'use strict';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const bar = document.querySelector('.top');
const menu = document.querySelector('#navigation');
const toggle = document.querySelector('.hamburger');
const themeColor = document.querySelector('meta[name="theme-color"]');
const home = document.querySelector('.home');

// Preserve the chosen screen across a real document navigation. Each side
// names one visible frame only, even when the carousel is showing a mirror.
let selection;
document.addEventListener('click',event=>{
  selection=event.target.closest('a.project,a.featured-concept');
  if (selection) history.replaceState({...history.state,project:selection.pathname},'');
},true);
function sharedFrame(transition,otherURL,entering) {
  if (!transition) return;
  if (reduced.matches || !otherURL) {transition.skipTransition();return}
  const other=new URL(otherURL);
  let frame;
  if (home && other.pathname.startsWith('/work/')) {
    const links=[...document.querySelectorAll('a.project,a.featured-concept')];
    const visible=link=>{
      if (!link || link.pathname!==other.pathname) return false;
      const b=link.getBoundingClientRect();
      return b.right>0 && b.left<innerWidth && b.top<innerHeight && b.bottom>0;
    };
    const link=visible(selection)?selection:links.find(visible);
    frame=link?.querySelector('.cover');
  } else if (other.pathname==='/' && document.body.classList.contains('work-detail')) {
    frame=document.querySelector('.feature-reel .slide:not([aria-hidden]) .cover');
    if (frame && !entering && frame.getBoundingClientRect().bottom<0) frame=null;
  }
  if (!frame) {transition.skipTransition();return}
  frame.style.viewTransitionName='work-frame';
  // Let a shared screen replace the entrance once. Clearing this after the
  // transition would restart the delayed gallery reveal, flashing white.
  if (entering && !home) root.classList.add('arrived');
  const clean=()=>{
    frame.style.removeProperty('view-transition-name');
    selection=null;
  };
  transition.finished.then(clean,clean);
}
addEventListener('pageswap',e=>sharedFrame(e.viewTransition,e.activation?.entry?.url,false));
addEventListener('pagereveal',e=>sharedFrame(e.viewTransition,window.navigation?.activation?.from?.url,true));

let lastY = Math.max(0, scrollY);
let direction = 0;
let startY = lastY;
let ticking = false;

function paint() {
  ticking = false;
  const y = Math.max(0, scrollY);
  const d = Math.sign(y - lastY);
  if (d && d !== direction) {
    direction = d;
    startY = lastY;
  }
  if (home) {
    // Keep the light background until the hero starts leaving the viewport.
    const night = y > Math.min(180, innerHeight * .2);
    if (root.classList.contains('dark') !== night) {
      root.classList.toggle('dark',night);
      themeColor.content = night ? '#0a0a0a' : '#f5f5f2';
    }
  }
  bar.classList.toggle('scrolled',y > 12);
  if (y < 75 || menu.open || direction < 0 && startY-y > 6) bar.classList.remove('away');
  else if (direction > 0 && y-startY > 16) bar.classList.add('away');
  lastY = y;
}
paint();
requestAnimationFrame(()=>root.classList.add('active'));
addEventListener('scroll',()=>{
  if (!ticking) requestAnimationFrame(paint);
  ticking = true;
},{passive:true});
addEventListener('pageshow',paint);
addEventListener('resize',paint);

function revealHeading(el) {
  const accessible = el.textContent.trim().replace(/\s+/g,' ');
  if (reduced.matches) {el.classList.add('split');return}
  const label = document.createElement('span');
  label.className = 'sr';
  label.textContent = accessible;
  const face = document.createElement('span');
  face.setAttribute('aria-hidden','true');
  let index=0;
  for (const node of el.childNodes) {
    if (node.nodeName === 'BR') {face.append(document.createElement('br')); continue}
    for (const part of node.textContent.split(/(\s+)/)) {
      if (!part) continue;
      if (!part.trim()) {face.append(' ');continue}
      const word = document.createElement('span');
      word.className = 'word';
      for (const letter of part) {
        const char = document.createElement('span');
        char.className = 'char';
        char.style.setProperty('--i', index++);
        char.textContent = letter;
        word.append(char);
      }
      face.append(word);
    }
  }
  el.replaceChildren(label,face);
  el.classList.add('split');
}
document.querySelectorAll('[data-headline]').forEach(revealHeading);

if (!reduced.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries=>{
    for (const {target,isIntersecting,boundingClientRect:rect} of entries){
      if (isIntersecting || rect.bottom < 0) {
        target.classList.remove('wait');
        target.classList.add('seen');
        observer.unobserve(target);
      }
    }
  },{rootMargin:'0px 0px -8% 0px'});
  for (const el of document.querySelectorAll('[data-rise]')) {
    el.classList.add('wait');
    observer.observe(el);
    el.addEventListener('focusin',()=>el.classList.remove('wait'));
  }
  const revealAll = ()=>document.querySelectorAll('.wait').forEach(el=>el.classList.remove('wait'));
  reduced.addEventListener('change',revealAll,{once:true});
  addEventListener('beforeprint',revealAll);
}

toggle.addEventListener('click',()=>{
  menu.classList.remove('closing');
  menu.showModal();
  toggle.setAttribute('aria-expanded','true');
});
function dismiss(url) {
  if (menu.classList.contains('closing') || !menu.open) return;
  const finish=()=>{
    menu.close();
    menu.classList.remove('closing');
    toggle.setAttribute('aria-expanded','false');
    if (!url) {toggle.focus({preventScroll:true});return}
    if (url.pathname === location.pathname && url.hash) {
      const destination = document.getElementById(url.hash.slice(1));
      if (destination) {
        history.pushState(null,'',url.hash);
        destination.setAttribute('tabindex','-1');
        destination.focus({preventScroll:true});
        destination.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
        return;
      }
    }
    if (url.pathname === location.pathname && !url.hash) {
      history.pushState(null,'',url.pathname);
      scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
    } else location.assign(url.href);
  };
  menu.classList.add('closing');
  const motion = menu.getAnimations().find(a=>a.animationName==='closeMenu');
  if (!motion || reduced.matches) finish();
  else motion.finished.then(finish,finish);
}
menu.addEventListener('cancel',event=>{event.preventDefault();dismiss()});
menu.querySelector('.close').addEventListener('click',()=>dismiss());
menu.querySelectorAll('a[href^="/"]').forEach(link=>link.addEventListener('click',event=>{
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  dismiss(new URL(link.href));
}));

function setupCarousel(region) {
  const track=region.querySelector('.track');
  const stage=region.querySelector('.stage');
  const originals=[...track.children];
  const n=originals.length;
  const dots=[...region.querySelectorAll('.dots i')];
  const status=region.querySelector('[data-status]');
  let index=0, position=n, pointer=null, blockUntil=0, fallback;
  if (region.id==='work' && history.state?.project) {
    const restored=originals.findIndex(item=>item.querySelector('a')?.pathname===history.state.project);
    if (restored>=0) {index=restored;position=n+index}
  }
  // Mirrors let the adjacent card stay visible through both ends. Only the
  // originals participate in keyboard navigation and the accessibility tree.
  function mirror(slide) {
    const clone=slide.cloneNode(true);
    clone.setAttribute('aria-hidden','true');
    for(const pic of clone.querySelectorAll('img')){
      pic.loading='lazy';
      pic.removeAttribute('fetchpriority');
    }
    clone.querySelector('a')?.setAttribute('tabindex','-1');
    return clone;
  }
  track.prepend(...originals.map(mirror));
  track.append(...originals.map(mirror));
  const mod=x=>(x%n+n)%n;
  const gap=parseFloat(getComputedStyle(track).columnGap);
  const step=()=>track.getBoundingClientRect().width+gap;
  function place(px=0,moving=false) {
    track.classList.toggle('ready',moving && !reduced.matches);
    track.style.transform='translate3d(calc('+(-position*100)+'% - '+(position*gap-px)+'px),0,0)';
  }
  function describe(announce=true) {
    originals.forEach((slide,i)=>{
      const link=slide.querySelector('a');
      if (link) link.tabIndex=i===index ? 0 : -1;
      dots[i].classList.toggle('on',i===index);
    });
    if (announce) status.textContent=originals[index].dataset.title+', '+(index+1)+' of '+n;
  }
  function settle() {
    clearTimeout(fallback);
    if(pointer) return;
    if(position!==index+n){
      position=index+n;
      place();
      void track.offsetWidth;
    }
  }
  function go(delta) {
    if(pointer) return;
    clearTimeout(fallback);
    if(position+delta<1 || position+delta>3*n-2) settle();
    const wasOnLink=originals.some(slide=>slide.contains(document.activeElement));
    position+=delta;
    index=mod(position);
    place(0,true);
    describe(delta!==0);
    if(wasOnLink) originals[index].querySelector('a')?.focus({preventScroll:true});
    if(reduced.matches) settle();
    else fallback=setTimeout(settle,900);
  }
  place();describe(false);
  track.addEventListener('transitionend',event=>{
    if(event.target===track && event.propertyName==='transform') settle();
  });
  region.querySelector('.prev').addEventListener('click',()=>go(-1));
  region.querySelector('.next').addEventListener('click',()=>go(1));
  region.addEventListener('keydown',event=>{
    const commands={ArrowRight:1,ArrowLeft:-1,Home:-index,End:n-1-index};
    if (event.altKey || event.metaKey || event.ctrlKey || !(event.key in commands)) return;
    event.preventDefault();
    go(commands[event.key]);
  });

  stage.addEventListener('dragstart',e=>e.preventDefault());
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || pointer || !e.target.closest('.slide')) return;
    blockUntil=0;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,velocity:0,active:false};
  });
  stage.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId) return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!pointer.active) {
      if(Math.max(Math.abs(dx),Math.abs(dy))<7) return;
      if(Math.abs(dx)<=Math.abs(dy)) {pointer=null;return}
      pointer.active=true;
      stage.setPointerCapture(e.pointerId);
      region.classList.add('dragging');
      const tx=new DOMMatrixReadOnly(getComputedStyle(track).transform).m41;
      pointer.offset=tx+position*step();
      pointer.step=step();
    }
    const dt=e.timeStamp-pointer.time;
    if(dt>0) pointer.velocity=(e.clientX-pointer.last)/dt;
    pointer.time=e.timeStamp;pointer.last=e.clientX;
    const max=pointer.step*1.04;
    place(pointer.offset+Math.max(-max,Math.min(max,dx)));
  });
  function release(e) {
    if(!pointer || e.pointerId!==pointer.id) return;
    const drag=pointer;
    pointer=null;
    region.classList.remove('dragging');
    if(!drag.active) return;
    blockUntil=performance.now()+380;
    const dx=e.clientX-drag.x;
    const flick=e.timeStamp-drag.time<95 && Math.abs(drag.velocity)>.48 && Math.abs(dx)>20;
    const moved=Math.abs(dx)>Math.min(100,drag.step*.17) || flick;
    go(e.type==='pointerup' && moved ? -Math.sign(dx) : 0);
  }
  // A tap keeps the original anchor target. Capture starts only once a drag wins.
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  // Touch capture initially belongs to the child under the finger. Its
  // loss bubbles through the stage when we transfer capture for a swipe.
  stage.addEventListener('lostpointercapture',e=>{
    if (e.target===stage) release(e);
  });
  stage.addEventListener('click',e=>{
    if(e.detail && performance.now()<blockUntil) {
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
}
document.querySelectorAll('.carousel').forEach(setupCarousel);

function setupReviews(rail) {
  const view=rail.querySelector('.review-window');
  const track=rail.querySelector('.review-track');
  const cards=[...track.children];
  const count=cards.length;
  const status=rail.querySelector('[data-status]');
  const desktop=matchMedia('(hover:hover) and (pointer:fine)');
  const wrap=i=>((i%count)+count)%count;
  let step, inset, position=0, target=null, drag=null;
  let visible=false, manual=false, frame, lastTime;

  // Reposition each card only beyond the clipped edges. No duplicated reviews
  // or hidden copies in the reading order.
  function draw(at) {
    position=at;
    cards.forEach((card,i)=>{
      const slot=wrap(i-at+2)-2;
      card.style.transform='translate3d('+(inset+(slot-i)*step)+'px,0,0)';
    });
  }
  function size() {
    const style=getComputedStyle(track);
    const gap=parseFloat(style.columnGap);
    const width=view.clientWidth-2*parseFloat(style.paddingLeft);
    step=cards[0].getBoundingClientRect().width+gap;
    const columns=Math.max(1,Math.floor((width+gap)/step));
    inset=(width+gap-columns*step)/2;
    draw(position);
  }
  function glide(now) {
    const dt=Math.min(100,now-lastTime);
    draw(wrap(position+42*dt/1000/step));
    lastTime=now;
    frame=requestAnimationFrame(glide);
  }
  function playback() {
    if (target!==null || drag) return;
    cancelAnimationFrame(frame);
    if (!visible || manual || !desktop.matches || reduced.matches ||
        rail.matches(':hover,:focus-within') || document.hidden) return;
    lastTime=performance.now();
    frame=requestAnimationFrame(glide);
  }
  function go(to) {
    if (drag) return;
    manual=true;
    cancelAnimationFrame(frame);
    const from=position, start=performance.now();
    target=to;
    function advance(now) {
      const t=reduced.matches ? 1 : Math.max(0,Math.min(1,(now-start)/480));
      draw(from+(to-from)*(1-(1-t)**4));
      if (t<1) {frame=requestAnimationFrame(advance);return}
      const i=wrap(to);
      target=null;
      draw(i);
      status.textContent=(i+1)+' of '+count+'. '+cards[i].querySelector('blockquote').textContent+
        ' — '+cards[i].querySelector('strong').textContent;
    }
    advance(start);
  }
  function move(delta) {go(Math.round(target??position)+delta)}
  rail.querySelector('.prev').addEventListener('click',()=>move(-1));
  rail.querySelector('.next').addEventListener('click',()=>move(1));
  rail.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key==='ArrowRight') move(1);
    else if (e.key==='ArrowLeft') move(-1);
    else if (e.key==='Home') go(0);
    else if (e.key==='End') go(count-1);
    else return;
    e.preventDefault();
  });
  view.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0 || drag) return;
    cancelAnimationFrame(frame);
    target=null;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,from:position};
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove',e=>{
    if (drag?.id!==e.pointerId) return;
    const dx=drag.x-e.clientX;
    if (!drag.active && (Math.abs(dx)<6 || Math.abs(dx)<Math.abs(drag.y-e.clientY))) return;
    drag.active=true;
    view.classList.add('dragging');
    draw(drag.from+dx/step);
  });
  function release(e) {
    if (drag?.id!==e.pointerId) return;
    const {active,from}=drag;
    drag=null;
    view.classList.remove('dragging');
    if (e.type==='pointercancel' && !active) {playback();return}
    const distance=position-from;
    go(Math.round(from)+(Math.abs(distance)>.14 ? Math.sign(distance)*Math.max(1,Math.round(Math.abs(distance))) : 0));
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) view.addEventListener(type,release);
  view.classList.add('enhanced');
  size();
  new ResizeObserver(size).observe(view);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;playback()}).observe(view);
  for (const type of ['pointerenter','pointerleave','focusin']) rail.addEventListener(type,playback);
  rail.addEventListener('focusout',()=>queueMicrotask(playback));
  document.addEventListener('visibilitychange',playback);
  desktop.addEventListener('change',playback);
  reduced.addEventListener('change',()=>{if (reduced.matches) draw(wrap(Math.round(position)));playback()});
}
document.querySelectorAll('.reviews').forEach(setupReviews);

const viewer=document.querySelector('#viewer');
if (viewer) {
  const figures=[...viewer.querySelectorAll('figure')];
  const expand=document.querySelector('.expand');
  let current=0;
  function show(n) {
    current=(n+figures.length)%figures.length;
    figures.forEach((f,i)=>{f.hidden=i!==current});
    viewer.querySelector('[aria-live]').textContent=(current+1)+' / '+figures.length;
  }
  expand.addEventListener('click',()=>{show(0);viewer.showModal()});
  viewer.querySelector('.prev').addEventListener('click',()=>show(current-1));
  viewer.querySelector('.next').addEventListener('click',()=>show(current+1));
  viewer.querySelector('.close').addEventListener('click',()=>viewer.close());
  viewer.addEventListener('close',()=>expand.focus({preventScroll:true}));
  viewer.addEventListener('keydown',e=>{
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1))}
  });
}

const caseContact = document.querySelector('#case-contact');
if (caseContact) {
  const form = caseContact.querySelector('form');
  const triggers = [...document.querySelectorAll('[data-case-contact]')];
  const note = form.elements.namedItem('note');
  const status = form.querySelector('[data-case-status]');
  let opener;
  for (const trigger of triggers) trigger.addEventListener('click', () => {
    opener = trigger;
    trigger.setAttribute('aria-expanded','true');
    status.textContent = '';
    caseContact.showModal();
    form.elements.namedItem('name').focus({preventScroll:true});
  });
  function dismissContact() {
    if (!caseContact.open || caseContact.classList.contains('closing')) return;
    caseContact.classList.add('closing');
    const close=()=>{
      caseContact.close();
      caseContact.classList.remove('closing');
    };
    const exit=caseContact.getAnimations().find(a=>a.animationName==='contact-in');
    if (reduced.matches || !exit) close();
    else exit.finished.then(close,close);
  }
  caseContact.querySelector('[data-case-dismiss]').addEventListener('click',dismissContact);
  caseContact.addEventListener('cancel',e=>{e.preventDefault();dismissContact()});
  caseContact.addEventListener('click', e => {
    if (e.target !== caseContact) return;
    const r = caseContact.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismissContact();
  });
  caseContact.addEventListener('close', () => {
    opener?.setAttribute('aria-expanded','false');
    opener?.focus({preventScroll:true});
  });
  note.addEventListener('input', () => {
    form.querySelector('[data-case-count]').textContent=String(note.value.length);
    status.textContent='';
  });
  const nameInput=form.elements.namedItem('name');
  nameInput.addEventListener('input',()=>nameInput.setCustomValidity(''));
  function draft() {
    nameInput.setCustomValidity(nameInput.value.trim() ? '' : 'Please enter your name.');
    if(!form.reportValidity())return null;
    const get = key => String(new FormData(form).get(key) ?? '').trim();
    const project = get('kind');
    const lines = ['Hi Avi,','','I’d like to talk about '+project+'.','','Name: '+get('name')];
    const company=get('company');
    if(company)lines.push('Company: '+company);
    lines.push('Email: '+get('email'));
    const details=get('note');
    if(details)lines.push('','Project details:',details);
    return {subject:'Project inquiry: '+project, body:lines.join('\r\n')};
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const value=draft();
    if(!value)return;
    location.href='mailto:'+form.dataset.email+'?subject='+encodeURIComponent(value.subject)+'&body='+encodeURIComponent(value.body);
    status.textContent='Your draft is ready. Send it from your email app, or use Copy message instead.';
  });
  form.querySelector('[data-case-copy]').addEventListener('click',async()=>{
    const value=draft();
    if(!value)return;
    try {
      await navigator.clipboard.writeText('To: '+form.dataset.email+'\nSubject: '+value.subject+'\n\n'+value.body);
      status.textContent='Message copied. Paste it into an email when you’re ready.';
    } catch {
      status.textContent='Copy is unavailable in this browser. Try Open email draft or the email link below.';
    }
  });
}
