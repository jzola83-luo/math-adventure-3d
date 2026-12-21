"""Offline Foley instrument rack. Render from ruin-city with python3 sound/foley.py."""
from pathlib import Path
import wave, json
import numpy as np
R=32000
rng=np.random.default_rng(5102)
tau=np.pi*2
dest=Path('public/score')
def write(path,x):
    with wave.open(str(path),'wb') as f:
        f.setparams((1,2,R,0,'NONE','NONE'))
        f.writeframes((np.clip(x,-1,1)*32760).astype('<i2').tobytes())

def band(n,center,spread):
    bins=np.fft.rfftfreq(n,1/R)
    w=np.exp(-.5*(np.log(np.maximum(1,bins)/center)/spread)**2)
    w[0]=0
    x=np.fft.irfft(np.fft.rfft(rng.standard_normal(n))*w,n)
    return x/max(x.std(),1.e-7)

class Cue:
    def __init__(self):
        self.x=np.zeros(6*R)
        self.n=1
    def add(self,at,x):
        i=int(R*at);n=i+len(x)
        self.x[i:n]+=x
        self.n=max(self.n,n)
    def grain(self,at,d,vol,f,end=None,attack=.003,spread=0,trem=0,decay=4):
        t=np.arange(round(R*d))/R
        u=np.clip((t-attack)/max(.001,d-attack),0,1)
        env=np.sin(1.571*np.minimum(1,t/attack))**2*(1-u)**decay
        if spread:
            x=band(len(t),f,spread)
            if end:x=x*(1-u)+band(len(t),end,spread)*u
        else:
            hz=f*((end or f)/f)**(t/d)
            x=np.sin(tau/R*np.cumsum(hz))
        if trem:env*=.63+.37*np.sin(t*tau*trem)
        self.add(at,x*vol*env)
    def clang(self,at,f,vol,d=.8,partials=(1,1.59,2.51,3.78,5.07)):
        for i,k in enumerate(partials):
            if k*f<13000:self.grain(at,d/(1+i*.18),vol/(i+1)**.94,k*f,k*f*.995,decay=3)
    def air(self,at,d,g,f=750,rise=.42):
        self.grain(at,d,g,f,f*.22,d*rise,.78,decay=2)
        self.grain(at,d,g*.76,f*.31,f*.16,d*rise,.37,decay=2)
    def thud(self,at,g,f=155):
        self.grain(at,.33,g,f,34,decay=5)
        self.grain(at,.18,g*.35,195,spread=.85)
        self.grain(at,.056,g*.17,2400,spread=.74)
    def ring(self,at,f,g):
        for i,k in enumerate([1,1.007,2.002,3.01,5.56]):
            self.grain(at,1.15,g/(i+1),f*k,attack=.009,decay=3)
    def finish(self,room=.14):
        x=self.x[:self.n]
        if room:
            t=np.arange(int(R*.74))/R
            impulse=band(len(t),950,1.14)*np.exp(-t*7)
            impulse[:920]=0
            impulse*=room/np.linalg.norm(impulse)
            n=len(x)+len(t)
            out=np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(impulse,n),n)
            out[:len(x)]+=x
            x=out[:len(x)+int(.38*R)]
        x=np.tanh(x/(np.max(abs(x))+.0001)*1.72)*.91
        x[-200:]*=np.linspace(1,0,200)
        return x

def steel(c,k):
    c.air(0,.37,.62,550+k*100,.36)
    c.air(.065,.29,.53,1800,.24)
    c.grain(.04,.33,.43,385,77,.08,.17)
    c.clang(.116,396+k*32,.16,.72)
    c.thud(.123,.36)
    if k==2:
        c.clang(.14,736,.15,1.1)
        c.air(.14,.46,.42,428,.26)

falls={'maw':123,'doctor':165,'lucien':147,'vale':392,'alistair':110,'evangeline':294,'edmund':220,'frost':587}
voices={'knight':185,'stalker':494,'sentinel':659,'warden':98,'harrier':830}

