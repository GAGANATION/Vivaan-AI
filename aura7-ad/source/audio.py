import numpy as np, json, subprocess
SR=48000; DUR=31.0; N=int(SR*DUR)
rng=np.random.default_rng(4)
def t_(d): return np.arange(int(SR*d))/SR
def env(n,a=.005,r=.3):
    e=np.ones(n);ai=max(1,int(a*SR));e[:ai]=np.linspace(0,1,ai);ri=min(n,int(r*SR));e[-ri:]*=np.linspace(1,0,ri)**2;return e
def add(buf,sig,at,g=1.0):
    i=int(at*SR);j=min(len(buf),i+len(sig));
    if i<len(buf): buf[i:j]+=sig[:j-i]*g
def lp(x,a): # one-pole lowpass, a in (0,1)
    y=np.empty_like(x);acc=0.
    for i in range(len(x)): acc+=a*(x[i]-acc);y[i]=acc
    return y
def lp_fast(x,cut):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);X*=1/(1+(f/cut)**4);return np.fft.irfft(X,len(x))
def hp_fast(x,cut):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);X*=1/(1+(cut/np.maximum(f,1))**4);return np.fft.irfft(X,len(x))
nf=lambda n:440*2**((n-69)/12)

# ---------------- MUSIC: 104 BPM, F minor ----------------
mus=np.zeros(N); beat=60/104
chords=[[53,56,60,63],[49,53,56,60],[51,55,58,63],[48,52,55,58]]  # Fm7, Dbmaj7, Eb, C7-ish
def pad(notes,d):
    tt=t_(d);s=np.zeros(len(tt))
    for n in notes:
        for det in (-.07,.07): s+=np.sin(2*np.pi*nf(n+det/1)*tt*(1+det*.003))+.3*np.sin(2*np.pi*nf(n)*2*tt)
    return lp_fast(s,1800)*env(len(tt),.8,1.2)/len(notes)
bar=beat*4
k=0;tpos=0.2
while tpos<30:
    g=.16
    if 25.25<tpos<26.15: g=.0
    add(mus,pad(chords[k%4],bar*1.15),tpos,g);tpos+=bar;k+=1
# glassy plucks (arp) 1.0 - 25.2 and after landing
arp=[65,68,72,75,77,75,72,68]
i=0;tp=1.0
while tp<30.2:
    if not(25.2<tp<26.2):
        n=arp[i%8]+(12 if 17.6<tp<20.4 and i%2 else 0)
        tt=t_(.5);s=(np.sin(2*np.pi*nf(n)*tt)+.4*np.sin(2*np.pi*nf(n)*3.01*tt)*np.exp(-tt*30))*np.exp(-tt*9)
        add(mus,s,tp,.07 if tp<11.3 else .09)
    tp+=beat/2;i+=1
# drums from the drop (11.33) to 25.2: kick, clap, hats
def kick():
    tt=t_(.4);f=50+120*np.exp(-tt*28);ph=2*np.pi*np.cumsum(f)/SR;return np.sin(ph)*np.exp(-tt*7)
def clap():
    tt=t_(.25);return hp_fast(rng.standard_normal(len(tt)),900)*np.exp(-tt*22)*.5
def hat():
    tt=t_(.06);return hp_fast(rng.standard_normal(len(tt)),7000)*np.exp(-tt*80)*.25
tp=11.33;b=0
while tp<25.15:
    if b%4 in(0,2) or (b%8==7): add(mus,kick(),tp,.55)
    if b%4 in(1,3): add(mus,clap(),tp,.35)
    add(mus,hat(),tp+beat/2,.3);add(mus,hat(),tp,.18)
    tp+=beat;b+=1
# low sub on hook + the full chord & low hit on landing (26.20)
tt=t_(1.6);add(mus,np.sin(2*np.pi*42*tt)*np.exp(-tt*2.5),0.17,.7)
add(mus,pad([41,53,56,60,63,68],4.6),26.2,.32)
tt=t_(2.5);add(mus,np.sin(2*np.pi*nf(29)*tt)*np.exp(-tt*1.6),26.2,.7)
# reversed swell into the breath
sw=hp_fast(rng.standard_normal(int(SR*1.0)),400)*np.linspace(0,1,int(SR*1.0))**3;add(mus,lp_fast(sw,3000),25.2,.18)
# lift on the split (20.2)
sw=hp_fast(rng.standard_normal(int(SR*.7)),800)*np.linspace(0,1,int(SR*.7))**2;add(mus,sw,19.6,.12)

# ---------------- SFX ----------------
sfx=np.zeros(N)
def whoosh(d=.45,lo=300,hi=4000):
    n=int(SR*d);s=rng.standard_normal(n);s=hp_fast(s,lo);s=lp_fast(s,hi);e=np.sin(np.linspace(0,np.pi,n))**2;return s*e
def tickS(f=2400):
    tt=t_(.05);return np.sin(2*np.pi*f*tt)*np.exp(-tt*120)
def popS(f=900):
    tt=t_(.12);fr=f*(1+2*np.exp(-tt*60));return np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-tt*35)
