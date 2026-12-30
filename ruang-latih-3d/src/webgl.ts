import { OrthographicCamera, Raycaster, Vector2, WebGLRenderer } from 'three'
import {loadFigure} from './studio'
import {groupAt} from './model-map'
import type {Group} from './muscles'

export async function createScene(canvas:HTMLCanvasElement, context:WebGL2RenderingContext){
  const {scene,mesh,material}=await loadFigure()
  const engine=new WebGLRenderer({canvas,context,antialias:true,alpha:true})
  const camera=new OrthographicCamera(-5,5,9,-9,.1,110)
  camera.position.set(0,.35,32)
  const ray=new Raycaster()
  const pointer=new Vector2()
  let frame=0
  const invalidate=()=>{
    if(!frame) frame=requestAnimationFrame(()=>{frame=0;engine.render(scene,camera)})
  }
  function resize(){
    const {width,height}=canvas.getBoundingClientRect()
    if(!height||!width)return
    const ratio=Math.min(devicePixelRatio,matchMedia('(max-width: 760px)').matches?1.65:2)
    engine.setPixelRatio(ratio)
    engine.setSize(width,height,false)
    const h=Math.max(9,4.72*height/width)
    camera.left=-h*width/height;camera.right=-camera.left
    camera.top=h;camera.bottom=-h
    camera.updateProjectionMatrix();invalidate()
  }
  const ro=new ResizeObserver(resize)
  ro.observe(canvas)
  resize()
  return {
    draw(id:Group,angle:number,zoom:number,hover?:Group){
      material.uniforms.picked.value=id
      material.uniforms.hover.value=hover??-1
      scene.rotation.y=angle*Math.PI/180
      camera.zoom=zoom
      const focus=id===7?-3.45:id===6?.8:id===5?3.12:id===4?3.42:4.7
      camera.position.y=.35+(focus-.35)*Math.min(1,(zoom-1)*1.62)
      camera.updateProjectionMatrix()
      invalidate()
    },
    hit(x:number,y:number){
      pointer.set(x*2-1,1-y*2)
      camera.updateMatrixWorld()
      scene.updateMatrixWorld()
      ray.setFromCamera(pointer,camera)
      return groupAt(ray.intersectObject<typeof mesh>(mesh,false)[0])
    },
    dispose(){
      if(frame)cancelAnimationFrame(frame)
      ro.disconnect();mesh.geometry.dispose();material.dispose();engine.dispose()
    }
  }
}
