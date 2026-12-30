import {groupId,type Group,type Side} from './muscles'

type Layer={off:ImageData,on:ImageData,mask:Uint8ClampedArray}
const views=new Map<Side, Promise<Layer>>()
async function read(side:Side){
  const buf=document.createElement('canvas')
  buf.width=648;buf.height=1200
  const ctx=buf.getContext('2d',{willReadFrequently:true})!
  const images=await Promise.all(['base.webp','on.webp','map.png'].map(async name=>{
    const img=new Image();img.src='/map/'+side+'-'+name;await img.decode();return img
  }))
  const [off,on,ids]=images.map(img=>{
    ctx.clearRect(0,0,648,1200);ctx.drawImage(img,0,0)
    return ctx.getImageData(0,0,648,1200)
  })
  return {off,on,mask:ids.data}
}
export function flatMap(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d')!
  let mask:Uint8ClampedArray|undefined, revision=0
  return {
    async paint(side:Side,id:Group) {
      const pending=++revision
      mask=undefined
      if(!views.has(side))views.set(side,read(side))
      const base=await views.get(side)!
      if(revision!==pending)return false
      mask=base.mask
      const image=new ImageData(new Uint8ClampedArray(base.off.data),648,1200)
      for(let i=0;i<mask.length;i+=4)if(mask[i]===id&&mask[i+3]>125){
        for(let c=0;c<3;c++)image.data[i+c]=base.on.data[i+c]
      }
      ctx.putImageData(image,0,0)
      return true
    },
    hit(clientX:number,clientY:number){
      const r=canvas.getBoundingClientRect()
      const x=Math.floor(648*(clientX-r.left)/r.width),y=Math.floor(1200*(clientY-r.top)/r.height)
      if(!mask||x<0||x>=648||y<0||y>=1200)return
      const index=(y*648+x)*4
      const id=mask[index]
      return mask[index+3]>127&&groupId(id)?id:undefined
    }
  }
}
