import re,os,sys,urllib.request,urllib.parse,hashlib
D=r"C:\Users\Korisnik\Desktop\servis-bojlera-demo"
B="https://servisbojlera.net/"
UA={"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124 Safari/537.36"}
missing=[]
def get(u):
    try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read()
    except Exception as e: missing.append((u,str(e))); return None
def save(u,sub):
    p=urllib.parse.urlparse(u); name=os.path.basename(p.path) or "f"
    rel=sub+"/"+name; fp=os.path.join(D,rel)
    if not os.path.exists(fp):
        b=get(u)
        if b is None: return None
        os.makedirs(os.path.dirname(fp),exist_ok=True); open(fp,"wb").write(b)
    return rel
h=get(B).decode("utf8")
# strip scripts of analytics/emoji/jsonld
h=re.sub(r'<script async src="https://www\.googletagmanager\.com[^>]*></script>\s*','',h)
h=re.sub(r"<script>\s*window\.dataLayer.*?</script>",'',h,flags=re.S)
h=re.sub(r'<script type="text/javascript">\s*window\._wpemojiSettings.*?</script>','',h,flags=re.S)
h=re.sub(r'<script type="application/ld\+json".*?</script>','',h,flags=re.S)
h=re.sub(r"<link[^>]*(rel=['\"](dns-prefetch|alternate|https://api.w.org/|EditURI|wlwmanifest|canonical|shortlink)['\"]|oembed)[^>]*>\s*",'',h)
h=re.sub(r"<link[^>]*(s\.w\.org|xmlrpc|wlwmanifest|wp-json|feed)[^>]*>\s*",'',h)
h=re.sub(r'<meta[^>]*(robots|og:url)[^>]*>\s*','',h)
# css
def css_repl(m):
    u=m.group(2).replace('&#038;','&').replace('&amp;','&')
    if u.startswith('//'): u='https:'+u
    if 'fonts.googleapis' in u:
        c=get_font(u); 
        return f"<link rel='stylesheet' href='{c}' type='text/css' media='all' />"
    r=save(u.split('?')[0],'css'); 
    if r is None: return m.group(0)
    process_css(os.path.join(D,r),u.split('?')[0])
    return f"<link rel='stylesheet' href='{r}' type='text/css' media='all' />"
def get_font(u):
    b=get(u).decode()
    def f(m):
        r=save(m.group(1),'fonts'); return f"url({r})" if r else m.group(0)
    b=re.sub(r"url\((https://[^)]+)\)",lambda m:f(m).replace("url(fonts/","url(fonts/"),b)
    os.makedirs(D+"/css",exist_ok=True); open(D+"/css/google-fonts.css","w",encoding="utf8").write(b.replace("url(fonts/","url(../fonts/"))
    return "css/google-fonts.css"
def process_css(fp,base):
    c=open(fp,encoding="utf8",errors="ignore").read()
    def f(m):
        u=m.group(1).strip('\'" ')
        if u.startswith('data:') or u.startswith('#'): return m.group(0)
        a=urllib.parse.urljoin(base,u); a=a.split('#')[0].split('?')[0]
        sub='fonts' if re.search(r'\.(woff2?|ttf|eot|svg)$',a) and 'font' in a.lower() or a.endswith(('.woff','.woff2','.ttf','.eot')) else 'img'
        r=save(a,sub); return f"url(../{r})" if r else m.group(0)
    c=re.sub(r"url\(([^)]+)\)",f,c)
    c=re.sub(r'@import[^;]*;','',c)
    open(fp,"w",encoding="utf8").write(c)
h=re.sub(r"<link rel=(['\"])stylesheet\1\s+id=[^>]*href=(['\"])([^'\"]+)\2[^>]*>",lambda m:css_repl(type('M',(),{'group':lambda s,i:{0:m.group(0),2:m.group(3)}[i]})()),h)
h=re.sub(r"<link[^>]*rel=['\"]stylesheet['\"][^>]*href=(['\"])(https?:)?//(?!servisbojlera)[^'\"]+\1[^>]*>",lambda m:m.group(0),h)
# scripts
def js_repl(m):
    u=m.group(1).split('?')[0]; r=save(u,'js'); return f"<script type='text/javascript' src='{r}'></script>" if r else ''
h=re.sub(r"<script type='text/javascript' src='(https://servisbojlera\.net/[^']+)'></script>",js_repl,h)
# images
imgs=set(re.findall(r'https://servisbojlera\.net/wp-content/uploads/[^"\'\s,)]+\.(?:jpg|jpeg|png|webp|gif|svg)',h))
imgs|=set(re.findall(r'https://servisbojlera\.net/wp-content/themes/[^"\'\s,)]+\.(?:ico|png|jpg|gif)',h))
for u in sorted(imgs,key=len,reverse=True):
    r=save(u,'img')
    if r: h=h.replace(u,r)
h=re.sub(r'(srcset|sizes)="[^"]*"','',h)
# links/actions
h=re.sub(r'href=(["\'])tel:[^"\']*\1',r'href="#" data-demo-disabled="tel"',h)
h=re.sub(r'href=(["\'])(mailto|viber|whatsapp|sms):[^"\']*\1',r'href="#" data-demo-disabled="contact"',h)
h=re.sub(r'href=(["\'])https://servisbojlera\.net/[^"\']*\1',r'href="#"',h)
h=re.sub(r'(<form[^>]*?)action=(["\'])[^"\']*\2',r'\1action="#"',h)
h=h.replace('<head>','<head>\n<meta name="robots" content="noindex, nofollow, noarchive">\n<!-- DEMO SNAPSHOT of servisbojlera.net: not the live site -->',1)
h=re.sub(r'<title>','<title>[DEMO] ',h,1)
notice='<div id="demo-notice" style="position:fixed;bottom:0;left:0;right:0;z-index:2147483647;background:#b00020;color:#fff;font:600 14px/1.4 Arial,sans-serif;text-align:center;padding:8px 12px">DEMONSTRATION SNAPSHOT &mdash; not the live website. Links, calls and forms are disabled.</div>\n<script>document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a");if(a&&a.getAttribute("href")==="#"&&!a.closest(".genesis-nav-menu")){e.preventDefault();}if(a&&a.dataset.demoDisabled){e.preventDefault();alert("Demo: contact actions are disabled.");}},true);document.addEventListener("submit",function(e){e.preventDefault();},true);</script>\n'
h=re.sub(r'(<body[^>]*>)',lambda m:m.group(1)+'\n'+notice,h,1)
open(D+"/index.html","w",encoding="utf8").write(h)
print("MISSING",missing)
print(re.findall(r'https?://[^"\'\s)<]+',h)[:20])
