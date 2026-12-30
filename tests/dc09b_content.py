from http.client import HTTPConnection
from html.parser import HTMLParser
class Page(HTMLParser):
 def __init__(self):
  super().__init__(); self.links=[];self.txt=[]
 def handle_starttag(self,t,a):
  if t=='a':self.links.append(dict(a).get('href',''))
 def handle_data(self,d):self.txt.append(d)
def check(p):
 c=HTTPConnection("127.0.0.1",3189);c.request('GET',p);r=c.getresponse();b=r.read().decode();c.close();return r.status,b
for l in ['fr','en','es']:
 for suffix in ['','/vision','/qui-sommes-nous']:
  status,body=check('/'+l+suffix)
  p=Page();p.feed(body)
  assert status==200
  for s in ['contact@edenlife','edenlifehaiti@','6205,','tel:+','mailto:','/eli/vision.webp','/eli/identite.webp','/dashboard/recruitment','514-970-6528','514-949-7884']:
   assert s not in body,(s,l,suffix)
  for link in ['/vision','/qui-sommes-nous','/#mission']:
   assert sum(x.replace('/#','#')==('/'+l+link).replace('/#','#') for x in p.links)>=2,(l,link,p.links[:13])
  print('PASS',l,suffix,flush=True)
 assert 'mailto:contact@edenlifeintl.org' in check('/'+l+'/contact')[1]
for s in ['vision','identite']:assert check('/eli/'+s+'.webp')[0]==404
