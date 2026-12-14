"""Build a blank, unbranded theatre microphone. Local units are mm, GLB units are m.
blender -b --factory-startup --python-exit-code 1 -P blender/create_stage.py -- model
"""
from math import sin, cos, pi, sqrt
from pathlib import Path
import sys
import bpy
import bmesh

path = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
folder = Path(path[0]).resolve() if path else Path(bpy.path.abspath('//') if bpy.data.filepath else Path.home())
folder.mkdir(exist_ok=True, parents=True)
scene = bpy.data.scenes.new('Vocal Stage')
bpy.context.window.scene = scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1
H = 1520
TAU = pi*2

class Part:
    def __init__(self, name, color, metallic, rough):
        self.name, self.xyz, self.faces, self.smooth = name, [], [], []
        m = self.material = bpy.data.materials.new(name)
        m.use_nodes = True
        m.diffuse_color = (*color,1)
        p = next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
        p.inputs['Base Color'].default_value = (*color,1)
        p.inputs['Metallic'].default_value = metallic
        p.inputs['Roughness'].default_value = rough
        if name in ('Velvet','Valance') and 'Sheen Weight' in p.inputs:
            p.inputs['Sheen Weight'].default_value = .92

    def ring(self, pts):
        a = len(self.xyz)
        self.xyz.extend([(x*.001,y*.001,z*.001) for x,y,z in pts])
        return list(range(a,len(self.xyz)))

    def face(self, ids, smooth=False):
        self.faces.append(ids)
        self.smooth.append(smooth)

    def skin(self, rows, smooth=True, loop=True, closed=True):
        prev = None
        for row in rows:
            cur = self.ring(row)
            if prev is None:
                if closed: self.face(cur[::-1])
            else:
                n = len(cur)
                assert n == len(prev)
                for i in range(n if loop else n-1):
                    j = (i+1)%n
                    self.face([prev[i],prev[j],cur[j],cur[i]],smooth)
            prev = cur
        if closed: self.face(prev)

    def build(self):
        mesh = bpy.data.meshes.new(self.name+'Mesh')
        mesh.from_pydata(self.xyz, [], self.faces)
        if mesh.validate(): raise ValueError('Invalid geometry '+self.name)
        for f,s in zip(mesh.polygons,self.smooth):
            f.use_smooth = s
        if self.name=='Chrome':
            mesh.normals_split_custom_set_from_vertices(
              [surface_normals.get(i,(0,0,0)) for i in range(len(mesh.vertices))])
        mesh.materials.append(self.material)
        mesh.update()
        mesh.calc_loop_triangles()
        obj = bpy.data.objects.new(self.name,mesh)
        obj['role'] = self.name
        scene.collection.objects.link(obj)
        print(self.name, len(mesh.loop_triangles),'tris')
        return obj

chrome = Part('Chrome',(.81,.8,.785),1,.135)
satin  = Part('Satin',(.64,.62,.59),.96,.21)
mesh   = Part('Grille',(.012,.009,.008),.47,.62)
rubber = Part('Rubber',(.009,.007,.006),.02,.76)
wood   = Part('Boards',(.115,.046,.023),.06,.39)
brass  = Part('StageLip',(.36,.185,.07),.74,.35)
red    = Part('Velvet',(.211,.0023,.0065),0,.84)
parts = [chrome,satin,mesh,rubber,wood,brass,red]

def oval(n=64,p=2):
    for i in range(n):
        a = i*TAU/n
        c,s = cos(a),sin(a)
        k = (abs(c)**p+abs(s)**p)**(-1/p)
        yield c*k,s*k

def body(part, profile, z=0, p=2, n=64, y=0, flute=0):
    xy = list(oval(n,p))
    def section(h,a,b):
        for i,(u,v) in enumerate(xy):
            f = flute*(i%2*2-1)
            yield ((a+f)*u,y+(b+f)*v,z+h)
    part.skin((section(*q) for q in profile),smooth=not flute)

def turn(part, profile,n=48):
    body(part,[(h,r,r) for h,r in profile],n=n)

# Cast housing. Four curved panels around each aperture, including a rolled
# lip and the inner wall. Body coordinates: theta around the stand, z above centre.
def norm(vec):
    d=sqrt(sum(v*v for v in vec))
    return tuple(v/d for v in vec)
def sub(a,b):
    return tuple(x-y for x,y in zip(a,b))
def cross(a,b):
    x,y,z=a; u,v,w=b
    return (y*w-z*v,z*u-x*w,x*v-y*u)
def offset(a,b,d):
    return tuple(v+d*w for v,w in zip(a,b))
def radii(z):
    t=max(0,(abs(z)-31)/42)
    f=sqrt(max(.0000001,1-t*t))*(1+.012*cos(z*pi/60))
    return 43.1*f,35.6*f
