import * as T from 'three'

// Static geometry is built once, with a baked lantern gradient per profile.
// The palette here and the stage shaders both use display-referred colours.
const gold=[.78,.5,.24],bronze=[.42,.235,.12],oak=[.245,.113,.065],
      red=[.46,.052,.04],wine=[.22,.034,.027],dark=[.058,.031,.028]
const gain=(c,k)=>c.map(x=>x*k)
const {PI,sin,cos,exp,pow}=Math
function batch(scene,layer,fog,name){
  const vertices=[],colors=[],indices=[]
  function quad(a,b,c,d,ca,cb=ca,cc=ca,cd=cb){
    const i=vertices.length/3
    vertices.push(...a,...b,...c,...d)
    colors.push(...ca,...cb,...cc,...cd)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  // Loft a moulding along a path with the outward normal in its second column.
  function mould(path,profile){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i]
      const pt=([x,y,z,u,v,w],[r,h])=>[x+u*r,y+v*r+h,z+w*r]
      for(let j=1;j<profile.length;j++){
        const k=profile[j-1],l=profile[j]
        quad(pt(a,k),pt(a,l),pt(b,l),pt(b,k),
          gain(k[2],a[6]??1),gain(l[2],a[6]??1),gain(l[2],b[6]??1),gain(k[2],b[6]??1))
      }
    }
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const material=new T.ShaderMaterial({
      vertexColors:true,side:T.DoubleSide,
      uniforms:{house:scene.userData.house,energy:{value:1},fogDensity:{value:fog.density},mist:{value:fog.color}},
      vertexShader:`
        varying vec3 tint;
        varying vec3 pos;
        void main(){
          pos=position;
          tint=color;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 tint;
        varying vec3 pos;
        uniform vec3 mist;
        uniform float house,energy;
        uniform float fogDensity;
        void main(){
          vec3 ray=pos-cameraPosition;
          float d=length(ray)*fogDensity;
          float fog=1.-exp(-d*d);
          float speck=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
          gl_FragColor=vec4(mix(tint*energy,mist,fog)*(.195+.805*house)+speck*.009,1.);
        }`
    })
    const obj=new T.Mesh(geo,material)
    obj.name=name;obj.layers.set(layer)
    scene.add(obj)
    return obj
  }
  return {quad,mould,finish}
}

// The fronts pivot around the lower grille edge, so adjacent cabinets
// stay coupled while the lower sections aim down into the stalls.
function lineArray(quad,sign){
  const black=[.035,.029,.03],rim=[.20,.17,.15],steel=[.35,.305,.25]
  const grill=[.116,.101,.098],shade=[.056,.047,.048]
  const yaw=-sign*.24
  let y=5.03,z=-.38,angle=0
  const p=(u,v,w)=>{
    const d=w*cos(angle)+v*sin(angle)
    return [sign*5.58+u*cos(yaw)+d*sin(yaw),y+v*cos(angle)-w*sin(angle),z+d*cos(yaw)-u*sin(yaw)]
  }
  function face(a,b,t,h,d,upper,lower=upper){
    quad(p(a,t,d),p(b,t,d),p(b,h,d),p(a,h,d),upper,upper,lower,lower)
  }
  function box(a,b,t,h,d,f,front,side){
    face(a,b,t,h,f,front,side)
    face(a,b,t,h,d,black)
    for(const x of [a,b])quad(p(x,t,d),p(x,t,f),p(x,h,f),p(x,h,d),side,front,side,black)
    for(const v of [t,h])quad(p(a,v,d),p(b,v,d),p(b,v,f),p(a,v,f),black,side,side,black)
  }
  for(const s of [-1,1]){
    for(const depth of [-.42,-.07])box(s*.34-.011,s*.34+.011,2.7,.07,depth-.012,depth+.012,steel,shade)
  }
  box(-.456,.456,.088,.008,-.49,0,rim,black)
  for(let i=0;i<8;i++){
    angle=.025+.008*i*i
    const h=.255
    box(-.444,.444,0,-h,-.47,0,rim,shade)
    face(-.402,.402,-.009,-h+.009,.003,black)
    face(-.39,.39,-.02,-h+.019,.006,grill,shade)
    face(-.037,.037,-.02,-h+.019,.008,shade,black)
    face(-.40,.40,-.003,-.009,.005,steel)
    for(const s of [-1,1]){
      const x=s*.425
      box(x-.018,x+.018,-.003,-h+.002,.001,.019,steel,shade)
      for(const v of [-.047,-.209])face(x-.011,x+.011,v+.011,v-.011,.021,black,rim)
      const side=s*.446
      quad(p(side,-.052,-.37),p(side,-.052,-.12),p(side,-.195,-.12),p(side,-.195,-.37),black,black,shade,rim)
    }
    y-=(h+.007)*cos(angle)
    z-=(h+.007)*sin(angle)*cos(yaw)
  }
}

