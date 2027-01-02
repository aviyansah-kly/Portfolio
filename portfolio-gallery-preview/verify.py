"""Playwright smoke tests. Pass the URL of a local server or the preview."""
import hashlib
import os
from pathlib import Path
import sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = sys.argv[1].rstrip("/")
DIST = Path(__file__).parent / "dist"
SIZES = [(1440, 900), (1024, 768), (390, 844), (320, 640)]
CASES = ['selectcom','panorama','quran','enkai','metom','fiverr-web','sela-residences']
errors = []
external = set()
links = set()

def layout(page):
    page.evaluate("document.fonts.ready")
    width, limit, name = page.evaluate("""() => [
        document.documentElement.scrollWidth, innerWidth, document.title
    ]""")
    assert width <= limit, (name, width, limit)
    assert page.get_by_role("heading", level=1).count() == 1
    assert page.evaluate("document.fonts.check('400 16px \"BDO Grotesk\"')")
    assert page.evaluate("""() => [...document.querySelectorAll('h1,.pair h2,.row h3,.footer a')].every(
      e => e.getBoundingClientRect().right <= innerWidth+0.5)"""), name
    for href in page.locator('a').evaluate_all("els=>els.map(e=>e.href)"):
        assert href and not href.endswith('#'), (name, href)
        if href.startswith(ROOT): links.add(href)
        elif href.startswith("mailto:"): assert href == "mailto:aviyansah@gmail.com"
        else: external.add(href)

def navigate(page, path):
    r=page.goto(ROOT+path,wait_until="load")
    assert r.status == 200, (path,r.status)
    layout(page)

def check_slide(page, i):
    page.wait_for_function("""i => {
      let list = [...document.querySelectorAll('.slide:not([aria-hidden])')];
      let x = list[i].getBoundingClientRect().left;
      let origin = document.querySelector('h1').getBoundingClientRect().left;
      if(document.querySelector('.feature-reel')) origin = Math.max(origin,(document.body.clientWidth-1190)/2);
      return Math.abs(x-origin)<1 && document.querySelectorAll('.dots i')[i].classList.contains('on')
    }""",arg=i,timeout=6000)

def drag(page, mobile, card):
    b=card.bounding_box()
    x=round(b['x']+b['width']*.78)
    y=round(b['y']+b['height']*.5)
    dx=round(b['width']*.56)
    if mobile:
        session=page.context.new_cdp_session(page)
        for i in range(10):
            session.send('Input.dispatchTouchEvent',dict(type='touchStart' if i==0 else 'touchMove',
                          touchPoints=[dict(x=x-round(i*dx/9),y=y)]))
        session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        session.detach()
    else:
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x-dx,y+3,steps=10)
        page.mouse.up()

def check_reviews(page, mobile, reduce):
    rail=page.locator('.reviews')
    cards=rail.locator('.review')
    view=rail.locator('.review-window')
    url='https://www.fiverr.com/aviyansah#reviews_header_as_seller'
    assert page.locator('#testimonials .testimonial-source').get_attribute('href')==url
    assert cards.count()==7
    assert len(set(cards.locator('strong').all_text_contents()))==7
    assert rail.locator('svg[aria-label="5 out of 5 stars"]').count()==7
    assert cards.locator('blockquote').evaluate_all('''(els,url)=>els.every(
        e=>e.cite===url && e.textContent.trim().length>0 && e.scrollWidth<=e.clientWidth)''',url)
    assert cards.locator('figcaption').evaluate_all('''els=>els.every(e=>
        [...e.children].every(c=>c.getBoundingClientRect().right <= e.getBoundingClientRect().right + .5))''')
    view.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})')
    page.wait_for_function("getComputedStyle(document.querySelector('.reviews')).opacity==='1'")
    def left(): return cards.first.bounding_box()['x']
    before=left()
    page.wait_for_timeout(350)
    if mobile or reduce:
        assert abs(left()-before)<.5
    else:
        assert abs(left()-before)>1
        view.hover()
        page.wait_for_timeout(100)
        paused=left()
        page.wait_for_timeout(230)
        assert abs(left()-paused)<.5
    def settled(i):
        page.wait_for_function("""i=>{
          const rail=document.querySelector('.reviews'), card=rail.querySelectorAll('.review')[i];
          const r=card.getBoundingClientRect();
          return r.left>=0 && r.right<=innerWidth && rail.querySelector('[data-status]').textContent.includes(
            card.querySelector('blockquote').textContent)
        }""",arg=i,timeout=4000)
    view.focus()
    page.keyboard.press('Home')
    settled(0)
    origin=left()
    drag(page,mobile,cards.first)
    settled(1)
    rail.locator('.prev').click()
    settled(0)
    rail.locator('.prev').click()
    settled(6)
    rail.locator('.next').click()
    settled(0)
    for key,i in [('ArrowRight',1),('ArrowLeft',0),('End',6),('Home',0)]:
        page.keyboard.press(key)
        settled(i)
    assert abs(left()-origin)<.5
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    print('Fiverr reviews, motion, controls, keyboard and gestures OK',flush=True)