def point(a,z):
    x,y=radii(z)
    c,s=cos(a),sin(a)
    k=(abs(c)**2.32+abs(s)**2.32)**(-1/2.32)
    return (x*c*k,y*s*k,z+H)
def normal(a,z):
    return norm(cross(sub(point(a+.0001,z),point(a-.0001,z)),
                      sub(point(a,z+.0002),point(a,z-.0002))))
surface_normals={}
def shell_row(points, normals):
    ids=chrome.ring(points)
    for idx,n in zip(ids,normals):
        surface_normals[idx]=n
    return ids
def join(i,j):
    for k in range(len(i)):
        m=(k+1)%len(i)
        chrome.face([i[k],i[m],j[m],j[k]],True)

# The superelliptical perforations are parameterised on the curved casting.
# The shared outer edge of adjacent cells has identical samples and normals.
def slot(q,z,width,shrink=0):
    lo=q*pi/2
    hi=lo+pi/2
    arc=38*max(.73,radii(z)[0]/43.1)
    left=lo+((5.2 if q%2==0 else 3.85)+shrink)/arc
    right=hi-((3.85 if q%2==0 else 5.2)+shrink)/arc
    def contour(u0,u1,h,rx,rz,square):
        out=[]
        for j,(sx,sy) in enumerate([(-1,-1),(1,-1),(1,1),(-1,1)]):
            ax=u0+rx if sx<0 else u1-rx
            az=z+sy*(h-rz)
            for k in range(9):
                theta=pi+(j+k/8)*pi/2
                cx,cy=cos(theta),sin(theta)
                f=max(abs(cx),abs(cy)) if square else 1
                out.append((ax+rx*cx/f,az+rz*cy/f))
            count=24 if j%2==0 else 4
            for k in range(1,count):
                t=k/count
                if j%2==0:
                    out.append((ax-sx*(u1-u0-2*rx)*t,z+sy*h))
                else:
                    out.append((ax+sx*rx,az-sy*2*(h-rz)*t))
        return out
    outside=contour(lo,hi,5.5,.124,1.9,True)
    prev=shell_row([point(a,b) for a,b in outside],[normal(a,b) for a,b in outside])
    for spread,depth,tilt in [(1.,0,0),(.59,.049,.18),(.33,.145,.49),(.14,.317,.84),(.042,.52,1.19),(0,.81,1.52),(0,2.4,1.57)]:
        curve=contour(left-spread/arc,right+spread/arc,width+spread,
                      (1.72+spread)/arc,1.56+spread,False)
        base=[point(a,b) for a,b in curve]
        pts=[];ns=[]
        for j,(a,b) in enumerate(curve):
            n=normal(a,b)
            tangent=norm(sub(base[(j+1)%len(base)],base[j-1]))
            inward=norm(cross(n,tangent))
            pts.append(offset(base[j],n,-depth))
            ns.append(norm(tuple(k*cos(tilt)+l*sin(tilt) for k,l in zip(n,inward))))
        cur=shell_row(pts,ns)
        join(prev,cur)
        prev=cur

for q in range(4):
    for center in [-33,-22,-11,0,11,22,33]:
        slot(q,center,3.54)
    slot(q,44,2.80,1.2)
    slot(q,55,2.14,3.8)

# CAPS. Match the first rim to the bottom/top cell's angular samples.
from math import tan
edges=[.124*(1-tan(j*pi/16)) for j in range(4,0,-1)]
angles=[q*pi/2+b for q in range(4) for b in
        edges+[.124+(pi/2-.248)*i/24 for i in range(25)]+[pi/2-b for b in reversed(edges[1:])]]
for pole,base in [(1,60.5),(-1,38.5)]:
    steps=18 if pole==1 else 29
    zs=[base+(72.995-base)*sin(.5*pi*i/steps) for i in range(steps+1)]
    if pole==-1:zs.reverse()
    prev=None
    for z in zs:
        curr=shell_row([point(a,z*pole) for a in angles],[normal(a,z*pole) for a in angles])
        if prev is None and pole==-1:chrome.face(curr[::-1])
        if prev is not None:join(prev,curr)
        prev=curr
    if pole==1:chrome.face(curr)

# The centre rail is part of the uncut shell. A tangent-space bevel in
# the browser avoids a second coincident skin and z-fighting near the crown.
# Mesh is recessed behind the lips, which occlude its edges.
body(mesh,[(z,radii(z)[0]-3.4,radii(z)[1]-3.4)
           for z in (-45,-39,-31,0,31,37,42,46,49,52,55,58,60)],H,2.32,144)

# U-shaped cradle, swept along a continuous rounded path.
path = [(-51,H-21,-1,0)]
for side in (-1,1):
    for i in range(29):
        a = (pi if side<0 else -pi/2)+i*pi/56
        path.append((side*15+36*cos(a),H-46+36*sin(a),cos(a),sin(a)))
