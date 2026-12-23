// form errors and success, focus order, reduced motion, sideways overflow, and gaps in the window move
import { createRequire } from 'module'
const { chromium } = createRequire('/')('playwright')
const url=process.env.URL||'http://localhost:4173/', out='/tmp/claude-0/s/649164153378/scratchpad/s'
const b=await chromium.launch()
const open=async(w,h,o={})=>{const p=await b.newPage({viewport:{width:w,height:h},...o});p.errs=[];p.on('console',m=>['error','warning'].includes(m.type())&&p.errs.push(m.text()));p.on('pageerror',e=>p.errs.push(''+e));p.on('requestfailed',r=>p.errs.push('fail '+r.url()));await p.goto(url,{waitUntil:'networkidle'});await p.waitForTimeout(500);return p}
const jobs=[
async()=>{const r=[];for(const [w,h] of [[1440,900],[390,844]]){const p=await open(w,h),posts=[];p.on('request',q=>q.method()!=='GET'&&posts.push(q.url()))
  await p.click('button[type=submit]');r.push(w,'errors',await p.$$eval('.errors li',l=>l.map(x=>x.textContent)),'focus',await p.evaluate(()=>document.activeElement.id));await p.waitForTimeout(400);await p.screenshot({path:`${out}/err-${w}.png`})
  await p.fill('#seats','3');await p.fill('#from','Turin');await p.fill('#to','turin');await p.fill('#email','a@b');r.push('second',await p.$$eval('.errors li',l=>l.map(x=>x.textContent)))
  await p.fill('#to','Split');await p.click('#date');for(let i=0;i<3;i++)await p.click('.cal-step.next');await p.click('#cal td[data-day$="-15"]');await p.fill('#email','ana@example.com');await p.click('button[type=submit]');await p.waitForTimeout(400)
  r.push('done',await p.textContent('.done'),'non-GET',posts.length,'console',p.errs);await p.screenshot({path:`${out}/done-${w}.png`})}return r},
async()=>{const p=await open(1440,900),r=[];for(let i=0;i<10;i++){await p.keyboard.press('Tab');await p.waitForTimeout(250);r.push(await p.evaluate(()=>{const e=document.activeElement,c=getComputedStyle(e),b=e.getBoundingClientRect();return `${e.id||e.className||e.tagName} ${c.outlineStyle} ${c.outlineWidth} ${b.top>=0&&b.bottom<=innerHeight?'in view':'OFF'}`}));if(i===1||i===5)await p.screenshot({path:`${out}/focus-${i}.png`})}return['focus',r]},
async()=>{const r=['reduced'];for(const [w,h] of [[1440,900],[390,844]]){const p=await open(w,h,{reducedMotion:'reduce'});r.push(w,await p.evaluate(()=>[document.documentElement.className,document.documentElement.scrollWidth-innerWidth]),p.errs);await p.screenshot({path:`${out}/still-${w}.png`,fullPage:true})}return r},
async()=>{const r=['nojs'];const c=await b.newContext({javaScriptEnabled:false,viewport:{width:1440,height:900}}),p=await c.newPage();await p.goto(url,{waitUntil:'networkidle'});await p.screenshot({path:`${out}/nojs.png`});return r},
async()=>{const r=['overflow / gap'];for(const [w,h] of [[1440,900],[1920,1080],[2560,1080],[1024,768],[1180,820],[820,1180],[844,390],[1000,960]]){const p=await open(w,h);let gap=0;const f=[]
  for(let i=0;i<=46;i+=2){await p.evaluate(v=>{const s=document.querySelector('.stage');scrollTo({top:v*(s.offsetHeight-innerHeight),behavior:'instant'})},i/100);await p.waitForTimeout(60)
    const m=await p.evaluate(()=>{const c=document.querySelector('.zoom'),a=document.querySelector('.air');if(c.style.visibility!=='visible')return null;const x=c.getContext('2d'),W=c.width,H=c.height,A=(u,v)=>x.getImageData(u,v,1,1).data[3];let g=0
      const ax=a.style.visibility==='visible'?a.getContext('2d'):null
      // a corner that is clear while the pixel just inside it is wall means the photo ran out
      for(const [u,v,du,dv] of [[0,0,0,1],[W-1,0,0,1],[0,H-1,0,-1],[W-1,H-1,0,-1]]){if(A(u,v)<8)for(let k=1;k<H*.12;k+=3)if(A(u,v+dv*k)>200){if(du===0&&v===0||1)g++;break}
        if(ax){const d=ax.getImageData(u,v,1,1).data;if(d[0]+d[1]+d[2]<20)g+=100}}return g})
    if(m)f.push([i,m])}
  r.push(`${w}x${h}`,await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),JSON.stringify(f),[...new Set(p.errs)].map(e=>e.slice(0,70)));await p.close()}return r}]
console.log((await Promise.all(jobs.map(j=>j()))).map(x=>JSON.stringify(x,null,0)).join('\n'));await b.close()
