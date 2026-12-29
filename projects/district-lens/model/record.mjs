// Render the same native WebGL scene used on desktop. No site, scroll logic,
// fonts, labels or GPU timing measurements are involved in this export.
import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const job=process.argv[2];
if(!['plates','motion'].includes(job))throw Error('Choose plates or motion');
await mkdir('output',{recursive:true});
const js=Object.fromEntries(await Promise.all(['relief','buildings'].map(async name=>
  ['/'+name+'.js',await readFile('../public/'+name+'.js')])));
const server=createServer((req,res)=>{
  if(req.url==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><canvas></canvas>');
  if(!Object.hasOwn(js,req.url))return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':'text/javascript'}).end(js[req.url]);
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.evaluate(async()=>{
    const {createCity}=await import('/relief.js');
    const canvas=document.querySelector('canvas');
    const {draw}=createCity(canvas);
    window.capture=({t,width,mime})=>{
      if(canvas.width!==width){canvas.width=width;canvas.height=width*5/8;}
      draw(t);
      return canvas.toDataURL(mime,.955).split(',')[1];
    };
  });
  async function render(t,width,name,mime='image/png'){
    const image=await page.evaluate(spec=>window.capture(spec),{t,width,mime});
    await writeFile('output/'+name,Buffer.from(image,'base64'));
    console.log(name);
  }
  if(job==='plates'){
    for(const t of [0,1,2]){
      await render(t,2400,'relief-'+t+'.png');
      await render(t,1440,'pocket-'+t+'.png');
    }
  }else{
    for(let i=0;i<=96;i++){
      const t=i<=40?i/40:1+(i-40)/56;
      await render(t,1152,'f'+String(i).padStart(3,'0')+'.jpg','image/jpeg');
    }
  }
}finally{
  await browser?.close();
  server.close();
}
