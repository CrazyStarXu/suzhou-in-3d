# -*- coding: utf-8 -*-
"""水城苏州 · 程序化艺术沙盘。坐标 x 东、y 北、z 上，单位为沙盘设计单位。"""
import os,sys,random,json,struct
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,'.packages')
import numpy as np, shapely as sh, mapbox_earcut as ear
from shapely.geometry import Point,Polygon,LineString,box as rect
from shapely.geometry.polygon import orient
from math import *
from functools import lru_cache
random.seed(419)
U=random.uniform
pick=random.choice
tau=2*pi
groups={}
def group(name):
 global faces
 faces=groups.setdefault(name,[])
def tri(a,b,c,col): faces.append((a,b,c,col))
def quad(a,b,c,d,col):
 tri(a,b,c,col);tri(a,c,d,col)
def mix(c,d,t=.5):
 return ''.join('%02x'%round(int(c[i:i+2],16)*(1-t)+int(d[i:i+2],16)*t) for i in (0,2,4))
def loft(rings,col,cap=True):
 for j,(a,b) in enumerate(zip(rings,rings[1:])):
  for i in range(len(a)):
   quad(a[i-1],a[i],b[i],b[i-1],col if type(col)==str else col[j])
 if cap:
  for i in range(2,len(rings[0])):
   a,b=rings[0],rings[-1]
   tri(a[0],a[i],a[i-1],col if type(col)==str else col[0])
   tri(b[0],b[i-1],b[i],col if type(col)==str else col[-1])
