from playwright.sync_api import sync_playwright
import re,os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox'])
 page=b.new_page()
 page.set_default_timeout(7500)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:3189/') else r.abort())
 for l,first,second in [('fr','Qui sommes-nous ?','Notre vision'),('en','Who we are','Our vision'),('es','¿Quiénes somos?','Nuestra visión')]:
  base='http://127.0.0.1:3189/'+l
  for width in [320,768,1280,1536]:
   page.set_viewport_size({'width':width,'height':800})
   raw=page.goto(base,wait_until='domcontentloaded').text()
   for path,title in [('/qui-sommes-nous',first),('/vision',second)]:
    assert not re.search('6205,|contact@edenlife|edenlifehaiti@|mailto:|tel:\\+|/eli/(vision|identite).webp|514-970-6528',raw),l
    if width>=1280:
     page.locator('header summary').click()
    else:
     page.locator('header button[aria-expanded]').click()
    page.locator('header a:visible').filter(has_text=title).first.click()
    page.wait_for_url(base+path)
    page.get_by_role('heading',name=title,level=1,exact=True).wait_for()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(l,width)
    raw=page.content()
    assert not re.search('6205,|contact@edenlife|edenlifehaiti@|mailto:|tel:\\+|/eli/(vision|identite).webp|514-970-6528',raw),l
   print('PASS',l,width,flush=True)
 for path in ['identite','vision']:
  assert page.request.get('http://127.0.0.1:3189/eli/'+path+'.webp').status==404
 b.close()
