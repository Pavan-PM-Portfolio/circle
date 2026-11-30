import json, sys
from playwright.sync_api import sync_playwright
AUD = r"""() => {
 const out={italic:[],emoji:[],grad:[],caps:[],case:[],glassCard:[],prom:0,lowc:[]};
 const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
 const all=[...document.querySelectorAll('body *')].filter(vis);
 const emo=/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}]/u;
 const small=new Set(['a','an','the','and','or','to','of','in','on','for','as','at','by','with','via','vs','per','from','into']);
 function lum(c){const m=c.match(/[\d.]+/g);if(!m)return null;const [r,g,b]=m.slice(0,3).map(x=>{x=x/255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)});return [0.2126*r+0.7152*g+0.0722*b, m[3]!==undefined?+m[3]:1]}
 function bgOf(e){while(e){const s=getComputedStyle(e);const m=s.backgroundColor.match(/[\d.]+/g);if(m&&(m[3]===undefined||+m[3]>0.5))return s.backgroundColor;e=e.parentElement}return 'rgb(255,255,255)'}
 for(const e of all){const s=getComputedStyle(e);
  if(s.fontStyle==='italic'&&e.textContent.trim())out.italic.push(e.tagName+'.'+e.className+' '+e.textContent.trim().slice(0,30));
  if(s.backgroundImage.includes('gradient'))out.grad.push(e.tagName+'.'+String(e.className).slice(0,40));
  if(s.textTransform==='uppercase'&&e.textContent.trim())out.caps.push(e.tagName+'.'+String(e.className).slice(0,30)+' '+e.textContent.trim().slice(0,20));
  if(e.classList.contains('card')&&(s.backdropFilter||'none')!=='none')out.glassCard.push(String(e.className));
  const own=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
  if(own&&emo.test(own))out.emoji.push(e.tagName+' '+own.slice(0,30));
  if(own&&own.length>1){const fg=lum(s.color),bg=lum(bgOf(e));if(fg&&bg&&fg[1]>0.9){const L1=Math.max(fg[0],bg[0]),L2=Math.min(fg[0],bg[0]);const cr=(L1+0.05)/(L2+0.05);const big=parseFloat(s.fontSize)>=18.6||(parseFloat(s.fontSize)>=14&&+s.fontWeight>=600);if(cr<(big?3:4.5))out.lowc.push(cr.toFixed(2)+' '+e.tagName+'.'+String(e.className).slice(0,25)+' "'+own.slice(0,25)+'"')}}
 }
 for(const b of document.querySelectorAll('main .btn, .dialog .btn, [role=dialog] .btn, main button')){if(!vis(b))continue;const t=(b.getAttribute('aria-label')&&!b.textContent.trim())?'':b.textContent.trim().replace(/\s+/g,' ');if(!t||t.length>40||/^\d/.test(t))continue;
  const w=t.split(' ').filter(x=>/^[a-z]/i.test(x));const bad=w.some((x,i)=>i>0&&!small.has(x.toLowerCase())&&/^[a-z]/.test(x))||(w[0]&&/^[a-z]/.test(w[0]));if(bad)out.case.push(t)}
 out.prom=[...document.querySelectorAll('main .btn.prominent')].filter(vis).length;
 for(const k in out)if(Array.isArray(out[k]))out[k]=[...new Set(out[k])].slice(0,6);
 return out;}"""
routes=json.loads(open('/home/claude/circle/review/rl.json').read())
res={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('file:///home/claude/circle/dist/index.html');pg.wait_for_timeout(500)
    pg.evaluate("localStorage.clear()");pg.reload();pg.wait_for_timeout(500)
    for th in ['light','dark']:
        pg.evaluate(f"C.setTheme('{th}')")
        for r in routes:
            pg.evaluate(f"location.hash='{r}'");pg.wait_for_timeout(150)
            o=pg.evaluate(AUD)
            o={k:v for k,v in o.items() if v and k!='prom' or (k=='prom' and v>2)}
            if o: res[th+' '+r]=o
    b.close()
print(json.dumps(res,indent=0))