function stageFrame(scene,compact){
  const {mould,quad,finish}=batch(scene,0,scene.fog,'Proscenium')
  const border=[]
  const z=-1.35
  const add=(x,y,nx,ny,g)=>border.push([x,y,z,nx,ny,0,g*(.87+.13*cos(y*2.7+x))])
  for(const s of [-1,1]){
    const path=[]
    const straight=compact?22:59, corner=compact?18:38
    for(let i=0;i<=straight;i++){
      let y=4.04*i/straight
      path.push([s*5.15,y,z,s,0,0,.47+.41*exp(-y*.8)+.22*pow(cos(y*1.53),4)])
    }
    for(let i=1;i<=corner;i++){
      const a=i/corner*PI*.5
      path.push([s*(3.92+1.23*cos(a)),4.04+1.23*sin(a),z,s*cos(a),sin(a),0,.54+.2*cos(a*3)])
    }
    if(s<0)border.push(...path)
    else{
      const top=compact?20:100
      for(let i=1;i<top;i++)add(-3.92+i/top*7.84,5.27,0,1,.50)
      border.push(...path.reverse())
    }
    lineArray(quad,s)
    const a=5.17*s,b=9.8*s
    quad([a,-1,z-.03],[a,9,z-.03],[b,9,z-.03],[b,-1,z-.03],oak,dark,dark,dark)
    // Splayed wood panelling flanking the arch.
    for(let i=0;i<14;i++){
      const x=s*(5.68+i*.119),v=-1.348+i*.139
      const k=.48+.34*cos(i*.95)
      mould([[x,0,v,s,0,0,k],[x,7.3,v,s,0,0,k*.46]],[
        [0,0,oak],[.02,0,bronze],[.045,0,dark],[.119,0,dark]
      ])
      quad([x,0,v],[x,7.3,v],[x+s*.119,7.3,v+.14],[x+s*.119,0,v+.14],gain(wine,k),dark,dark,gain(oak,k))
    }
  }
  quad([-5.19,5.26,z-.03],[-5.19,10,z-.03],[5.19,10,z-.03],[5.19,5.26,z-.03],dark,oak,oak,dark)
  const trim=[[0,-.55,dark],[0,.02,oak],[.03,.095,gold],[.055,.087,bronze],[.063,.09,gold],[.08,.054,oak],
    [.15,.042,dark],[.175,.07,bronze],[.186,.127,gold],[.21,.145,bronze],[.245,.142,oak],
    [.254,.126,gold],[.29,.061,dark],[.38,.043,bronze],[.418,.04,oak],[.43,.13,gold],[.47,.14,bronze],[.52,.05,dark],[.58,0,oak]]
  for(let i=1;i<border.length;i++){
    const a=border[i-1],b=border[i]
    const pt=(a,[r,v])=>[a[0]+a[3]*r,a[1]+a[4]*r,z+v]
    for(let j=1;j<trim.length;j++){
      const c=trim[j-1],d=trim[j]
      quad(pt(a,c),pt(a,d),pt(b,d),pt(b,c),gain(c[2],a[6]),gain(d[2],a[6]),gain(d[2],b[6]),gain(c[2],b[6]))
    }
    const bead=[.111,.087]
    const tip=[.112,.119]
    quad(pt(a,bead),pt(b,[.082,.071]),pt(b,tip),pt(b,[.144,.071]),oak,gain(gold,.6),gold,oak)
  }
  finish()
}

