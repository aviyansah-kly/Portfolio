// Illustrative dimensions for the three Maison Veyra residential studies.
// Coordinates below are an illustrative architectural study in metres.
// The south end (+Z) is the street. The same axes drive the drawing and model.
export const types = {
  98: {width:6,parking:1,detail:'A dark entrance frame, a slim iron balcony and a wide picture window.'},
  130:{width:7,parking:1,detail:'A pair of circular windows flanks tall glazing set into a pale facade.'},
  149:{width:8,parking:2,detail:'An arched entrance, a Juliet balcony and a covered space for two cars.'}
}
export function layout(id=149){
  id=Number(id)
  const {width:w,parking,detail}=types[id],r=w/2,l=-r,front=2.36
  const back=front-id/(2*w),port=l+(id===149?2.03:id===130?2.21:2.22)
  const entry=(l+port)/2+.066
  // Shared entrance geometry for the drawing, facade and landscape.
  const access={x:entry-.06,pathWidth:1.27,doorWidth:1.18,landingEnd:4.56,stepDepth:.36,steps:3}
  access.pathStart=access.landingEnd+access.stepDepth*access.steps
  const split=l+w*.48,stair=r-1.09,service=r-1.94
  const lines=[
    [l,back,r,back],[l,back,l,front],[r,back,r,front],
    [l,front,access.x-access.doorWidth/2,front],[access.x+access.doorWidth/2,front,r,front],
    [split,back,split,back+2.41],[split,back+3.3,split,back+3.63],
    [l,back+3.63,split,back+3.63],
    [service,back,service,back+1.12],[service,back+1.9,service,back+3.44],
    [service,back+1.98,r,back+1.98],[service+.77,back+3.44,r,back+3.44],
    [stair,front-3.17,stair,front]
  ]
  const upstairs=[
    [l,back,r,back],[l,back,l,front],[r,back,r,front],[l,front,r,front],
    [split,back,split,back+3.62],[l,back+3.62,split-.9,back+3.62],
    [split,back+3.62,r-1.94,back+3.62],[r-1.94,back,r-1.94,back+1.39],
    [r-1.94,back+2.17,r-1.94,back+3.62],[r-1.94,back+1.8,r,back+1.8],
    [l,front-3.37,stair-.9,front-3.37],[stair,front-3.37,stair,front]
  ]
  const posts=[l+.09,split,r-.09].flatMap(x=>[back+.09,back+3.63,front-.09].map(z=>[x,z]))
  const round=id===98?[]:id===149?[port+1.33,r-1.26]:[r-.91]
  const windows=id===149?[[-1.54,.92,5.24,2.32],[.97,1.96,5.04,2.72]]:
    id===130?[[-1.07,1.12,5.08,2.6],[1.04,1.16,5.08,2.6]]:[[-1.33,1.42,5.12,2.51],[1.14,2.06,5.1,2.46]]
  return {id,w,l,r,parking,detail,front,back,port,entry,access,lines,upstairs,posts,round,windows,split,stair,service}
}
export function randomStream(seed=123) {
  return () => (seed=Math.imul(48271,seed)>>>0)/4294967296
}
export const clamp=v=>Math.max(0,Math.min(1,v))
export function ease(a,b,x) {
  const k=clamp((x-a)/(b-a))
  return k*k*(3-2*k)
}
