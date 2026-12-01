const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file:///home/user/Vivaan-AI/aura7-ad/aura7-one-glow.html');await p.waitForTimeout(800);
const ts=process.argv.slice(2).map(Number);
for(const t of ts){const d=await p.evaluate(t=>{renderAt(t);return document.getElementById('c').toDataURL('image/jpeg',.8)},t);
require('fs').writeFileSync(`s_${t}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
console.log(errs.join('\n')||'no errors');await b.close()})();
