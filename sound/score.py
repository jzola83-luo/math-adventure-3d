"""Render the five original adaptive scores. Main and rhythm cycles share one AAC clock."""
from foley import band, tau, R, rng, dest, np, Path, wave
import sys,subprocess,tempfile,json
from functools import lru_cache

# Key, metre, pulse in samples, harmony, lead, line in minor-scale degrees.
pieces={
 'merchant':(38,3,14400,[0,0,5,4,0,3,1,4],'reed',[
 [7,8,9,12,11],[10,9,8],[6,7,8,11,10],[9,8,4],
 [7,4,7,8,9],[10,12,8],[11,10,9,8],[6,4,6]]),
 'queen':(33,6,10240,[0,5,2,6,3,5,1,4],'soprano',[
 [11,12,14],[13,12,9],[11,9],[8,6,4],[7,8,10],[9,7],[8,9,8],[6,4]]),
 'collector':(36,4,21333,[0,0,1,5,3,0,5,4],'organ',[
 [7,4,7],[8,9],[11,8,6],[5,4],[3,5,7],[9,7,4],[5,8,7],[6,4]]),
 'oracle':(40,4,15360,[0,3,6,2,5,3,1,4],'glass',[
 [7,11,8,9,4],[5,8,11,12],[13,11,8,6],[4,6,9],[12,9,7,5,4],[3,7,8,10],[11,8,7,4],[6,8,6]]),
 'king':(35,4,13600,[0,5,3,4,0,6,5,4],'horn',[
 [7,7,11,10],[9,7,5],[10,9,8,7],[6,4],[7,11,14],[13,11,8,6],[12,9,7],[6,4,6]])}
