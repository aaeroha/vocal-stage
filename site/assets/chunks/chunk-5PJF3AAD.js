import{$ as G,D as _,E as j,Ea as N,F as pe,Fa as ge,G as C,J,K as de,L as I,Ma as Te,O as me,R as H,Y as ve,b as le,d as Z,e as se,f as ce,g as $,h as fe,na as xe,oa as he,pa as ye,qa as Y,r as ue,sa as R}from"./chunk-SPZJHHPH.js";var De=`
  uniform float ignitionTime;
  float floorCue(float x){
    float onset=.092+.027*abs(x);
    return smoothstep(onset,onset+.37,ignitionTime);
  }
`;function Ee(s,c){let r=new C,f=new pe,n=.245,a=1600,t=[c[0],c[2]].map(({lens:m,light:M,volume:e})=>{let o=m.parent,p=o.position.clone(),l=o.quaternion.clone(),i=new C(0,1,0).applyQuaternion(l).normalize(),v=p.clone().addScaledVector(i,-n),g=m.userData.throwMetres,W=p.clone().addScaledVector(i,g),D=W.clone(),E=W.clone();function S(V){let F=g;V?(o.position.copy(p),o.quaternion.copy(l)):(r.subVectors(D,v),F=r.length()-n,r.normalize(),o.position.copy(v).addScaledVector(r,n),o.quaternion.copy(l).premultiply(f.setFromUnitVectors(i,r))),o.updateMatrix(),M.target.position.y=F,o.updateMatrixWorld(!0),M.distance=F+2,e.material.uniforms.reach.value=F,e.material.uniforms.stretch.value=Math.max(1,F/g)}return{startReturn(){E.copy(D)},follow(V,F){return D.equals(V)?!1:(D.lerp(V,F),D.distanceToSquared(V)<1e-6&&D.copy(V),S(!1),!0)},returnHome(V){D.lerpVectors(E,W,V),S(V===1)}}}),d=new ve(new C(0,1,0),0),z=new Te,T=new j,h=new C,u=new C,y=!1,w=a;function b(){if(y){y=!1,w=0;for(let m of t)m.startReturn()}}function P(m){if(m.pointerType!=="mouse"||(T.set(2*m.clientX/innerWidth-1,1-2*m.clientY/innerHeight),z.setFromCamera(T,s),!z.ray.intersectPlane(d,u)||Math.abs(u.x)>4.65||u.z<-1.95||u.z>1.355-.014*u.x*u.x))return b();y=!0,h.set(u.x,0,u.z)}function x(m,M,e){(!M||e)&&b();let o=Math.min(m,60);if(y){let l=1-Math.pow(.975,o*.06),i=t[0].follow(h,l),v=t[1].follow(h,l);return i||v}if(w===a)return!1;w=e?a:Math.min(a,w+o);let p=_.smootherstep(w,0,a);for(let l of t)l.returnHome(p);return!0}return{move:P,reset:b,tick:x}}function ke(s,c,r,f=12,n,a){s.updateMatrixWorld(!0);let t=[];if(s.traverse(e=>{e.userData.role==="Lens"&&(t[e.userData.slot]=e)}),t.filter(Boolean).length!==3)throw new Error("Expected three lens nodes");let d=t.map(()=>new C),z=t.map(()=>new C),T=t.map(e=>Math.tan(e.userData.halfAngle)),h={value:0},u={value:new j},y={value:0},w={value:0},b={value:n?.maps.Beam};function P(e,o,p,l=!1){let i=l?e:e+1.65,v=new he(.13+i*o*1.48,.13,i,64,1,!1);v.translate(0,i*.5,0);let g=new G(v,new R({defines:{UPLIGHT:l?1:0,STEPS:f,COVERAGE:a?1:0},uniforms:{...a,zScene:{value:c},screenSize:r,clip:u,level:h,progress:y,ignitionTime:w,profile:b,stretch:{value:1},reach:{value:e},slope:{value:o},primary:{value:p?1:0}},side:le,transparent:!0,blending:Z,depthWrite:!1,depthTest:!1,vertexShader:`
        ${De}
        uniform float stretch;
        varying float cue;
        varying vec3 eye,exitPoint,mvExit;
        void main(){
          cue=floorCue(modelMatrix[3].x);
          eye=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);
          // Extend only the integration bounds for a longer throw.
          exitPoint=position*stretch;
          mvExit=(modelViewMatrix*vec4(exitPoint,1.)).xyz;
          gl_Position=projectionMatrix*vec4(mvExit,1.);
        }`,fragmentShader:n?.integratedBeam??`
        uniform highp sampler2D zScene;
        uniform vec2 screenSize,clip;
        #if COVERAGE
          uniform sampler2D surface;
          uniform vec4 region;
        #endif
        uniform float reach,slope,level,progress,primary;
        uniform float stretch;
        varying float cue;
        varying vec3 eye,exitPoint,mvExit;
        void main(){
          vec3 ray=normalize(exitPoint-eye);
          float z=texture2D(zScene,gl_FragCoord.xy/screenSize).r;
          float d=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
          float range=length(mvExit);
          // Clip the ray segment to the first opaque object, including the
          // portal, drapery, the four barn doors, grille and floor.
          float endT=min(range,d*range/max(.001,-mvExit.z));
          #if COVERAGE
            // A depth texel only stores the nearest sample. The rest of a
            // partially covered silhouette still receives light from behind.
            float nearT=endT,covered=1.;
            vec2 uv=gl_FragCoord.xy/screenSize;
            vec2 local=uv-region.xy;
            if(all(greaterThanEqual(local,vec2(0.)))&&all(lessThan(local,region.zw))){
              covered=textureLod(surface,uv,0.).a;
              if(covered<.999){
                vec2 stepUV=1./screenSize;
                float back=max(textureLod(zScene,uv+vec2(stepUV.x,0.),0.).r,
                               textureLod(zScene,uv-vec2(stepUV.x,0.),0.).r);
                back=max(back,max(textureLod(zScene,uv+vec2(0.,stepUV.y),0.).r,
                                  textureLod(zScene,uv-vec2(0.,stepUV.y),0.).r));
                float farD=clip.x*clip.y/(clip.y-max(z,back)*(clip.y-clip.x));
                endT=min(range,farD*range/max(.001,-mvExit.z));
              }
            }
          #endif
          float angle=max(.00001,dot(ray.xz,ray.xz));
          float middle=-dot(eye.xz,ray.xz)/angle;
          float width=clamp(.10+(eye.y+middle*ray.y)*slope,.10,1.35);
          float halfSpan=1.65*width*inversesqrt(angle);
          float startT=max(0.,middle-halfSpan);
          endT=min(endT,middle+halfSpan);
          if(endT<=startT)discard;
          float ds=(endT-startT)/float(STEPS);
          #if COVERAGE
            float cutoff=(nearT-startT)/ds;
          #endif
          float haze=0.;
          for(int k=0;k<STEPS;k++){
            vec3 q=eye+ray*(startT+(float(k)+.5)*ds);
            float f=q.y/reach;
            float radius=.086+max(0.,q.y)*slope;
            float r=length(q.xz)/radius;
            float radial=.56*exp(-1.5*r*r)+.44*(1.-smoothstep(.48,1.18,r));
            #if UPLIGHT
              float fade=smoothstep(0.,.006,f)*(1.-smoothstep(.22,1.,f));
            #else
              float fade=smoothstep(.0,.017,f)*(1.-smoothstep(.75,1.10,f));
            #endif
            // The normalization keeps the bright narrow part visible and lets
            // the shafts dissolve where they overlap in front of the stand.
            #if COVERAGE
              fade*=1.-covered*clamp(float(k+1)-cutoff,0.,1.);
            #endif
            haze+=radial*fade*(.155+.178*exp(-3.2*max(0.,f)))/radius;
          }
          #if UPLIGHT
            // Compensate for the darker curtain under the side-view text.
            float amount=haze*ds*cue*(.91+.49*smoothstep(.43,.60,progress));
            vec3 tint=vec3(1.,.70,.43);
          #else
            float amount=haze*ds*level*(.92+.19*primary);
            amount*=1.-smoothstep(.38,.66,progress);
            vec3 tint=mix(vec3(1.,.79,.575),vec3(1.,.87,.695),primary);
          #endif
          gl_FragColor=vec4(tint*amount,1.);
        }`}));return g.layers.set(2),g}let x=s.getObjectByName("Lamps"),m=P(3.24,.099,!1,!0);for(let e=0;e<8;e++){let o=m.clone();o.name="Uplight "+(e+1),o.position.set((e-3.5)*1.3,.154,-2.01),o.rotation.x=-.095,x.add(o)}let M=t.map((e,o)=>{let{halfAngle:p,throwMetres:l}=e.userData,i;n?(e.getWorldPosition(d[o]),e.localToWorld(z[o].set(0,l,0))):(i=new ge(o===1?16772044:16768695,0,l+2,p,.58,2),i.name="Spot "+(o+1),i.position.set(0,0,0),i.target.position.set(0,l,0),e.add(i,i.target));let v=P(l,T[o],o===1);v.name="Volumetric cone "+(o+1),e.add(v);let g=new G(new Y(1.05,1.05),new R({uniforms:{...a,zScene:{value:c},level:h,clip:u,screenSize:r,profile:b},depthTest:!1,depthWrite:!1,transparent:!0,blending:Z,vertexShader:`
        varying vec2 offset;
        varying float forward;
        void main(){
          vec4 pos=modelViewMatrix*vec4(0.,.042,0.,1.);
          forward=-pos.z;
          offset=position.xy;
          pos.xy+=offset;
          gl_Position=projectionMatrix*pos;
        }`,fragmentShader:n?.lensGlow??`
        varying vec2 offset;
        varying float forward;
        uniform highp sampler2D zScene;
        uniform vec2 screenSize,clip;
        uniform float level;
        void main(){
          float z=texture2D(zScene,gl_FragCoord.xy/screenSize).r;
          float d=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
          float r=length(offset);
          float a=(.64*exp(-r*r*132.)+.17*exp(-r*r*19.))*(1.-smoothstep(.31,.52,r));
          gl_FragColor=vec4(vec3(1.,.842,.657)*level*a*smoothstep(-.032,.04,d-forward),1.);
        }`}));return g.layers.set(2),g.name="Lens bloom "+(o+1),e.add(g),{light:i,lens:e,volume:v,halo:g}});return{createFollower:e=>n?null:Ee(e,M),beamMeshes:[m,M[0].volume,M[0].halo],hasLight:()=>M[0].volume.visible||x.visible&&x.children.some(e=>e.visible),uniforms:{sources:{value:d},targets:{value:z},slopes:{value:T},beamStrength:h,ignitionTime:w},update(e,o,p){x.visible=o<.78||e.aspect>2.1,h.value=p,y.value=o,u.value.set(e.near,e.far);for(let[l,{light:i,volume:v,halo:g}]of M.entries())i&&(i.getWorldPosition(d[l]),i.target.getWorldPosition(z[l]),i.intensity=(l===1?87:69)*p),v.visible=g.visible=p>1e-5&&o<.66}}}function We(s,c,r,f){let n=K(s,c,r,f,!1),a=K(s,c,r,f,!0);return(t,d,z,T,h,u)=>{let y=n(t,d,z,T,h,u);return a(t,d,z,T,h),y}}function qe(s,c,r){return K(s,c,r,{profile:"desktop"},!1)}function Ae(s){let c=s.attributes.position,r=new C,f=new Map,n=[];for(let a of s.index.array){r.fromBufferAttribute(c,a);let t=Math.floor(r.x*4);f.has(t)||f.set(t,new H),f.get(t).expandByPoint(r)}for(let{min:a,max:t}of f.values())for(let d of[a.x,t.x])for(let z of[a.y,t.y])for(let T of[a.z,t.z])n.push(new C(d,z,T));return n}function K(s,c,r,f,n){let a=f.profile==="desktop",d=(n?["Cable"]:["Chrome","Satin","Rubber","Grille"]).map(W=>c.getObjectByName(W)),z=n?5:4,T=f.profile==="low",h=f.profile==="tablet",u=a?1024:n?T?880:h?1584:1152:T?576:h?1024:704,y=a?2048:n?T?400:h?608:512:T?1664:h?2048:1920,w=new de(u,y,{depthTexture:new xe(u,y,ue)});w.scissorTest=!0;let b=new N,P=new H,x=new C,m=new I,M={value:new J},e={value:new J},o={value:new j},p=new G(new Y(2,2),new R({uniforms:{crop:M,stepSize:e,axisDepth:o,front:{value:w.texture},zFront:{value:w.depthTexture}},transparent:!0,premultipliedAlpha:!0,depthTest:!0,depthWrite:!0,blending:se,blendSrc:$,blendDst:fe,blendSrcAlpha:$,blendDstAlpha:ce,vertexShader:`
      uniform vec4 crop;
      varying vec2 coord;
      void main(){
        gl_Position=vec4((crop.xy+uv*crop.zw)*2.-1.,0.,1.);
        coord=uv;
      }`,fragmentShader:`
      uniform sampler2D front;
      uniform highp sampler2D zFront;
      uniform vec4 stepSize;
      uniform vec2 axisDepth;
      varying vec2 coord;
      void main(){
        vec2 uv=coord*stepSize.xy;
        vec2 d=stepSize.zw*.25;
        vec4 c=.25*(texture2D(front,uv+d)+texture2D(front,uv-d)
          +texture2D(front,uv+vec2(d.x,-d.y))+texture2D(front,uv+vec2(-d.x,d.y)));
        if(c.a<.001)discard;
        float a=min(texture2D(zFront,uv+d).r,texture2D(zFront,uv-d).r);
        float b=min(texture2D(zFront,uv+vec2(d.x,-d.y)).r,texture2D(zFront,uv+vec2(-d.x,d.y)).r);
        float z=min(a,b);
        // A bilinear tap can cover an edge while its nearest depth tap
        // misses. Use the projected pole axis just for those fringe pixels.
        gl_FragDepth=z<1.?z:dot(axisDepth,vec2(gl_FragCoord.y,1.));
        gl_FragColor=c;
      }`}));p.frustumCulled=!1,p.renderOrder=n?1:2,p.visible=!1,s.add(p);let l=new me,i=[[0,.05,.136,.136],[.05,1.4,.019,.019],[1.4,1.61,.064,.038]],v=new H,g;return function(D,E,S,V,F,ze=0){if(n&&(V>.68||!d[0].visible)){p.visible=!1,d[0].layers.set(0);return}if(m.multiplyMatrices(D.projectionMatrix,D.matrixWorldInverse),P.makeEmpty(),n){m.multiply(d[0].matrixWorld),g??=Ae(d[0].geometry);for(let k=0;k<g.length;k++)x.copy(g[k]).applyMatrix4(m),x.z>=-1&&x.z<=1&&P.expandByPoint(x)}else for(let[k,Se,ne,ie]of i){v.makeEmpty();for(let Ve of[k,Se])for(let Ce of[-ne,ne])for(let Pe of[-ie,ie])v.expandByPoint(x.set(Ce,Ve,Pe).applyMatrix4(m));v.max.y>=2*F/S-1&&v.min.y<=1&&P.union(v)}let Q=Math.max(0,Math.floor((P.min.x+1)*.5*E)-2),X=Math.max(F,Math.floor((P.min.y+1)*.5*S)-2),A=Math.min(E,Math.ceil((P.max.x+1)*.5*E)+2)-Q,B=Math.min(S,Math.ceil((P.max.y+1)*.5*S)+2)-X,ee=Math.min(u/A,y/B),Me=!n&&(V<.32||!h&&S<=(T?1216:1400)),te=!n&&V>=.66&&ze>=2.6?1:Me&&ee>=4?4:ee>=2?2:1,L=a?4*A<=u?4:2:te,O=a?2*B<=y?2:1:te;p.visible=A>0&&B>0&&L>1&&L*A<=u&&O*B<=y&&(!a||V<.69);for(let k of d)k.layers.set(p.visible?z:0);if(A<=0||B<=0)return;if(M.value.set(Q/E,X/S,A/E,B/S),!p.visible)return a?null:M.value;b.copy(D,!1),b.layers.set(z);let q=b.projectionMatrix.elements;q[0]*=E/A,q[5]*=S/B,q[8]=(q[8]+(2*Q+A)/E-1)*E/A,q[9]=(q[9]+(2*X+B)/S-1)*S/B,b.projectionMatrixInverse.copy(b.projectionMatrix).invert(),e.value.set(L*A/u,O*B/y,L/u,O/y),x.set(0,0,0).applyMatrix4(m);let oe=x.y,re=x.z;x.set(0,1.6,0).applyMatrix4(m);let ae=(x.z-re)/(x.y-oe);o.value.set(ae/S,.5*(1+re-ae*(oe+1))),w.viewport.set(0,0,A*L,B*O),w.scissor.copy(w.viewport),r.getClearColor(l);let be=r.getClearAlpha();return r.setClearColor(0,0),r.setRenderTarget(w),r.render(n?d[0]:s,b),r.setClearColor(l,be),M.value}}function Ge(){let s=[[-6.12,5.9,11.8],[-4.19,4.67,8.81],[-2.35,1.04,6.6],[-1.21,.84,4.64],[-.29,1.105,3.085],[2.12,1.44,2.24],[4.18,1.48,.36],[2.17,1.57,-.98],[.49,1.645,-.75],[.23,1.6,-.6],[0,1.56,-.45]];return new ye(s.map(c=>new C(...c)),!1,"centripetal")}var U=[.444,.505,.558,.6,.645,.7,.76,.82,1];function Be(s,c){let r=new N(c<.65?112:94,1,.072,36);return s.getPoint(c,r.position),r.lookAt(0,c<.65?1.15:1.52,0),r.updateMatrixWorld(),r}function Re(s,c){let r=U.map((a,t)=>{let d=Be(s,a);return{m:new I().multiplyMatrices(d.projectionMatrix,d.matrixWorldInverse),offset:new j(t%3,Math.floor(t/3))}}),f={venue:{value:c},viewA:{value:null},viewB:{value:null},cellA:{value:null},cellB:{value:null},blendView:{value:0}};function n(a){let t=0;for(;t<U.length-2&&a>U[t+1];)t++;f.viewA.value=r[t].m,f.viewB.value=r[t+1].m,f.cellA.value=r[t].offset,f.cellB.value=r[t+1].offset,f.blendView.value=_.smoothstep(a,U[t],U[t+1])}return n(0),{uniforms:f,update:n}}var Ue=`
  uniform highp sampler2D venue;
  uniform mat4 viewA,viewB;
  uniform vec2 cellA,cellB;
  uniform float blendView;
  vec3 projectView(vec4 clip,vec2 cell){
    vec2 uv=.5+.5*clip.xy/max(.001,clip.w);
    return texture2D(venue,(cell+clamp(uv,.003,.997))/3.).rgb;
  }
  vec3 auditoriumColor(vec3 ray){
    // Intersect the moving sightline with the gallery walls and stalls.
    // Reprojection keeps distant features fixed as adjacent views blend.
    vec3 edge=mix(vec3(-7.15,-.55,-3.),vec3(7.15,7.8,18.),step(vec3(0.),ray));
    vec3 t=abs(edge-cameraPosition)/max(abs(ray),vec3(.0001));
    // The rear balconies curve around a horseshoe, not a flat back wall.
    float distanceToWall=min(t.x,t.z);
    if(cameraPosition.z+ray.z*distanceToWall>10.85){
      vec2 delta=cameraPosition.xz-vec2(0.,10.85);
      float a=max(dot(ray.xz,ray.xz),.00001);
      float b=dot(delta,ray.xz);
      distanceToWall=(sqrt(max(0.,b*b-a*(dot(delta,delta)-7.21*7.21)))-b)/a;
    }
    vec4 q=vec4(cameraPosition+ray*min(distanceToWall,t.y),1.);
    return mix(projectView(viewA*q,cellA),projectView(viewB*q,cellB),blendView);
  }`;export{De as a,ke as b,We as c,qe as d,Ge as e,Re as f,Ue as g};