def bell(notes,d=1.2,spread=.09):
    out=np.zeros(int(SR*(d+spread*len(notes))))
    for i,n in enumerate(notes):
        tt=t_(d);s=(np.sin(2*np.pi*nf(n)*tt)+.35*np.sin(2*np.pi*nf(n)*2.76*tt)*np.exp(-tt*6))*np.exp(-tt*3.2)
        j=int(i*spread*SR);out[j:j+len(s)]+=s
    return out
def done_tick():
    return bell([84,91],.5,.06)*.8
add(sfx,tickS(1800)*1.2,0.08,.6)              # power click
add(sfx,whoosh(.2,500,8000),0.0,.5)           # burst
tt=t_(.5);add(sfx,lp_fast(rng.standard_normal(len(tt)),900)*np.exp(-tt*9),0.17,.6)  # slam impact
for i in range(14): add(sfx,tickS(3000+400*(i%5))*.5,1.75+i*.09+rng.random()*.05,.25)  # sparkle on "birthday"
add(sfx,whoosh(.8,800,6000),2.85,.22)          # ribbon under wordmark
add(sfx,popS(700),4.2,.3); add(sfx,whoosh(.6,300,3000),4.5,.35)  # pulse + dive
add(sfx,whoosh(1.9,600,5000),5.1,.18)          # ribbon races round the edge
add(sfx,bell([77,84,89]),7.19,.32)             # WAKE CHIME
add(sfx,whoosh(.45,1000,6000),7.75,.2)          # circle
for i in range(3): add(sfx,popS(1100+i*180),8.3+i*.06,.18)
add(sfx,done_tick(),8.93,.3)                    # DONE TICK
add(sfx,whoosh(.5,500,5000),9.45,.25)
add(sfx,whoosh(.3,2000,9000),10.03,.25)          # anamorphic streak
for i in range(9): add(sfx,tickS(2000+i*90),10.1+i*.09,.15)  # counter
add(sfx,done_tick(),10.68,.3)
for i in range(20): add(sfx,tickS(1400+(i%6)*200),11.33+i*.032,.12)   # notification tower
add(sfx,whoosh(.75,400,5000),12.0,.3)          # sweep
add(sfx,popS(600),12.85,.25)
add(sfx,done_tick(),13.68,.32)
add(sfx,popS(800),14.55,.2);add(sfx,popS(950),16.2,.2)
# emergency: two-tone alert, lock slam
for i in range(4): tt=t_(.18);add(sfx,np.sign(np.sin(2*np.pi*(880 if i%2==0 else 660)*tt))*.25*np.exp(-tt*6),17.64+i*.22,.18)
tt=t_(.4);add(sfx,lp_fast(rng.standard_normal(len(tt)),1200)*np.exp(-tt*14),18.65,.55);add(sfx,tickS(1200),18.66,.6)
add(sfx,whoosh(.4,300,4000),18.2,.2)
add(sfx,bell([72,79],.6,.05),19.65,.2)
add(sfx,whoosh(.9,300,4000),20.1,.3)           # pull back / split
for tt_,f in [(20.68,1046),(21.34,1175),(21.90,1318),(22.40,1568)]: add(sfx,popS(f),tt_,.3)
add(sfx,whoosh(.5,500,5000),23.2,.25)
add(sfx,popS(700),23.55,.25);add(sfx,popS(900),24.36,.25)
add(sfx,whoosh(.5,200,2500),25.75,.3)           # orb drop
add(sfx,bell([65,72,77,84],1.8,.07),27.5,.35)  # SIGN-OFF CHIME (sonic button)
add(sfx,whoosh(.8,800,7000),27.5,.15)

# ---------------- VOICE (placed with breaths) ----------------
raw=subprocess.run(['ffmpeg','-v','error','-i','vo.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout
vo_src=np.frombuffer(raw,np.float32).astype(np.float64)
vo=np.zeros(N)
cuts=[(0,19.68,0.5),(19.68,22.34,0.9),(22.34,23.93,1.2),(23.93,len(vo_src)/SR,2.2)]
for a,b,off in cuts:
    seg=vo_src[int(a*SR):int(b*SR)].copy();f=int(.01*SR);seg[:f]*=np.linspace(0,1,f);seg[-f:]*=np.linspace(1,0,f)
    add(vo,seg,a+off)

# ducking: music ≥12 dB under the voice
venv=np.abs(vo);w=int(.05*SR);venv=np.convolve(venv,np.ones(w)/w,'same');speak=np.clip(venv/0.02,0,1)
speak=np.convolve(speak,np.ones(int(.15*SR))/int(.15*SR),'same')
duck=1-speak*(1-10**(-8/20))
def rms(x):return np.sqrt(np.mean(x[np.abs(x)>1e-4]**2))
vo*=0.18/rms(vo)
mus=mus/np.max(np.abs(mus))*.32*duck
sfx=sfx/np.max(np.abs(sfx))*.35
mix=vo+mus+sfx
mix=np.tanh(mix*1.1)/1.1
mix*=10**(-1.25/20)/np.max(np.abs(mix))
st=np.stack([mix,mix],1)
# tiny stereo width on music/sfx
st[:,0]+=np.roll(mus+sfx,int(.008*SR))*.05;st[:,1]-=np.roll(mus+sfx,int(.008*SR))*.05
st*=10**(-1.25/20)/np.max(np.abs(st))
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_s16le','mix.wav'],input=st.astype(np.float32).tobytes())
print('ok',len(mix)/SR)