def inspect(browser, width, height, reduce=False):
    mobile=width<500
    p=browser.new_page(viewport=dict(width=width,height=height), is_mobile=mobile,has_touch=mobile,
                       reduced_motion='reduce' if reduce else 'no-preference')
    p.set_default_timeout(26000)
    p.on('pageerror',lambda error:errors.append(str(error)))
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    navigate(p,'/')
    print(width,'reduced' if reduce else 'motion','start',flush=True)
    if not reduce: p.wait_for_timeout(1300)
    assert p.get_by_role('heading',level=1).inner_text()
    assert p.locator('h1').evaluate('e=>getComputedStyle(e).opacity==="1"')
    if reduce:
        assert p.evaluate('document.getAnimations().length===0')
        assert p.locator('[data-rise]').evaluate_all("els=>els.every(e=>getComputedStyle(e).opacity==='1')")
    if width==1440 and not reduce:
        with p.expect_download() as file:
            p.locator('.secondary').click()
        assert hashlib.sha256(file.value.path().read_bytes()).digest()==hashlib.sha256((DIST/'Avi-Yansah-CV.pdf').read_bytes()).digest()
    p.locator('.hamburger').click()
    p.locator('#navigation').wait_for(state='visible')
    assert p.locator('#navigation nav a').count()==5
    assert p.evaluate("document.activeElement.closest('dialog')?.id==='navigation'")
    p.keyboard.press('Escape')
    p.locator('#navigation').wait_for(state='hidden')
    assert p.locator('.hamburger').evaluate("b=>document.activeElement===b")
    p.locator('.hamburger').click()
    p.locator('#navigation nav a[href="/#work"]').click()
    p.wait_for_url(ROOT+'/#work')
    p.wait_for_function("Math.abs(scrollY-document.querySelector('#work').offsetTop)<2")
    p.wait_for_function("document.documentElement.classList.contains('dark')")
    check_slide(p,0)
    rail=p.locator('#work')
    rail.locator('.next').click()
    check_slide(p,1)
    rail.locator('.prev').click()
    check_slide(p,0)
    rail.focus()
    for key,idx in [('ArrowLeft',rail.locator('.slide:not([aria-hidden])').count()-1),('ArrowRight',0),('End',rail.locator('.slide:not([aria-hidden])').count()-1),('Home',0)]:
        p.keyboard.press(key)
        check_slide(p,idx)
    drag(p,mobile,p.locator('.slide:not([aria-hidden])').first)
    check_slide(p,1)
    assert urlparse(p.url).path=='/'
    p.wait_for_timeout(450)
    active=p.locator('.project[tabindex="0"]')
    assert '/work/panorama/' in active.get_attribute('href')
    if mobile: active.tap()
    else: active.click()
    p.wait_for_url(ROOT+'/work/panorama/')
    layout(p)
    p.locator('.carousel .next').click()
    check_slide(p,1)
    print(width,'menu, arrow keys, wrap, controls,',('swipe' if mobile else 'drag'), 'and card navigation OK',flush=True)
    for slug in CASES:
        navigate(p,'/work/'+slug+'/')
        check_slide(p,0)
        shots=p.locator('.feature-reel .slide:not([aria-hidden])')
        assert shots.count()>=3
        assert len(set(shots.evaluate_all("els=>els.map(s=>s.querySelector('img').src)")))==shots.count()
        assert p.locator('.evidence').count()>=2
        assert p.locator('.case-credits').count()==1
        assert p.locator('.case-closing .case-next').count()==1
        assert p.locator('.overview').evaluate('e=>e.getBoundingClientRect().right<=innerWidth')
    for route in ['/notes/','/about/']: navigate(p,route)
    navigate(p,'/#playground')
    assert p.locator('.featured-concept').get_attribute('href')=='/work/sela-residences/'
    assert p.locator('.demo').count()==4
    assert p.locator('#work .slide:not([aria-hidden])').count()==6
    p.locator('.expand').click()
    p.locator('#viewer').wait_for(state="visible")
    assert p.locator('#viewer figure:visible').count()==1
    p.locator('#viewer .next').click()
    assert 'Maison Veyra' in p.locator('#viewer figure:visible').inner_text()
    p.keyboard.press('ArrowLeft')
    assert 'Tiga Lereng' in p.locator('#viewer figure:visible').inner_text()
    p.keyboard.press('Escape')
    p.locator('#viewer').wait_for(state="hidden")
    assert p.evaluate("document.activeElement.classList.contains('expand')")
    check_reviews(p,mobile,reduce)
    if width==390:
        p.locator('.row').nth(1).click()
        p.wait_for_url(ROOT+'/notes/#languages')
        assert p.locator('#languages').is_visible()
    print(width,'ten pages, gallery, focus and notes OK',flush=True)
    p.close()

with sync_playwright() as pw:
    args={'args':['--disable-gpu','--no-sandbox']}
    if os.environ.get("CHROMIUM"): args["executable_path"]=os.environ["CHROMIUM"]
    if ROOT.startswith('https:') and os.environ.get('HTTPS_PROXY'): args['proxy']={'server':os.environ['HTTPS_PROXY']}
    browser=pw.chromium.launch(**args)
    for size in SIZES:
        inspect(browser,*size)
    for size in [SIZES[0], SIZES[2]]:
        inspect(browser,*size,reduce=True)
    browser.close()
assert not errors, errors
for url in sorted(links):
    parsed=urlparse(url)
    path=DIST / parsed.path.lstrip('/')
    if path.is_dir(): path=path/'index.html'
    assert path.is_file(),url
    if parsed.fragment:
        assert 'id="'+parsed.fragment+'"' in path.read_text(),url
print("Internal destinations checked",len(links))
print("External links to check on the network", *sorted(external),sep='\n')
