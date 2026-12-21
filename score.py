"""The Hollow Meridian · original cyclic score. Render with NumPy and macOS afconvert."""
import numpy as np, wave,subprocess,tempfile
from pathlib import Path
out=Path('public/score');out.mkdir(exist_ok=True)
R=32000
rng=np.random.default_rng(441)
def tone(at,n,dur,g,voice='keys',pan=0):
    i=int(at*R)%length
    t=np.arange(int(R*dur))/R
    f=440*2**((n-69)/12)
    a=np.pi*2*f*t
    if voice=='drum':
        v=np.sin(2*np.pi*(f*t+3*(1-np.exp(-t*46))))*np.exp(-6*t)+rng.normal(0,.4,len(t))*np.exp(-37*t)
    elif voice=='air':
        v=rng.normal(0,.26,len(t))*np.exp(-6*t)
        v[1:]-=v[:-1]*.86
    elif voice=='choir' or voice=='bow':
        v=np.zeros_like(t)
        for detune in [-.003,.003,0]:
            phase=a*(1+detune)+rng.uniform(-3,3)+.094*np.sin(t*32+detune*400)
            for h in range(1,10 if voice=='bow' else 5):
                v+=np.sin(h*phase)*(.45/h**1.29)
        v*=np.minimum(1,t/(.065 if voice=='bow' else .47))*np.minimum(1,(dur-t)/min(.64,dur*.5))
    else:
        v=sum(np.sin(a*h*(1+h*h*.000048))*weight*np.exp(-t*(1.17+h*.64)) for h,weight in [(1,1),(2,.41),(3,.22),(4,.12),(5,.06),(7,.045)])
        if voice=='glass':v+=np.sin(a*2.705)*.27*np.exp(-t*1.1)+np.sin(a*1.002)*np.exp(-t*.72)*.6
    v*=g*np.minimum(1,t*240)*np.minimum(1,(dur-t)*22)
    v=v[:,None]*np.sqrt([1-pan,1+pan])
    front=min(length-i,len(v))
    track[i:i+front]+=v[:front];track[:len(v)-front]+=v[front:]
chords=[[38,53,57,62,64],[34,53,57,62,65],[41,53,57,60,65],[36,52,55,60,62],[31,50,53,58,62],[33,52,55,61,64],[38,50,53,57,62],[33,52,57,61,67]]
motifs=[[74,76,77,81,79,76,74,72],[69,74,77,76,74,72,69,65],[81,84,86,81,79,77,76,72],[62,69,65,64,61,57,60,62],[77,81,86,84,81,79,76,74],[62,65,69,74,72,69,67,64],[74,69,77,76,73,69,65,64]]
for idx,name in enumerate(['cathedral','market','gardens','crypt','heights','combat','king']):
    beat=60/[76,99,70,60,94,126,139][idx]
    beats=3 if idx in (1,4) else 4
    length=round(24*beats*beat*R);track=np.zeros((length,2))
    for bar in range(24):
        start=bar*beats*beat
        pos=bar%8
        c=chords[[0,1,2,3,4,0,1,5,6,3,1,2,4,1,5,7,0,2,3,4,1,4,7,5][bar]]
        for j,n in enumerate(c[:4]):
            tone(start,n,beat*(beats+.56),.27 if j==0 else .119,'choir' if idx<5 else 'bow',[-.08,-.42,.55,.14][j])
        seq=[1,3,2,4,3,2,1,2] if idx%2==0 else [2,1,3,2,4,3,1,4]
        for j in range(beats*2):
            if idx==3 and j%3:continue
            tone(start+beat*j*.5+rng.random()*.014,c[seq[j]]+(12 if idx==2 else 0),beat*2.6,.066 if j%2 else .105,'keys',.42*np.sin(j))
        melody=motifs[idx]
        if pos not in (3,7):
            for k,o in enumerate([0,1.5,2] if pos%2==0 else [.5,1.5]):
                n=melody[(pos*3+k+bar//8*2)%8]
                if pos%2:n=min([p+oct for p in c[1:] for oct in (0,12,24)],key=lambda v:abs(n-v))
                tone(start+o*beat,n,2.1,.14 if k else .186,'glass' if idx in (0,2,3,4) else 'keys',-.21)
        if bar>=8 and pos%2==0:
            tone(start,c[3]+(12 if idx==2 else 0),beat*beats*1.65,.14,'bow',.36)
        if idx in (1,4,5,6):
            for j in range(beats):
                at=start+beat*j
                if not j or idx>4:tone(at,34 if j==0 else 40,.74,.37 if idx>4 else .16,'drum')
                tone(at+beat*.5,60,.26,.058 if idx>4 else .025,'air',.42)
                if idx>=5:
                    for sub in [0,.5]:tone(at+sub*beat,c[0]+(12 if sub else 0),beat*.47,.31,'bow')
                    if idx==6 and j in (1,3):tone(at,49,.41,.28,'drum')
        if idx==3 or idx==6:tone(start,c[0]+12,3,.19,'glass')
    # Wrap reverb tails over the start for gapless loop boundaries.
    wet=np.zeros_like(track)
    for channel in range(2):
        ir=rng.normal(0,1,2*R)*np.exp(-np.arange(2*R)/(R*.42));ir[:1200]=0
        ir/=np.linalg.norm(ir)
        wet[:,channel]=np.fft.irfft(np.fft.rfft(track[:,channel])*np.fft.rfft(ir,length),n=length)
    track+=wet*.31
    track=np.tanh(track*.155/np.std(track))*.94
    with tempfile.TemporaryDirectory() as folder:
        path=folder+'/master.wav'
        with wave.open(path,'wb') as w:
            w.setparams((2,2,R,0,'NONE','NONE'));w.writeframes((track*32767).astype('<i2').tobytes())
        dest=out/(name+'.m4a');dest.unlink(missing_ok=True)
        subprocess.run(['afconvert',path,str(dest),'-f','m4af','-d','aac','-b','128000'],check=True)
    print(name,length/R,np.max(abs(track)),flush=True)
