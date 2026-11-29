import json, wave, numpy as np, subprocess, os
SR = 48000
def decode(src, dst):
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",src,"-ac","2","-ar",str(SR),dst], check=True)
def read_wav(p):
    w=wave.open(p,'rb'); a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
    a=a.reshape(-1,w.getnchannels())
    if a.shape[1]==1: a=np.repeat(a,2,axis=1)
    return a
plan=json.load(open('vo_doubao/plan.json',encoding='utf-8'))
targets={d['id']:d['target'] for d in json.load(open('vo_doubao/targets.json',encoding='utf-8'))}
plan.sort(key=lambda p:p['id'])
N=int(22.5*SR)+SR//2; vo=np.zeros((N,2),dtype=np.float32); prev=-1
for p in plan:
    wav=os.path.join('vo_doubao',p['id']+'.wav'); decode(p['file'],wav)
    a=read_wav(wav); start=max(targets[p['id']], prev+0.12); prev=start+p['dur']
    i=int(start*SR); j=min(N,i+len(a)); vo[i:j]+=a[:j-i]
    p['start']=round(start,2)
json.dump(plan,open('vo_doubao/mixplan.json','w'),ensure_ascii=False,indent=1)
sfx=read_wav('sfx.wav'); sfx=np.pad(sfx,((0,max(0,N-len(sfx))),(0,0)))[:N]
def peak(x): return float(np.abs(x).max()) or 1e-9
vo*=10**(-3.6/20)/peak(vo); sfx*=10**(-15.3/20)/peak(sfx)
env=np.abs(vo).max(1); k=int(.08*SR); env=np.convolve(env,np.ones(k)/k,mode='same')
gate=np.clip(env/0.02,0,1); sfx*=(1-0.62*gate)[:,None]
mix=vo+sfx
if peak(mix)>10**(-1.0/20): mix*=10**(-1.0/20)/peak(mix)
t=int(.25*SR); mix[-t:]*=np.linspace(1,0,t)[:,None]
out=(np.clip(mix,-1,1)*32767).astype(np.int16)
w=wave.open('vo_doubao/mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes()); w.close()
print('last end', round(prev,2), 'peak', round(20*np.log10(peak(mix)),1))
for p in plan: print(p['id'], p['start'], p['dur'])
