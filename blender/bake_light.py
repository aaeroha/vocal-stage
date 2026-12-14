"""Pack a fixture and studio probe into a fourth-root encoded 1024px lookup.
Run from the project directory with Blender 5.3 and its bundled Python.
Source studio radiance: studio.exr distributed with Blender, Greg Zaal, CC0.
"""
import bpy
import numpy as np
from pathlib import Path
import OpenImageIO as oiio
import sys
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
folder=Path(args[0] if args else 'model')
folder.mkdir(exist_ok=True,parents=True)
base=Path(bpy.utils.system_resource('DATAFILES'))/'studiolights'/'world'
im=bpy.data.images.load(str(base/'studio.exr'),check_existing=True)
w,h=im.size
radiance=np.empty(h*w*4,np.float32)
im.pixels.foreach_get(radiance)
photo=radiance.reshape(h,w,4)[:,:,:3].clip(.0001,6.0)
photo=np.roll(photo,356,axis=1)
# Angle zero points towards the audience.
a=(np.arange(w)[None,:]+.5-w/2)*2*np.pi/w
v=(np.arange(h)[:,None]+.5-h/2)*np.pi/h
y=np.sin(v)
def g(t):return np.exp(-t*t)
def rect(x,w,b):
    f=np.clip((np.abs(x)-w)/b,0,1)
    return 1-f*f*(3-2*f)
def delta(theta):
    return (a-theta+np.pi)%(np.pi*2)-np.pi
def lamp(theta,width,feather,alt,height,edge):
    return rect(delta(theta),width,feather)*rect(y-alt,height,edge)
def add(mask,c):
    global rgb
    rgb+=np.asarray(mask)[:,:,None]*np.array(c)
rgb=photo*np.array([.395,.35,.32])[None,None,:]
rgb+=np.array([.00345,.0022,.0023])
add(g((y+.66)/.32),[.053,.025,.013])
add(g((y+.76)/.065)*(.28+.72*g(delta(2.4)/.52)),[.32,.19,.096])
add(g((y+.81)/.009),[.14,.083,.061])
add(g((y+.31)/.036)*g(delta(-2.2)/1.7),[.22,.13,.079])
# Mask the stage wings in black. Reflect the sections of red fabric lit by side keys.
rgb*=1-.76*lamp(1.63,.37,.31,.05,.22,.21)[:,:,None]
add(lamp(1.59,.094,.084,.12,.34,.25)*(.45+.28*np.sin(a*43)+.19*np.sin(a*72)),[.90,.006,.003])
add(lamp(1.77,.028,.058,.27,.39,.04),[1.16,.009,.006])
add(lamp(1.204,.022,.07,-.04,.2,.24),[.34,.002,.001])
add(lamp(-2.48,.021,.04,.05,.08,.51),[.42,.009,.003])
add(lamp(-1.9,.05,.016,-.05,.48,.19),[.20,.003,.001])
# Off-camera luminous flags create alternating broad and very thin highlights.
pearl=np.array([1.,.844,.69]);amber=np.array([1.,.60,.32]);cool=np.array([.8,.89,1.])
for theta,width,feather,alt,height,edge,brightness,color in [
    (.07,.103,.08,.14,.29,.28,.59,pearl),(.156,.021,.021,.19,.17,.4,1.9,pearl),
    (.83,.15,.28,.22,.34,.34,.32,amber),(.98,.026,.032,.17,.45,.12,3.8,pearl),
    (1.43,.008,.025,.09,.43,.09,1.58,amber),
    (2.12,.016,.046,.16,.154,.36,.44,pearl),
    (2.51,.032,.06,.12,.32,.16,.23,amber),
    (2.77,.048,.125,.02,.22,.35,.14,pearl),
    (3.04,.012,.02,.012,.13,.22,.48,pearl),
    (-3.095,.019,.017,.32,.12,.35,1.63,pearl),
    (-2.92,.17,.113,.09,.15,.33,.31,pearl),
    (-2.744,.019,.018,.12,.35,.06,.86,pearl),
    (-2.13,.052,.09,.16,.26,.24,.31,cool),
    (-1.48,.045,.02,.18,.33,.16,2.4,pearl),
    (-1.62,.08,.11,.08,.37,.13,.6,amber),
    (-1.01,.066,.056,.12,.27,.23,.33,cool),
    (-.634,.049,.12,.24,.38,.16,.67,pearl),
    (-.464,.013,.028,.08,.33,.2,1.75,pearl),
    (-.21,.009,.011,-.18,.13,.18,.36,pearl),
    ]:
    add(lamp(theta,width,feather,alt,height,edge),color*brightness)
add(g((y-.67)/.16)*g(delta(-2.7)/1.35),[.76,.46,.29])
add(g((y-.78)/.031),[.51,.39,.32])
add(g((y-.88)/.082),[.14,.105,.08])
# A few very bright theatre lamps are visible in polished edges.
for az,al,diam,power in [(2.41,.63,.057,5),(-2.65,.52,.034,11),(.97,.84,.026,14),
                          (-.73,.19,.018,8),(-1.2,.2,.014,5),(2.15,.42,.03,4),(-2.,.57,.026,9)]:
    add(g(delta(az)/diam)*g((y-al)/diam),power*pearl)
# Smooth poles. Use a data PNG rather than a colour-managed diffuse image.
t=np.clip((np.abs(y)-.95)/.05,0,1)[:,:,None]
rgb=rgb*(1-t)+t*np.mean(rgb,axis=1)[:,None,:]
encoded=(255.0*np.clip(rgb/16.,0.,1.)**.25+.5).astype(np.uint8)
img=oiio.ImageOutput.create(str(folder/'radiance.png'))
assert img.open(str(folder/'radiance.png'),oiio.ImageSpec(w,h,3,oiio.UINT8))
assert img.write_image(np.ascontiguousarray(encoded[::-1]))
img.close()
print('Packed reflection probe:',w,h)