def make(key,k):
    c=Cue()
    g=c.grain
    pitch=[1,.94,1.07][k]
    if key=='lucien':steel(c,k)
    elif key=='vale':
        c.thud(0,.98,243)
        c.air(.008,.24,.46,2800,.115)
        g(.01,.24,.46,1120*pitch,235)
        for i,f in enumerate([1174,1760,2349,3520]):c.ring(.022+i*.031,f*pitch,.21)
    elif key=='evangeline':
        for j in range(2):
            t=j*.095
            c.air(t,.2,.38,1780-490*j,.19)
            c.clang(t+.025,(986-j*345)*pitch,.13,.37)
            g(t,.23,.29,810-j*175,270,.026,.12)
    elif key=='edmund':
        for j in range(3):
            c.clang(.016*j,865*pitch+j*210,.15,.091)
            g(.017*j,.05,.25,4300,spread=.54)
        g(.028,.28,.59,950*pitch,105,trem=47)
        c.thud(.034,.7,336)
        c.air(.027,.19,.16,1400,.12)
    elif key=='alistair':
        c.air(0,.456,.55,590,.16)
        g(.012,.49,.36,235*pitch,921,.053,trem=24)
        for i in range(4):c.clang(.054*i,640*pitch+i*220,.18,.28)
    elif key in ['boom','scatter','royal','grave','quake','pounce']:
        small=key=='scatter'
        bright=key in ['boom','royal','scatter']
        c.thud(.001,1.16,210*pitch)
        g(.01,.43 if small else 1.26,1,75*pitch,31,decay=3)
        g(0,.58 if small else 1.46,.77,210,48,.008,.84,decay=3)
        g(0,.28,.48,1800,500,.005,.84)
        for i in range(8 if small else 21):
            t=rng.uniform(.026,.31 if small else .76)
            g(t,rng.uniform(.05,.19),.13, rng.uniform(600,5100),spread=.34)
            if i%3==0:c.clang(t,(1220 if bright else 303)*rng.uniform(.66,1.88),.076,.38)
        if key=='royal':c.ring(.07,493,.28);c.ring(.17,740,.24)
        if key=='grave':g(.05,1.15,.42,235,775,.25,.064,11)
        if key=='quake':c.clang(.01,134,.48,1.86)
        if key=='pounce':c.air(.02,.45,.64,2103,.08)
    elif key in ['skill-lucien','skill-vale','skill-edmund','skill-evangeline','skill-alistair']:
        base={'skill-lucien':146,'skill-vale':587,'skill-edmund':391,'skill-evangeline':220,'skill-alistair':293}[key]
        c.air(0,.85,.26,630,.21)
        for i,r in enumerate([1,1.5,2,3]):
            if key=='skill-edmund':c.clang(i*.045,base*r,.24,.51)
            else:c.ring(i*.071,base*r,.22)
        if key=='skill-lucien':c.thud(.09,.64);c.clang(.07,247,.32,1.5)
        if key=='skill-evangeline':g(.07,1.26,.46,410,111,.15,.082,18)
        if key=='skill-alistair':c.thud(.07,.36)
    elif key.startswith('tell-'):
        kind=key[5:]
        base={'merchant':172,'queen':490,'collector':267,'oracle':699,'king':120}[kind]
        g(0,.77,.38,base,base*2,.55,.14,9,2)
        if kind=='merchant':
            for i in range(6):
                c.clang(i*.095,720+i*27,.105,.14)
                g(.048+i*.096,.117,.13,1230,2020,.02,.024)
        if kind=='queen':
            for i in range(11):c.air(i*.057,.096,.062+i*.009,1700,.17)
            g(.1,.69,.18,391,1390,.36,trem=23)
        if kind=='collector':
            c.clang(0,218,.32,1.015)
            for i in range(5):c.clang(.37+i*.082,310+i*97,.12,.141)
        if kind=='oracle':
            for i in [0,.31,.52,.66]:
                c.clang(i,1730,.16,.12);g(i,.053,.134,2500,spread=.38)
            c.ring(.12,880,.067)
        if kind=='king':
            for j in [1,1.02,1.5,2,3]:g(0,.83,.225/j,107*j,137*j,.35,trem=13)
            c.thud(0,.27)
    elif key=='plague':
        c.thud(0,.72);c.air(0,.43,.52,875,.14)
        for i in range(12):
            f=rng.uniform(275,1300);g(rng.uniform(.01,.28),.11,.18,f,f*1.91)
    elif key=='swarm':
        for i in range(41):
            t=rng.uniform(0,.83)
            c.air(t,.124,.11,1700,.24)
            if i%5==0:g(t,.176,.12,1840,1270,.05,.026,25)
        c.thud(.003,.32)
    elif key=='thorns':
        for i in range(6):
            t=i*.028;c.air(t,.16,.23,3300,.18)
            g(t,.27,.16,1620-i*143,261,.014,.046)
        c.thud(0,.44)
    elif key=='souls':
        c.air(0,.7,.36,1790,.07)
        for i in range(4):g(i*.061,.97,.29,615-i*70,146,.071,.075,8)
        c.clang(.027,497,.09,.826)
    elif key in ['echoStrike','rift']:
        for j in [0,.13,.27,.42]:
            g(j,.28,.37*(1-j),1240,163,trem=35)
            c.clang(j,583,.21*(1-j),.575)
        c.thud(0,.67)
        if key=='rift':g(0,.81,.24,117,2090,.087,.038)
    elif key=='judgment':
        c.thud(0,.75);c.clang(0,216,.36,1.5)
        for i in range(4):c.air(.053*i,.37,.41,850+i*265,.13)
    elif key in ['step','land','hit','crit','hurt','break']:
        c.thud(0,.78,183*pitch)
        if key in ['step','land']:
            g(.008,.151,.28,870,spread=1.14)
            c.thud(.045,.29,289)
            for i in range(7):g(rng.uniform(.014,.091),.061,.115,2350,spread=.43)
            if key=='land':c.air(.035,.41,.47,715,.15)
        elif key=='hurt':g(.015,.53,.75,257,83,.023,.33)
        else:
            c.clang(.006,386*pitch,.37,.45)
            if key=='crit':c.ring(.02,1175,.29)
            if key=='break':
                for j in range(16):c.clang(rng.uniform(.03,.41),rng.uniform(155,1356),.23,.32)
    elif key=='heart':
        for i in [0,.194]:g(i,.28,1,83-i*115,44,.031,decay=3);g(i,.221,.23,103,spread=.5)
    elif key in ['down','revive','bell','win','ready','phase']:
        notes={'down':[392,294,196],'revive':[392,587,784,988],'bell':[587,880],'win':[392,493,587,784,1174],'ready':[1220,1760],'phase':[147,220,294]}[key]
        for j,f in enumerate(notes):
            t=j*(.034 if key=='ready' else .105)
            if key=='ready':g(t,.123,.38,f)
            else:c.clang(t,f,.24,1.52,(1,2.002,2.4,3,4.13));c.ring(t,f*.5,.17)
        if key=='phase':c.thud(.12,.61)
    elif key in ['dash','wind','weather','thunder','wood','song','echo','chime']:
        if key=='dash':c.air(0,.398,.61,670,.27)
        if key=='wind':c.air(0,3.1,.3,452,.41)
        if key=='weather':
            for i in range(22):
                t=rng.uniform(.036,1.16);c.thud(t,.2);g(t,.23,.106,670,spread=.81)
        if key=='thunder':
            for i in range(8):g(i*.26,2.44,.34,77+i*6,44,.058+i*.05,.63)
            g(0,1,.14,630,spread=.9)
        if key=='wood':g(0,1.2,.4,271,165,.15,.08,17);c.thud(.81,.49)
        if key=='song':
            for i in range(4):g(.21*i,.28,.27,1620,2310,.05,trem=6)
        if key=='chime':c.clang(.01,880,.27,2.15);c.clang(.26,1320,.18,1.8)
        if key=='echo':
            for i in range(4):c.clang(.31*i,220,.3/(i+1),1.78)
    elif key in ['warn','hostile']:
        g(0,.4,.32,199 if key=='warn' else 613,543 if key=='warn' else 143,.05)
        c.air(.01,.33,.31)
    elif key=='skill-maw':
        c.thud(.015,.8,122)
        c.air(.02,.93,.28,740,.26)
        for i in range(1,7):
            g(.04,1.73,.43/i,191*i,546*i,.24,trem=6,decay=1.8)
            g(.53,1.71,.39/i,344*i,159*i,.32,trem=5,decay=2)
        c.clang(.18,221,.17,.53)
    elif key=='revert':
        c.air(0,.58,.43,1600);c.clang(.15,185,.27)
    elif key in ('maw','claw'):
        c.air(.001,.24,.42,1520*pitch,.18)
        c.thud(.06,.62,156*pitch)
        if key=='maw':c.clang(.061,371*pitch,.19,.37)
        else:
            g(.024,.34,.32,156,64,trem=31)
            if k==2:c.thud(.16,.97,106)
    elif key in ('doctor','skill-doctor'):
        c.clang(0,286,.27,.2);c.thud(.06,.49,167)
        c.air(.04,.74,.41,3350,.12)
        g(.08,.69,.32,650,125,.042,spread=.4,trem=14)
        if key=='skill-doctor':c.ring(.21,415,.31)
    elif key.startswith('fall-'):
        hero=key[5:]
        f=falls[hero]*pitch
        c.air(0,.39,.34,1150,.17)
        g(.014,.46,.43,304,69,.027,decay=2)
        c.thud(.235,.84,134)
        c.thud(.37,.22,194)
        if hero=='lucien':
            c.clang(.22,375,.38);c.clang(.36,510,.19)
        elif hero=='alistair':
            for i in range(4):c.clang(.19+i*.058,164+i*47,.29,.37)
        elif hero=='edmund':
            for i in range(7):c.clang(.1+.034*i**1.4,1200-i*105,.28,.142)
        elif hero=='frost':
            for i in range(10):c.clang(.19+i*.037,1250+(i*937)%1700,.19,.48)
        elif hero=='evangeline':
            for i in range(4):c.air(.24+i*.084,.16,.27,2900)
        else:c.air(.15,.6,.32,2600)
        for i,ratio in enumerate((1,.75,.5)):
            c.ring(.26+i*.18,f*ratio,.28-i*.034)
    elif key.startswith(('call-','strike-','vanish-')):
        action,kind=key.split('-')
        f=voices[kind]*pitch
        if action=='call':
            for i in range(2):
                g(.12*i,.26,.34,f*(1+i*.24),f*1.84,.032,trem=12)
            c.clang(.13,f*1.5,.21,.35)
        elif action=='strike':
            c.air(0,.33,.31,f*3,.16)
            if kind in ('knight','warden'):
                c.thud(.06,.75,f);c.clang(.07,f*1.65,.35,.63)
            else:g(.02,.39,.41,f*1.9,f*.45,.014,trem=19)
        else:
            c.thud(.07,.42,152)
            g(.01,.54,.32,f*1.42,f*.33,.025,trem=14)
            for i in range(4):c.clang(.034*i,f*(1+i*.51),.21,.34)
    else:raise ValueError(key)
    return c.finish(.038 if key in ['step','heart','ready'] else .21 if key in ['souls','echo','rift','grave','down'] else .112)