scale=[0,2,3,5,7,8,10]
def degree(x):return 12*(x//7)+scale[x%7]
@lru_cache(None)
def voice(v,n,length):
    t=np.arange(length)/R;d=length/R
    f=440*2**((n-69)/12)
    a=f*tau*t
    def env(at,rel):return np.minimum(1,t/at)*np.minimum(1,(d-t)/rel)
    if v in ('bell','glass','keys','reverse','metal'):
        ratios={'bell':[1,1.506,2.01,2.38,3.04,4.18],'glass':[1,2,2.009,3.1,5.64],
        'metal':[1,1.625,2.8,5.9]}.get(v,[1,2.001,3.004,4.01,5.06,6.09])
        x=sum(np.sin(a*h)*np.exp(-t*(1.3+i*.8))/(1+i*.83) for i,h in enumerate(ratios))
        x*=env(.003,.11)
        if v=='reverse':x=x[::-1]
    elif v in ('tom','bass','snare','hiss','tick'):
        x=np.sin(a+tau*(1-np.exp(-t*37))*2.6)*np.exp(-t*6.7)
        if v=='hiss':x=band(len(t),6400,.43)*.29*np.exp(-t*15)
        elif v=='tick':x=(band(len(t),2700,.24)*.3+np.sin(a*2))*np.exp(-t*64)
        elif v=='snare':x=x*.5+band(len(t),2100,.88)*.57*np.exp(-t*13)
        else:x+=band(len(t),410,.72)*.3*np.exp(-t*33)
        x*=env(.002,.055)
    else:
        x=np.zeros_like(t)
        choir=v in ('soprano','chant')
        for j in [-1,0,1]:
            vibrato=.04 if v=='organ' else .23
            phase=a*(1+j*.0037)+np.sin(t*(29+j*2)+j)*vibrato+1.81*j
            if v in ('reed','horn','bow'):phase-=np.minimum(t,.071)*f*.089
            for h in range(1,min(17,int(9000/f))):
                if choir:
                    w=.22/h+sum(k*np.exp(-((h*f-q)/b)**2) for q,b,k in [(753,177,.66),(1160,145,.31),(2690,202,.075)])
                elif v=='organ':w={1:1,2:.71,3:.34,4:.27,6:.12,8:.16}.get(h,0)
                elif v=='reed':w=h**(-1.02)*(.52 if h%2==0 else 1)
                elif v=='horn':w=h**(-.76)*np.exp(-h*f/2400)
                else:w=h**(-1.06)
                if w:x+=np.sin(h*phase)*w
        if v=='short':x*=np.exp(-t*4.2)
        if v=='horn':x=np.tanh(x*.64)
        x*=env(min(d*.26,.245 if choir else .07 if v!='short' else .014),min(d*.36,.39))
    return x/(np.percentile(abs(x),98)+.0001)

def render(name):
    key,meter,samples,harmony,lead,line=pieces[name]
    beat=samples/R
    bars=24 if meter==3 else 16
    full=samples*meter*bars
    main=np.zeros((full,2))
    drums=np.zeros((samples*meter*4,2))
    def hit(b,n,d,g,v,pan=0,stem=False):
        data=drums if stem else main
        i=round(b*samples)%len(data)
        x=voice(v,n,round(d*samples))[:,None]*np.sqrt([1-pan,1+pan])*g
        split=min(len(x),len(data)-i)
        data[i:i+split]+=x[:split]
        data[:len(x)-split]+=x[split:]
    for bar in range(bars):
        row=bar%8;ch=harmony[row];start=bar*meter
        root=key+degree(ch)
        triad=[root+12,root+(16 if ch in [2,4,5,6] else 15),root+19]
        # Cellos, vocal pads and bass cadence.
        hit(start,root,meter+.14,.56,'bow' if name!='collector' else 'organ',.04)
        for j,n in enumerate(triad):
            hit(start+.015*j,n,meter+.38,.26 if j<2 else .21,
                {'queen':'bow','merchant':'reed','collector':'chant','oracle':'soprano','king':'chant'}[name],[-.54,.44,.12][j])
        for j in range(meter):
            t=start+j
            if name=='merchant':
                hit(t,root+(7 if j==2 else 0),.55,.6 if not j else .34,'short')
                if j:
                    for n in triad:hit(t,n+12,.32,.21,'keys',.32)
                hit(t+.53,79+j*3,.36,.056,'metal',-.72)
            if name=='queen':
                hit(t,triad[[0,1,2,1,2,0][j]]+(12 if j in [2,4] else 0),1.84,.34,'keys',.45)
                if j%3==0:hit(t,root+12,1.85,.51,'short',-.2)
            if name=='collector':
                if j==0:hit(t,root+12,4.2,.59,'bell',-.3)
                if j in (0,2,3):hit(t,triad[j%3],.58,.45,'short',.32)
                if j==3:hit(t+.5,root+7,.46,.45,'short',-.27)
            if name=='oracle':
                hit(t,90-7*(j%2),.23,.099,'tick',.76*(-1)**j)
                for k in [0,1]:hit(t+.5*k,triad[(j+k)%3]+12*k,1.34,.29,'keys',.45*(-1)**k)
                if j%2==1:hit(t-.43,triad[2]+12,1.43,.31,'reverse',-.45)
            if name=='king':
                for k in [0,.5]:hit(t+k,root+(12 if k else 0),.455,.52,'short',-.11)
                if j in [0,2]:hit(t,triad[j]+12,1.22,.35,'bow',.48)
            if j==0 or (name=='king' and j==2):hit(t,31,1.64,.88,'bass')
            if bar<4:
                hit(t,34 if j%2==0 else 41,1.24,.79 if j%2==0 else .52,'tom',.16,True)
                if j%2==1:hit(t,51,1,.46,'snare',-.27,True)
                for k in range(2):
                    hit(t+k*.5,60,.54,.15 if k==1 else .092,'hiss',.62,True)
                if j==meter-1 or (bar%2 and not j):
                    for k in [.5,.75]:hit(t+k,41+int(k*12),.65,.39,'tom',-.45,True)
        notes=line[row]
        slots={2:[0,.625],3:[0,.375,.75],4:[0,.25,.375,.75],5:[0,.25,.375,.5,.75]}[len(notes)]
        if meter==3:slots={3:[0,1/3,2/3],4:[0,1/3,.5,2/3],5:[0,1/3,.5,2/3,5/6]}[len(notes)]
        if meter==6:slots=[0,.5,2/3][:len(notes)]
        for j,deg in enumerate(notes):
            b=start+slots[j]*meter
            dur=((slots+[1])[j+1]-slots[j])*meter
            n=key+12+degree(deg)+int(ch==4 and deg==6)
            if name=='queen':n+=12
            if name=='oracle':n+=12
            hit(b,n,dur+(.84 if lead=='glass' else .12),.59 if j==0 else .45,lead,-.18)
            if bar>=8:
                hit(b,n-12 if name in ['queen','oracle'] else n+12,dur+.07,.23,'bow' if name!='merchant' else 'glass',.41)
        if row in [3,7]:
            hit(start+meter-1.5,root+19,1.5,.51,'reverse',.42)
            hit(start+meter-.5,43,.62,.71,'tom',-.4)
    for data,level in [(main,.143),(drums,.109)]:
        for k in range(2):
            ir=band(2*R,1130,1.2)*np.exp(-np.arange(2*R)/R*(1.9 if name=='collector' else 2.95))
            ir[:1280]=0
            ir*=.28/np.linalg.norm(ir)
            data[:,k]+=np.fft.irfft(np.fft.rfft(data[:,k])*np.fft.rfft(ir,len(data)),len(data))
        data[:]=np.tanh(data*level/data.std())*.94
    # Encode preroll, the main cycle, and a phase-aligned rhythm stem together.
    track=np.concatenate([np.zeros((3200,2)),main[-4800:],main,main[:3200],drums[-3200:],drums,drums[:3200]])
    track[1600:1920]=np.sin(np.arange(320)*.67)[:,None]*.88
    with tempfile.TemporaryDirectory() as folder:
        wav=Path(folder)/'master.wav'
        with wave.open(str(wav),'wb') as w:
            w.setparams((2,2,R,0,'NONE','NONE'));w.writeframes((track*32760).astype('<i2').tobytes())
        target=dest/(name+'-battle.m4a');target.unlink(missing_ok=True)
        subprocess.run(['afconvert',str(wav),str(target),'-f','m4af','-d','aac','-b','144000'],check=True)
    print(name,60/beat,full/R,flush=True)
    voice.cache_clear()
if __name__=='__main__':
    Path('sound/loops.json').write_text(json.dumps({n:[m*s*(24 if m==3 else 16)/R,m*s*4/R] for n,(_,m,s,*_) in pieces.items()},indent=1)+'\n')
    for name in sys.argv[1:] or pieces:render(name)
