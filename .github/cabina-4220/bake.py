import numpy as np, gzip,json,time
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh
t0=time.time(); s=rtcore_scene.EmbreeScene()
p=np.fromfile('P','f').reshape(-1,3)
n=np.fromfile('N','f').reshape(-1,3)
tri=np.fromfile('T','i').reshape(-1,3)
mesh=TriangleMesh(s,p,tri)
rng=np.random.default_rng(815)
def vecsize(u):return np.sqrt((u*u).sum(1))
def ray(o,d):return s.run(o.astype('f'),d.astype('f'),query="DISTANCE")
L=len(p)
def rand(l):return rng.random((l,1),dtype=np.float32)-.5
x,y,z=p.T
ox,oy,oz=n.T
o=p+n*.002
def ao():
 val=np.zeros(L,'f')
 count=86
 for i in range(count):
  # Cosine-weighted hemisphere, low-discrepancy orientations
  a=i*2.39996323
  b=(i+.5)*2/count-1
  d=n+np.float32([np.cos(a)*np.sqrt(1-b*b),np.sin(a)*np.sqrt(1-b*b),b])
  dist=ray(o,d/(vecsize(d)[:,None]+.00001))
  val+=.35*np.exp(-dist*16)+.65*np.exp(-dist*2.8)
 return 1-val/count
A=ao()
print('ao',time.time()-t0,flush=True)
bath=(x>-.12)&(z>5.34)
# Indirect light from floor and warm panels
ambient=np.where(bath[:,None],[.51,.505,.487],[.49,.395,.32])*(1+.19*oy[:,None])
light=ambient*(.082+.918*A[:,None]**2.28)
def source(pt,sz,color,power,num=10,limit=2.,spot=False):
 ids=np.flatnonzero(vecsize(p-pt)<limit)
 o1=o[ids]; n1=n[ids]
 total=np.zeros(len(ids),'f')
 for i in range(num):
  a=((i+.5)/num-.5); b=((i*.618034+.18)%1-.5)
  l=np.float32(pt)+np.float32([sz[0]*a,sz[1]*b,sz[2]*(b if sz[0] else a)])
  v=l-o1
  dist=vecsize(v)
  v/=dist[:,None]+1.e-7
  a=np.maximum(0,(v*n1).sum(1))
  ok=ray(o1,v)>dist-.004
  f=a*ok
  if spot:f*=np.maximum(0,v[:,1])**6
  total+=f/(dist**2+.32)
 light[ids]+=np.float32(color)*((total/num)*power*np.minimum(1,(limit-vecsize(p[ids]-pt))*2))[:,None]
source([-.15,1.405,-.11],[1.46,1.02,0],[.815,.965,1.16],2.18,72,5.25)
print('finestra',time.time()-t0,flush=True)
for x0,z0 in json.load(open('spots.json')):
 source([x0,2.185,z0],[.082,0,.082],([1,.88,.743] if z0>5 else [1,.644,.325]),1.06 if z0>5 else 2.155,12,2.65,True)
for z0 in [6.302,7.123]:source([1.287,1.54,z0],[0,.94,.045],[1,.88,.698],.26,16,1.49)
source([-1.05,1.338,4.23],[.214,.22,0],[1,.602,.278],.59,29,1.78)
source([1.18,1.43,1.55],[.13,.14,0],[1,.664,.35],.177,20,1.36)
source([1.15,1.35,1.55],[0,.157,.41],[1,.676,.35],.11,18,1.36)
# Filmic shoulder
light*=1-.235*np.exp(-np.maximum(0,(p[:,1:2]-.1))*5)
light*=.995+.14*(A[:,None]-.7)
s0=.694
light=np.where(light<s0,light,s0+1.55*(1-np.exp(-(light-s0)/1.55)))
light[(p[:,2]<.19)&(p[:,1]>.58)]=np.float32([.90,.89,.87])*(.55+.45*A[(p[:,2]<.19)&(p[:,1]>.58),None])
print(np.percentile(light,[5,50,95,99]),time.time()-t0,flush=True)
rgb=np.round(np.sqrt(light)*78).clip(0,127).astype(np.int16)
# 3 canali differenziali compressi
raw=np.array([rgb[:,1],rgb[:,0]-rgb[:,1],rgb[:,2]-rgb[:,1]]).astype('i1').tobytes()
open('cabina-4220/luce.bin','wb').write(gzip.compress(raw,compresslevel=9,mtime=0))