path.append((51,H-21,1,0))
chrome.skin([[(x+nx*u*2.85,v*8.6,z+nz*u*2.85) for u,v in oval(32,4.5)]
             for x,z,nx,nz in path])

def spindle(part, side, pr,n=72):
    part.skin([[(side*x,side*y*r,H-26+z*r) for y,z in oval(n)] for x,r in pr])
for sign in [-1,1]:

    spindle(satin,sign,[(39,9),(42,10.8),(43.5,11),(45,11),(46,10),(50,9)])
    spindle(rubber,sign,[(46,8),(46.3,9.3),(48,9.3),(48.25,8.5)])
    spindle(chrome,sign,[(53,9),(53.6,10.5),(54.6,11.1),(57.1,11.1),(58,10.7),(58.4,9.7)])
    spindle(satin,sign,[(58.1,8.4),(58.5,9.3),(59.85,9.3),(60.55,8.4),(60.86,7.6)])
    spindle(chrome,sign,[(60.5,6.6),(60.95,6.9),(61.4,6.45),(61.5,5)])
    spindle(rubber,sign,[(61.42,3.35),(61.51,3.45),(61.53,3.35)],32)
    spindle(satin,sign,[(61.5,2.9),(61.73,2.98),(62.1,2.55)],32)
# Base, concentric stepped rims and two metal tubes.
turn(rubber,[(0,119),(1,125),(3,130),(7,130),(8,125)],96)
turn(satin,[(6,127),(7,133),(8,134),(16,134),(18,133),(19,130),(20,112),(21,108),
            (22,105),(31,105),(33,103),(34,98),(35,82),(37,68),(39,41),(41,26)],96)
turn(chrome,[(15,133),(15.3,134.5),(16.4,134.5),(17.2,133)],96)
turn(chrome,[(37,28),(39,30),(42,30),(44,27),(48,20),(51,18),(92,17),(95,15),(96,11)],64)
turn(satin,[(90,10.5),(92,11.8),(903,11.8),(905,11)])
turn(chrome,[(892,11.4),(893,14),(895,14.4),(900,14.4),(901,13.4),(944,13.4),(947,12),(950,9.6)])
turn(satin,[(901,13.2),(902,14.1),(940,14.1),(941,13)])
for z in (905,908,932,935):
    turn(rubber,[(z,14),(z+.18,14.3),(z+.85,14.3),(z+1,14)])
turn(chrome,[(947,8.8),(948,9.5),(1408,9.5),(1410,9)])
turn(satin,[(1398,9),(1400,12),(1402,13),(1411,13),(1413,12.7),
            (1427,12.7),(1429,13),(1433,13),(1437,10)])
for z in (1403,1412,1427,1431):
    turn(chrome,[(z,12.6),(z+.24,13.45),(z+1.35,13.45),(z+1.6,12.6)])