def xy(x,y,u,v,a=0):return (x+cos(a)*u-sin(a)*v,y+sin(a)*u+cos(a)*v)
def box(x,y,z,w,d,h,c,a=0):
 p=[xy(x,y,i*w/2,j*d/2,a) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 loft([[(u,v,k) for u,v in p] for k in (z,z+h)],c)
def ring(x,y,z,r,n=8,a=0,ry=None):
 return [(x+r*cos(a+tau*i/n),y+(r if ry==None else ry)*sin(a+tau*i/n),z) for i in range(n)]
def cyl(x,y,z,r,h,c,n=8,R=None,a=0):
 loft([ring(x,y,z,r,n,a),ring(x,y,z+h,r if R==None else R,n,a)],c)
def rod(p,q,r,c,n=5):
 x,y,z=p;u,v,w=q;dx,dy,dz=u-x,v-y,w-z
 l=hypot(dx,dy,dz)
 if l<.0001:return
 t=atan2(dy,dx);s=sin(t);k=cos(t)
 b=[(-s*r*cos(i*tau/n)-k*dz/l*r*sin(i*tau/n),k*r*cos(i*tau/n)-s*dz/l*r*sin(i*tau/n),hypot(dx,dy)/l*r*sin(i*tau/n)) for i in range(n)]
 loft([[(X+i,Y+j,Z+m) for i,j,m in b] for X,Y,Z in (p,q)],c)
def line(P,r,c,n=5):
 for p,q in zip(P,P[1:]):rod(p,q,r,c,n)
def poly(g,z,h,c,side=None):
 if g.is_empty:return
 if g.geom_type!='Polygon':
  for p in g.geoms:poly(p,z,h,c,side)
  return
 p=orient(g,1.0);top=[];ends=[]
 for curve in [p.exterior,*p.interiors]:
  path=list(curve.coords)[:-1]
  if h:
   for i,(x,y) in enumerate(path):
    u,v=path[i-1];quad((u,v,z),(x,y,z),(x,y,z+h),(u,v,z+h),side or c)
  top+=path;ends.append(len(top))
 f=ear.triangulate_float64(np.array(top),np.array(ends,np.uint32)).reshape(-1,3)
 for i,j,k in f:
  tri((*top[i],z+h),(*top[j],z+h),(*top[k],z+h),c)
  if h:tri((*top[k],z),(*top[j],z),(*top[i],z),side or c)
def ball(x,y,z,r,c,t=1,d=1,n=6):
 a=U(0,tau)
 P=[ring(x,y,z+r*t*h,r*b,n,a+u,r*b*d) for h,b,u in [(-.88,.33,0),(-.26,.94,.42),(.48,.84,0),(.96,.32,.51)]]
 loft(P,c)
cream='fff4db';tile='344958';gold='e5b867';wood='9e4730';dark='52392c';pale='d7ded0';stone='cfbfa0'
green=['699651','548660','427760','739d56','96ad49','a2b951','387567','528959','7eab60']
autumn=['e88a37','d75930','eead37','f4bc49','c54b27']
def tree(x,y,z=.55,s=1,c=None):
 if not c:c=pick(green if U(0,1)<.87 else autumn)
 cyl(x,y,z,.12*s,s*1.5,'705239',5,.07*s)
 ball(x,y,z+1.65*s,.91*s,c,U(1,1.6))
 if s>1.13:ball(x+s*.49,y-.28*s,z+1.36*s,.65*s,mix(c,'e6cd60',.2))
def shrub(x,y,z=.53,r=.6):ball(x,y,z+.35*r,r,pick(green),.81)
def roundrect(w,d,r):return rect(-w/2+r,-d/2+r,w/2-r,d/2-r).buffer(r,quad_segs=10)
group('01 | Lacquer and brass • 漆木台座')
for w,d,r,z,h,c in [(119,75,5,-3.6,.8,'15393d'),(120,76,5.5,-2.8,.18,gold),(120.2,76.2,5.6,-2.62,1.82,'245257'),(120,76,5.5,-.8,.14,'ffd187'),(119.8,75.8,5.4,-.66,.6,'346565')]:poly(roundrect(w,d,r),z,h,c)
base=roundrect(119.6,75.6,5.35)
def oval(x,y,w,d):return Polygon([p[:2] for p in ring(x,y,0,w,56,0,d)])
def smooth(g,r):return g.buffer(r,quad_segs=6).buffer(-r,quad_segs=6)
def route(p,w):return LineString(p).buffer(w/2,quad_segs=5)
channels=[([(-41,-18),(-41,16),(-37,24),(-8,24),(-3,18),(-3,-17),(-10,-24),(-35,-24),(-41,-18)],4.1),
([(-64,33),(-56,21),(-41,10)],3.4),([(-63,-4),(-41,-4),(-29,-4),(-26,-7),(-3,-7),(6,-7),(15,-3)],3.4),
([(-61,-32),(-47,-26),(-41,-18)],4),([(-26,-43),(-26,24),(-22,41)],2.9),
([(-41,3),(-26,3),(-14,3),(-3,3)],2.3),([(-15,3),(-15,-24),(-9,-41)],2.65),
([(-53,-4),(-53,-28)],2.3),([(-3,-17),(6,-24),(10,-29),(21,-35),(34,-41)],3.4),
([(-3,18),(0,27),(0,42)],2.8),([(38,13),(39,27),(34,42)],3)]
pond=smooth(sh.union_all([oval(-15,13,6.6,3.6),oval(-11,10,3,2.8),oval(-19,16,3.2,3.4)]),1)
lake=smooth(sh.union_all([oval(31,-4,20.4,21),oval(22,-12,12,12),oval(24,9,8.3,9.7),oval(36,7,10,10),oval(39,-15,10.6,8)]),3.5)
water=smooth(sh.union_all([route(*ch) for ch in channels]+[pond,lake]),1)
islands=sh.union_all([oval(28,-5,3.7,2.3),oval(30,-3.9,2.7,1.9),oval(40,6,2.6,2),oval(18,-12,2.1,1.5),oval(-15,13,1.65,1.15)])
land=(base-water).union(islands).buffer(-.32).buffer(.32).simplify(.05)
group('02 | Jinji Lake and canals • 金鸡湖与河网')
poly(base,-.064,.064,'49aeb4')
for b,col,z in [(1.25,'63c3bd',.008),(.47,'88d4be',.016)]:
 poly(land.buffer(b).intersection(base).simplify(.06),z,0,col)
for i in range(1550):
 x,y=U(-59,59),U(-37,37)
 if not land.contains(Point(x,y)) and base.contains(Point(x,y)):
  l=U(.16,1.22); box(x,y,.021,l,U(.025,.082),.008,pick(['a2ddd2','80d5cf','d8f3de','389fad']))
group('03 | Banks • 石岸和街巷')
poly(land,-.02,.49,'e4cea2','987b59')
poly(land.buffer(-.24).simplify(.05),.469,.08,'afbd71','d2b98f')
parks=sh.union_all([rect(-24,4,-4,22),oval(-48,26,13,12),oval(-34,13,5,6),rect(-39,-22,-27,-13),lake.buffer(3)])
paved=land.buffer(-.74).difference(parks).simplify(.06)
poly(paved,.55,0,'dbd0b2')
def bridge(x,y,L=6,a=0,w=1.35,H=1.35,c=cream):
 def pt(t,d,z):return (*xy(x,y,t*L/2,d,a),z)
 def Z(t):return .57+H*(1-t*t)
 steps=14
 for j in range(steps):
  l=j*2/steps-1;r=l+2/steps
  def side(t):
   h=.08+(H+.04)*sqrt(max(0,1-(t/.68)**2))
   return [pt(t,d,z) for d,z in [(-w/2,h),(w/2,h),(w/2,Z(t)),(-w/2,Z(t))]]
  loft([side(l),side(r)],stone if j%2 else 'ddcbac',False)
  for k in [-1,1]:
   v=k*(w/2-.04)
   rod(pt(l,v,Z(l)+.35),pt(r,v,Z(r)+.35),.064,c)
   if j%2==0:rod(pt(l,v,Z(l)),pt(l,v,Z(l)+.49),.083,c,6)
   rod(pt(l,v,Z(l)),pt(r,v,Z(r)),.078,c)
forg=[(-41,1,6.8,0),(-41,-13,7.6,0),(-26,7,5.8,0),(-26,-14,6.6,0),(-26,20,5,0),(-9,3,4.8,pi/2),(-20,-7,6.3,pi/2),(-34,-4,6.2,pi/2),(-48,-4,6,pi/2),(-15,-18,5.2,0),(-3,10,7.5,0),(-3,-12,7.6,0),(-15,24,7.6,pi/2),(-34,24,7.3,pi/2),(-50,16.6,6,2.21),(-53,-16,4.8,0),(-15,13,9.2,pi/2)]
group('04 | Stone bridges • 江南拱桥')
for arg in forg:bridge(*arg)
def boat(x,y,a,s=1,sail=False):
 def P(i,j,k):return (*xy(x,y,i*s,j*s,a),.045+k*s)
 loft([[P(i*b,j*b,z) for i,j in [(-1.6,0),(-1,-.38),(1,-.38),(1.6,0),(1,.38),(-1,.38)]] for b,z in [(.77,0),(1,.31)]],cream if sail else '87442b')
 if sail:
  rod(P(0,0,.26),P(0,0,3),.04,wood)
  for f,c in [(1,'fff4da'),(-1,'ee9d45')]:
   p,q,r=P(0,0,2.91 if f==1 else 2.42),P(f*1.32,0,.46),P(.085*f,0,.46)
   tri(p,r,q,c);tri(p,q,r,c)
 else:
  box(*P(0,0,.31),1.32*s,.6*s,.49*s,'d59b51',a)
  box(*P(0,0,.8),1.55*s,.86*s,.09*s,tile,a)
  rod(P(-.8,0,.55),P(-1.94,.52,0),.033,wood)
 for f in (-1,1):rod(P(-1,f*.3,0),P(-2.15,f*.68,0),.025,'dcf6d9')
group('05 | Boats • 画舫和风帆')
for arg in [(-26,0,pi/2),(-41,-6,-pi/2),(-11,-7,0),(-15,-12,pi/2,.8),(-31,-24,0),(-3,0,pi/2),(-52,18,2.46,.8),(32,8,.29,1.4,True),(36,-12,-.42,1.53,True),(22,-5,.1,1.1,True),(26,-17,.45,1,True),(43,-4,-.1,1.1,True),(30,-9,.6,1.23)]:boat(*arg)
def roof(x,y,z,w,d,h,c=tile,a=0,elaborate=False):
 def P(i,j,k):return (*xy(x,y,i*w/2,j*d/2,a),z+k*h)
 for f in [-1,1]:
  for l,r in zip([0,.5],[.5,1]):
   def pt(t,k,dz=0):return P(k*(1-(.23 if elaborate else .035)*(1-t)),f*t,(1-t)**1.5+dz)
   p,q,u,v=pt(l,-f),pt(r,-f),pt(r,f),pt(l,f)
   quad(p,q,u,v,c);quad(v,u,q,p,c)
  rod(P(-1,f,0),P(1,f,0),.065,c,4)
  if elaborate:
   for i in [-1,1]:
    line([P(i*.77,0,1),P(i*.91,f*.6,.38),P(i*1.08,f*1.02,.32)],.09,c)
 rod(P(-1.04,0,1),P(1.04,0,1),.089,mix(c,cream,.19),5)
def home(x,y,w,d,h,a=0,z=.55,hall=False):
 def B(u,v,k,l,b,t,c):box(*xy(x,y,u,v,a),z+k,l,b,t,c,a)
 c=pick(['344250','465761','354655','46535d','2e414a','465562'])
 B(0,0,0,w,d,h,'ad422b' if hall else pick([cream,'f8f4df','f4e7cc','fffceb']))
 B(0,0,0,w+.04,d+.05,.2,'78807a')
 roof(x,y,z+h,w+.43,d+.46,min(1.24,d*.31),c,a,hall)
 for f in (-1,1):
  for i in [-1,0,1]:
   B(i*w*.29,f*d/2,h*.45,w*.176,.047,h*.37,dark if hall else '55433a')
   B(i*w*.29,f*(d/2+.025),h*.5,w*.132,.022,h*.23,pick(['f5bd62','9d9b85','70807c','c68442']) if not hall else 'ffc65e')
  if hall or h>2.1:B(0,f*d*.5,h*.41,w+.14,.55,.105,c)
 if hall or U(0,1)>.61:
  for i in [-1,1]:
   u,v=xy(x,y,i*w*.39,-d*.5-.21,a)
   cyl(u,v,z+h-.65,.14,.38,'f14e1d',7);cyl(u,v,z+h-.69,.077,.06,gold)
def eaves(x,y,z,r,h,n=8,c=tile):
 for i in range(n):
  def P(t,b,k):return (x+r*b*cos(t*tau/n),y+r*b*sin(t*tau/n),z+k*h)
  for j,l in [(i,i+.5),(i+.5,i+1)]:
   def Q(m,t):return P(m,t,(1-t)**2+.22*t**3*(m%1==0))
   for b,d in [(.07,.56),(.56,1)]:
    p,q,u,v=Q(j,b),Q(j,d),Q(l,d),Q(l,b)
    quad(p,q,u,v,c);quad(v,u,q,p,c)
   rod(Q(j,1),Q(l,1),.068,c)
  line([P(i,.02,1),P(i,.6,.32),P(i,1.07,.32)],.066,mix(c,cream,.24))
def pavilion(x,y,z,r,n=6):
 cyl(x,y,z,r,.28,stone,n);cyl(x,y,z+.28,r*.85,.13,wood,n)
 for X,Y,_ in ring(x,y,z,.72*r,n):
  cyl(X,Y,z+.38,.093,r+.16,wood)
  cyl(X,Y,z+r+.03,.14,.21,'ff512b')
 cyl(x,y,z+r+.52,r*.83,.17,wood,n)
 eaves(x,y,z+r+.63,r*1.31,r*.79,n)
 cyl(x,y,z+r*1.79+.55,.12,.44,gold,7,0)
group('06 | Tiger Hill • 虎丘山')
hill=oval(-48,26,10.7,9.3)
for i in range(7):
 poly(hill.buffer(-i*1.08).simplify(.24),.54+i*.84,.85,pick(['8da85e','91a65b','92af65']),'858c59')
 for j in range(15 if i<5 else 7):
  a=U(-pi,pi);r=U(.9,1)
  if abs(a+pi/2)>.21:tree(-48+(10.7-i*1.08)*r*cos(a),26+(9.3-i*1.08)*r*sin(a),1.33+i*.84,U(.7,1.45))
for j in range(28):box(-48,16.2+.295*j,.55+j*.21,1.57,.45,.22,stone)
group('07 | Yunyan Temple • 云岩寺塔')
x,y=-48,26
for i in range(7):
 z=6.4+i*2.19;x=-48-.127*i;y=26+.054*i;r=2.31-.132*i
 cyl(x,y,z,r,1.76,'deb17b',8,r*.98)
 for j in range(8):
  a=j*pi/4+pi/8
  X,Y=x+r*.919*cos(a),y+r*.919*sin(a)
  box(X,Y,z+.08,r*.296,.083,1.09,'674335',a+pi/2)
  cyl(x+r*.98*cos(j*pi/4),y+r*.98*sin(j*pi/4),z,.107,1.58,'f2cd91',6)
 for t,f,h,c in [(1.5,1.04,.14,'ae6f43'),(1.64,1.12,.15,'e1b179'),(1.79,1.19,.14,'994e31'),(1.93,1.23,.26,'846048')]:cyl(x,y,z+t,r*f,h,c,8,r*.96 if t>1.9 else None)
cyl(x,y,z+2.19,r,.35,'d1975f',8,r*.56)
group('08 | North Temple Pagoda • 北寺塔')
for i in range(9):
 z=.56+1.6*i;r=2.26-.116*i
 cyl(-34,13,z,r*.82,1.63,'a94224',8)
 cyl(-34,13,z+.25,r*.95,.14,gold,8)
 for j in range(8):
  a=j*pi/4+pi/8
  box(-34+r*.76*cos(a),13+r*.76*sin(a),z+.45,.5,.04,.71,dark,a+pi/2)
 eaves(-34,13,z+1.15,r*1.4,1.05)
cyl(-34,13,15.4,.35,2.42,gold,8,.03)
for j in range(5):cyl(-34,13,15.64+.31*j,.41-.05*j,.098,tile)
group('09 | Garden • 园林曲廊')
poly(pond.buffer(1.16)-pond.buffer(.65),.55,.025,'e8d6ad')
pavilion(-20.5,11,.56,1.55);pavilion(-10.3,16.9,.56,1.65,8)
home(-15.8,20,5,2.22,1.8,hall=True)
for x,y,a,L in [(-23,13,pi/2,14),(-19,6,0,8),(-7,16,pi/2,9)]:
 roof(x,y,2.04,L,1.37,.46,tile,a)
 for i in range(8):
  for f in [-1,1]:cyl(*xy(x,y,L*(i/7-.5),f*.49,a),.55,.058,1.51,wood,5)
for j in range(52):
 a=U(-pi,pi);x=-15+U(6.7,9.5)*cos(a);y=13+U(4.7,7.5)*sin(a)
 if land.contains(Point(x,y)) and all(hypot(x-X,y-Y)>r for X,Y,r in [(-20.5,11,2),(-10.3,16.9,2),(-16,20,3)]):
  if j%3:tree(x,y,.56,U(.68,1.23),pick(green+['f4a89a','f9c9bf']*3))
  else:ball(x,y,1,.74,'8b9685',1.6)
group('10 | Pan Gate • 盘门城楼')
for i in [-1,1]:
 box(-34+i*2.9,-19,.53,3.92,2.76,2.43,'8d9184')
 for j in range(6):box(-34+i*(1.38+j*.62),-20.24,2.95,.39,.32,.52,'9f9f8f')
box(-34,-19,2.3,9.8,2.77,.68,'999b87')
home(-34,-19,5.9,2.8,1.98,0,2.98,True)
home(-34,-19,4.24,2.28,1.56,0,5.46,True)
bridge(-34,-24,7.82,pi/2,2.16,1.48)
group('11 | White walls and tile roofs • 姑苏民居')
protected=sh.union_all([route([xy(x,y,u,0,a) for u in (-L*.5,L*.5)],1.95) for x,y,L,a in forg]+[hill,rect(-24.7,4,-4,22),oval(-34,13,3.9,4.5),rect(-39,-22,-28,-16),rect(-35,-32,-33,-14)])
old=(land.buffer(-.84)-protected).intersection(rect(-59,-37,-3,37))
used=[]
for j in range(20):
 y=-34.7+j*3.61
 for i in range(14):
  x=-56.56+i*4.05+U(-.43,.43)
  w,d=U(2.63,3.67),U(1.85,2.77)
  if not old.contains(rect(x-w/2,y-d/2,x+w/2,y+d/2)) or U(0,1)<.12:continue
  a=pi/2 if U(0,1)<.14 and w<3.12 else 0
  home(x,y,w,d,U(1.37,2.52),a)
  used.append(rect(x-w/2-.33,y-d/2-.28,x+w/2+.33,y+d/2+.28))
  if U(0,1)<.42:box(x+w*.38,y,.57,.12,d+.56,1.08,cream)
# Pack small dwellings alongside the water.
space=land.buffer(-.55).intersection(rect(-59,-37,-3,37))-protected-sh.union_all(used)
sh.prepare(space)
for i in range(5500):
 x,y=U(-58,-5),U(-36,36)
 if not space.contains(Point(x,y)):continue
 w,d=U(2.02,3.2),U(1.58,2.21)
 a=pick([0,0,pi/2])
 u,v=(d/2,w/2) if a else (w/2,d/2)
 g=rect(x-u,y-v,x+u,y+v)
 if space.contains(g) and not any(t.intersects(g) for t in used):
  home(x,y,w,d,U(1.27,2.42),a)
  used.append(rect(x-u-.52,y-v-.53,x+u+.52,y+v+.53))
group('12 | Alleys • 古城绿荫')
oldtrees=(land.buffer(-.35).intersection(rect(-59,-37,-3,37))-protected-sh.union_all(used))
sh.prepare(oldtrees)
for i in range(1620):
 x,y=U(-59,-3),U(-37,37)
 if oldtrees.contains(Point(x,y)):
  if U(0,1)<.63:tree(x,y,.55,U(.62,1.36))
  else:shrub(x,y,.56,U(.4,1.04))
for i in range(17):
 tree(-34+cos(i*tau/17)*3.84,13+sin(i*tau/17)*3.84,.55,U(.7,1.21))
group('13 | Gate of the Orient • 东方之门')
steel='c8dee0';glass='39809a';chrome='eaf5ec';blue='216580'
gx,gy,ga=7.1,11.8,.55
def gate(u,v,z):return (*xy(gx,gy,u,v,ga),.6+z)
box(gx,gy,.55,15,6,.4,stone,ga)
profile=[(0,6.65,2.02,2.09),(2,6.45,2.15,1.99),(8,6.23,2.55,1.84),(14,6.17,2.75,1.77),(18,6.1,2.74,1.72),(20,6.04,2.55,1.66),(21.6,5.96,2.21,1.63),(22.8,5.86,1.7,1.6),(23.55,5.78,1.06,1.57),(23.97,5.69,0,1.54),(25,5.49,0,1.49),(26,5.15,0,1.42),(26.82,4.65,0,1.35),(27.42,3.92,0,1.31),(27.63,3.29,0,1.28)]
for s in [-1,1]:
 def G(p,t,f):
  z,r,l,d=p
  return gate(s*(l+(r-l)*t),d*f*(.82+.18*sin(pi*t)),z)
 R=[]
 for p in profile:
  R.append([G(p,t/10,f) for f in [-s,s] for t in (range(11) if f==-s else range(10,-1,-1))])
 loft(R,'347893')
 for f in [-1,1]:
  for j in range(11):
   t=j*.1
   line([G(p,t,f*1.014) for p in profile],.091 if j in (0,10) else .039,chrome if j%5==0 else '93cad8',5)
  for j in range(1,55):
   z=j*.5
   a,b=next((a,b) for a,b in zip(profile,profile[1:]) if a[0]<=z<b[0])
   p=[v+(w-v)*(z-a[0])/(b[0]-a[0]) for v,w in zip(a,b)]
   line([G(p,i/5,f*1.013) for i in range(6)],.022,'80b2c1',4)
 for t in [0,1]:
  for f in [-.63,0,.63]:line([G(p,t,f) for p in profile[:10 if t==0 else 15]],.065,steel)
 for j in range(4):box(*gate(s*(.45+j*.78),0,27.55),.8,2.24,.29+j*.12,steel,ga)
group('14 | Suzhou Center • 苏州中心')
box(8,20.4,.56,14.6,5.4,2.2,'81aeb6')
for f in [-1,1]:
 def wave(i,j):
  t=i/16
  return (8+f*t*8,20.5+j*(3.1-1.34*t)-1.81*t*t,3.42+2.34*t*t-.75*j*j+.34*sin(t*pi))
 for i in range(16):
  for j in range(-4,4):
   p,q,r,s=wave(i,j/4),wave(i+1,j/4),wave(i+1,(j+1)/4),wave(i,(j+1)/4)
   quad(p,q,r,s,'94d6da');quad(s,r,q,p,'94d6da')
   rod(p,q,.045,cream,4)
   if i%2==0:rod(p,s,.045,cream,4)
def high(x,y,w,d,h,c,a=0,style=0):
 def B(u,v,k,l,b,t,color):box(*xy(x,y,u,v,a),.56+k,l,b,t,color,a)
 B(0,0,0,w+.51,d+.55,.36,stone)
 B(0,0,.36,w,d,h-.36,c)
 for i in range(1,int(h/.72)):
  B(0,0,i*.72,w+.052,d+.052,.095 if not style else .16,mix(c,chrome,.57))
 for s in [-1,1]:
  for f in [-1,1]:
   B(w*.482*s,d*.482*f,.37,.14,.14,h-.3,steel)
  if style:
   for j in [-.23,0,.23]:
    B(j*w,d*.5*s,.41,.083,.05,h-.4,steel)
 B(0,0,h,w+.11,d+.11,.19,chrome);B(0,0,h+.18,w*.68,d*.68,.38,mix(c,steel))
 if h>11:B(0,0,h+.56,w*.41,d*.45,.67,c)
group('15 | Suzhou IFS • 苏州国金中心')
ix,iy=48.5,18.4
def iring(t):
 z,r=t
 return ring(ix+.94*(z/32)**2,iy,z+.56,r,16,pi/16,1.06*r)
ip=[(0,3.29),(1.25,3.23),(4,2.96),(19,2.57),(24,2.49),(27,2.31),(29,1.98),(30.5,1.49),(31.5,1.04),(32,.77)]
loft([iring(p) for p in ip],'377997')
for i in range(16):line([iring(p)[i] for p in ip],.059 if i%4 else .125,steel)
for i in range(1,62):
 z=i*.51
 (a,r),(b,s)=next((a,b) for a,b in zip(ip,ip[1:]) if a[0]<=z<b[0])
 R=r+(s-r)*(z-a)/(b-a)
 loft([iring((z,R+.033)),iring((z+.065,R+.034))],'93c4cf',False)
cyl(ix+.94,iy,32.52,.85,.16,chrome,16)
group('16 | Lakeside city • 湖畔天际线')
blocks=[(4,26,3.6,3,10),(9,26,3.6,3,16),(14,26,3.4,3,12),(18,24,2.6,2.9,8),(23,25,3.7,3.6,10),(29,25,4.5,3.6,7),(34,25,2.9,3.6,8),(44,25,3.5,3.3,14),(49,25,3.5,3.4,18),(55,25,3.3,3,11),(54.5,17.9,3.5,3.7,15),(54.5,12,3.5,3.4,11),(50,11,3,3.4,9),(55,6.3,3.1,3.7,6),(43.5,19,2.6,3.8,9),(3,1.9,3.8,3,6),(8,2,3.1,3,4),(3,-2.1,3.4,2.5,4),(8,-2,3.2,2,3)]
for y in [33,-33,-27.7]:
 for x in range(4,58,5):
  if land.buffer(-.52).contains(rect(x-2,y-2,x+2,y+2)):blocks.append((x,y,U(2.6,3.6),U(2.6,3.2),U(2.37,7.8 if y>0 else 4.22)))
for x in [2,7,54.5]:
 for y in [-11,-16,-21]:
  if land.buffer(-1).contains(rect(x-2,y-2,x+2,y+2)):blocks.append((x,y,3,2.9,U(3,5.61)))
for x,y,w,d,h in blocks:high(x,y,w,d,h,pick(['639baa','92b9bc','6594a7','488596','507a91','c1bca8','76aab3']),0,pick([0,1]))
group('17 | Roads • 林荫大道')
roads=[[(1,29.4),(58,29.4)],[(1,-24.9),(58,-24.9)],[(1,5),(12,5)],[(57.9,34),(57.9,-33)],[(42,13),(42,29)],[(19,29),(19,19)],[(11,21.7),(56,21.7)],[(1,-30.46),(57,-30.46)]]
road=sh.union_all([route(p,1.49) for p in roads])&land.buffer(-.14)
poly(road,.562,0,'819391')
for p in roads:
 path=LineString(p)
 a=atan2(p[1][1]-p[0][1],p[1][0]-p[0][0])
 for i in range(int(path.length)):
  x,y=path.interpolate(i).coords[0]
  if road.contains(Point(x,y)):
   box(x,y,.565,.52,.047,.01,cream,a)
   if U(0,1)<.132:
    u,v=xy(x,y,0,pick([-.39,.39]),a)
    box(u,v,.579,.77,.34,.19,pick(['ec6937',cream,'eeb64d',blue]),a);box(u,v,.764,.42,.31,.13,'445564',a)
group('18 | Suzhou Eye • 苏州之眼')
fx,fy,fa=52,-3,.19
def W(u,v,k):return (*xy(fx,fy,u,v,fa),k)
box(fx,fy,.55,8.5,4.3,.56,stone,fa)
for f in [-1,1]:
 for s in [-1,1]:rod(W(0,.38*f,7.33),W(s*2.64,f*1.72,1.05),.18,chrome,8)
 def spoke(i,r):return W(r*cos(i*tau/32),f*.32,7.33+r*sin(i*tau/32))
 for i in range(32):
  rod(spoke(i,5.68),spoke(i+1,5.68),.095,chrome,6)
  rod(spoke(i,5.28),spoke(i+1,5.28),.06,chrome,5)
  rod(spoke(i,0),spoke(i,5.68),.036,steel,4)
  rod(spoke(i,5.28),spoke(i+1,5.68),.039,cream,4)
  if f==1 and i%2==0:
   u,v,z=spoke(i,5.68)
   ball(u,v,z-.26,.41,pick([wood,'e58231','238693']),1,1.36,8)
   cyl(u,v,z-.2,.393,.099,cream,8)
rod(W(0,-.84,7.33),W(0,.84,7.33),.61,gold,12)
group('19 | Islands • 湖心岛和长堤')
pavilion(28.1,-5,.56,1.35)
for x,y,r in [(30,-3.9,1.75),(40,6,1.55),(18,-12,1.13)]:
 for i in range(7):tree(x+r*cos(tau*i/7),y+r*sin(tau*i/7),.55,U(.61,1.07),pick(green+['f9b6a2']*4))
cause=[(10,-17,.62),(15,-17.4,.63),(21,-20,.64),(26,-20.26,.65),(30,-20.3,1.77),(34,-20.33,.66),(40,-19,.62),(46,-17,.62),(51,-16,.61)]
for p,q in zip(cause,cause[1:]):
 x,y,z=p;u,v,t=q
 a=atan2(v-y,u-x);L=hypot(v-y,u-x);n=ceil(L)
 for j in range(n):
  i=j/n;X=x+(u-x)*i;Y=y+(v-y)*i;Z=z+(t-z)*i
  box(X,Y,.012,.34,1.14,Z-.03,stone,a)
  if j%2==1 and z<1 and t<1:tree(*xy(X,Y,0,.45,a),Z,.64)
 for f in [-1,1]:
  rod((*xy(x,y,0,f*.6,a),z+.31),(*xy(u,v,0,f*.6,a),t+.31),.05,wood)
  for j in range(n):
   i=j/n;cyl(*xy(x+(u-x)*i,y+(v-y)*i,0,f*.6,a),z+(t-z)*i,.052,.36,wood,5)
 loft([[(*xy(X,Y,0,b,a),Z+h) for b,h in [(-.72,-.18),(.72,-.18),(.72,0),(-.72,0)]] for X,Y,Z in [p,q]],'dbb581')
group('20 | Lakefront • 滨湖绿地')
free=land.buffer(-.38).intersection(rect(-2,-37,59,37))-sh.union_all([rect(x-w/2-.43,y-d/2-.43,x+w/2+.43,y+d/2+.43) for x,y,w,d,h in blocks]+[rect(-1,6,16,23),oval(ix,iy,3.8,3.8),rect(47,-6,57,0),road, lake])
sh.prepare(free)
for i in range(1390):
 x,y=U(-2,59),U(-37,37)
 if free.contains(Point(x,y)):
  if i%4:tree(x,y,.55,U(.66,1.38))
  else:shrub(x,y,.55,U(.54,1.16))
def export():
 doc=dict(asset=dict(version='2.0',generator='Suzhou miniature / procedural geometry'),scene=0,scenes=[dict(name='姑苏水城',nodes=[])],nodes=[],meshes=[],materials=[],bufferViews=[],accessors=[],buffers=[])
 buf=bytearray()
 def acc(arr,mode,comp=5126,pos=False):
  while len(buf)%4:buf.append(0)
  entry=dict(bufferView=len(doc['bufferViews']),componentType=comp,count=len(arr),type=mode)
  if pos:entry.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
  if comp==5121:entry.update(normalized=True)
  doc['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=arr.nbytes,target=34963 if mode=='SCALAR' else 34962))
  buf.extend(arr.tobytes())
  doc['accessors'].append(entry)
  return len(doc['accessors'])-1
 @lru_cache(None)
 def rgb(c):
  return [round(255*(v/255/12.92 if v<=10 else ((v/255+.055)/1.055)**2.4)) for v in bytes.fromhex(c)]+[255]
 total=0
 for idx,(label,F) in enumerate(groups.items()):
  p=np.array([f[:3] for f in F],np.float32)[:,:,[0,2,1]].copy()
  p[:,:,2]*=-1
  N=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]);A=np.linalg.norm(N,axis=1)
  keep=A>1e-7;p=p[keep];N=(N[keep]/A[keep,None]).round(6)
  C=np.array([rgb(f[3]) for f in F],np.uint8)[keep]
  total+=len(p)
  V=np.column_stack((p.reshape(-1,3),N.repeat(3,0),C.repeat(3,0).copy().view('f4')))
  _,inds,inv=np.unique(V.view('V28').ravel(),return_index=True,return_inverse=True)
  V=V[inds]
  attr=dict(POSITION=acc(V[:,:3],'VEC3',pos=True),NORMAL=acc(V[:,3:6],'VEC3'),COLOR_0=acc(V[:,6:].copy().view('u1'),'VEC4',5121))
  ix=acc(inv.flatten().astype('u4' if len(V)>65535 else 'u2'),'SCALAR',5125 if len(V)>65535 else 5123)
  doc['scenes'][0]['nodes'].append(idx)
  doc['nodes'].append(dict(name=label,mesh=idx))
  doc['meshes'].append(dict(name=label,primitives=[dict(attributes=attr,indices=ix,material=idx)]))
  doc['materials'].append(dict(name=label,pbrMetallicRoughness=dict(metallicFactor=.09 if idx in [12,13,14,15] else 0,roughnessFactor=.31 if idx in [1,12,13,14,15] else .77)))
 while len(buf)%4:buf.append(0)
 doc['buffers'].append(dict(byteLength=len(buf)))
 J=json.dumps(doc,separators=(',',':')).encode()
 J+=b' '*(-len(J)%4)
 Path('../水城苏州.glb').write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(J)+len(buf),len(J),0x4e4f534a)+J+struct.pack('<II',len(buf),0x004e4942)+buf)
 print(len(groups),'objects',total,'triangles',len(buf),'bytes',len(used),'houses')
export()

