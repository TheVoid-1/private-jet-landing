import { createRequire } from 'module'
const { chromium } = createRequire('/')('playwright')
const [,, size='3840x2160', pts='0,.15,.28,.38,.47,.6,.8,1,a,b,c,d', tag=''] = process.argv
const [w,h]=size.split('x').map(Number), out='/tmp/claude-0/s/649164153378/scratchpad/s'
const b=await chromium.launch({args:['--force-color-profile=srgb']})
const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:w<500?2:1,reducedMotion:tag==='still'?'reduce':'no-preference'})
const errs=[]; p.on('console',m=>['error','warning'].includes(m.type())&&errs.push(m.text())); p.on('pageerror',e=>errs.push(String(e))); p.on('requestfailed',r=>errs.push('fail '+r.url()))
await p.goto(process.env.URL||'http://localhost:4173/',{waitUntil:'networkidle'}); await p.waitForTimeout(700)
for(const q of pts.split(',')){
  await p.evaluate(q=>{const st=document.querySelector('.stage'),L=st.offsetHeight-innerHeight
    const y=q==='a'?st.offsetHeight-innerHeight*.12:q==='b'?document.querySelector('.cabin').getBoundingClientRect().top+scrollY-innerHeight*.05:q==='e'?document.querySelector('.cabin-text').getBoundingClientRect().top+scrollY-innerHeight*.3:q==='c'?document.querySelector('.request').getBoundingClientRect().top+scrollY:q==='d'?1e9:+q*L
    scrollTo({top:y,behavior:'instant'})},q)
  await p.waitForTimeout(w>3000?900:500); await p.screenshot({path:`${out}/${w}${tag}-${q}.png`,timeout:60000})
}
console.log(size,'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),'errors',errs)
await b.close()
