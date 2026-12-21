"""Mix three Hindi voice lines with a stereo procedural score."""
import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
import subprocess
home=Path(__file__).resolve().parent
r=32000
t=np.arange(39*r)/r
rng=np.random.default_rng(2711)
def ease(x):
 x=np.clip(x,0,1)
 return x*x*(3-2*x)
def bell(start,mid,end):
 return ease((t-start)/(mid-start))*ease((end-t)/(end-mid))
def noise(lo,hi):
 y=signal.sosfilt(signal.butter(3,[lo,hi],btype="band",fs=r,output="sos"),rng.standard_normal(len(t)))
 return y/np.std(y)
def tone(f):
 return np.sin(2*np.pi*np.cumsum(np.broadcast_to(f,t.shape))/r)
def drum(start,gain):
 x=np.maximum(0,t-start)
 return gain*(np.sin(2*np.pi*(42*x+6*(1-np.exp(-38*x))))+.46*np.sin(2*np.pi*(88*x+4*(1-np.exp(-17*x))))+.15*noise(200,2200)*np.exp(-15*x))*np.exp(-4*x)*ease(x/.006)
def horn(f0):
 f=f0*(1+.004*np.sin(t*2)+.008*np.sin(t*4.1)+.026*np.exp(-((t-17)**2)))
 return sum(tone(f*k)*amp for k,amp in enumerate([0,1,.44,.32,.23,.085,.11,.08,.03]) if k)
def voice(i,start,spd):
 sr,v=wavfile.read(home/'voices'/f'{i}.wav')
 v=signal.resample(v.astype(float),int(len(v)*r/(sr*spd)))
 v=signal.sosfilt(signal.butter(2,[70,6700],fs=r,btype='band',output='sos'),v)
 v=v/(abs(v).max()+1e-9)
 if i==0:
  env=signal.sosfilt(signal.butter(2,32,fs=r,output='sos'),abs(v))
  v=v*.8+noise(700,4900)[:len(v)]*env*.68
 out=np.zeros(len(t));a=int(r*start)
 out[a:a+len(v)]=v
 return out
speech=voice(0,1.04,.8)*.78+voice(1,26.15,.825)*.88+voice(2,29.2,.84)*.93
beats=sum(drum(s,g) for s,g in [(4.5,.48),(5.4,.63),(6.3,.82),(11.6,.54),(17,.45),(21.42,.87),(25.9,.32),(33.35,.58)])
growl=(horn(43)*.13+horn(63.15)*.095+noise(26,103)*.086)*bell(9.6,17.6,21.55)
growl+=(horn(52+12*ease((t-19)/2))*.18+noise(65,430)*.08)*bell(18.9,21.35,21.65)
# A suspended, slowly opening chord for the prophecy.
chord=sum(tone(f+.22*np.sin(t*1.6+i))*.074/(1+i*.34) for i,f in enumerate([73.42,110,146.83,220,293.66,329.63,440.2]))
chorus=sum(tone(f*(1+.003*np.sin(t*5+.4*i)))*.018 for i,f in enumerate([220,221.3,330.5,439.6,659.26,883]))
base=beats+growl+chord*(bell(0,3,7.8)*.53+bell(22.4,33.5,39)*.95)+chorus*(bell(12,16,21.5)*.57+bell(29,34,38.8)*1.38)
stereo=[]
for side in [-1,1]:
 wind=noise(155,760)*(.02+.009*np.sin(.76*t+side))*(bell(0,3,8.2)+bell(9,16,21.6)+bell(23,34,39))
 wind+=noise(1300,6800)*(.021*bell(8,11,13)+.037*bell(12,16,19)+.08*bell(20,21.34,21.55)+.015*bell(23,25,27)+.022*bell(31,33,35))
 body=base+wind+speech
 echo=np.zeros(len(t))
 for delay,amp in [(.127,.18),(.23,.14),(.356,.105),(.551,.087),(.77,.074),(1.1,.044),(1.4,.023)]:
  n=int(r*(delay+.015*side));echo[n:]+=body[:-n]*amp
 stereo.append(np.tanh(1.5*(body+echo))*ease((39-t)/1.6))
wavfile.write(str(home/'mix.wav'),r,(np.stack(stereo,axis=1)*30800).astype('int16'))
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(home/'mix.wav'),'-b:a','160k',str(home.parent/'site'/'score.mp3')],check=True)
(home/'mix.wav').unlink()