# Rolled apron front. Coordinate convention below is Three.js X / height / Z.
def stagepoint(x,h,z):return (x,-z,h)
def edge(x):return 1360-.000014*x*x
def strip(part,coords,n=72,smooth=False):
    for (z0,h0),(z1,h1) in zip(coords,coords[1:]):
        part.skin([[(x,-(edge(x)+d),h) for x in range(-7200,7201,14400//n)]
                    for d,h in ((z0,h0),(z1,h1))],smooth,False,False)
# surface front to back (normal +Z in Blender), vertical fascia bottom to top
strip(wood,[(0,0),(-4500,0)])
strip(wood,[(0,-1240),(0,0)])
for d,h,w in [(5,-12,13),(3,-38,3),(7,-165,8),(3,-184,3),(2,-846,4)]:
    strip(brass,[(d-6,h-w),(d,h-w+1),(d,h-1),(d-5,h)])
strip(wood,[(12,-147),(14,-120),(0,-117)])
strip(wood,[(11,-862),(14,-840),(0,-836)])
cabinet=Part('Cabinet',(.013,.014,.017),.12,.51)
screen=Part('SpeakerMesh',(.021,.022,.025),.6,.43)
hardware=Part('RigMetal',(.048,.046,.041),.75,.31)
wire=Part('Cable',(.009,.009,.010),.06,.57)
parts.extend((cabinet,screen,hardware,wire))
# Stage wedges. Local z increases towards the audience. All dimensions in mm.
drivers=Part('Drivers',(.025,.025,.027),.36,.41)
panel=Part('HeatSink',(.018,.019,.021),.68,.37)
jack=Part('Sockets',(.022,.035,.057),.65,.3)
parts.extend((drivers,panel,jack))
def monitor(sign):
    a=sign*.33
    def world(x,y,z):
        return stagepoint(sign*915+cos(a)*x+sin(a)*z,y,794-sin(a)*x+cos(a)*z)
    def prism(part,x0,x1,outline,smooth=False):
        part.skin([[world(x,h,z) for z,h in outline[::-1]] for x in (x0,x1)],smooth)
    def cube(part,x0,x1,y0,y1,z0,z1):
        prism(part,*sorted([x0,x1]),[(z0,y0),(z1,y0),(z1,y1),(z0,y1)])
    def plug(part,x,y,r,z0,z1,n=24):
        part.skin([[world(x+r*c,y+r*d,z) for c,d in oval(n)] for z in (z0,z1)])
    def cover(x,y,z,d,r):
        return world(x,y+(d-r)*.707107,z+(d+r)*.707107)
    # Front baffle is recessed by 61 mm. Each cone has a rolled surround,
    # cone wall and central dust cap under one continuous steel grille.
    profile=[(-215,39),(-203,15),(-187,10),(208,10),(222,25),(222,192),
             (214,212),(90,321),(72,328),(30,310),(74,270),(-166,30),(-209,58)]
    prism(cabinet,-313,313,profile)
    rim=[(-225,43),(-213,18),(-182,8),(203,8),(223,22),(223,193),
         (215,211),(90,323),(73,331),(51,327),(28,311),(-209,76)]
    for s in (-1,1):
        prism(cabinet,*sorted([s*297,s*322]),rim)
        for t in [-151,153]:
            cube(wire,s*258-25,s*258+25,0,13,t-22,t+22)
        tri=[(-27,124),(-19,117),(140,117),(149,128),(97,204),(80,208)]
        def scaled(k):return [(63+(z-63)*k,153+(y-153)*k) for z,y in tri]
        # Cut-out handle with a projecting chamfer and a recessed black well.
        for part,d,k,b,l in [(hardware,322.2,1.05,330,1.),(cabinet,330,1.,331,.89),(panel,331,.89,322.8,.76)]:
            part.skin([[world(s*ds,y,z) for z,y in scaled(ks)[::s]] for ds,ks in [(d,k),(b,l)]],False,True,False)
        prism(wire,*sorted([s*322.2,s*322.6]),scaled(.83))
        cube(hardware,s*322,s*328,127,138,4,124)
        # Recessed side socket strip, fasteners, sealed feet.
        cube(panel,s*321,s*324,26,99,-66,170)
        for z,h in [(-181,57),(185,45),(193,181),(67,296),(-58,113),(-77,34)]:
            prism(hardware,*sorted([s*322,s*326]),[(z+4.4*c,h+4.4*d) for c,d in oval(12)])
        for k,r in enumerate([16,12,10,7,5]):
            for part,rad,start,end in [(hardware,r+2,324,326),(jack if k==0 else wire,r,326,329)]:
                prism(part,*sorted([s*start,s*end]),[(-33+k*43+rad*c,62+rad*d) for c,d in oval(18)])
        rings=[(129,40),(124,18),(120,13),(115,11),(105,10),(99,15),(95,19),
               (77,30),(57,38),(46,40),(38,32),(25,27),(11,24),(1,23)]
        drivers.skin([[cover(s*147+c*r,182,-103,sn*r,depth) for c,sn in oval(56)]
                       for r,depth in rings],True,True,False)
    # Flared central compression horn above the two drivers
    drivers.skin([[cover(.83*x*c,182,-103,119+.80*v*d,depth) for c,d in oval(36,5)]
                  for x,v,depth in [(68,48,25),(64,44,12),(57,38,12),(27,18,40),(12,10,53)]],True,True,False)
    # Rounded protective grille and rubber edge rails
    grid=[(-219,60),(-215,70),(21,306),(45,321),(66,329),(78,329),(89,324),(104,311)]
    screen.skin([[world(x,h,z) for x in (-297,297)] for z,h in grid],True,False,False)
    prism(cabinet,-305,305,[(-229,47),(-213,20),(-202,20),(-185,54),(-213,81),(-222,76)],True)
    # Ribbed heat exchanger on rear, AC input, auxiliary jacks and fasteners.
    def back(part,x0,x1,y0,y1,z0,z1):cube(part,sign*x0,sign*x1,y0,y1,z0,z1)
    back(wire,-275,101,32,175,221,225)
    for k in range(46):
        x=-268+k*8
        back(panel,x,x+3.3,36,171,224,234)
    for y in [30,175]:back(hardware,-278,103,y,y+3,224,229)
    back(hardware,112,276,31,177,221,224)
    back(panel,117,272,36,172,224,226)
    for x in (126,262):
        for y in (45,162):plug(hardware,x*sign,y,3.8,225,229,12)
    for x,y,r in [(210,104,25),(151,127,14),(151,76,15)]:
        plug(hardware,sign*x,y,r+3,226,229)
        plug(jack,sign*x,y,r,229,232)
        plug(wire,sign*x,y,r*.61,232,235)
    for r,z0,z1 in [(19,233,245),(16,245,268),(13,268,277),(10,277,286)]:
        plug(wire,sign*210,104,r,z0,z1)
    for z in (247,253,259,265):plug(hardware,sign*210,104,16.7,z,z+1.6)
for side in [-1,1]:monitor(side)

# Catmull-Rom cable on the deck. Carry the tangent frame through the connector.
from mathutils import Vector
anchors=[(-9,209,-5),(-15,143,-14),(-41,92,-43),(-84,48,-93),
         (-167,13,-146),(-306,6.6,-173),(-519,6.6,-145),(-765,6.6,6),
         (-722,6.6,192),(-472,6.6,258),(-339,6.6,176),(-388,6.6,69),
         (-627,8,66),(-877,6.6,154),(-1132,6.6,213),(-1542,6.6,66),
         (-2201,6.6,-60),(-3199,6.6,252),(-4110,6.6,302),(-5850,6.6,-673),
         (-6620,6.6,-2770)]
anchors=[Vector(stagepoint(*p)) for p in anchors]
padded=[anchors[0]]+anchors+[anchors[-1]]
samples=[]
for i in range(len(anchors)-1):
    a,b,c,d=padded[i:i+4]
    for j in range(12):
        t=j/12
        pos=.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
        pos.z=max(6.6,pos.z)
        samples.append(pos)
samples.append(anchors[-1])
prev=Vector((1,0,0))
rows=[]
for i,pos in enumerate(samples):
    tangent=(samples[min(len(samples)-1,i+1)]-samples[max(0,i-1)]).normalized()
    b=tangent.cross(prev).normalized()
    prev=b.cross(tangent).normalized()
    rows.append([tuple(pos+prev*(c*6.45)+b*(s*6.45)) for c,s in oval(12)])
wire.skin(rows)
turn(wire,[(187,11.8),(189,15),(199,15),(202,11.8)],40)
# Eight warm footlights sit in low painted metal hoods.
lenses=Part('Lamps',(1.,.36,.055),.16,.22)
parts.append(lenses)
for i in range(8):
    x=(i-3.5)*1300
    for part,profile in [(cabinet,[(1,105),(17,105),(22,83),(121,91),(133,96),(142,96)]),
                         (hardware,[(119,96),(124,97),(125,96)]),
                         (lenses,[(138,90),(151,92),(154,85)])]:
        part.skin([[(x+r*c,2010+r*d,h) for c,d in oval(32)] for h,r in profile])


# Sewn folds, secondary tension ridges and a pooled hem.
def velvet_row(v):
    row = []
    for i in range(793):
        u=i/792
        x=14400*(u-.5)
        h=6300*v
        foot=(1-v)**29
        k=TAU*(u*34.7+.245*sin(27*u)+.137*sin(66*u)+.06*sin(118*u))
        phase=k+.33*sin(12*u+v*2)+.24*sin(k*.67+v*5)+.19*(1-v)*sin(1.63*k+v*2)
        phase+=foot*1.14*sin(112*u+v*70)+.14*sin(.31*k+h*.0026)
        sweep=phase+.32*sin(phase*.55)
        roll=sin(sweep)+.235*sin(2*sweep+.89)+.068*sin(3*sweep-1.1)
        amp=91+24*sin(24*u+1.6)+19*cos(k*.53)+11*(1-v)
        x+=10*sin(sweep*2+.51)+foot*(27*sin(phase+v*73)+21*cos(phase*.3+v*182))
        y=2450+amp*roll+foot*(51*sin(phase*1.8+h/37)+34*cos(h/19+.42*phase)-104)
        z=h+foot*(9*sin(2*phase)+9*cos(1.2*phase+h/34)+2)
        row.append((x,y,z))
    return row
red.skin((velvet_row((i/24)**2.23) for i in range(25)),True,False,False)

# Five overlapping swags gathering into the proscenium. Nested elliptical
# folds vary in depth and contract towards the suspension points.
swag=Part('Valance',(.277,.003,.008),0,.76)
parts.append(swag)
for j in range(-2,3):
    def drape(v):
        row=[]
        for i in range(89):
            u=i/88*2-1
            arc=max(.00001,1-u*u)**.64
            drop=1180 if j==0 else (1480 if abs(j)==1 else 1380)
            wave=TAU*(6.25*v+.027*sin(u*6+j*2))
            tuck=sin(wave)+.21*sin(2*wave+.38)
            x=2140*j+u*(1372+45*v)
            h=5460+172*v-arc*drop*(1-.79*v)+11*arc*cos(wave)
            z=-1720+(2-abs(j))*77+arc*(85-34*v+54*tuck)+16*cos(4*u)
            row.append(stagepoint(x,h,z))
        return row
    swag.skin([drape(i/76) for i in range(77)],True,False,False)

# Fly bar, clamp hardware and linked PAR fixtures. Optical origin is the centre
# of the emitting face. The local +Z in Blender becomes +Y in glTF.
from mathutils import Vector, Matrix
bridge=Part('FlyBar',(.057,.053,.048),.86,.34)
housing=Part('Projector',(.021,.022,.024),.73,.36)
optics=Part('Lens',(.54,.44,.28),.19,.25)
shutter=Part('BarnDoors',(.026,.023,.022),.58,.42)
def strut(part,p0,p1,r,n=10):
    a,b=Vector(p0),Vector(p1)
    axis=(b-a).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u).normalized()
    part.skin([[tuple(p+r*(u*c+v*d)) for c,d in oval(n)] for p in (a,b)])
def truss(a,b,r):
    strut(bridge,stagepoint(*a),stagepoint(*b),r)
for y in (4840,5100):
    for z in (-2090,-1870):
        truss((-5400,y,z),(5400,y,z),23)
for i in range(28):
    x=-5400+i*400
    truss((x,4840,-2090),(x,4840,-1870),11)
    if i<27:
        for z in (-2090,-1870):
            truss((x,4840+260*(i%2),z),(x+400,5100-260*(i%2),z),13)
    if i%3==0:
        truss((x,4840,-1980),(x,5860,-1980),12)

# Ribbed can and two heavy rolled rings around a Fresnel glass.
turn(housing,[(-464,97),(-459,121),(-442,142),(-423,146),(-395,146),
    (-383,151),(-130,151),(-110,166),(-88,166),(-82,157),(-56,157),
    (-44,176),(-33,177),(-27,172),(-16,172),(-11,166),(-10,157)],64)
for j in range(7):
    z=-376+31*j
    turn(housing,[(z,149),(z+2,161),(z+5,162),(z+10,159),(z+12,149)],48)
turn(optics,[(-11,146),(-6,149),(-2,140),(0,128)],64)
glass=optics.material.node_tree.nodes.get('Principled BSDF')
if glass and 'Emission Color' in glass.inputs:
    glass.inputs['Emission Color'].default_value=(1,.76,.46,1)
    glass.inputs['Emission Strength'].default_value=5.0
# Four flaps open away from the aperture, with rolled hinge pins and clipped tips.
for i in range(4):
    a=TAU*i/4
    def flap(x,y,z):
        return (x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z)
    strut(shutter,flap(-123,171,-19),flap(123,171,-19),10)
    blade=[(-126,0),(126,0),(148,84),(117,119),(-117,119),(-148,84)]
    shutter.skin([[flap(x,171+t*.73+h,-19+t*.64) for x,t in blade] for h in (4,0)],False)
for side in [-1,1]:
    strut(housing,(141*side,0,-245),(208*side,0,-245),36,24)
    strut(housing,(208*side,0,-245),(225*side,0,-245),21,12)

# World-axis target is shared by the three fixtures. Each focus marker is
# parented to its lens. The runtime reads the transforms, never a second rig.
focus=Vector((0,0,0))
positions=[(-3560,4410,-1810),(0,4350,-1810),(3560,4410,-1810)]
specs=[]
for i,p in enumerate(positions):
    P=Vector(stagepoint(*p))
    axis=(focus-P).normalized()
    U=Vector((0,0,1)).cross(axis).normalized()
    V=axis.cross(U).normalized()
    R=Matrix((U,V,axis)).transposed()
    pivot=P-axis*245
    # Mount the shortened forks behind the valance, just below the lower bar.
    mid=Vector((pivot.x,1980,4760))
    strut(bridge,mid,mid+Vector((0,0,117)),29)
    strut(bridge,(mid.x,1865,4840),(mid.x,2095,4840),27)
    strut(bridge,mid-U*202,mid+U*202,18)
    for sign in (-1,1):
        saddle=pivot+U*(sign*199)
        strut(bridge,saddle,mid+U*sign*199,17)
        strut(bridge,saddle,saddle+U*sign*12,43,24)
    specs.append((P,R,(focus-P).length, .206 if i==1 else .141))

parts.append(bridge)
objs=[p.build() for p in parts]
templates=[p.build() for p in (housing,shutter,optics)]
outer=[]
for i,(position,rotation,throw,angle) in enumerate(specs):
    components=templates if i==0 else [t.copy() for t in templates]
    for obj in components:
        if i:scene.collection.objects.link(obj)
        objs.append(obj)
    fixture,doors,lens=components
    fixture.name='PAR_'+str(i+1)
    fixture.location=position*.001
    fixture.rotation_mode='QUATERNION'
    fixture.rotation_quaternion=rotation.to_quaternion()
    for part in (doors,lens):
        part.parent=fixture
        part.matrix_basis=Matrix.Identity(4)
    lens.name='Optic_'+str(i+1)
    lens['slot']=i
    lens['halfAngle']=angle
    lens['throwMetres']=throw*.001
    lens['watts']=2100 if i==1 else 1550

    if i!=1:outer.append((components,rotation))

# Clip only the front of the side fixtures behind the deepest velvet fold.
# Blender -Y faces the audience. Keep the optical origins and axes intact.
for components,rotation in outer:
    normal=rotation.transposed() @ Vector((0,-1,0))
    for obj in components:
        obj.data=obj.data.copy()
        trimmed=bmesh.new()
        trimmed.from_mesh(obj.data)
        bmesh.ops.bisect_plane(trimmed,
            geom=[*trimmed.verts,*trimmed.edges,*trimmed.faces],dist=.00001,
            plane_co=normal*.055,plane_no=normal,clear_outer=True)
        trimmed.normal_update()
        trimmed.to_mesh(obj.data)
        trimmed.free()

bpy.context.view_layer.update()
for obj in objs: obj.select_set(True)
bpy.context.view_layer.objects.active=objs[0]
out = folder/'stage_mic.glb'
result = bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', use_selection=True,
   use_active_scene=True, export_yup=True,export_normals=True,export_texcoords=False,
   export_cameras=False, export_lights=False, export_animations=False, export_extras=True)
