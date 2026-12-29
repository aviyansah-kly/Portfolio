import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {districts,amenities,takeaway} from '../public/data.js';

const origin = process.env.BASE || 'http://127.0.0.1:8787';
const browser = await chromium.launch({
  ...(process.env.CHROME ? {executablePath:process.env.CHROME} : {}),
  ...(process.env.BROWSER_PROXY ? {proxy:{server:process.env.BROWSER_PROXY}} : {})
});
const results = [];
async function run(name,viewport,checks,options={}) {
  const page = await browser.newPage({baseURL:origin,viewport,
    isMobile:viewport.width<600,hasTouch:viewport.width<600,...options});
  page.setDefaultTimeout(25000);
  page.setDefaultNavigationTimeout(55000);
  const errors = [];
  const requests = [];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',r=>{ if(r.status()>=400)errors.push(r.status()+' '+r.url()); });
  page.on('request',req=>requests.push(req.url()));
  try {
    await checks(page,requests);
    assert.deepEqual(errors,[]);
    results.push(name);
    console.log('PASS',name);
  } catch(e) {
    console.error('FAIL',name,page.url(),errors,e.message);
    process.exitCode = 1;
  } finally {await page.close();}
}
async function open(page,route) {
  const res = await page.goto(route,{waitUntil:'domcontentloaded'});
  assert.equal(res.status(),200);
  assert.equal(new URL(page.url()).origin,new URL(origin).origin);
  await page.evaluate(()=>document.fonts.ready);
  await fit(page);
}
async function fit(page) {
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}
async function expectPair(page,first,second) {
  await page.waitForFunction(([a,b])=>document.querySelector('#a')?.value===a &&
    document.querySelector('#b')?.value===b,[first.id,second.id]);
  await page.waitForFunction(()=>[...document.querySelectorAll('.maps img')].every(i=>i.complete&&i.naturalWidth>0));
  const content = await page.evaluate(()=>({
    note:document.querySelector('#summary').textContent,
    sides:['a','b'].map((key,i)=>({
      image:document.querySelector('#map-'+key).getAttribute('src'),
      transit:document.querySelector('#rail-'+key).textContent,
      places:document.querySelector('#amenities-'+key).textContent,
      shares:[...document.querySelectorAll('#land-table tbody tr')].map(r=>r.cells[i+1].textContent),
      counts:[...document.querySelectorAll('#places-table tbody tr')].map(r=>r.cells[i+1].textContent),
      disabled:[...document.querySelector('#'+key).options].filter(o=>o.disabled).map(o=>o.value)
    }))
  }));
  assert.equal(content.note,takeaway(first,second));
  for (const [i,d] of [first,second].entries()) {
    const col=content.sides[i];
    assert.equal(col.image,'/maps/map'+d.map+(i?'b':'a')+'.webp');
    assert.ok(col.transit.includes(d.minutes+' min') && col.transit.includes(d.station));
    assert.ok(col.places.includes(amenities(d)+' places'));
    assert.deepEqual(col.shares,d.land.map(n=>n+'%'));
    assert.deepEqual(col.counts,d.places.map(String));
    assert.deepEqual(col.disabled,[i?first.id:second.id]);
  }
  await fit(page);
}
const [north,east,mill,south]=districts;
const desktop={width:1440,height:900},mobile={width:390,height:844};
const cta = p=>p.locator('#city .action');
async function compare(page) {
  await open(page,'/demo');
  await page.getByText('Sample data',{exact:true}).first().waitFor();
  await expectPair(page,north,east);
  await page.locator('#a').selectOption(mill.id);
  await expectPair(page,mill,east);
  await page.locator('#b').selectOption(south.id);
  await expectPair(page,mill,south);
  await page.getByRole('button',{name:'Swap districts'}).click();
  await expectPair(page,south,mill);
  await page.reload();
  await expectPair(page,south,mill);
}
async function keyTest(page) {
  await open(page,'/demo/');
  await expectPair(page,north,east);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'a');
  await page.keyboard.press('End');
  await expectPair(page,south,east);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'swap');
  await page.keyboard.press('Space');
  await expectPair(page,east,south);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'b');
  await page.keyboard.press('Home');
  await expectPair(page,east,north);
  await page.getByRole('button',{name:'Data guide',exact:true}).focus();
  await page.keyboard.press('Enter');
  await page.locator('dialog[open]').waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('dialog').isHidden());
}
async function staticStory(page,requests) {
  await open(page,'/');
  assert.equal(await page.locator('html.enhanced').count(),0);
  for(const id of ['city','districts','block']) {
    const img = page.locator('#'+id+' img');
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(i=>i.decode());
    assert.ok(await img.isVisible());
  }
  assert.ok(!requests.some(u=>u.endsWith('.webm')||u.endsWith('/relief.js')));
  await page.locator('#block .action').click();
  await expectPair(page,north,east);
}
try {
  await run('CTA before motion loads',desktop,async page=>{
    await page.route('**/maps/*',route=>route.abort());
    await open(page,'/');
    assert.equal(await cta(page).textContent().then(t=>t.trim()),'Compare two districts');
    await cta(page).click();
    await page.unroute('**/maps/*');
    await page.waitForURL('**/demo/');
    await page.locator('#a option').first().waitFor({state:'attached'});
  });
  await run('Desktop scroll, 3D seek, chapter links and CTA',desktop,async page=>{
    await open(page,'/');
    await page.waitForFunction(()=>document.querySelector('.stage[data-mode=realtime]')||document.querySelector('video')?.readyState>=2);
    await page.evaluate(()=>scrollTo(0,innerHeight*.6));
    await page.waitForFunction(()=>document.querySelector('.scrubbing[data-mode=realtime]')||document.querySelector('.scrubbing video')?.currentTime>.3);
    await page.locator('.steps [data-step="1"]').click();
    await page.waitForFunction(()=>document.querySelector('#districts.active') && !document.querySelector('.scrubbing'));
    await page.locator('#districts img').evaluate(i=>i.decode());
    await page.locator('.steps [data-step="2"]').click();
    await page.waitForFunction(()=>document.querySelector('#block.active') && !document.querySelector('.scrubbing'));
    await page.locator('#block .action').click();
    await expectPair(page,north,east);
  });
  await run('Desktop direct demo, data, maps, swap and reload',desktop,compare);
  await run('Keyboard navigation and guide',desktop,keyTest);
  await run('Mobile hero CTA',mobile,async page=>{
    await open(page,'/');
    assert.ok(await cta(page).evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
    await cta(page).tap();
    await expectPair(page,north,east);
  });
  await run('Mobile direct demo, data, maps, swap and reload',mobile,compare);
  await run('Mobile static story',mobile,staticStory);
  await run('Desktop reduced motion',desktop,staticStory,{reducedMotion:'reduce'});
  await run('Mobile reduced motion',mobile,staticStory,{reducedMotion:'reduce'});
  await run('Mobile menu, team profiles and closing CTA',mobile,async page=>{
    await open(page,'/');
    await page.getByRole('button',{name:'Open menu'}).tap();
    await page.locator('#navigation a[href="#field"]').tap();
    await page.locator('#navigation').waitFor({state:'hidden'});
    assert.ok(await page.locator('#field-title').evaluate(node=>node.getBoundingClientRect().top<innerHeight));
    await page.getByRole('button',{name:'Open menu'}).tap();
    await page.locator('#navigation a[href="#team"]').tap();
    await page.locator('#navigation').waitFor({state:'hidden'});
    const profiles = page.locator('#team details');
    assert.equal(await profiles.count(),3);
    await profiles.nth(0).locator('summary').tap();
    await profiles.nth(0).locator('p').waitFor({state:'visible'});
    await profiles.nth(1).locator('summary').tap();
    await profiles.nth(0).locator('p').waitFor({state:'hidden'});
    await profiles.nth(1).locator('p').waitFor({state:'visible'});
    await page.getByRole('navigation',{name:'Footer'}).getByRole('button',{name:'Data guide'}).tap();
    await page.locator('#guide[open]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#try .finale-action').tap();
    await expectPair(page,north,east);
  });
  await run('WebGL and video failure fallback',desktop,async page=>{
    await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name==='webgl2'?null:get.call(this,name,...args);
      };
    });
    await page.route('**/maps/relief.webm',r=>r.abort());
    await open(page,'/');
    await page.evaluate(()=>scrollTo(0,innerHeight*1.2));
    await page.locator('#districts.active img').evaluate(i=>i.decode());
    assert.ok(await page.locator('#districts.active img').isVisible());
    assert.equal(await page.locator('.scrubbing').count(),0);
  });
} finally {
  console.log(results.length+' groups passed on '+origin);
  await browser.close();
}
