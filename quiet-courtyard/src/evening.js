// The photograph stays still. Two independent banks of procedural mist drift overhead.
function clouds(){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=210
  const c=canvas.getContext('2d')
  const seed=document.createElement('canvas')
  for(let n=0;n<6;n++){
    seed.width=9*(1<<n);seed.height=6*(1<<n)
    const g=seed.getContext('2d')
    const data=g.createImageData(seed.width,seed.height)
    for(let i=0;i<data.data.length;i+=4){
      data.data[i]=255;data.data[i+1]=228;data.data[i+2]=200
      data.data[i+3]=Math.random()*255
    }
    g.putImageData(data,0,0)
    c.globalAlpha=.65/(1+n)
    c.drawImage(seed,0,0,768,210)
  }
  const pixels=c.getImageData(0,0,768,210)
  for(let i=3;i<pixels.data.length;i+=4){
    const a=(pixels.data[i]-142)/113
    pixels.data[i]=Math.max(0,a)**2*500*Math.sin(Math.PI*Math.floor(i/(768*4))/210)**2
  }
  c.putImageData(pixels,0,0);c.globalAlpha=1
  return canvas
}
export function evening(reduced){
  const stage=document.querySelector('.stage')
  const horizon=stage.querySelector('.horizon')
  const vapor=horizon.querySelector('.vapour')
  const birds=horizon.querySelector('.swifts')
  const lights=horizon.querySelector('.fireflies')
  let initialized=false
  function start(){
    if(reduced.matches||initialized)return
    initialized=true
    vapor.append(clouds(),clouds())
    for(let i=0;i<4;i++){
      const b=document.createElement('i')
      b.style.setProperty('--beat',.92+i*.12+'s')
      b.style.setProperty('--delay',-i*.28+'s')
      birds.append(b)
    }
    for(let j=0;j<19;j++){
      const s=document.createElement('i')
      s.style.cssText='left:'+((j*43.66)%99)+'%;bottom:'+(5+(7*j%17))+'%;--seed:-'+(j*5.2)+'s;--duration:'+(8+j%9)+'s;width:'+(1.6+j%4*1.17)+'px'
      lights.append(s)
    }
  }
  new IntersectionObserver(([e])=>{
    if(e.isIntersecting)start()
    horizon.classList.toggle('active',e.isIntersecting)
  }).observe(stage)
  reduced.addEventListener('change',start)
  const boughs=new IntersectionObserver(entries=>{
    for(const entry of entries)entry.target.classList.toggle('in-sight',entry.isIntersecting)
  })
  document.querySelectorAll('.project,.studio').forEach(el=>boughs.observe(el))
  const details=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting||reduced.matches)continue
      details.unobserve(entry.target)
      import('./objects.js').then(m=>m.mount(entry.target,reduced)).catch(()=>{entry.target.hidden=true})
    }
  },{rootMargin:'260px 0px'})
  document.querySelectorAll('.object').forEach(el=>details.observe(el))
}
