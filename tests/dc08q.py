"""Run against a local Next build bound to 127.0.0.1:3189."""
from http.client import HTTPConnection
from html.parser import HTMLParser
class Media(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active=False
        self.tags=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='section' and a.get('id')=='media':
            self.active=True
        if self.active:
            self.tags.append((tag,a))
    def handle_endtag(self,tag):
        if tag=='section':
            self.active=False
for lang in ('fr','en','es'):
    conn=HTTPConnection('127.0.0.1',3189,timeout=45)
    conn.request('GET','/'+lang)
    res=conn.getresponse()
    assert res.status==200
    parser=Media()
    parser.feed(res.read().decode())
    links=[a['href'] for tag,a in parser.tags if tag=='a']
    images=[a['src'] for tag,a in parser.tags if tag=='img']
    assert not any(tag in ('iframe','input','video','form') and not (tag=='form' and a.get('method')=='dialog') for tag,a in parser.tags)
    for code in ('YT-cZWstS9w','r-yJWGkHPKE','nlERs2f-OrM'):
        assert 'https://www.youtube.com/watch?v='+code in links
        assert 'https://i.ytimg.com/vi/'+code+'/hqdefault.jpg' in images
    assert sum(img.startswith('https://images.unsplash.com/') for img in images)==3
    for page in ('/gallery','/events','/blog','#archives','#media'):
        assert '/'+lang+page in links
    assert not any('/dashboard' in h or '/admin' in h for h in links)
    print('PASS',lang,'3 videos, 3 photos, 5 public links, no initial player or upload')
