// calendar, autofill and long email at each size
import { createRequire } from 'module'
const { chromium } = createRequire('/')('playwright')
const out='/tmp/claude-0/s/649164153378/scratchpad/s', b=await chromium.launch(), url=process.env.URL||'http://localhost:4173/'
const long='alexandra.montgomery@northlake.aero'
async function run([w,h]){
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:w<500?2:1}),r=[w+'x'+h],errs=[];p.on('console',m=>['error','warning'].includes(m.type())&&errs.push(m.text()));p.on('pageerror',e=>errs.push(''+e))
  await p.goto(url,{waitUntil:'networkidle'});await p.evaluate(()=>{document.querySelector('.sentence').scrollIntoView({block:'center',behavior:'instant'})});await p.waitForTimeout(500)
  r.push('baseline gap px',await p.evaluate(()=>['seats','from','email'].map(i=>{const e=document.getElementById(i),bit=e.closest('.bit'),m=(el,where)=>{const s=document.createElement('span');s.style.cssText='display:inline-block;width:0;height:0';where?bit.insertBefore(s,bit.firstChild):0;const y=s.getBoundingClientRect().bottom;s.remove();return y}
    const f=e.getBoundingClientRect();return [Math.round(m(null,1)),Math.round(f.top),Math.round(f.bottom)]})))
  await p.focus('#date');await p.keyboard.press('Enter');await p.waitForTimeout(250)
  const box=()=>p.evaluate(()=>{const d=document.querySelector('#cal').getBoundingClientRect();return{whole:d.left>=0&&d.top>=0&&d.right<=innerWidth&&d.bottom<=innerHeight,size:[Math.round(d.width),Math.round(d.height)],focus:document.activeElement.getAttribute('aria-label'),past:document.querySelectorAll('#cal td[aria-disabled]').length,over:document.documentElement.scrollWidth-innerWidth}})
  r.push(await box());await p.screenshot({path:`${out}/cal-${w}.png`})
  await p.keyboard.press('ArrowLeft');r.push('past blocked',(await box()).focus)
  const seq=[];for(const k of ['ArrowDown','End','Home','PageDown','Shift+PageDown']){await p.keyboard.press(k);seq.push(k+': '+(await box()).focus)}r.push(seq)
  await p.keyboard.press('Tab');const t=[await p.evaluate(()=>document.activeElement.getAttribute('aria-label'))];r.push('tab to',t)
  await p.keyboard.press('Escape');r.push('esc',await p.evaluate(()=>[document.querySelector('#cal').open,document.activeElement.id,document.querySelector('[name=date]').value]))
  await p.keyboard.press('Enter');await p.keyboard.press('PageDown');await p.keyboard.press('Enter');await p.waitForTimeout(150)
  r.push('picked',await p.evaluate(()=>[document.querySelector('#date').textContent,document.querySelector('[name=date]').value,document.activeElement.id,document.querySelector('#date').scrollWidth<=document.querySelector('#date').clientWidth]))
  await p.fill('#seats','6');await p.fill('#from','Turin');await p.fill('#to','San Francisco');await p.fill('#email',long)
  r.push('email',await p.evaluate(()=>['to','email'].map(i=>{const e=document.getElementById(i);return[e.value.length,e.scrollWidth<=e.clientWidth,getComputedStyle(e).fontSize]})))
  const c=await p.context().newCDPSession(p);await c.send('DOM.enable');await c.send('CSS.enable');const{root}=await c.send('DOM.getDocument')
  try{for(const i of ['from','to','email']){const{nodeId}=await c.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#'+i});await c.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:i==='email'?['autofill','hover','focus']:['autofill']})}
    await p.waitForTimeout(300);r.push('autofill',await p.evaluate(()=>{const e=document.getElementById('email'),c=getComputedStyle(e);return[e.matches(':autofill'),c.boxShadow.slice(0,40),c.webkitTextFillColor,c.backgroundColor,c.fontFamily.slice(0,24)]}))}catch(e){r.push('autofill force failed '+e.message)}
  await p.screenshot({path:`${out}/auto-${w}.png`});r.push(errs);await p.close();return r}
console.log((await Promise.all([[390,844],[1440,900],[3840,2160],[844,390],[768,1024]].map(run))).map(x=>JSON.stringify(x)).join('\n'));await b.close()