assert 'FINISHED' in result and out.exists()
print('Wrote',out,out.stat().st_size,'bytes')
def lookbook():
    """Blender lighting stays outside the GLB to keep the runtime scene lean."""
    from mathutils import Vector
    from math import radians, tan
    studio = bpy.data.collections.new('Lighting and cameras')
    scene.collection.children.link(studio)
    # The browser creates the same pair of leads with TubeGeometry.
    for sign in (-1,1):
        cv=bpy.data.curves.new('Monitor lead',type='CURVE')
        cv.dimensions='3D'
        cv.resolution_u=12
        cv.bevel_depth=.010
        cv.bevel_resolution=3
        cv.materials.append(wire.material)
        spline=cv.splines.new('BEZIER')
        coords=[(1.2045,.104,.991),(1.224,.1,1.046),(1.265,.051,1.094),(1.351,.0103,1.125),
                (1.679,.0103,1.04),(1.91,.0103,.835),(2.18,.0103,.767),
                (2.59,.0103,.807),(3.36,.0103,.62),(4.33,.0103,.275),(5.62,.0103,-1.03),
                (6.26,.0103,-2.86)]
        spline.bezier_points.add(len(coords)-1)
        for q,(x,h,z) in zip(spline.bezier_points,coords):
            q.co=stagepoint(sign*x,h,z)
            q.handle_left_type=q.handle_right_type='AUTO'
        q=spline.bezier_points[3]
        q.handle_left_type=q.handle_right_type='ALIGNED'
        q.handle_left=q.co-Vector((sign*.029,.001,0))
        q.handle_right=q.co+Vector((sign*.055,.002,0))
        studio.objects.link(bpy.data.objects.new('Stage lead',cv))
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x,scene.render.resolution_y=1600,900
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure=-.25
    def place(label,data,xyz,aim):
        obj=bpy.data.objects.new(label,data)
        studio.objects.link(obj)
        obj.location=xyz
        obj.rotation_euler=(Vector(aim)-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
        return obj
    def camera(label,x,eye,z,target,fov,cx,cy):
        data=bpy.data.cameras.new(label)
        data.type='PERSP'
        data.sensor_fit='HORIZONTAL'
        data.sensor_width=36
        data.lens=36*9/16/(2*tan(radians(fov/2)))
        data.shift_x=.5-cx
        data.shift_y=(cy-.5)*9/16
        data.clip_start=.018
        xyz=(x,-z,eye)
        cam=place(label,data,xyz,(0,0,target))
        cam.data.dof.focus_distance=sqrt(x*x+z*z+(eye-target)**2)
        return cam
    # Match the WebGL 16:9 camera gates. The audience architecture lives in theatre.js.
    views=[
        ('01 • Ложа',-6.12,5.9,11.8,1.26,46.6,.686,.524),
        ('02 • Партер',-2.35,1.04,6.6,1.61,42,.684,.524),
        ('03 • Авансцена',-.29,1.105,3.085,.707,48,.604,.524),
        ('04 • Угол сцены',4.18,1.48,.36,.95,43,.5,.5232),
        ('05 • Три четверти',.49,1.645,-.75,1.444,46,.265,.5047),
        ('06 • Исполнитель',0,1.56,-.45,1.533,37.5,.26,.491)]
    cameras=[camera(*p) for p in views]
    wide=cameras[0]
    for frame,cam in enumerate(cameras,1):
        scene.timeline_markers.new(cam.name,frame=frame).camera=cam
    scene.frame_start,scene.frame_end=1,len(views)
    scene.frame_set(1)
    scene.camera=wide
    def lamp(kind,label,loc,target,rgb,watts,width,height=.08):
        data=bpy.data.lights.new(label,kind)
        data.color=rgb
        data.energy=watts
        if kind=='SPOT':
            data.spot_size=radians(width)
            data.spot_blend=.77
            data.shadow_soft_size=height
        else:
            data.shape='RECTANGLE'
            data.size=width
            data.size_y=height
        return place(label,data,loc,target)
    for i,(lens,rot,throw,angle) in enumerate(specs):
        spot=lamp('SPOT','PAR '+str(i+1),lens*.001,(0,0,0),(1,.78,.54),
                  2100 if i==1 else 1550,angle*360/pi,.082)
        spot.data.spot_blend=.67
        # The lens is a physical emitter. The extra Cycles spot starts at
        # its surface and shares the same axis.
        spot.location+=rot @ Vector((0,0,.002))
    for i in range(8):
        x=1.30*(i-3.5)
        lamp('SPOT','Uplight '+str(i+1),(x,2.01,.16),(x,2.52,1.45),(1,.27,.15),36,24,.05)
    lamp('SPOT','02 • Свет на бархате',(2.8,-.25,3.7),(.6,2.4,.85),(1,.45,.26),620,65,.19)
    lamp('AREA','03 • Контровой',(-1.3,1.62,3.8),(0,0,1.52),(1,.76,.53),142,.88,.26)
    lamp('AREA','04 • Серебро',(-1.13,-1.47,1.84),(0,0,1.28),(.78,.89,1.),24,.135,1.82)
    lamp('AREA','05 • Бордовый рефлекс',(1.4,.85,1.72),(0,0,1.51),(1,.017,.007),6,.065,1.18)
    lamp('AREA','06 • Блик',(1.4,-.23,1.57),(0,0,1.52),(1,.71,.46),14,.17,1.86)

    # Pack the CC0 HDR studio in the .blend. Only glossy rays see the studio.
    scene.world=bpy.data.worlds.new('Theatre')
    world=scene.world
    world.use_nodes=True
    nodes=world.node_tree.nodes
    links=world.node_tree.links
    bg=next(n for n in nodes if n.type=='BACKGROUND')
    bg.inputs['Color'].default_value=(.015,.009,.006,1)
    bg.inputs['Strength'].default_value=.31
    hdr=Path(bpy.utils.system_resource('DATAFILES'))/'studiolights'/'world'/'studio.exr'
    if hdr.is_file():
        texture=nodes.new('ShaderNodeTexEnvironment')
        texture.image=bpy.data.images.load(str(hdr))
        texture.image.pack()
        texture.location=(-760,-50)
        ray=nodes.new('ShaderNodeLightPath')
        ray.location=(-760,390)
        mix=nodes.new('ShaderNodeMixRGB')
        mix.location=(-420,60)
        mix.inputs[1].default_value=(.015,.009,.006,1)
        links.new(ray.outputs['Is Glossy Ray'],mix.inputs[0])
        links.new(texture.outputs['Color'],mix.inputs[2])
        links.new(mix.outputs[0],bg.inputs['Color'])

    for part,scale,strength,depth in [(swag,(28,68,42),.2,.00052),
                                      (red,(68,49,21),.27,.00064),
                                      (wood,(2.3,68,4.1),.29,.00082),
                                      (chrome,(155,155,520),.038,.00004),
                                      (satin,(64,64,910),.19,.00006),
                                      (mesh,(588,588,588),.62,.00052)]:
        tree=part.material.node_tree
        S=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
        def node(kind,x,y):
            n=tree.nodes.new(kind)
            n.location=(x,y)
            return n
        tex=node('ShaderNodeTexCoord',-1200,0)
        transform=node('ShaderNodeVectorMath',-990,0)
        transform.operation='MULTIPLY'
        transform.inputs[1].default_value=scale
        noise=node('ShaderNodeTexNoise',-770,0)
        noise.inputs['Scale'].default_value=1.
        noise.inputs['Detail'].default_value=4.
        bump=node('ShaderNodeBump',-430,-260)
        bump.inputs['Strength'].default_value=strength
        bump.inputs['Distance'].default_value=depth
        link=tree.links.new
        link(tex.outputs['Object'],transform.inputs[0])
        link(transform.outputs['Vector'],noise.inputs['Vector'])
        link(noise.outputs['Fac'],bump.inputs['Height'])
        link(bump.outputs['Normal'],S.inputs['Normal'])
        if part in (red,wood):
            ramp=node('ShaderNodeValToRGB',-460,160)
            defaults=S.inputs['Base Color'].default_value[:3]
            for stop,level in zip(ramp.color_ramp.elements,[.22,1.48]):
                stop.color=(*[x*level for x in defaults],1.)
            link(noise.outputs['Fac'],ramp.inputs['Fac'])
            link(ramp.outputs['Color'],S.inputs['Base Color'])
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D' and area.spaces.active.region_3d:
                space=area.spaces.active
                space.clip_start=.008
                space.camera=wide
                space.region_3d.view_perspective='CAMERA'
                space.overlay.show_overlays=False
                space.shading.color_type='MATERIAL'

lookbook()
if '--blend' in sys.argv and bpy.app.background:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'stage_mic.blend'),compress=True)
