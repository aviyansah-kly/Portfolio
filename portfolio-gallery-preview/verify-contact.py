"""Case-study contact smoke test against a local static server on port 4197."""
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse, parse_qs
import os
cases=['selectcom','panorama','quran','enkai','metom','fiverr-web']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-gpu','--no-sandbox'])
 for width in [1440,768,390,320]:
  p=b.new_page(viewport={'width':width,'height':850},reduced_motion='reduce',permissions=['clipboard-read','clipboard-write'])
  origin='http://127.0.0.1:4197'
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  for i,slug in enumerate(cases+['sela-residences']):
   res=p.goto(origin+'/work/'+slug+'/')
   assert res.ok and p.locator('.case-credits').is_visible()
   assert p.locator('.case-next').get_attribute('href')=='/work/'+cases[(i+1)%len(cases) if slug!='sela-residences' else 0]+'/'
  p.goto(origin+'/work/panorama/')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.evaluate('scrollTo(0,1600)')
  p.wait_for_function('scrollY>900')
  contact=p.locator('.top [data-case-contact]')
  assert 0<=contact.bounding_box()['y']<=50
  contact.click()
  panel=p.get_by_role('dialog',name='Contact')
  panel.wait_for()
  assert panel.get_by_label('Your name').evaluate('e=>e===document.activeElement')
  p.keyboard.press('Escape')
  panel.wait_for(state='hidden')
  assert contact.evaluate('e=>e===document.activeElement')
  p.locator('.case-closing [data-case-contact]').click()
  panel.wait_for()
  p.locator('.drawer-send').click()
  assert p.locator('input[name="name"]').evaluate('e=>!e.validity.valid')
  panel.get_by_label('Your name').fill('Preview Test')
  panel.get_by_label('Project type').select_option('Online store')
  panel.get_by_label('Company (optional)').fill('Preview Co')
  panel.get_by_label('Your email').fill('not-valid')
  assert panel.get_by_label('Your email').evaluate('e=>e.validity.typeMismatch')
  panel.get_by_label('Your email').fill('test@example.invalid')
  panel.get_by_label('Anything else? Optional').fill('A storefront design and build.')
  assert panel.locator('[data-case-count]').inner_text()=='30'
  panel.locator('[data-case-copy]').click()
  panel.get_by_text('Message copied.',exact=False).wait_for()
  copy=p.evaluate('navigator.clipboard.readText()')
  assert 'To: aviyansah@gmail.com' in copy and 'Subject: Project inquiry: Online store' in copy and 'test@example.invalid' in copy and 'A storefront design and build.' in copy
  assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  panel.get_by_role('button',name='Close contact panel').click()
  panel.wait_for(state='hidden')
  assert not errors,errors
  print(width,'all case routes, sticky Contact, close/focus, fields, character counter and copy fallback OK',flush=True)
  p.close()
