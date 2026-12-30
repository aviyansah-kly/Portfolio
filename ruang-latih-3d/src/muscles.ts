// Indices in the red channel of atlas.glb and the matching fallback pick maps.
export const muscles = [
  {id:1, name:'Dada', side:0, anatomy:'Pectoralis major', summary:'Otot dada membantu mendorong beban menjauh dari tubuh dan merapatkan lengan di depan dada.'},
  {id:3, name:'Bahu', side:0, anatomy:'Deltoid', summary:'Otot bahu membantu mengangkat lengan ke depan, ke samping, dan ke belakang.'},
  {id:4, name:'Lengan', side:0, anatomy:'Bisep dan trisep', summary:'Bisep menekuk siku saat kamu menarik beban. Trisep meluruskan siku saat kamu mendorongnya.'},
  {id:5, name:'Perut', side:0, anatomy:'Rektus abdominis dan obliques', summary:'Otot perut membantu menekuk tubuh dan menjaga posisi badan saat lengan atau kaki bergerak.'},
  {id:2, name:'Punggung', side:180, anatomy:'Latissimus dorsi dan trapezius', summary:'Otot punggung membantu menarik lengan ke arah tubuh dan mengendalikan posisi tulang belikat.'},
  {id:6, name:'Bokong', side:180, anatomy:'Gluteus', summary:'Otot bokong bekerja saat kamu mengangkat pinggul, berdiri dari posisi duduk, dan menggerakkan paha ke belakang.'},
  {id:7, name:'Kaki', side:0, anatomy:'Paha dan betis', summary:'Otot paha dan betis bekerja bersama saat kamu menekuk lutut, berdiri, dan menolak lantai dengan kaki.'},
] as const
export type Group = (typeof muscles)[number]['id']
export type Side = 0 | 180
export const groupInfo = (id:Group) => muscles.find(m=>m.id===id)!
export function groupId(id:number):id is Group {return muscles.some(m=>m.id===id)}
export const isVisible = (id:Group,side:Side) => [3,4,7].includes(id)||groupInfo(id).side===side
export const nearestSide = (angle:number):Side => Math.cos(angle*Math.PI/180)<0?180:0
