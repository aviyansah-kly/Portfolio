// All three plates and both links exist in the document before this runs.
const media = matchMedia('(min-width: 821px) and (min-height: 580px) and (prefers-reduced-motion: no-preference)');
const story = document.querySelector('#story');
const stage = story.querySelector('.stage');
const chapters = [...stage.querySelectorAll('.chapter')];
const steps = [...stage.querySelectorAll('[data-step]')];
const explore = stage.querySelector('.explore');
const scale = stage.querySelector('.scale span');
const movie = stage.querySelector('video');
const clamp = n => Math.max(0, Math.min(1, n));
const limit = () => story.offsetHeight - stage.offsetHeight;
const frameAt = t => {
  const local = clamp((t % 1 - .12) / .76);
  const eased = local * local * (3 - 2 * local);
  if (t >= 2) return 84;
  return Math.round(t < 1 ? 32 * eased : 32 + 52 * eased);
};
let selected = -1, pending = 0, target = 0, ready = false, url, fetcher;
function mark(i) {
  if (i === selected) return;
  selected = i;
  chapters.forEach((chapter,j) => {
    chapter.classList.toggle('active', i === j);
    chapter.inert = i !== j;
  });
  for (const link of steps) {
    if (link === explore) continue;
    const inHeader = !!link.closest('.mast');
    const current = Number(link.dataset.step) === (inHeader ? Math.min(i,1) : i);
    if (current) link.setAttribute('aria-current',inHeader ? 'location' : 'step');
    else link.removeAttribute('aria-current');
  }
  const next = (i+1)%3;
  explore.dataset.step = next;
  explore.href = '#'+chapters[next].id;
  explore.lastElementChild.textContent = next ? 'Scroll to explore' : 'Back to city';
  explore.querySelector('svg').classList.toggle('up', !next);
}
function seek() {
  if (!ready || movie.seeking) return;
  const time = (target + .25) / 24;
  if (Math.abs(movie.currentTime-time) > .015) movie.currentTime = time;
}
function paint() {
  pending = 0;
  if (!media.matches) return;
  const progress = 2 * clamp((scrollY-story.offsetTop)/limit());
  mark(Math.round(progress));
  target = frameAt(progress);
  const moving = ![0,32,84].includes(target);
  stage.classList.toggle('scrubbing',ready && moving);
  seek();
  const f = target<32 ? target/32 : (target-32)/52;
  const span = target<32 ? 1120*(1240/1120)**f : 1240*(241/1240)**f;
  const yaw = (target<32 ? 33-3*f : 30+8*f) * Math.PI / 180;
  const pitch = (target<32 ? 36+19*f : 55-30*f) * Math.PI / 180;
  const bearing = Math.atan2(Math.sin(yaw), Math.cos(yaw)*Math.sin(pitch)) * 180 / Math.PI;
  const distance = span<450 ? 25 : span<855 ? 50 : 100;
  scale.textContent = distance+' m';
  stage.style.setProperty('--fraction',distance/span);
  stage.style.setProperty('--angle',bearing+'deg');
}
function schedule() {
  if (!pending && media.matches) pending = requestAnimationFrame(paint);
}
function stopMovie(){
  ready = false;
  stage.classList.remove('scrubbing');
  fetcher?.abort();
  if (url) {
    movie.removeAttribute('src');
    movie.load();
    URL.revokeObjectURL(url);
    url = null;
  }
}
async function prepareMovie(){
  const net = navigator.connection;
  if (!media.matches || url || net?.saveData || /2g/.test(net?.effectiveType) ||
      navigator.deviceMemory < 4 || !movie.canPlayType('video/webm; codecs="vp9"')) return;
  fetcher?.abort();
  const ctrl = fetcher = new AbortController();
  try {
    const res = await fetch('/maps/approach.webm',{signal:ctrl.signal,priority:'low'});
    if (!res.ok) return;
    const bytes = await res.blob();
    if (!media.matches || ctrl.signal.aborted) return;
    url = URL.createObjectURL(bytes);
    movie.src = url;
    movie.load();
  } catch { /* The current plate stays visible on a slow or failed fetch. */ }
}
movie.addEventListener('loadeddata',()=>{ if (url && media.matches) {ready=true;schedule();} });
movie.addEventListener('seeked',seek);
movie.addEventListener('error',stopMovie);
function go(i,behavior) {
  scrollTo({top:story.offsetTop + limit()*i/2,behavior});
}
steps.forEach(link=>link.addEventListener('click',e=>{
  if (!media.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const i = Number(link.dataset.step);
  go(i,'smooth');
  if (link.closest('.mast')) {
    // Keep subsequent keyboard navigation in the chosen chapter.
    const heading = chapters[i].querySelector('h1,h2');
    heading.tabIndex = -1;
    const focus = () => { if (selected === i) heading.focus({preventScroll:true}); };
    if (selected === i) focus();
    else window.addEventListener('scrollend',focus,{once:true});
  }
}));
function configure(){
  const was = selected;
  document.documentElement.classList.toggle('enhanced',media.matches);
  if (media.matches) {
    const id = chapters.findIndex(c=>location.hash==='#'+c.id);
    if (id>=0) go(id,'instant');
    paint();
    if (document.readyState==='complete') prepareMovie();
  } else {
    stopMovie();
    chapters.forEach(c=>{c.inert=false;c.classList.remove('active');});
    selected=-1;
    if (was>0) chapters[was].scrollIntoView();
  }
}
media.addEventListener('change',configure);
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
addEventListener('pageshow',schedule);
addEventListener('load',()=>{ if ('requestIdleCallback' in window) requestIdleCallback(prepareMovie,{timeout:1000});else prepareMovie(); },{once:true});
configure();