function boxRail(scene){
  const {mould,finish}=batch(scene,0,scene.fog,'Dress circle – velvet parapet')
  const line=[]
  for(let i=0;i<=88;i++){
    const t=(i/88-.5)*2.65
    const radius=1.50-.57*t
    line.push([-6.12+radius*cos(t-.95),4.84,11.8+radius*sin(t-.95),cos(t-.95),0,sin(t-.95),.33+.49*exp(-4*(t-.07)**2)])
  }
  mould(line,[[.02,-3.3,dark],[-.04,-3.3,dark],[-.04,-.38,oak],[-.063,-.32,bronze],
    [-.064,-.28,oak],[-.071,-.26,gold],[-.10,-.23,oak],[-.12,-.16,dark],[-.16,-.15,bronze],
    [-.19,-.135,gold],[-.19,-.121,bronze],[-.17,-.108,wine],[-.165,-.062,red],
    [-.142,-.033,red],[-.095,-.012,gain(red,1.3)],[-.04,0,gain(red,1.1)],[.081,0,red],[.145,-.051,wine],[.14,-.145,oak],[.02,-3.3,dark]])
  return finish()
}

// Cross-sections run from the seat pan over the rolled top to the rear.
// Sharing the contour between strips closes both the crown and the sides.
function seat(quad,point,k,balcony=false,compact=false,distant=false){
  const velvet=gain(red,k),shade=gain(wine,k*.68),edge=gain([.68,.175,.094],k)
  const back=(u,h,d)=>point(u,h,d+.17*(h-.43)-.64*u*u)
  if(distant){
    // At this size the rolled edge and the dipped corners define the silhouette.
    for(const side of [-1,1]){
      const x=.236*side,a=back(x,.87,.21),b=back(0,.97,.21)
      quad(back(x,.38,.16),back(0,.38,.16),b,a,shade,velvet,velvet,shade)
      quad(a,b,back(0,.95,.27),back(x,.85,.27),velvet,edge,velvet,shade)
    }
    quad(point(-.232,.38,-.20),point(.232,.38,-.20),point(.232,.39,.2),point(-.232,.39,.2),velvet,velvet,shade,shade)
    return
  }
  const columns=compact
    ? (balcony?[-.236,0,.236]:[-.242,-.20,0,.20,.242])
    : (balcony?[-.236,-.188,0,.188,.236]:[-.242,-.23,-.20,-.155,0,.155,.20,.23,.242])
  const rib=u=>{
    const f=Math.abs(u)/.242
    const t=.97-.052*f*f-.064*pow(f,12)
    const v=gain(velvet,1-.42*pow(f,6))
    const profile=[
      [.39,.151,shade],[t-.082,.138,v],[t-.023,.153,v],
      [t,.194,edge],[t-.003,.242,edge],[t-.032,.276,v],
      [t-.1,.282,v],[.39,.264,shade]
    ]
    if(compact){profile.splice(6,1);profile.splice(1,1)}
    return profile.map(([h,d,c])=>[back(u,h,d),c])
  }
  let prev
  for(const u of columns){
    const row=rib(u)
    if(prev)for(let i=0;i<row.length;i++){
      const j=(i+1)%row.length
      quad(prev[i][0],row[i][0],row[j][0],prev[j][0],prev[i][1],row[i][1],row[j][1],prev[j][1])
    }
    if(u===columns[0]||u===columns.at(-1))for(let j=0;j<row.length/2-1;j++){
      quad(row[j][0],row[j+1][0],row.at(-2-j)[0],row.at(-1-j)[0],shade,row[j+1][1],shade,shade)
    }
    prev=row
  }
  if(!balcony){
    // Blank brass inset on the rear, with a narrow polished bevel.
    const tag=(x,y)=>back(x,.810+y,.286)
    for(const s of [-1,1]){
      const a=s*.053,b=s*.064
      quad(tag(0,.026),tag(a,.026),tag(a,-.026),tag(0,-.026),gain(gold,k*1.52),gain(gold,k*1.22),gain(bronze,k),gain(gold,k*.86))
      quad(tag(a,.026),tag(b,.014),tag(b,-.014),tag(a,-.026),gain(gold,k*1.22),gain(bronze,k),gain(bronze,k),gain(bronze,k))
    }
  }
  quad(point(-.232,.38,-.20),point(.232,.38,-.20),point(.232,.39,.2),point(-.232,.39,.2),velvet,velvet,shade,shade)
  for(const s of [-1,1]){
    const u=s*.247
    quad(point(u,.04,-.17),point(u,.58,-.17),point(u,.58,.21),point(u,.04,.21),dark,oak,dark,dark)
    quad(point(u,.58,-.17),point(u+.036*s,.58,-.17),point(u+.036*s,.58,.21),point(u,.58,.21),gain(bronze,k),oak,oak,gain(oak,k))
  }
}

