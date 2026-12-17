import json
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
V={"desktop":(1440,900),"mobile":(390,844)}
reqs=[]
JS="""()=>{const q=s=>document.querySelector(s);const o={};
const st=(s,ps)=>{const e=q(s);if(!e)return null;const c=getComputedStyle(e);const r={};ps.forEach(p=>r[p]=c[p]);return r};
const P=['fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor','margin','padding','width','maxWidth','display','border','borderRadius','textTransform'];
for(const s of ['body','.site-container','.site-header','.title-area','.site-title','.nav-primary','.nav-primary .genesis-nav-menu a','.nav-secondary .genesis-nav-menu a','.content','.sidebar','.entry-title','.entry-title a','h1','h2','h3','p','a','.widget-title','.footer-widgets','.site-footer','.button','a.button','.wp-block-button__link','.wp-block-button a','.menu-toggle','.sidebar-primary'])o[s]=st(s,P);
o.scroll=document.documentElement.scrollHeight;o.hscroll=document.documentElement.scrollWidth;return o}"""
res={}
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,u in [("original","https://servisbojlera.net/"),("local","http://localhost:8765/index.html")]:
        for vn,(w,h) in V.items():
            pg=b.new_page(viewport={"width":w,"height":h})
            if name=="local": pg.on("request",lambda r:reqs.append(r.url) if "localhost" not in r.url and not r.url.startswith("data:") else None)
            pg.goto(u,wait_until="networkidle"); pg.wait_for_timeout(1000)
            pg.screenshot(path=f"references/{name}-{vn}.png",full_page=True)
            pg.screenshot(path=f"references/{name}-{vn}-viewport.png")
            res[f"{name}-{vn}"]=pg.evaluate(JS); pg.close()
    b.close()
json.dump(res,open("references/metrics.json","w"),indent=1)
for vn in V:
    a=Image.open(f"references/original-{vn}.png").convert("RGB");c=Image.open(f"references/local-{vn}.png").convert("RGB")
    print(vn,"sizes",a.size,c.size,"scroll",res[f"original-{vn}"]["scroll"],res[f"local-{vn}"]["scroll"],"hscroll",res[f"original-{vn}"]["hscroll"],res[f"local-{vn}"]["hscroll"])
    for nm in("","-viewport"):
        a=Image.open(f"references/original-{vn}{nm}.png").convert("RGB");c=Image.open(f"references/local-{vn}{nm}.png").convert("RGB")
        if a.size!=c.size: c=c.crop((0,0)+a.size) if c.size[1]>a.size[1] else c
        w,h=min(a.size[0],c.size[0]),min(a.size[1],c.size[1])
        d=ImageChops.difference(a.crop((0,0,w,h)),c.crop((0,0,w,h))).convert("L")
        n=sum(1 for x in d.getdata() if x>24); print(vn+nm,"diff%",round(100*n/(w*h),2))
print("external requests from local:",set(reqs))