if __name__=='__main__':
    heroes=['lucien','vale','alistair','evangeline','edmund']
    repeat=heroes+['step','hit','crit','scatter','boom','dash']
    keys=repeat+['skill-'+h for h in heroes]+['tell-'+b for b in ['merchant','queen','collector','oracle','king']]
    keys+='plague swarm pounce thorns souls grave echoStrike rift judgment quake royal land hurt break heart down revive bell win ready phase wind weather thunder wood song echo chime warn hostile'.split()
    extra=['fall-'+h for h in falls]+[action+'-'+kind for action in ('call','strike','vanish') for kind in voices]
    extra+=['doctor','skill-doctor','maw','claw','skill-maw','revert']
    keys+=extra
    repeat+=extra
    bank=[];offset=0;index={}
    for key in keys:
        index[key]=[]
        for k in range(3 if key in repeat else 1):
            x=make(key,k)
            index[key].append([round(offset/R,6),round(len(x)/R,6)])
            bank.extend([x,np.zeros(320)])
            offset+=len(x)+320
    # A short marker outside every playable slice compensates for decoder priming.
    import tempfile,subprocess
    with tempfile.TemporaryDirectory() as tmp:
        wav=Path(tmp)/'mix.wav'
        write(wav,np.concatenate([np.zeros(1600),np.sin(np.arange(320)*.67)*.89,np.zeros(1280),*bank]))
        target=dest/'foley.m4a';target.unlink(missing_ok=True)
        subprocess.run(['afconvert',str(wav),str(target),'-d','aac','-f','m4af','-b','96000'],check=True)
    Path('sound/cues.json').write_text(json.dumps(index,indent=1)+'\n')
    print(len(keys),'cues',len(bank)//2,'takes',offset/R,'seconds')
