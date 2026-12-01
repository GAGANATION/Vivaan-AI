const {chromium}=require('playwright');const {spawn}=require('child_process');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('file:///home/user/Vivaan-AI/aura7-ad/aura7-one-glow.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','60','-c:v','mjpeg','-i','-','-i','mix_norm.wav','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart','../AURA7_One_Glow_16x9.mp4'],{stdio:['pipe','inherit','inherit']});
const N=31*60;for(let f=0;f<N;f++){const d=await p.evaluate(t=>{renderAt(t);return document.getElementById('c').toDataURL('image/jpeg',.95)},f/60);
 const buf=Buffer.from(d.split(',')[1],'base64');if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(f%300===0)console.log('frame',f)}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done')})();