function seating(scene,compact){
  const {quad,finish}=batch(scene,1,scene.fog,'Stalls')
  quad([-8,-1.07,0],[-8,-.4,18],[8,-.4,18],[8,-1.07,0],gain(oak,.48),dark,dark,gain(oak,.48))
  for(let row=0;row<16;row++)for(let i=-10;i<=10;i++){
    if(i===0||Math.abs(i)===8)continue
    const x=(i+.18*(row%2))*.573
    const z=2.84+row*.854-.018*x*x
    const y=-1.045+.036*z
    const point=(u,h,w)=>[x+u+w*x*.033,y+h,z+w-u*x*.033]
    const k=(.22+.61*exp(-.155*row))*(.84+.13*sin(i*8+row*91))
    seat(quad,point,k,false,compact&&row>1,compact&&row>5)
  }
  return finish()
}

// A continuous horseshoe with straight returns down both sides of the house.
function circle(s,r=7.21){
  const l=Math.PI*7.21/2,u=Math.max(-l,Math.min(l,s)),t=u/7.21
  return [r*sin(t),10.85+r*cos(t)-Math.abs(u-s),-sin(t),-cos(t)]
}
function galleries(scene,compact,baked){
  const {mould,quad,finish}=batch(scene,1,scene.fog,'Balconies')
  const lamps=[]
  const sample=(s,y,r,k=1)=>{
    const [x,z,nx,nz]=circle(s,r)
    return [x,y,z,nx,0,nz,k]
  }
  for(const h of [1.04,3.03,5.02]){
    const path=[]
    for(let j=-232;j<=232;j+=compact?4:1){
      const s=j*.1
      const k=.55+.44*pow(cos(s*PI/1.6),6)+.18*pow(cos(s*PI/6.4),4)
      path.push(sample(s,h,7.21,k))
    }
    const profile=[
      [-2,-.12,dark],[-1.85,-.16,oak],[-.12,-.16,dark],[0,-.13,gain(oak,.5)],
      [.08,-.09,bronze],[.08,-.07,gold],[.06,-.05,oak],[.12,.01,dark],
      [.1,.06,gain(bronze,.65)],[.1,.19,gain(oak,.6)],[0,.24,dark],
      [0,.28,gain(gold,.62)],[.025,.32,bronze],[0,.36,wine],[-.02,.64,gain(wine,.52)],
      [0,.71,gain(oak,.45)],[.04,.74,bronze],[.14,.77,gold],[.14,.796,oak],
      [.12,.83,red],[-.1,.85,wine],[-.24,.8,dark],
      [-.24,.32,dark],[-.99,.32,dark],[-.99,.59,oak],[-1.76,.59,dark],[-1.79,1.37,gain(wine,.65)],[-1.77,2.14,dark]
    ]
    mould(path,compact?[0,2,4,5,7,9,11,13,14,16,17,19,21,24,26,27].map(i=>profile[i]):profile)
    for(let i=-14;i<=14;i++){
      const s=i*1.6
      // Two stepped rows behind the rail, three red seats per box.
      for(let row=0;row<2;row++)for(let j=-1;j<=1;j++){
        const [cx,cz,nx,nz]=circle(s+j*.528,7.83+row*.74)
        const point=(u,y,d)=>[cx-nz*u-nx*d,h+.32+row*.27+y,cz+nx*u-nz*d]
        seat(quad,point,(row ? .50 : .66)*(.91+.085*cos(i*17+j*4+h)),true,compact,compact)
      }
      const [x,z]=circle(s,7.02)
      lamps.push([x,h+.128,z,.369])
      const [a,b]=circle(s,8.48)
      lamps.push([a,h+1.62,b,.19])
      const piers=[sample(s+.8,h+.68,7.85,.54),sample(s+.8,h+1.68,7.85,.26),sample(s+.8,h+2.17,7.85,.52)]
      const [px,,pz,nx,,nz]=piers[0]
      const q=(t,dy)=>[px+nz*t,h+dy,pz-nx*t]
      quad(q(-.079,.72),q(-.079,2.11),q(.079,2.11),q(.079,.72),bronze,oak,dark,dark)
      for(let j=-4;j<=4;j++){
        const [x0,z0]=circle(s+j*.157,7.3),[x1,z1]=circle(s+j*.157+.024,7.3)
        quad([x0,h+.84,z0],[x0,h+.99,z0],[x1,h+.99,z1],[x1,h+.84,z1],bronze,dark,dark,bronze)
      }
    }
    mould(path,[[-.09,.99,bronze],[-.09,1.018,oak]])
  }
  const ceiling=[]
  for(let j=-116;j<=116;j+=compact?4:1)ceiling.push(sample(j*.2,7.43,7.84,.5))
  mould(ceiling,[[-.74,-.38,dark],[.32,.19,bronze],[.38,.24,oak],[1.,.26,dark],[1.08,.36,bronze],[3.1,.36,dark]])
  quad([-10,7.81,-3],[-10,7.81,21],[10,7.81,21],[10,7.81,-3],dark,gain(oak,.38),dark,dark)
  // Suspended lighting bridge. Sources are attached to the truss, never floating in the stalls.
  for(const x of [-5.4,-3.3,0,3.3,5.4])lamps.push([x,4.66,13.55,x===0?.81:.59])
  quad([-7,4.66,13.7],[-7,4.75,13.7],[7,4.75,13.7],[7,4.66,13.7],dark,gain(oak,.45),dark,dark)
  finish()
  // Screen-facing quads keep partial emitters on screen until the full
  // halo has passed the edge. The vertex positions remain in house space.
  const g=new T.BufferGeometry(),pos=[],width=[],corner=[],indices=[]
  for(const [x,y,z,diameter] of lamps){
    const first=width.length
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(x,y,z);width.push(diameter);corner.push(u,v)
    }
    indices.push(first,first+1,first+2,first,first+2,first+3)
  }
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('size',new T.Float32BufferAttribute(width,1))
  g.setAttribute('corner',new T.Float32BufferAttribute(corner,2))
  const lights=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{house:scene.userData.house,bulbs:{value:baked?.maps.Bulbs}},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      attribute float size;
      attribute vec2 corner;
      varying vec2 uvLamp;
      varying float scale;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        scale=size*(1.-.56*smoothstep(2.,5.,cameraPosition.y)*(1.-smoothstep(-6.9,-4.8,position.x)));
        mv.xy+=size*corner;
        gl_Position=projectionMatrix*mv;
        uvLamp=corner*.5;
      }`,
    fragmentShader:baked?.bulbGlow??`
      uniform float house;
      varying vec2 uvLamp;
      varying float scale;
      void main(){
        float r=length(uvLamp);
        float a=smoothstep(.15,.55,scale);
        float w=clamp(fwidth(r),.001,.055);
        vec3 c=vec3(1.,.61,.28)*(.84*exp(-r*r*64.)+.25*exp(-r*r*14.));
        c+=vec3(1.,.94,.78)*2.1*(1.-smoothstep(.033-w*.5,.073+w*.5,r));
        gl_FragColor=vec4(c*(.20+.89*a)*house*(1.-smoothstep(.41,.5,r)),1.);
      }`
  }))
  lights.layers.set(1)
  scene.add(lights)
  return lights
}

export function buildTheatre(scene,compact=false,baked){
  stageFrame(scene,compact)
  const rail=boxRail(scene)
  const chairs=seating(scene,compact)
  const bulbs=galleries(scene,compact,baked)
  return (p)=>{
    bulbs.visible=scene.userData.house.value>.002
    // Once the lens clears the balustrade it is behind the camera.
    rail.visible=p<.125
    chairs.material.uniforms.energy.value=1.07-.955*T.MathUtils.smoothstep(p,.4,.75)
  }
}
