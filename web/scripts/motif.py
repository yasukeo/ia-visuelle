import math,json,sys
from shapely.geometry import LineString,Point,Polygon
from shapely.ops import unary_union,polygonize
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
# pavage 4.8.8 : octogones de cote 1 aux noeuds d'un reseau carre de pas L
L=1+math.sqrt(2); R=0.5/math.sin(math.pi/8)
def octo(cx,cy): return [(cx+R*math.cos(math.pi/8+k*math.pi/4),cy+R*math.sin(math.pi/8+k*math.pi/4)) for k in range(8)]
lines=[]
for i in range(-1,3):
  for j in range(-1,3):
    cx,cy=i*L,j*L; V=octo(cx,cy); M=[((V[k][0]+V[(k+1)%8][0])/2,(V[k][1]+V[(k+1)%8][1])/2) for k in range(8)]
    for k in range(8): lines.append(LineString([M[k],M[(k+3)%8]]))      # etoile {8/3} complete
    # carre entre 4 octogones : on prolonge les rayons
    sx,sy=cx+L/2,cy+L/2
    m=[(sx+0.5*math.cos(math.pi/4+k*math.pi/2),sy+0.5*math.sin(math.pi/4+k*math.pi/2)) for k in range(4)]
    for k in range(4):
      a=math.pi/4+k*math.pi/2
      for s in(-1,1):
        d=a+math.pi+s*math.radians(22.5); 
        t=0.5*math.sin(math.radians(45))/math.sin(math.radians(180-45-22.5))
        lines.append(LineString([m[k],(m[k][0]+t*math.cos(d),m[k][1]+t*math.sin(d))]))
P=[p for p in polygonize(unary_union([LineString([(round(x,6),round(y,6)) for x,y in l.coords]) for l in lines])) if p.area>1e-4]
cell=[p for p in P if -L/2-1e-6<=p.centroid.x<L/2-1e-6 and -L/2-1e-6<=p.centroid.y<L/2-1e-6]
from collections import Counter
key=lambda p:(round(p.area,3),round(math.hypot(p.centroid.x,p.centroid.y),2),len(p.exterior.coords)-1)
C=Counter(map(key,cell)); print(len(cell),'tesselles, aire',round(sum(p.area for p in cell)/L/L,4)); [print(k,v) for k,v in sorted(C.items(),key=lambda z:z[0][1])]
fig,ax=plt.subplots(figsize=(6,6)); ks=sorted(C,key=lambda k:k[1]); cm=plt.get_cmap('tab20')
for p in cell:
  for dx in range(-1,2):
    for dy in range(-1,2):
      x,y=p.exterior.xy; ax.fill([a+dx*L for a in x],[b+dy*L for b in y],color=cm(ks.index(key(p))%20),ec='w',lw=1)
ax.set_aspect('equal'); ax.axis('off'); fig.savefig('motif.png',dpi=90)
noms={0.707:'centre',0.037:'eclat',0.177:'pointe',0.78:'petale',0.293:'croix'}
out=[]
for p in cell:
    c=p.centroid; pts=list(p.exterior.coords)[:-1]
    if not p.exterior.is_ccw: pts=pts[::-1]
    out.append({'t':noms[round(p.area,3)],'c':[round(c.x,5),round(c.y,5)],'p':[[round(x-c.x,5),round(y-c.y,5)] for x,y in pts]})
json.dump({'maille':round(L,6),'tesselles':out},open(sys.argv[1],'w'),separators=(',',':'))
