import{a as ln}from"./chunk-V34T7FQ2.js";import{a as Kn,b as jn,d as Xn,e as Wn}from"./chunk-5PJF3AAD.js";import{$ as Y,A as Tn,Aa as At,B as _e,Ba as Bn,C as le,Ca as Rt,D as ce,Da as kn,E as ue,Ea as Ce,F as Qe,Fa as Fn,G as W,Ga as Hn,H as vt,Ha as at,I as Ue,Ia as Ve,J as xt,Ja as De,K as xe,Ka as Un,L as Le,La as Gn,M as Tt,N as $e,Na as Vn,O as re,P as yn,Q as bn,R as wn,S as Ge,T as ie,U as Sn,V as de,W as yt,X as bt,Z as Je,_ as ze,a as We,aa as An,ba as Rn,c as ge,ca as et,d as qe,da as Mn,ea as tt,fa as En,ha as Pn,i as Re,ia as _n,j as cn,ja as Ln,k as un,ka as zn,l as pt,la as Cn,m as fn,ma as nt,n as hn,na as Dn,o as ve,p as dn,pa as st,q as Fe,qa as ot,r as mn,ra as In,s as pn,sa as J,t as gn,ta as wt,u as Ye,ua as Z,v as vn,va as Nn,w as gt,wa as On,x as xn,xa as St,y as Ze,ya as rt,z as He,za as it}from"./chunk-SPZJHHPH.js";import"./chunk-PNMQ3PIU.js";import"./chunk-Y6SLVHK3.js";function Mt(c,e){if(e===xn)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),c;if(e===He||e===Ze){let t=c.getIndex();if(t===null){let o=[],r=c.getAttribute("position");if(r!==void 0){for(let l=0;l<r.count;l++)o.push(l);c.setIndex(o),t=c.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),c}let s=t.count-2,n=[];if(e===He)for(let o=1;o<=s;o++)n.push(t.getX(0)),n.push(t.getX(o)),n.push(t.getX(o+1));else for(let o=0;o<s;o++)o%2===0?(n.push(t.getX(o)),n.push(t.getX(o+1)),n.push(t.getX(o+2))):(n.push(t.getX(o+2)),n.push(t.getX(o+1)),n.push(t.getX(o)));return n.length/3!==s&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles."),c.setIndex(n),c.clearGroups(),c}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),c}function qn(c){let e=new Map,t=new Map,s=c.clone();return Yn(c,s,function(n,o){e.set(o,n),t.set(n,o)}),s.traverse(function(n){if(!n.isSkinnedMesh)return;let o=n,r=e.get(n),l=r.skeleton.bones;o.skeleton=r.skeleton.clone(),o.bindMatrix.copy(r.bindMatrix),o.skeleton.bones=l.map(function(i){return t.get(i)}),o.bind(o.skeleton,o.bindMatrix)}),s}function Yn(c,e,t){t(c,e);for(let s=0;s<c.children.length;s++)Yn(c.children[s],e.children[s],t)}var lt=class extends Bn{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new Dt(t)}),this.register(function(t){return new It(t)}),this.register(function(t){return new Nt(t)}),this.register(function(t){return new Kt(t)}),this.register(function(t){return new jt(t)}),this.register(function(t){return new Xt(t)}),this.register(function(t){return new Bt(t)}),this.register(function(t){return new kt(t)}),this.register(function(t){return new Ft(t)}),this.register(function(t){return new Ht(t)}),this.register(function(t){return new Ct(t)}),this.register(function(t){return new Ut(t)}),this.register(function(t){return new Ot(t)}),this.register(function(t){return new Vt(t)}),this.register(function(t){return new Gt(t)}),this.register(function(t){return new Lt(t)}),this.register(function(t){return new ct(t,M.EXT_MESHOPT_COMPRESSION)}),this.register(function(t){return new ct(t,M.KHR_MESHOPT_COMPRESSION)}),this.register(function(t){return new Wt(t)})}load(e,t,s,n){let o=this,r;if(this.resourcePath!=="")r=this.resourcePath;else if(this.path!==""){let a=De.extractUrlBase(e);r=De.resolveURL(a,this.path)}else r=De.extractUrlBase(e);this.manager.itemStart(e);let l=function(a){n?n(a):console.error(a),o.manager.itemError(e),o.manager.itemEnd(e)},i=new Rt(this.manager);i.setPriority(this.priority),i.setCache(this.cache),i.setPath(this.path),i.setResponseType("arraybuffer"),i.setRequestHeader(this.requestHeader),i.setWithCredentials(this.withCredentials),i.load(e,function(a){try{o.parse(a,r,function(u){t(u),o.manager.itemEnd(e)},l)}catch(u){l(u)}},s,l)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,s,n){let o,r={},l={},i=new TextDecoder;if(typeof e=="string")o=JSON.parse(e);else if(e instanceof ArrayBuffer)if(i.decode(new Uint8Array(e,0,4))===es){try{r[M.KHR_BINARY_GLTF]=new qt(e)}catch(f){n&&n(f);return}o=JSON.parse(r[M.KHR_BINARY_GLTF].content)}else o=JSON.parse(i.decode(e));else o=e;if(o.asset===void 0||o.asset.version[0]<2){n&&n(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}let a=new tn(o,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});a.fileLoader.setRequestHeader(this.requestHeader);for(let u=0;u<this.pluginCallbacks.length;u++){let f=this.pluginCallbacks[u](a);f.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),l[f.name]=f,r[f.name]=!0}if(o.extensionsUsed)for(let u=0;u<o.extensionsUsed.length;++u){let f=o.extensionsUsed[u],h=o.extensionsRequired||[];switch(f){case M.KHR_MATERIALS_UNLIT:r[f]=new zt;break;case M.KHR_DRACO_MESH_COMPRESSION:r[f]=new Yt(o,this.dracoLoader);break;case M.KHR_TEXTURE_TRANSFORM:r[f]=new Zt;break;case M.KHR_MESH_QUANTIZATION:r[f]=new Qt;break;default:h.indexOf(f)>=0&&l[f]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+f+'".')}}a.setExtensions(r),a.setPlugins(l),a.parse(s,n)}parseAsync(e,t){let s=this;return new Promise(function(n,o){s.parse(e,t,n,o)})}};function ys(){let c={};return{get:function(e){return c[e]},add:function(e,t){c[e]=t},remove:function(e){delete c[e]},removeAll:function(){c={}}}}function B(c,e,t){let s=c.json.materials[e];return s.extensions&&s.extensions[t]?s.extensions[t]:null}var M={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DIFFUSE_ROUGHNESS:"KHR_materials_diffuse_roughness",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",KHR_MESHOPT_COMPRESSION:"KHR_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"},Lt=class{constructor(e){this.parser=e,this.name=M.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let s=0,n=t.length;s<n;s++){let o=t[s];o.extensions&&o.extensions[this.name]&&o.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,o.extensions[this.name].light)}}_loadLight(e){let t=this.parser,s="light:"+e,n=t.cache.get(s);if(n)return n;let o=t.json,i=((o.extensions&&o.extensions[this.name]||{}).lights||[])[e],a,u=new re(16777215);i.color!==void 0&&u.setRGB(i.color[0],i.color[1],i.color[2],le);let f=i.range!==void 0?i.range:0;switch(i.type){case"directional":a=new Ve(u),a.target.position.set(0,0,-1),a.add(a.target);break;case"point":a=new Hn(u),a.distance=f;break;case"spot":a=new Fn(u),a.distance=f,i.spot=i.spot||{},i.spot.innerConeAngle=i.spot.innerConeAngle!==void 0?i.spot.innerConeAngle:0,i.spot.outerConeAngle=i.spot.outerConeAngle!==void 0?i.spot.outerConeAngle:Math.PI/4,a.angle=i.spot.outerConeAngle,a.penumbra=1-i.spot.innerConeAngle/i.spot.outerConeAngle,a.target.position.set(0,0,-1),a.add(a.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+i.type)}return a.position.set(0,0,0),fe(a,i),i.intensity!==void 0&&(a.intensity=i.intensity),a.name=t.createUniqueName(i.name||"light_"+e),n=Promise.resolve(a),t.cache.add(s,n),n}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){let t=this,s=this.parser,o=s.json.nodes[e],l=(o.extensions&&o.extensions[this.name]||{}).light;return l===void 0?null:this._loadLight(l).then(function(i){return s._getNodeRef(t.cache,l,i)})}},zt=class{constructor(){this.name=M.KHR_MATERIALS_UNLIT}getMaterialType(){return ze}extendParams(e,t,s){let n=[];e.color=new re(1,1,1),e.opacity=1;let o=t.pbrMetallicRoughness;if(o){if(Array.isArray(o.baseColorFactor)){let r=o.baseColorFactor;e.color.setRGB(r[0],r[1],r[2],le),e.opacity=r[3]}o.baseColorTexture!==void 0&&n.push(s.assignTexture(e,"map",o.baseColorTexture,_e))}return Promise.all(n)}},Ct=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);return s===null||s.emissiveStrength!==void 0&&(t.emissiveIntensity=s.emissiveStrength),Promise.resolve()}},Dt=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);if(s===null)return Promise.resolve();let n=[];if(s.clearcoatFactor!==void 0&&(t.clearcoat=s.clearcoatFactor),s.clearcoatTexture!==void 0&&n.push(this.parser.assignTexture(t,"clearcoatMap",s.clearcoatTexture)),s.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=s.clearcoatRoughnessFactor),s.clearcoatRoughnessTexture!==void 0&&n.push(this.parser.assignTexture(t,"clearcoatRoughnessMap",s.clearcoatRoughnessTexture)),s.clearcoatNormalTexture!==void 0&&(n.push(this.parser.assignTexture(t,"clearcoatNormalMap",s.clearcoatNormalTexture)),s.clearcoatNormalTexture.scale!==void 0)){let o=s.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new ue(o,o)}return Promise.all(n)}},It=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);if(s===null)return Promise.resolve();let n=[];return t.diffuseRoughness=s.diffuseRoughnessFactor!==void 0?s.diffuseRoughnessFactor:0,s.diffuseRoughnessTexture!==void 0&&n.push(this.parser.assignTexture(t,"diffuseRoughnessMap",s.diffuseRoughnessTexture)),Promise.all(n)}},Nt=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_DISPERSION}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);return s===null||(t.dispersion=s.dispersion!==void 0?s.dispersion:0),Promise.resolve()}},Ot=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);if(s===null)return Promise.resolve();let n=[];return s.iridescenceFactor!==void 0&&(t.iridescence=s.iridescenceFactor),s.iridescenceTexture!==void 0&&n.push(this.parser.assignTexture(t,"iridescenceMap",s.iridescenceTexture)),s.iridescenceIor!==void 0&&(t.iridescenceIOR=s.iridescenceIor),s.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=s.iridescenceThicknessMinimum),s.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=s.iridescenceThicknessMaximum),s.iridescenceThicknessTexture!==void 0&&n.push(this.parser.assignTexture(t,"iridescenceThicknessMap",s.iridescenceThicknessTexture)),Promise.all(n)}},Bt=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_SHEEN}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);if(s===null)return Promise.resolve();let n=[];if(t.sheenColor=new re(0,0,0),t.sheenRoughness=0,t.sheen=1,s.sheenColorFactor!==void 0){let o=s.sheenColorFactor;t.sheenColor.setRGB(o[0],o[1],o[2],le)}return s.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=s.sheenRoughnessFactor),s.sheenColorTexture!==void 0&&n.push(this.parser.assignTexture(t,"sheenColorMap",s.sheenColorTexture,_e)),s.sheenRoughnessTexture!==void 0&&n.push(this.parser.assignTexture(t,"sheenRoughnessMap",s.sheenRoughnessTexture)),Promise.all(n)}},kt=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);if(s===null)return Promise.resolve();let n=[];return s.transmissionFactor!==void 0&&(t.transmission=s.transmissionFactor),s.transmissionTexture!==void 0&&n.push(this.parser.assignTexture(t,"transmissionMap",s.transmissionTexture)),Promise.all(n)}},Ft=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_VOLUME}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);if(s===null)return Promise.resolve();let n=[];t.thickness=s.thicknessFactor!==void 0?s.thicknessFactor:0,s.thicknessTexture!==void 0&&n.push(this.parser.assignTexture(t,"thicknessMap",s.thicknessTexture)),t.attenuationDistance=s.attenuationDistance||1/0;let o=s.attenuationColor||[1,1,1];return t.attenuationColor=new re().setRGB(o[0],o[1],o[2],le),Promise.all(n)}},Ht=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_IOR}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);return s===null||(t.ior=s.ior!==void 0?s.ior:1.5,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},Ut=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_SPECULAR}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);if(s===null)return Promise.resolve();let n=[];t.specularIntensity=s.specularFactor!==void 0?s.specularFactor:1,s.specularTexture!==void 0&&n.push(this.parser.assignTexture(t,"specularIntensityMap",s.specularTexture));let o=s.specularColorFactor||[1,1,1];return t.specularColor=new re().setRGB(o[0],o[1],o[2],le),s.specularColorTexture!==void 0&&n.push(this.parser.assignTexture(t,"specularColorMap",s.specularColorTexture,_e)),Promise.all(n)}},Gt=class{constructor(e){this.parser=e,this.name=M.EXT_MATERIALS_BUMP}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);if(s===null)return Promise.resolve();let n=[];return t.bumpScale=s.bumpFactor!==void 0?s.bumpFactor:1,s.bumpTexture!==void 0&&n.push(this.parser.assignTexture(t,"bumpMap",s.bumpTexture)),Promise.all(n)}},Vt=class{constructor(e){this.parser=e,this.name=M.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return B(this.parser,e,this.name)!==null?Z:null}extendMaterialParams(e,t){let s=B(this.parser,e,this.name);if(s===null)return Promise.resolve();let n=[];return s.anisotropyStrength!==void 0&&(t.anisotropy=s.anisotropyStrength),s.anisotropyRotation!==void 0&&(t.anisotropyRotation=s.anisotropyRotation),s.anisotropyTexture!==void 0&&n.push(this.parser.assignTexture(t,"anisotropyMap",s.anisotropyTexture)),Promise.all(n)}},Kt=class{constructor(e){this.parser=e,this.name=M.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,s=t.json,n=s.textures[e];if(!n.extensions||!n.extensions[this.name])return null;let o=n.extensions[this.name],r=t.options.ktx2Loader;if(!r){if(s.extensionsRequired&&s.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,o.source,r)}},jt=class{constructor(e){this.parser=e,this.name=M.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,s=this.parser,n=s.json,o=n.textures[e];if(!o.extensions||!o.extensions[t])return null;let r=o.extensions[t],l=n.images[r.source],i=s.textureLoader;if(l.uri){let a=s.options.manager.getHandler(l.uri);a!==null&&(i=a)}return s.loadTextureImage(e,r.source,i)}},Xt=class{constructor(e){this.parser=e,this.name=M.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,s=this.parser,n=s.json,o=n.textures[e];if(!o.extensions||!o.extensions[t])return null;let r=o.extensions[t],l=n.images[r.source],i=s.textureLoader;if(l.uri){let a=s.options.manager.getHandler(l.uri);a!==null&&(i=a)}return s.loadTextureImage(e,r.source,i)}},ct=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,s=t.bufferViews[e];if(s.extensions&&s.extensions[this.name]){let n=s.extensions[this.name],o=this.parser.getDependency("buffer",n.buffer),r=this.parser.options.meshoptDecoder;if(!r||!r.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return o.then(function(l){let i=n.byteOffset||0,a=n.byteLength||0,u=n.count,f=n.byteStride,h=new Uint8Array(l,i,a);return r.decodeGltfBufferAsync?r.decodeGltfBufferAsync(u,f,h,n.mode,n.filter).then(function(m){return m.buffer}):r.ready.then(function(){let m=new ArrayBuffer(u*f);return r.decodeGltfBuffer(new Uint8Array(m),u,f,h,n.mode,n.filter),m})})}else return null}},Wt=class{constructor(e){this.name=M.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,s=t.nodes[e];if(!s.extensions||!s.extensions[this.name]||s.mesh===void 0)return null;let n=t.meshes[s.mesh];for(let a of n.primitives)if(a.mode!==ne.TRIANGLES&&a.mode!==ne.TRIANGLE_STRIP&&a.mode!==ne.TRIANGLE_FAN&&a.mode!==void 0)return null;let r=s.extensions[this.name].attributes,l=[],i={};for(let a in r)l.push(this.parser.getDependency("accessor",r[a]).then(u=>(i[a]=u,i[a])));return l.length<1?null:(l.push(this.parser.createNodeMesh(e)),Promise.all(l).then(a=>{let u=a.pop(),f=u.isGroup?u.children:[u],h=a[0].count,m=[];for(let p of f){let d=new Le,g=new W,v=new Qe,T=new W(1,1,1),x=new En(p.geometry,p.material,h);for(let b=0;b<h;b++)i.TRANSLATION&&g.fromBufferAttribute(i.TRANSLATION,b),i.ROTATION&&v.fromBufferAttribute(i.ROTATION,b),i.SCALE&&T.fromBufferAttribute(i.SCALE,b),x.setMatrixAt(b,d.compose(g,v,T));let y=null;for(let b in i)if(b==="_COLOR_0"){let w=i[b];x.instanceColor=new tt(w.array,w.itemSize,w.normalized)}else if(b!=="TRANSLATION"&&b!=="ROTATION"&&b!=="SCALE"){if(y===null){let S=x.geometry;y=new de,y.name=S.name;for(let D in S.attributes)y.setAttribute(D,S.attributes[D]);for(let D in S.morphAttributes)y.morphAttributes[D]=S.morphAttributes[D];S.index!==null&&y.setIndex(S.index),y.morphTargetsRelative=S.morphTargetsRelative;for(let D of S.groups)y.addGroup(D.start,D.count,D.materialIndex);S.boundingBox!==null&&(y.boundingBox=S.boundingBox.clone()),S.boundingSphere!==null&&(y.boundingSphere=S.boundingSphere.clone()),y.drawRange.start=S.drawRange.start,y.drawRange.count=S.drawRange.count,y.userData=Object.assign({},S.userData),x.geometry=y}let w=i[b];y.setAttribute(b,new tt(w.array,w.itemSize,w.normalized))}Tt.prototype.copy.call(x,p),this.parser.assignFinalMaterial(x),m.push(x)}return u.isGroup?(u.clear(),u.add(...m),u):m[0]}))}},es="glTF",Ke=12,Zn={JSON:1313821514,BIN:5130562},qt=class{constructor(e){this.name=M.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,Ke),s=new TextDecoder;if(this.header={magic:s.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==es)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");let n=this.header.length-Ke,o=new DataView(e,Ke),r=0;for(;r<n;){let l=o.getUint32(r,!0);r+=4;let i=o.getUint32(r,!0);if(r+=4,i===Zn.JSON){let a=new Uint8Array(e,Ke+r,l);this.content=s.decode(a)}else if(i===Zn.BIN){let a=Ke+r;this.body=e.slice(a,a+l)}r+=l}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}},Yt=class{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=M.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let s=this.json,n=this.dracoLoader,o=e.extensions[this.name].bufferView,r=e.extensions[this.name].attributes,l={},i={},a={};for(let u in r){let f=Jt[u]||u.toLowerCase();l[f]=r[u]}for(let u in e.attributes){let f=Jt[u]||u.toLowerCase();if(r[u]!==void 0){let h=s.accessors[e.attributes[u]],m=Ie[h.componentType];a[f]=m.name,i[f]=h.normalized===!0}}return t.getDependency("bufferView",o).then(function(u){return new Promise(function(f,h){n.decodeDracoFile(u,function(m){for(let p in m.attributes){let d=m.attributes[p],g=i[p];g!==void 0&&(d.normalized=g)}f(m)},l,a,le,h)})})}},Zt=class{constructor(){this.name=M.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let s=Math.cos(e.rotation),n=Math.sin(e.rotation);e.matrix.set(e.repeat.x*s,e.repeat.y*n,e.offset.x,-e.repeat.x*n,e.repeat.y*s,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},Qt=class{constructor(){this.name=M.KHR_MESH_QUANTIZATION}},ut=class extends On{constructor(e,t,s,n){super(e,t,s,n)}copySampleValue_(e){let t=this.resultBuffer,s=this.sampleValues,n=this.valueSize,o=e*n*3+n;for(let r=0;r!==n;r++)t[r]=s[o+r];return t}interpolate_(e,t,s,n){let o=this.resultBuffer,r=this.sampleValues,l=this.valueSize,i=l*2,a=l*3,u=n-t,f=(s-t)/u,h=f*f,m=h*f,p=e*a,d=p-a,g=-2*m+3*h,v=m-h,T=1-g,x=v-h+f;for(let y=0;y!==l;y++){let b=r[d+y+l],w=r[d+y+i]*u,S=r[p+y+l],D=r[p+y]*u;o[y]=T*b+x*w+g*S+v*D}return o}},bs=new Qe,$t=class extends ut{interpolate_(e,t,s,n){let o=super.interpolate_(e,t,s,n);return bs.fromArray(o).normalize().toArray(o),o}},ne={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},Ie={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},Qn={9728:pt,9729:ve,9984:fn,9985:dn,9986:hn,9987:Fe},$n={33071:cn,33648:un,10497:Re},Et={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Jt={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},Te={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},ws={CUBICSPLINE:void 0,LINEAR:gt,STEP:vn},Pt={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function Ss(c){return c.DefaultMaterial===void 0&&(c.DefaultMaterial=new wt({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:We})),c.DefaultMaterial}function Me(c,e,t){for(let s in t.extensions)c[s]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[s]=t.extensions[s])}function fe(c,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(c.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function As(c,e,t){let s=!1,n=!1,o=!1;for(let a=0,u=e.length;a<u;a++){let f=e[a];if(f.POSITION!==void 0&&(s=!0),f.NORMAL!==void 0&&(n=!0),f.COLOR_0!==void 0&&(o=!0),s&&n&&o)break}if(!s&&!n&&!o)return Promise.resolve(c);let r=[],l=[],i=[];for(let a=0,u=e.length;a<u;a++){let f=e[a];if(s){let h=f.POSITION!==void 0?t.getDependency("accessor",f.POSITION):c.attributes.position;r.push(h)}if(n){let h=f.NORMAL!==void 0?t.getDependency("accessor",f.NORMAL):c.attributes.normal;l.push(h)}if(o){let h=f.COLOR_0!==void 0?t.getDependency("accessor",f.COLOR_0):c.attributes.color;i.push(h)}}return Promise.all([Promise.all(r),Promise.all(l),Promise.all(i)]).then(function(a){let u=a[0],f=a[1],h=a[2];return s&&(c.morphAttributes.position=u),n&&(c.morphAttributes.normal=f),o&&(c.morphAttributes.color=h),c.morphTargetsRelative=!0,c})}function Rs(c,e){if(c.updateMorphTargets(),e.weights!==void 0)for(let t=0,s=e.weights.length;t<s;t++)c.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){let t=e.extras.targetNames;if(c.morphTargetInfluences.length===t.length){c.morphTargetDictionary={};for(let s=0,n=t.length;s<n;s++)c.morphTargetDictionary[t[s]]=s}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function Ms(c){let e,t=c.extensions&&c.extensions[M.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+_t(t.attributes):e=c.indices+":"+_t(c.attributes)+":"+c.mode,c.targets!==void 0)for(let s=0,n=c.targets.length;s<n;s++)e+=":"+_t(c.targets[s]);return e}function _t(c){let e="",t=Object.keys(c).sort();for(let s=0,n=t.length;s<n;s++)e+=t[s]+":"+c[t[s]]+";";return e}function en(c){switch(c){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function Es(c){return c.search(/\.jpe?g($|\?)/i)>0||c.search(/^data\:image\/jpeg/)===0?"image/jpeg":c.search(/\.webp($|\?)/i)>0||c.search(/^data\:image\/webp/)===0?"image/webp":c.search(/\.ktx2($|\?)/i)>0||c.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}var Ps=new Le,tn=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new ys,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let s=!1,n=-1,o=!1,r=-1;if(typeof navigator<"u"&&typeof navigator.userAgent<"u"){let l=navigator.userAgent;s=/^((?!chrome|android).)*safari/i.test(l)===!0;let i=l.match(/Version\/(\d+)/);n=s&&i?parseInt(i[1],10):-1,o=l.indexOf("Firefox")>-1,r=o?l.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||s&&n<17||o&&r<98?(this.textureLoader=new kn(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)):(this.textureLoader=new Un(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new Rt(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType("arraybuffer"),(this.options.withCredentials||this.options.crossOrigin==="use-credentials")&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let s=this,n=this.json,o=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(r){return r._markDefs&&r._markDefs()}),Promise.all(this._invokeAll(function(r){return r.beforeRoot&&r.beforeRoot()})).then(function(){return Promise.all([s.getDependencies("scene"),s.getDependencies("animation"),s.getDependencies("camera")])}).then(function(r){let l={scene:r[0][n.scene||0],scenes:r[0],animations:r[1],cameras:r[2],asset:n.asset,parser:s,userData:{}};return Me(o,l,n),fe(l,n),Promise.all(s._invokeAll(function(i){return i.afterRoot&&i.afterRoot(l)})).then(function(){for(let i of l.scenes)i.updateMatrixWorld();e(l)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],s=this.json.meshes||[];for(let n=0,o=t.length;n<o;n++){let r=t[n].joints;for(let l=0,i=r.length;l<i;l++)e[r[l]].isBone=!0}for(let n=0,o=e.length;n<o;n++){let r=e[n];r.mesh!==void 0&&(this._addNodeRef(this.meshCache,r.mesh),r.skin!==void 0&&(s[r.mesh].isSkinnedMesh=!0)),r.camera!==void 0&&this._addNodeRef(this.cameraCache,r.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,s){if(e.refs[t]<=1)return s;let n=s.clone(),o=(r,l)=>{let i=this.associations.get(r);i!=null&&this.associations.set(l,i);for(let[a,u]of r.children.entries())o(u,l.children[a])};return o(s,n),n.name+="_instance_"+e.uses[t]++,n}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let s=0;s<t.length;s++){let n=e(t[s]);if(n)return n}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let s=[];for(let n=0;n<t.length;n++){let o=e(t[n]);o&&s.push(o)}return s}getDependency(e,t){let s=e+":"+t,n=this.cache.get(s);if(!n){switch(e){case"scene":n=this.loadScene(t);break;case"node":n=this._invokeOne(function(o){return o.loadNode&&o.loadNode(t)});break;case"mesh":n=this._invokeOne(function(o){return o.loadMesh&&o.loadMesh(t)});break;case"accessor":n=this.loadAccessor(t);break;case"bufferView":n=this._invokeOne(function(o){return o.loadBufferView&&o.loadBufferView(t)});break;case"buffer":n=this.loadBuffer(t);break;case"material":n=this._invokeOne(function(o){return o.loadMaterial&&o.loadMaterial(t)});break;case"texture":n=this._invokeOne(function(o){return o.loadTexture&&o.loadTexture(t)});break;case"skin":n=this.loadSkin(t);break;case"animation":n=this._invokeOne(function(o){return o.loadAnimation&&o.loadAnimation(t)});break;case"camera":n=this.loadCamera(t);break;default:if(n=this._invokeOne(function(o){return o!=this&&o.getDependency&&o.getDependency(e,t)}),!n)throw new Error("Unknown type: "+e);break}this.cache.add(s,n)}return n}getDependencies(e){let t=this.cache.get(e);if(!t){let s=this,n=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(n.map(function(o,r){return s.getDependency(e,r)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],s=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[M.KHR_BINARY_GLTF].body);let n=this.options;return new Promise(function(o,r){s.load(De.resolveURL(t.uri,n.path),o,void 0,function(){r(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(s){let n=t.byteLength||0,o=t.byteOffset||0;return s.slice(o,o+n)})}loadAccessor(e){let t=this,s=this.json,n=this.json.accessors[e];if(n.bufferView===void 0&&n.sparse===void 0){let r=Et[n.type],l=Ie[n.componentType],i=n.normalized===!0,a=new l(n.count*r);return Promise.resolve(new Ge(a,r,i))}let o=[];return n.bufferView!==void 0?o.push(this.getDependency("bufferView",n.bufferView)):o.push(null),n.sparse!==void 0&&(o.push(this.getDependency("bufferView",n.sparse.indices.bufferView)),o.push(this.getDependency("bufferView",n.sparse.values.bufferView))),Promise.all(o).then(function(r){let l=r[0],i=Et[n.type],a=Ie[n.componentType],u=a.BYTES_PER_ELEMENT,f=u*i,h=n.byteOffset||0,m=n.bufferView!==void 0?s.bufferViews[n.bufferView].byteStride:void 0,p=n.normalized===!0,d,g;if(m&&m!==f){let v=Math.floor(h/m),T="InterleavedBuffer:"+n.bufferView+":"+n.componentType+":"+v+":"+n.count,x=t.cache.get(T);x||(d=new a(l,v*m,n.count*m/u),x=new yt(d,m/u),t.cache.add(T,x)),g=new bt(x,i,h%m/u,p)}else l===null?d=new a(n.count*i):d=new a(l,h,n.count*i),g=new Ge(d,i,p);if(n.sparse!==void 0){let v=Et.SCALAR,T=Ie[n.sparse.indices.componentType],x=n.sparse.indices.byteOffset||0,y=n.sparse.values.byteOffset||0,b=new T(r[1],x,n.sparse.count*v),w=new a(r[2],y,n.sparse.count*i);l!==null&&(g=new Ge(g.array.slice(),g.itemSize,g.normalized)),g.normalized=!1;for(let S=0,D=b.length;S<D;S++){let G=b[S];if(g.setX(G,w[S*i]),i>=2&&g.setY(G,w[S*i+1]),i>=3&&g.setZ(G,w[S*i+2]),i>=4&&g.setW(G,w[S*i+3]),i>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}g.normalized=p}return g})}loadTexture(e){let t=this.json,s=this.options,o=t.textures[e].source,r=t.images[o],l=this.textureLoader;if(r.uri){let i=s.manager.getHandler(r.uri);i!==null&&(l=i)}return this.loadTextureImage(e,o,l)}loadTextureImage(e,t,s){let n=this,o=this.json,r=o.textures[e],l=o.images[t],i=(l.uri||l.bufferView)+":"+r.sampler;if(this.textureCache[i])return this.textureCache[i];let a=this.loadImageSource(t,s).then(function(u){u.flipY=!1,u.name=r.name||l.name||"",u.name===""&&typeof l.uri=="string"&&l.uri.startsWith("data:image/")===!1&&(u.name=l.uri);let h=(o.samplers||{})[r.sampler]||{};return u.magFilter=Qn[h.magFilter]||ve,u.minFilter=Qn[h.minFilter]||Fe,u.wrapS=$n[h.wrapS]||Re,u.wrapT=$n[h.wrapT]||Re,u.generateMipmaps=!u.isCompressedTexture&&u.minFilter!==pt&&u.minFilter!==ve,n.associations.set(u,{textures:e}),u}).catch(function(){return null});return this.textureCache[i]=a,a}loadImageSource(e,t){let s=this,n=this.json,o=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(h=>h.clone());let r=n.images[e],l=self.URL||self.webkitURL,i=r.uri||"",a=!1,u;if(t.isKTX2Loader===!0&&r.bufferView!==void 0)u=s.getDependency("bufferView",r.bufferView).then(function(h){return new Promise(function(m,p){t.parse(h,m,p)})});else{if(r.bufferView!==void 0)i=s.getDependency("bufferView",r.bufferView).then(function(h){a=!0;let m=new Blob([h],{type:r.mimeType});return i=l.createObjectURL(m),i});else if(r.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");u=Promise.resolve(i).then(function(h){return new Promise(function(m,p){let d=m;t.isImageBitmapLoader===!0&&(d=function(g){let v=new Ue(g);v.needsUpdate=!0,m(v)}),t.load(De.resolveURL(h,o.path),d,void 0,p)})})}let f=u.then(function(h){return a===!0&&l.revokeObjectURL(i),fe(h,r),h.userData.mimeType=r.mimeType||Es(r.uri),h}).catch(function(h){throw console.error("THREE.GLTFLoader: Couldn't load texture",i),h});return this.sourceCache[e]=f,f}assignTexture(e,t,s,n){let o=this;return this.getDependency("texture",s.index).then(function(r){if(!r)return null;if(s.texCoord!==void 0&&s.texCoord>0&&(r=r.clone(),r.channel=s.texCoord),o.extensions[M.KHR_TEXTURE_TRANSFORM]){let l=s.extensions!==void 0?s.extensions[M.KHR_TEXTURE_TRANSFORM]:void 0;if(l){let i=o.associations.get(r);r=o.extensions[M.KHR_TEXTURE_TRANSFORM].extendTexture(r,l),o.associations.set(r,i)}}return n!==void 0&&(r.colorSpace=n),e[t]=r,r})}assignFinalMaterial(e){let t=e.geometry,s=e.material,n=t.attributes.tangent===void 0,o=t.attributes.color!==void 0,r=t.attributes.normal===void 0;if(e.isPoints){let l="PointsMaterial:"+s.uuid,i=this.cache.get(l);i||(i=new Cn,Je.prototype.copy.call(i,s),i.color.copy(s.color),i.map=s.map,i.sizeAttenuation=!1,this.cache.add(l,i)),s=i}else if(e.isLine){let l="LineBasicMaterial:"+s.uuid,i=this.cache.get(l);i||(i=new Pn,Je.prototype.copy.call(i,s),i.color.copy(s.color),i.map=s.map,this.cache.add(l,i)),s=i}if(n||o||r){let l="ClonedMaterial:"+s.uuid+":";n&&(l+="derivative-tangents:"),o&&(l+="vertex-colors:"),r&&(l+="flat-shading:");let i=this.cache.get(l);i||(i=s.clone(),o&&(i.vertexColors=!0),r&&(i.flatShading=!0),n&&(i.normalScale&&(i.normalScale.y*=-1),i.clearcoatNormalScale&&(i.clearcoatNormalScale.y*=-1)),this.cache.add(l,i),this.associations.set(i,this.associations.get(s))),s=i}e.material=s}getMaterialType(){return wt}loadMaterial(e){let t=this,s=this.json,n=this.extensions,o=s.materials[e],r,l={},i=o.extensions||{},a=[];if(i[M.KHR_MATERIALS_UNLIT]){let f=n[M.KHR_MATERIALS_UNLIT];r=f.getMaterialType(),a.push(f.extendParams(l,o,t))}else{let f=o.pbrMetallicRoughness||{};if(l.color=new re(1,1,1),l.opacity=1,Array.isArray(f.baseColorFactor)){let h=f.baseColorFactor;l.color.setRGB(h[0],h[1],h[2],le),l.opacity=h[3]}f.baseColorTexture!==void 0&&a.push(t.assignTexture(l,"map",f.baseColorTexture,_e)),l.metalness=f.metallicFactor!==void 0?f.metallicFactor:1,l.roughness=f.roughnessFactor!==void 0?f.roughnessFactor:1,f.metallicRoughnessTexture!==void 0&&(a.push(t.assignTexture(l,"metalnessMap",f.metallicRoughnessTexture)),a.push(t.assignTexture(l,"roughnessMap",f.metallicRoughnessTexture))),r=this._invokeOne(function(h){return h.getMaterialType&&h.getMaterialType(e)}),a.push(Promise.all(this._invokeAll(function(h){return h.extendMaterialParams&&h.extendMaterialParams(e,l)})))}o.doubleSided===!0&&(l.side=ge);let u=o.alphaMode||Pt.OPAQUE;if(u===Pt.BLEND?(l.transparent=!0,l.depthWrite=!1):(l.transparent=!1,u===Pt.MASK&&(l.alphaTest=o.alphaCutoff!==void 0?o.alphaCutoff:.5)),o.normalTexture!==void 0&&r!==ze&&(a.push(t.assignTexture(l,"normalMap",o.normalTexture)),l.normalScale=new ue(1,1),o.normalTexture.scale!==void 0)){let f=o.normalTexture.scale;l.normalScale.set(f,f)}if(o.occlusionTexture!==void 0&&r!==ze&&(a.push(t.assignTexture(l,"aoMap",o.occlusionTexture)),o.occlusionTexture.strength!==void 0&&(l.aoMapIntensity=o.occlusionTexture.strength)),o.emissiveFactor!==void 0&&r!==ze){let f=o.emissiveFactor;l.emissive=new re().setRGB(f[0],f[1],f[2],le)}return o.emissiveTexture!==void 0&&r!==ze&&a.push(t.assignTexture(l,"emissiveMap",o.emissiveTexture,_e)),Promise.all(a).then(function(){let f=new r(l);return o.name&&(f.name=o.name),fe(f,o),t.associations.set(f,{materials:e}),o.extensions&&Me(n,f,o),f})}createUniqueName(e){let t=Gn.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){let t=this,s=this.extensions,n=this.primitiveCache;function o(l){return s[M.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(l,t).then(function(i){return Jn(i,l,t)})}let r=[];for(let l=0,i=e.length;l<i;l++){let a=e[l],u=Ms(a),f=n[u];if(f)r.push(f.promise);else{let h;a.extensions&&a.extensions[M.KHR_DRACO_MESH_COMPRESSION]?h=o(a):h=Jn(new de,a,t),a.mode===ne.TRIANGLE_STRIP?h=h.then(m=>Mt(m,Ze)):a.mode===ne.TRIANGLE_FAN&&(h=h.then(m=>Mt(m,He))),n[u]={primitive:a,promise:h},r.push(h)}}return Promise.all(r)}loadMesh(e){let t=this,s=this.json,n=this.extensions,o=s.meshes[e],r=o.primitives,l=[];for(let i=0,a=r.length;i<a;i++){let u=r[i].material===void 0?Ss(this.cache):this.getDependency("material",r[i].material);l.push(u)}return l.push(t.loadGeometries(r)),Promise.all(l).then(async function(i){let a=i.slice(0,i.length-1),u=i[i.length-1],f=[];for(let m=0,p=u.length;m<p;m++){let d=u[m],g=r[m],v,T=a[m];if(g.mode===ne.TRIANGLES||g.mode===ne.TRIANGLE_STRIP||g.mode===ne.TRIANGLE_FAN||g.mode===void 0){let x=o.isSkinnedMesh===!0,y=d.hasAttribute("skinIndex")&&d.hasAttribute("skinWeight");x&&y===!1&&console.warn("THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled."),v=x&&y?new An(d,T):new Y(d,T),v.isSkinnedMesh===!0&&v.normalizeSkinWeights()}else if(g.mode===ne.LINES)v=new Ln(d,T);else if(g.mode===ne.LINE_STRIP)v=new _n(d,T);else if(g.mode===ne.LINE_LOOP)v=new zn(d,T);else if(g.mode===ne.POINTS)v=new nt(d,T);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+g.mode);Object.keys(v.geometry.morphAttributes).length>0&&Rs(v,o),v.name=t.createUniqueName(o.name||"mesh_"+e),fe(v,o),g.extensions&&Me(n,v,g),t.assignFinalMaterial(v),f.push(v)}for(let m=0,p=f.length;m<p;m++)t.associations.set(f[m],{meshes:e,primitives:m});if(f.length===1)return o.extensions&&Me(n,f[0],o),f[0];let h=new $e;o.extensions&&Me(n,h,o),t.associations.set(h,{meshes:e});for(let m=0,p=f.length;m<p;m++)h.add(f[m]);return h})}loadCamera(e){let t,s=this.json.cameras[e],n=s[s.type];if(!n){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return s.type==="perspective"?t=new Ce(ce.radToDeg(n.yfov),n.aspectRatio||1,n.znear||1,n.zfar||2e6):s.type==="orthographic"&&(t=new at(-n.xmag,n.xmag,n.ymag,-n.ymag,n.znear,n.zfar)),s.name&&(t.name=this.createUniqueName(s.name)),fe(t,s),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],s=[];for(let n=0,o=t.joints.length;n<o;n++)s.push(this._loadNodeShallow(t.joints[n]));return t.inverseBindMatrices!==void 0?s.push(this.getDependency("accessor",t.inverseBindMatrices)):s.push(null),Promise.all(s).then(function(n){let o=n.pop(),r=n,l=[],i=[];for(let a=0,u=r.length;a<u;a++){let f=r[a];if(f){l.push(f);let h=new Le;o!==null&&h.fromArray(o.array,a*16),i.push(h)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[a])}return new Mn(l,i)})}loadAnimation(e){let t=this.json,s=this,n=t.animations[e],o=n.name?n.name:"animation_"+e,r=[],l=[],i=[],a=[],u=[];for(let f=0,h=n.channels.length;f<h;f++){let m=n.channels[f],p=n.samplers[m.sampler],d=m.target,g=d.node,v=n.parameters!==void 0?n.parameters[p.input]:p.input,T=n.parameters!==void 0?n.parameters[p.output]:p.output;d.node!==void 0&&(r.push(this.getDependency("node",g)),l.push(this.getDependency("accessor",v)),i.push(this.getDependency("accessor",T)),a.push(p),u.push(d))}return Promise.all([Promise.all(r),Promise.all(l),Promise.all(i),Promise.all(a),Promise.all(u)]).then(function(f){let h=f[0],m=f[1],p=f[2],d=f[3],g=f[4],v=[];for(let x=0,y=h.length;x<y;x++){let b=h[x],w=m[x],S=p[x],D=d[x],G=g[x];if(b===void 0)continue;b.updateMatrix&&b.updateMatrix();let X=s._createAnimationTracks(b,w,S,D,G);if(X)for(let V=0;V<X.length;V++)v.push(X[V])}let T=new At(o,void 0,v);return fe(T,n),T})}createNodeMesh(e){let t=this.json,s=this,n=t.nodes[e];return n.mesh===void 0?null:s.getDependency("mesh",n.mesh).then(function(o){let r=s._getNodeRef(s.meshCache,n.mesh,o);return n.weights!==void 0&&r.traverse(function(l){if(l.isMesh)for(let i=0,a=n.weights.length;i<a;i++)l.morphTargetInfluences[i]=n.weights[i]}),r})}loadNode(e){let t=this.json,s=this,n=t.nodes[e],o=s._loadNodeShallow(e),r=[],l=n.children||[];for(let a=0,u=l.length;a<u;a++)r.push(s.getDependency("node",l[a]));let i=n.skin===void 0?Promise.resolve(null):s.getDependency("skin",n.skin);return Promise.all([o,Promise.all(r),i]).then(function(a){let u=a[0],f=a[1],h=a[2];h!==null&&u.traverse(function(m){m.isSkinnedMesh&&m.bind(h,Ps)});for(let m=0,p=f.length;m<p;m++)u.add(f[m]);if(u.userData.pivot!==void 0&&f.length>0){let m=u.userData.pivot,p=f[0];u.pivot=new W().fromArray(m),u.position.x-=m[0],u.position.y-=m[1],u.position.z-=m[2],p.position.set(0,0,0),delete u.userData.pivot}return u})}_loadNodeShallow(e){let t=this.json,s=this.extensions,n=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let o=t.nodes[e],r=o.name?n.createUniqueName(o.name):"",l=[],i=n._invokeOne(function(a){return a.createNodeMesh&&a.createNodeMesh(e)});return i&&l.push(i),o.camera!==void 0&&l.push(n.getDependency("camera",o.camera).then(function(a){return n._getNodeRef(n.cameraCache,o.camera,a)})),n._invokeAll(function(a){return a.createNodeAttachment&&a.createNodeAttachment(e)}).forEach(function(a){l.push(a)}),this.nodeCache[e]=Promise.all(l).then(function(a){let u;if(o.isBone===!0?u=new Rn:a.length>1?u=new $e:a.length===1?u=a[0]:u=new Tt,u!==a[0])for(let f=0,h=a.length;f<h;f++)u.add(a[f]);if(o.name&&(u.userData.name=o.name,u.name=r),fe(u,o),o.extensions&&Me(s,u,o),o.matrix!==void 0){let f=new Le;f.fromArray(o.matrix),u.applyMatrix4(f)}else o.translation!==void 0&&u.position.fromArray(o.translation),o.rotation!==void 0&&u.quaternion.fromArray(o.rotation),o.scale!==void 0&&u.scale.fromArray(o.scale);if(!n.associations.has(u))n.associations.set(u,{});else if(o.mesh!==void 0&&n.meshCache.refs[o.mesh]>1){let f=n.associations.get(u);n.associations.set(u,{...f})}return n.associations.get(u).nodes=e,u}),this.nodeCache[e]}loadScene(e){let t=this.extensions,s=this.json.scenes[e],n=this,o=new $e;s.name&&(o.name=n.createUniqueName(s.name)),fe(o,s),s.extensions&&Me(t,o,s);let r=s.nodes||[],l=[];for(let i=0,a=r.length;i<a;i++)l.push(n.getDependency("node",r[i]));return Promise.all(l).then(function(i){for(let u=0,f=i.length;u<f;u++){let h=i[u];h.parent!==null?o.add(qn(h)):o.add(h)}let a=u=>{let f=new Map;for(let[h,m]of n.associations)(h instanceof Je||h instanceof Ue)&&f.set(h,m);return u.traverse(h=>{let m=n.associations.get(h);m!=null&&f.set(h,m)}),f};return n.associations=a(o),o})}_createAnimationTracks(e,t,s,n,o){let r=[],l=e.name?e.name:e.uuid,i=[];function a(m){m.morphTargetInfluences&&i.push(m.name?m.name:m.uuid)}Te[o.path]===Te.weights?(a(e),e.isGroup&&e.children.forEach(a)):i.push(l);let u;switch(Te[o.path]){case Te.weights:u=St;break;case Te.rotation:u=rt;break;case Te.translation:case Te.scale:u=it;break;default:switch(s.itemSize){case 1:u=St;break;case 2:case 3:default:u=it;break}break}let f=n.interpolation!==void 0?ws[n.interpolation]:gt,h=this._getArrayFromAccessor(s);for(let m=0,p=i.length;m<p;m++){let d=new u(i[m]+"."+Te[o.path],t.array,h,f);n.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(d),r.push(d)}return r}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let s=en(t.constructor),n=new Float32Array(t.length);for(let o=0,r=t.length;o<r;o++)n[o]=t[o]*s;t=n}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(s){let n=this instanceof rt?$t:ut;return new n(this.times,this.values,this.getValueSize()/3,s)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function _s(c,e,t){let s=e.attributes,n=new wn;if(s.POSITION!==void 0){let l=t.json.accessors[s.POSITION],i=l.min,a=l.max;if(i!==void 0&&a!==void 0){if(n.set(new W(i[0],i[1],i[2]),new W(a[0],a[1],a[2])),l.normalized){let u=en(Ie[l.componentType]);n.min.multiplyScalar(u),n.max.multiplyScalar(u)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;let o=e.targets;if(o!==void 0){let l=new W,i=new W;for(let a=0,u=o.length;a<u;a++){let f=o[a];if(f.POSITION!==void 0){let h=t.json.accessors[f.POSITION],m=h.min,p=h.max;if(m!==void 0&&p!==void 0){if(i.setX(Math.max(Math.abs(m[0]),Math.abs(p[0]))),i.setY(Math.max(Math.abs(m[1]),Math.abs(p[1]))),i.setZ(Math.max(Math.abs(m[2]),Math.abs(p[2]))),h.normalized){let d=en(Ie[h.componentType]);i.multiplyScalar(d)}l.max(i)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}n.expandByVector(l)}c.boundingBox=n;let r=new Sn;n.getCenter(r.center),r.radius=n.min.distanceTo(n.max)/2,c.boundingSphere=r}function Jn(c,e,t){let s=e.attributes,n=[];function o(r,l){return t.getDependency("accessor",r).then(function(i){c.setAttribute(l,i)})}for(let r in s){let l=Jt[r]||r.toLowerCase();l in c.attributes||n.push(o(s[r],l))}if(e.indices!==void 0&&!c.index){let r=t.getDependency("accessor",e.indices).then(function(l){c.setIndex(l)});n.push(r)}return vt.workingColorSpace!==le&&"COLOR_0"in s&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${vt.workingColorSpace}" not supported.`),fe(c,e),_s(c,e,t),Promise.all(n).then(function(){return e.targets!==void 0?As(c,e.targets,t):c})}var j=[.78,.5,.24],O=[.42,.235,.12],_=[.245,.113,.065],Ee=[.46,.052,.04],ye=[.22,.034,.027],A=[.058,.031,.028],E=(c,e)=>c.map(t=>t*e),{PI:nn,sin:se,cos:F,exp:sn,pow:je}=Math;function ht(c,e,t,s){let n=[],o=[],r=[];function l(u,f,h,m,p,d=p,g=p,v=d){let T=n.length/3;n.push(...u,...f,...h,...m),o.push(...p,...d,...g,...v),r.push(T,T+1,T+2,T,T+2,T+3)}function i(u,f){for(let h=1;h<u.length;h++){let m=u[h-1],p=u[h],d=([g,v,T,x,y,b],[w,S])=>[g+x*w,v+y*w+S,T+b*w];for(let g=1;g<f.length;g++){let v=f[g-1],T=f[g];l(d(m,v),d(m,T),d(p,T),d(p,v),E(v[2],m[6]??1),E(T[2],m[6]??1),E(T[2],p[6]??1),E(v[2],p[6]??1))}}}function a(){let u=new de;u.setIndex(r),u.setAttribute("position",new ie(n,3)),u.setAttribute("color",new ie(o,3));let f=new J({vertexColors:!0,side:ge,uniforms:{house:c.userData.house,energy:{value:1},fogDensity:{value:t.density},mist:{value:t.color}},vertexShader:`
        varying vec3 tint;
        varying vec3 pos;
        void main(){
          pos=position;
          tint=color;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,fragmentShader:`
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
        }`}),h=new Y(u,f);return h.name=s,h.layers.set(e),c.add(h),h}return{quad:l,mould:i,finish:a}}function Ls(c,e){let t=[.035,.029,.03],s=[.2,.17,.15],n=[.35,.305,.25],o=[.116,.101,.098],r=[.056,.047,.048],l=-e*.24,i=5.03,a=-.38,u=0,f=(p,d,g)=>{let v=g*F(u)+d*se(u);return[e*5.58+p*F(l)+v*se(l),i+d*F(u)-g*se(u),a+v*F(l)-p*se(l)]};function h(p,d,g,v,T,x,y=x){c(f(p,g,T),f(d,g,T),f(d,v,T),f(p,v,T),x,x,y,y)}function m(p,d,g,v,T,x,y,b){h(p,d,g,v,x,y,b),h(p,d,g,v,T,t);for(let w of[p,d])c(f(w,g,T),f(w,g,x),f(w,v,x),f(w,v,T),b,y,b,t);for(let w of[g,v])c(f(p,w,T),f(d,w,T),f(d,w,x),f(p,w,x),t,b,b,t)}for(let p of[-1,1])for(let d of[-.42,-.07])m(p*.34-.011,p*.34+.011,2.7,.07,d-.012,d+.012,n,r);m(-.456,.456,.088,.008,-.49,0,s,t);for(let p=0;p<8;p++){u=.025+.008*p*p;let d=.255;m(-.444,.444,0,-d,-.47,0,s,r),h(-.402,.402,-.009,-d+.009,.003,t),h(-.39,.39,-.02,-d+.019,.006,o,r),h(-.037,.037,-.02,-d+.019,.008,r,t),h(-.4,.4,-.003,-.009,.005,n);for(let g of[-1,1]){let v=g*.425;m(v-.018,v+.018,-.003,-d+.002,.001,.019,n,r);for(let x of[-.047,-.209])h(v-.011,v+.011,x+.011,x-.011,.021,t,s);let T=g*.446;c(f(T,-.052,-.37),f(T,-.052,-.12),f(T,-.195,-.12),f(T,-.195,-.37),t,t,r,s)}i-=(d+.007)*F(u),a-=(d+.007)*se(u)*F(l)}}function zs(c,e){let{mould:t,quad:s,finish:n}=ht(c,0,c.fog,"Proscenium"),o=[],r=-1.35,l=(a,u,f,h,m)=>o.push([a,u,r,f,h,0,m*(.87+.13*F(u*2.7+a))]);for(let a of[-1,1]){let u=[],f=e?22:59,h=e?18:38;for(let d=0;d<=f;d++){let g=4.04*d/f;u.push([a*5.15,g,r,a,0,0,.47+.41*sn(-g*.8)+.22*je(F(g*1.53),4)])}for(let d=1;d<=h;d++){let g=d/h*nn*.5;u.push([a*(3.92+1.23*F(g)),4.04+1.23*se(g),r,a*F(g),se(g),0,.54+.2*F(g*3)])}if(a<0)o.push(...u);else{let d=e?20:100;for(let g=1;g<d;g++)l(-3.92+g/d*7.84,5.27,0,1,.5);o.push(...u.reverse())}Ls(s,a);let m=5.17*a,p=9.8*a;s([m,-1,r-.03],[m,9,r-.03],[p,9,r-.03],[p,-1,r-.03],_,A,A,A);for(let d=0;d<14;d++){let g=a*(5.68+d*.119),v=-1.348+d*.139,T=.48+.34*F(d*.95);t([[g,0,v,a,0,0,T],[g,7.3,v,a,0,0,T*.46]],[[0,0,_],[.02,0,O],[.045,0,A],[.119,0,A]]),s([g,0,v],[g,7.3,v],[g+a*.119,7.3,v+.14],[g+a*.119,0,v+.14],E(ye,T),A,A,E(_,T))}}s([-5.19,5.26,r-.03],[-5.19,10,r-.03],[5.19,10,r-.03],[5.19,5.26,r-.03],A,_,_,A);let i=[[0,-.55,A],[0,.02,_],[.03,.095,j],[.055,.087,O],[.063,.09,j],[.08,.054,_],[.15,.042,A],[.175,.07,O],[.186,.127,j],[.21,.145,O],[.245,.142,_],[.254,.126,j],[.29,.061,A],[.38,.043,O],[.418,.04,_],[.43,.13,j],[.47,.14,O],[.52,.05,A],[.58,0,_]];for(let a=1;a<o.length;a++){let u=o[a-1],f=o[a],h=(d,[g,v])=>[d[0]+d[3]*g,d[1]+d[4]*g,r+v];for(let d=1;d<i.length;d++){let g=i[d-1],v=i[d];s(h(u,g),h(u,v),h(f,v),h(f,g),E(g[2],u[6]),E(v[2],u[6]),E(v[2],f[6]),E(g[2],f[6]))}let m=[.111,.087],p=[.112,.119];s(h(u,m),h(f,[.082,.071]),h(f,p),h(f,[.144,.071]),_,E(j,.6),j,_)}n()}function Cs(c){let{mould:e,finish:t}=ht(c,0,c.fog,"Dress circle \u2013 velvet parapet"),s=[];for(let n=0;n<=88;n++){let o=(n/88-.5)*2.65,r=1.5-.57*o;s.push([-6.12+r*F(o-.95),4.84,11.8+r*se(o-.95),F(o-.95),0,se(o-.95),.33+.49*sn(-4*(o-.07)**2)])}return e(s,[[.02,-3.3,A],[-.04,-3.3,A],[-.04,-.38,_],[-.063,-.32,O],[-.064,-.28,_],[-.071,-.26,j],[-.1,-.23,_],[-.12,-.16,A],[-.16,-.15,O],[-.19,-.135,j],[-.19,-.121,O],[-.17,-.108,ye],[-.165,-.062,Ee],[-.142,-.033,Ee],[-.095,-.012,E(Ee,1.3)],[-.04,0,E(Ee,1.1)],[.081,0,Ee],[.145,-.051,ye],[.14,-.145,_],[.02,-3.3,A]]),t()}function ts(c,e,t,s=!1,n=!1,o=!1){let r=E(Ee,t),l=E(ye,t*.68),i=E([.68,.175,.094],t),a=(m,p,d)=>e(m,p,d+.17*(p-.43)-.64*m*m);if(o){for(let m of[-1,1]){let p=.236*m,d=a(p,.87,.21),g=a(0,.97,.21);c(a(p,.38,.16),a(0,.38,.16),g,d,l,r,r,l),c(d,g,a(0,.95,.27),a(p,.85,.27),r,i,r,l)}c(e(-.232,.38,-.2),e(.232,.38,-.2),e(.232,.39,.2),e(-.232,.39,.2),r,r,l,l);return}let u=n?s?[-.236,0,.236]:[-.242,-.2,0,.2,.242]:s?[-.236,-.188,0,.188,.236]:[-.242,-.23,-.2,-.155,0,.155,.2,.23,.242],f=m=>{let p=Math.abs(m)/.242,d=.97-.052*p*p-.064*je(p,12),g=E(r,1-.42*je(p,6)),v=[[.39,.151,l],[d-.082,.138,g],[d-.023,.153,g],[d,.194,i],[d-.003,.242,i],[d-.032,.276,g],[d-.1,.282,g],[.39,.264,l]];return n&&(v.splice(6,1),v.splice(1,1)),v.map(([T,x,y])=>[a(m,T,x),y])},h;for(let m of u){let p=f(m);if(h)for(let d=0;d<p.length;d++){let g=(d+1)%p.length;c(h[d][0],p[d][0],p[g][0],h[g][0],h[d][1],p[d][1],p[g][1],h[g][1])}if(m===u[0]||m===u.at(-1))for(let d=0;d<p.length/2-1;d++)c(p[d][0],p[d+1][0],p.at(-2-d)[0],p.at(-1-d)[0],l,p[d+1][1],l,l);h=p}if(!s){let m=(p,d)=>a(p,.81+d,.286);for(let p of[-1,1]){let d=p*.053,g=p*.064;c(m(0,.026),m(d,.026),m(d,-.026),m(0,-.026),E(j,t*1.52),E(j,t*1.22),E(O,t),E(j,t*.86)),c(m(d,.026),m(g,.014),m(g,-.014),m(d,-.026),E(j,t*1.22),E(O,t),E(O,t),E(O,t))}}c(e(-.232,.38,-.2),e(.232,.38,-.2),e(.232,.39,.2),e(-.232,.39,.2),r,r,l,l);for(let m of[-1,1]){let p=m*.247;c(e(p,.04,-.17),e(p,.58,-.17),e(p,.58,.21),e(p,.04,.21),A,_,A,A),c(e(p,.58,-.17),e(p+.036*m,.58,-.17),e(p+.036*m,.58,.21),e(p,.58,.21),E(O,t),_,_,E(_,t))}}function Ds(c,e){let{quad:t,finish:s}=ht(c,1,c.fog,"Stalls");t([-8,-1.07,0],[-8,-.4,18],[8,-.4,18],[8,-1.07,0],E(_,.48),A,A,E(_,.48));for(let n=0;n<16;n++)for(let o=-10;o<=10;o++){if(o===0||Math.abs(o)===8)continue;let r=(o+.18*(n%2))*.573,l=2.84+n*.854-.018*r*r,i=-1.045+.036*l,a=(f,h,m)=>[r+f+m*r*.033,i+h,l+m-f*r*.033],u=(.22+.61*sn(-.155*n))*(.84+.13*se(o*8+n*91));ts(t,a,u,!1,e&&n>1,e&&n>5)}return s()}function Ne(c,e=7.21){let t=Math.PI*7.21/2,s=Math.max(-t,Math.min(t,c)),n=s/7.21;return[e*se(n),10.85+e*F(n)-Math.abs(s-c),-se(n),-F(n)]}function Is(c,e,t){let{mould:s,quad:n,finish:o}=ht(c,1,c.fog,"Balconies"),r=[],l=(d,g,v,T=1)=>{let[x,y,b,w]=Ne(d,v);return[x,g,y,b,0,w,T]};for(let d of[1.04,3.03,5.02]){let g=[];for(let T=-232;T<=232;T+=e?4:1){let x=T*.1,y=.55+.44*je(F(x*nn/1.6),6)+.18*je(F(x*nn/6.4),4);g.push(l(x,d,7.21,y))}let v=[[-2,-.12,A],[-1.85,-.16,_],[-.12,-.16,A],[0,-.13,E(_,.5)],[.08,-.09,O],[.08,-.07,j],[.06,-.05,_],[.12,.01,A],[.1,.06,E(O,.65)],[.1,.19,E(_,.6)],[0,.24,A],[0,.28,E(j,.62)],[.025,.32,O],[0,.36,ye],[-.02,.64,E(ye,.52)],[0,.71,E(_,.45)],[.04,.74,O],[.14,.77,j],[.14,.796,_],[.12,.83,Ee],[-.1,.85,ye],[-.24,.8,A],[-.24,.32,A],[-.99,.32,A],[-.99,.59,_],[-1.76,.59,A],[-1.79,1.37,E(ye,.65)],[-1.77,2.14,A]];s(g,e?[0,2,4,5,7,9,11,13,14,16,17,19,21,24,26,27].map(T=>v[T]):v);for(let T=-14;T<=14;T++){let x=T*1.6;for(let P=0;P<2;P++)for(let N=-1;N<=1;N++){let[Q,H,ee,q]=Ne(x+N*.528,7.83+P*.74);ts(n,(be,Be,Pe)=>[Q-q*be-ee*Pe,d+.32+P*.27+Be,H+ee*be-q*Pe],(P?.5:.66)*(.91+.085*F(T*17+N*4+d)),!0,e,e)}let[y,b]=Ne(x,7.02);r.push([y,d+.128,b,.369]);let[w,S]=Ne(x,8.48);r.push([w,d+1.62,S,.19]);let D=[l(x+.8,d+.68,7.85,.54),l(x+.8,d+1.68,7.85,.26),l(x+.8,d+2.17,7.85,.52)],[G,,X,V,,C]=D[0],L=(P,N)=>[G+C*P,d+N,X-V*P];n(L(-.079,.72),L(-.079,2.11),L(.079,2.11),L(.079,.72),O,_,A,A);for(let P=-4;P<=4;P++){let[N,Q]=Ne(x+P*.157,7.3),[H,ee]=Ne(x+P*.157+.024,7.3);n([N,d+.84,Q],[N,d+.99,Q],[H,d+.99,ee],[H,d+.84,ee],O,A,A,O)}}s(g,[[-.09,.99,O],[-.09,1.018,_]])}let i=[];for(let d=-116;d<=116;d+=e?4:1)i.push(l(d*.2,7.43,7.84,.5));s(i,[[-.74,-.38,A],[.32,.19,O],[.38,.24,_],[1,.26,A],[1.08,.36,O],[3.1,.36,A]]),n([-10,7.81,-3],[-10,7.81,21],[10,7.81,21],[10,7.81,-3],A,E(_,.38),A,A);for(let d of[-5.4,-3.3,0,3.3,5.4])r.push([d,4.66,13.55,d===0?.81:.59]);n([-7,4.66,13.7],[-7,4.75,13.7],[7,4.75,13.7],[7,4.66,13.7],A,E(_,.45),A,A),o();let a=new de,u=[],f=[],h=[],m=[];for(let[d,g,v,T]of r){let x=f.length;for(let[y,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])u.push(d,g,v),f.push(T),h.push(y,b);m.push(x,x+1,x+2,x,x+2,x+3)}a.setIndex(m),a.setAttribute("position",new ie(u,3)),a.setAttribute("size",new ie(f,1)),a.setAttribute("corner",new ie(h,2));let p=new Y(a,new J({uniforms:{house:c.userData.house,bulbs:{value:t?.maps.Bulbs}},blending:qe,transparent:!0,depthWrite:!1,vertexShader:`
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
      }`,fragmentShader:t?.bulbGlow??`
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
      }`}));return p.layers.set(1),c.add(p),p}function ns(c,e=!1,t){zs(c,e);let s=Cs(c),n=Ds(c,e),o=Is(c,e,t);return r=>{o.visible=c.userData.house.value>.002,s.visible=r<.125,n.material.uniforms.energy.value=1.07-.955*ce.smoothstep(r,.4,.75)}}var ss={name:"FXAAShader",uniforms:{tDiffuse:{value:null},resolution:{value:new ue(1/1024,1/512)}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec2 resolution;
		varying vec2 vUv;

		#define EDGE_STEP_COUNT 6
		#define EDGE_GUESS 8.0
		#define EDGE_STEPS 1.0, 1.5, 2.0, 2.0, 2.0, 4.0
		const float edgeSteps[EDGE_STEP_COUNT] = float[EDGE_STEP_COUNT]( EDGE_STEPS );

		float _ContrastThreshold = 0.0312;
		float _RelativeThreshold = 0.063;
		float _SubpixelBlending = 1.0;

		vec4 Sample( sampler2D  tex2D, vec2 uv ) {

			return texture( tex2D, uv );

		}

		float SampleLuminance( sampler2D tex2D, vec2 uv ) {

			return dot( Sample( tex2D, uv ).rgb, vec3( 0.3, 0.59, 0.11 ) );

		}

		float SampleLuminance( sampler2D tex2D, vec2 texSize, vec2 uv, float uOffset, float vOffset ) {

			uv += texSize * vec2(uOffset, vOffset);
			return SampleLuminance(tex2D, uv);

		}

		struct LuminanceData {

			float m, n, e, s, w;
			float ne, nw, se, sw;
			float highest, lowest, contrast;

		};

		LuminanceData SampleLuminanceNeighborhood( sampler2D tex2D, vec2 texSize, vec2 uv ) {

			LuminanceData l;
			l.m = SampleLuminance( tex2D, uv );
			l.n = SampleLuminance( tex2D, texSize, uv,  0.0,  1.0 );
			l.e = SampleLuminance( tex2D, texSize, uv,  1.0,  0.0 );
			l.s = SampleLuminance( tex2D, texSize, uv,  0.0, -1.0 );
			l.w = SampleLuminance( tex2D, texSize, uv, -1.0,  0.0 );

			l.ne = SampleLuminance( tex2D, texSize, uv,  1.0,  1.0 );
			l.nw = SampleLuminance( tex2D, texSize, uv, -1.0,  1.0 );
			l.se = SampleLuminance( tex2D, texSize, uv,  1.0, -1.0 );
			l.sw = SampleLuminance( tex2D, texSize, uv, -1.0, -1.0 );

			l.highest = max( max( max( max( l.n, l.e ), l.s ), l.w ), l.m );
			l.lowest = min( min( min( min( l.n, l.e ), l.s ), l.w ), l.m );
			l.contrast = l.highest - l.lowest;
			return l;

		}

		bool ShouldSkipPixel( LuminanceData l ) {

			float threshold = max( _ContrastThreshold, _RelativeThreshold * l.highest );
			return l.contrast < threshold;

		}

		float DeterminePixelBlendFactor( LuminanceData l ) {

			float f = 2.0 * ( l.n + l.e + l.s + l.w );
			f += l.ne + l.nw + l.se + l.sw;
			f *= 1.0 / 12.0;
			f = abs( f - l.m );
			f = clamp( f / l.contrast, 0.0, 1.0 );

			float blendFactor = smoothstep( 0.0, 1.0, f );
			return blendFactor * blendFactor * _SubpixelBlending;

		}

		struct EdgeData {

			bool isHorizontal;
			float pixelStep;
			float oppositeLuminance, gradient;

		};

		EdgeData DetermineEdge( vec2 texSize, LuminanceData l ) {

			EdgeData e;
			float horizontal =
				abs( l.n + l.s - 2.0 * l.m ) * 2.0 +
				abs( l.ne + l.se - 2.0 * l.e ) +
				abs( l.nw + l.sw - 2.0 * l.w );
			float vertical =
				abs( l.e + l.w - 2.0 * l.m ) * 2.0 +
				abs( l.ne + l.nw - 2.0 * l.n ) +
				abs( l.se + l.sw - 2.0 * l.s );
			e.isHorizontal = horizontal >= vertical;

			float pLuminance = e.isHorizontal ? l.n : l.e;
			float nLuminance = e.isHorizontal ? l.s : l.w;
			float pGradient = abs( pLuminance - l.m );
			float nGradient = abs( nLuminance - l.m );

			e.pixelStep = e.isHorizontal ? texSize.y : texSize.x;

			if (pGradient < nGradient) {

				e.pixelStep = -e.pixelStep;
				e.oppositeLuminance = nLuminance;
				e.gradient = nGradient;

			} else {

				e.oppositeLuminance = pLuminance;
				e.gradient = pGradient;

			}

			return e;

		}

		float DetermineEdgeBlendFactor( sampler2D  tex2D, vec2 texSize, LuminanceData l, EdgeData e, vec2 uv ) {

			vec2 uvEdge = uv;
			vec2 edgeStep;
			if (e.isHorizontal) {

				uvEdge.y += e.pixelStep * 0.5;
				edgeStep = vec2( texSize.x, 0.0 );

			} else {

				uvEdge.x += e.pixelStep * 0.5;
				edgeStep = vec2( 0.0, texSize.y );

			}

			float edgeLuminance = ( l.m + e.oppositeLuminance ) * 0.5;
			float gradientThreshold = e.gradient * 0.25;

			vec2 puv = uvEdge + edgeStep * edgeSteps[0];
			float pLuminanceDelta = SampleLuminance( tex2D, puv ) - edgeLuminance;
			bool pAtEnd = abs( pLuminanceDelta ) >= gradientThreshold;

			for ( int i = 1; i < EDGE_STEP_COUNT && !pAtEnd; i++ ) {

				puv += edgeStep * edgeSteps[i];
				pLuminanceDelta = SampleLuminance( tex2D, puv ) - edgeLuminance;
				pAtEnd = abs( pLuminanceDelta ) >= gradientThreshold;

			}

			if ( !pAtEnd ) {

				puv += edgeStep * EDGE_GUESS;

			}

			vec2 nuv = uvEdge - edgeStep * edgeSteps[0];
			float nLuminanceDelta = SampleLuminance( tex2D, nuv ) - edgeLuminance;
			bool nAtEnd = abs( nLuminanceDelta ) >= gradientThreshold;

			for ( int i = 1; i < EDGE_STEP_COUNT && !nAtEnd; i++ ) {

				nuv -= edgeStep * edgeSteps[i];
				nLuminanceDelta = SampleLuminance( tex2D, nuv ) - edgeLuminance;
				nAtEnd = abs( nLuminanceDelta ) >= gradientThreshold;

			}

			if ( !nAtEnd ) {

				nuv -= edgeStep * EDGE_GUESS;

			}

			float pDistance, nDistance;
			if ( e.isHorizontal ) {

				pDistance = puv.x - uv.x;
				nDistance = uv.x - nuv.x;

			} else {

				pDistance = puv.y - uv.y;
				nDistance = uv.y - nuv.y;

			}

			float shortestDistance;
			bool deltaSign;
			if ( pDistance <= nDistance ) {

				shortestDistance = pDistance;
				deltaSign = pLuminanceDelta >= 0.0;

			} else {

				shortestDistance = nDistance;
				deltaSign = nLuminanceDelta >= 0.0;

			}

			if ( deltaSign == ( l.m - edgeLuminance >= 0.0 ) ) {

				return 0.0;

			}

			return 0.5 - shortestDistance / ( pDistance + nDistance );

		}

		vec4 ApplyFXAA( sampler2D  tex2D, vec2 texSize, vec2 uv ) {

			LuminanceData luminance = SampleLuminanceNeighborhood( tex2D, texSize, uv );
			if ( ShouldSkipPixel( luminance ) ) {

				return Sample( tex2D, uv );

			}

			float pixelBlend = DeterminePixelBlendFactor( luminance );
			EdgeData edge = DetermineEdge( texSize, luminance );
			float edgeBlend = DetermineEdgeBlendFactor( tex2D, texSize, luminance, edge, uv );
			float finalBlend = max( pixelBlend, edgeBlend );

			if (edge.isHorizontal) {

				uv.y += edge.pixelStep * finalBlend;

			} else {

				uv.x += edge.pixelStep * finalBlend;

			}

			return Sample( tex2D, uv );

		}

		void main() {

			gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );

		}`};var Ns=`
  vec3 focusBlur(sampler2D source,vec2 uv,vec2 stepUV){
    vec2 a=stepUV*1.384615,b=stepUV*3.230769;
    return .227027*texture2D(source,uv).rgb
      +.316216*(texture2D(source,uv-a).rgb+texture2D(source,uv+a).rgb)
      +.070270*(texture2D(source,uv-b).rgb+texture2D(source,uv+b).rgb);
  }`,on=`
  uniform sampler2D hall;
  uniform vec2 screenSize;
  uniform float footlights,house;
  ${Kn}
  uniform vec3 sources[3],targets[3],mist;
  uniform float slopes[3],fogDensity,beamStrength;
  vec3 fromHall(vec3 ray){
    return texture2D(hall,gl_FragCoord.xy/screenSize).rgb;
  }
`;function os(c,e,t,s,n,o=null){let r=!!s,l,i;n||(l=new Ve(16763859,0),l.position.set(1.7,3.8,2.4),i=new Ve(16766432,0),i.position.set(-4.6,.6,1.3),c.add(l,i)),c.fog=new yn(new re(.104,.069,.061),.034);let a=c.userData.house={value:0},u=ns(c,r,n),f=r?n?.micPass(c,t,e,s):Xn(c,t,e),h=r?0:Math.min(4,e.capabilities.maxSamples),m=n?null:new xe(1,1,{samples:h}),p=n?null:new xe(1,1,{depthBuffer:!1}),d=n?null:new xe(1,1,{depthBuffer:!1}),g=new Dn(1,1,mn),v=new xe(1,1,{samples:h,depthTexture:g}),T={value:new ue},x=r?new xe(1,1,{depthBuffer:!1}):null,y=x?{value:new ue}:T,b=r?null:{surface:{value:v.texture},region:{value:new xt}},w=jn(t,g,y,s?.steps,n,b),S={screenSize:T,hall:{value:d?.texture},blur:{value:0},mist:{value:c.fog.color},fogDensity:{value:c.fog.density},...w.uniforms,...n?.panorama.uniforms,...o,footlights:{value:0},house:a,gallery:{value:n?.maps.Gallery}},D=1.135,G=new J({depthTest:!1,depthWrite:!1,defines:{RADIUS:s?.radius??9},uniforms:{source:{value:null},axis:{value:new ue},crop:{value:1}},vertexShader:`
      varying vec2 pos;
      void main(){gl_Position=vec4(position.xy,0.,1.);pos=uv;}`,fragmentShader:`
      uniform sampler2D source;
      uniform float crop;
      uniform vec2 axis;
      varying vec2 pos;
      void main(){
        vec2 uv=(pos-.5)*crop+.5;
        vec3 c=texture2D(source,uv).rgb;
        float sum=1.;
        for(int i=1;i<=RADIUS;i++){
          float q=float(i)*(9./float(RADIUS)),w=exp(-q*q*.0435);
          c+=w*(texture2D(source,uv+axis*q).rgb+texture2D(source,uv-axis*q).rgb);
          sum+=2.*w;
        }
        gl_FragColor=vec4(c/sum,1.);
      }`}),X=new Y(new ot(2,2),G);X.frustumCulled=!1;let V=new Ce,C=new Y(new ot(2,2),new J({depthWrite:!1,depthTest:!!n,uniforms:S,defines:{STATIC_GALLERY:o?1:0},vertexShader:`
      varying vec3 ray;
      varying vec2 coord;
      void main(){
        gl_Position=vec4(position.xy,${n?"1.":"0."},1.);
        coord=uv;
        ray=transpose(mat3(viewMatrix))*(inverse(projectionMatrix)*gl_Position).xyz;
      }`,fragmentShader:on+(n?.galleryGlow??`
      varying vec3 ray;
      varying vec2 coord;
      uniform float blur;
      float sq(float x){return x*x;}
      #if STATIC_GALLERY
        uniform sampler2D galleryLight;
      #endif
      float galleryWash(float x,float y){
        float xx=abs(x);
        #if STATIC_GALLERY
          if(xx<=10.&&y>=-5.&&y<=10.){
            vec2 uv=(vec2(xx/10.,(y+5.)/15.)*511.+.5)/512.;
            return texture2D(galleryLight,uv).r;
          }
        #endif
        float lamp=min(abs(xx-3.3),abs(xx-5.4));
        float d=length(vec2(x,y));
        float a=clamp(.12+.32*y,.10,2.38);
        float fade=smoothstep(-.18,.16,y)*exp(-max(0.,y)*.38);
        float shaft=(1.-smoothstep(.64,1.42,xx/a))+.36*exp(-sq((lamp+.18*y)/a));
        return .51*shaft*fade+.46*exp(-2.*d*d)+.09*exp(-d*d*.125);
      }
      void main(){
        vec3 r=normalize(ray);
        vec3 c=texture2D(hall,coord).rgb;
        if(r.z>.15){
          vec3 q=cameraPosition+r*(13.55-cameraPosition.z)/r.z;
          float y=4.66-q.y;
          c+=vec3(1.,.843,.696)*galleryWash(q.x,y)
             *smoothstep(.19,.62,r.z);
        }
        c+=vec3(.039,.032,.029)*exp(-sq((r.y+.092)/.16))*blur;
        c+=.005*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
        gl_FragColor=vec4(c,1.);
      }`)}));C.frustumCulled=!1,C.renderOrder=n?99:-99,c.add(C);let L=new J({...ss,depthTest:!1,depthWrite:!1}),P,N,Q,H;if(x){P=new xe(1,1,{depthBuffer:!1}),N=P.clone();let R={value:0},z={value:0},k={value:!1},U={depthTest:!1,depthWrite:!1,vertexShader:G.vertexShader};Q=new Y(X.geometry,new J({...U,uniforms:{source:{value:v.texture},light:{value:x.texture},showLights:k,hiddenEdge:z,resolution:L.uniforms.resolution},fragmentShader:`
        varying vec2 pos;
        uniform sampler2D source,light;
        uniform vec2 resolution;
        uniform float hiddenEdge;
        uniform bool showLights;
        void main(){
          vec2 uv=vec2(pos.x,max(pos.y,hiddenEdge+3.*resolution.y));
          vec2 d=.75*resolution,e=vec2(d.x,-d.y);
          vec3 c=.25*(texture2D(source,uv+d).rgb+texture2D(source,uv-d).rgb
            +texture2D(source,uv+e).rgb+texture2D(source,uv-e).rgb);
          if(showLights)c+=texture2D(light,uv).rgb;
          gl_FragColor=vec4(c,1.);
        }`})),H=new Y(X.geometry,new J({...U,uniforms:{source:{value:P.texture},axis:{value:new ue}},fragmentShader:Ns+`
        varying vec2 pos;
        uniform sampler2D source;
        uniform vec2 axis;
        void main(){
          gl_FragColor=vec4(focusBlur(source,pos,axis),1.);
        }`})),Q.frustumCulled=H.frustumCulled=!1,L.uniforms={...L.uniforms,lightMap:{value:x.texture},showLights:k,hiddenEdge:z,sceneZ:{value:g},micRegion:{value:new xt},motionRadius:R,softImage:{value:P.texture}},L.fragmentShader=`uniform sampler2D lightMap,softImage;
      uniform highp sampler2D sceneZ;
      uniform vec4 micRegion;
      uniform float motionRadius;
      uniform bool showLights;
      uniform float hiddenEdge;
      ${L.fragmentShader.replace("void main()","void resolveWorld()")}
      // Reconstruct shafts on the same side of the silhouette as the full-res
      // pixel. Elsewhere, including the floor, hardware filtering is enough.
      vec3 shafts(vec2 uv){
        vec2 local=uv-micRegion.xy;
        if(any(lessThan(local,vec2(0.)))||any(greaterThan(local,micRegion.zw)))
          return textureLod(lightMap,uv,0.).rgb;
        vec2 size=vec2(textureSize(lightMap,0));
        vec2 cell=uv*size-.5;
        vec2 f=fract(cell);
        float z=textureLod(sceneZ,uv,0.).r;
        vec4 total=vec4(0.),behind=vec4(0.);
        for(int i=0;i<4;i++){
          vec2 offset=vec2(i%2,i/2);
          vec2 tap=(floor(cell)+offset+.5)/size;
          float delta=textureLod(sceneZ,tap,0.).r-z;
          vec2 k=mix(1.-f,f,offset);
          vec4 light=vec4(textureLod(lightMap,tap,0.).rgb,1.)*(k.x*k.y+.0001);
          total+=light*(1.-smoothstep(.00035,.0016,abs(delta)));
          behind+=light*smoothstep(.00035,.0016,delta);
        }
        vec3 raw=textureLod(lightMap,uv,0.).rgb;
        vec3 nearLight=total.a>0.?total.rgb/total.a:raw;
        if(behind.a>0.)
          nearLight=mix(behind.rgb/behind.a,nearLight,textureLod(tDiffuse,uv,0.).a);
        return nearLight;
      }
      void main(){
        if(vUv.y<hiddenEdge){gl_FragColor=vec4(0.,0.,0.,1.);return;}
        float blend=smoothstep(.15,2.1,motionRadius);
        vec3 c=vec3(0.);
        if(blend<1.){
          resolveWorld();
          c=gl_FragColor.rgb;
          if(showLights)c+=shafts(vUv);
        }
        if(blend>0.)c=mix(c,texture2D(softImage,vUv).rgb,blend);
        gl_FragColor=vec4(c,1.);
      }`}L.uniforms.tDiffuse.value=v.texture;let ee=new Y(new ot(2,2),L);ee.frustumCulled=!1;let q=r?new xe(1,1,{depthBuffer:!1}):null,dt=q&&new Y(ee.geometry,new J({depthTest:!1,depthWrite:!1,uniforms:{image:{value:q.texture}},vertexShader:G.vertexShader,fragmentShader:`uniform sampler2D image;
      varying vec2 pos;
      void main(){gl_FragColor=texture2D(image,pos);}`})),be=null,Be=null,Pe=null,te=new at(-1,1,1,-1,0,1),hs=new re;function ds(){let{x:R,y:z}=e.getDrawingBufferSize(S.screenSize.value),k=r?Math.min(s.hall,Math.sqrt(53e4/(R*z))):Math.min(.81,Math.sqrt(11e5/(R*z))),U=Math.round(R*k),$=Math.round(z*k);m?.setSize(Math.round(U*D),Math.round($*D)),p?.setSize(m.width,m.height),d?.setSize(U,$),v.setSize(R,z),q?.setSize(R,z),x&&(P.setSize(Math.ceil(R/3),Math.ceil(z/3)),N.setSize(P.width,P.height),x.setSize(Math.round(R*s.beamScale),Math.round(z*s.beamScale)),y.value.set(x.width,x.height)),be=Be=Pe=null,L.uniforms.resolution.value.set(1/R,1/z)}function ms(R,z,k,U,$,ae){x&&(L.uniforms.motionRadius.value=ae),(!U||be!==z)&&(an(R,z,k,U?q:null,$,ae),be=U?z:null),U&&(e.setRenderTarget(null),e.render(dt,te)),q&&z<.61&&k>.38&&(e.autoClear=!1,R.layers.set(3),e.render(c,R),R.layers.set(0),e.autoClear=!0)}function an(R,z,k,U,$,ae){let we=ce.smoothstep,Se=we(k,.09,.58),Xe=we(k,.38,.99)*(1+.105*(1-we(k,.94,1.18)));a.value=we(k,.17,1.09),S.ignitionTime.value=k,S.footlights.value=Se,w.update(R,z,Xe),l&&(l.intensity=Se*1.07),i&&(i.intensity=Se*.59),e.setClearColor(hs.copy(c.fog.color).multiplyScalar(.078+.32*a.value));let pe=z>.444;if(u(z),S.blur.value=ce.smoothstep(z,.47,.86),C.visible=pe,pe&&n&&n.panorama.update(z),pe&&!n&&(r||Be!==z||Pe!==a.value)){V.copy(R,!1);let I=V.projectionMatrix;for(let mt of[0,5,8,9])I.elements[mt]/=D;V.projectionMatrixInverse.copy(I).invert(),V.layers.set(1),$?.hall(V),e.setRenderTarget(m),e.render(c,V);let K=S.blur.value*.00234/D,he=G.uniforms;he.source.value=m.texture,he.axis.value.set(K/V.aspect,0),he.crop.value=1,e.setRenderTarget(p),e.render(X,te),he.source.value=p.texture,he.axis.value.set(0,K),he.crop.value=1/D,e.setRenderTarget(d),e.render(X,te),Be=z,Pe=a.value}R.layers.set(0),pe||(R.layers.enable(1),$?.hall(R));let oe=n&&z>=.17&&R.aspect<=1.2?Math.floor(v.height*.39):0;if(n){for(let I of[v,x]){let K=Math.floor(I.height*oe/v.height);I.scissorTest=oe>0,I.scissor.set(0,K,I.width,I.height-K)}L.uniforms.hiddenEdge.value=oe/v.height}$?.stage(R,v.width,z,oe/v.height);let Ae=f?.(R,v.width,v.height,z,oe,ae);if(b&&(Ae?b.region.value.copy(Ae):b.region.value.set(0,0,0,0)),x){let I=L.uniforms.micRegion.value;Ae&&z<.78?I.copy(Ae):I.set(0,0,0,0)}if(e.setRenderTarget(v),e.render(c,R),x&&(L.uniforms.showLights.value=Se>1e-5&&w.hasLight(),L.uniforms.showLights.value&&(e.setRenderTarget(x),e.setClearColor(0,0),R.layers.set(2),e.render(c,R),R.layers.set(0)),ae>.15)){e.setRenderTarget(P),e.render(Q,te);let{axis:I,source:K}=H.material.uniforms;K.value=P.texture,I.value.set(.59*ae/v.width,0),e.setRenderTarget(N),e.render(H,te),K.value=N.texture,I.value.set(0,.59*ae/v.height),e.setRenderTarget(P),e.render(H,te)}e.setRenderTarget(U),e.render(ee,te),!x&&Se>1e-5&&w.hasLight()&&(e.autoClear=!1,R.layers.set(2),e.render(c,R),e.autoClear=!0,R.layers.set(0))}function ps(R,z,k,U=[]){let $=R.clone(),ae=R.clone(),we=R.clone();$.layers.set(2),ae.layers.set(3),we.layers.set(1);let Se=c.children.find(I=>I.isPoints&&I.layers.isEnabled(3)),Xe=c.children.find(I=>I.material?.transparent&&I.layers.isEnabled(1)),pe=[...w.beamMeshes.map(I=>[x,I,$,c]),[null,Se,ae,c],[v,Xe,R,c],[q,ee,te],[null,dt,te],[P,Q,te],[N,H,te],[v,C,R,c],...U,...n?[]:[[m,Xe,we,c],[p,X,te],[d]]];if(n){let I=new Set;t.traverse(K=>{!K.isMesh||K.layers.isEnabled(2)||I.has(K.material.name)||(I.add(K.material.name),pe.push([v,K,R,c]))})}function oe(){k?.aborted||!pe.length||(window.requestIdleCallback?requestIdleCallback(Ae):setTimeout(Ae,32))}function Ae(){if(k?.aborted)return;if(!z()){setTimeout(oe,180);return}let I=pe.shift();if(typeof I=="function"){try{I()}catch(ke){console.warn("Stage warm-up:",ke)}oe();return}let[K,he,mt,vs]=I,xs=e.getRenderTarget();try{e.setRenderTarget(K);let ke=he&&e.compileAsync(he,mt,vs);Promise.resolve(ke).catch(Ts=>console.warn("Shader warm-up:",Ts)).then(oe)}catch(ke){console.warn("Shader warm-up:",ke),oe()}finally{e.setRenderTarget(xs)}}oe()}function gs(R,z,k,U){if(!q)return;let $=e.getRenderTarget();try{x&&(L.uniforms.motionRadius.value=U),an(R,z,1.18,q,k,U)}finally{be=null,e.setRenderTarget($)}}return{baked:n,staticLights:o,uniforms:S,resize:ds,draw:ms,prepare:ps,warm:gs,mobile:r,createFollower:w.createFollower,dustDepth:r?g:null}}function Os(){let c=85443,e=new Uint8Array(256*256);for(let s=0;s<e.length;s++)c=Math.imul(1664525,c)+1013904223>>>0,e[s]=c>>>24;let t=new et(e,256,256,Ye);return t.wrapS=t.wrapT=Re,t.generateMipmaps=!0,t.minFilter=Fe,t.magFilter=ve,t.needsUpdate=!0,t}var me={grainTex:{value:Os()},phase:{value:0},clock:{value:0}},Bs=`
  varying vec3 P,N;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    P=world.xyz;
    N=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`,rn=on+`
  varying vec3 P,N;
  uniform sampler2D grainTex;
  uniform float phase;
  float noise2(vec2 uv){return texture2D(grainTex,uv/256.).r;}
  float sq(float x){return x*x;}
  float gauss(float x){return exp(-x*x);}
  float band(float x,float w,float blur){return 1.-smoothstep(w,w+blur,abs(x));}
  float hash(vec2 p){return fract(sin(dot(p,vec2(71.37,111.51)))*41952.654);}
  // The deck, body and lit dust all resolve the same three optical axes.
  float envelope(vec3 point,vec3 source,vec3 target,float slope){
    vec3 axis=normalize(target-source);
    vec3 r=point-source;
    float t=dot(axis,r);
    float v=length(r-t*axis)/max(.001,.086+t*slope);
    return (1.-smoothstep(.24,1.23,v))*(.84+.16*exp(-2.2*v*v));
  }
  void writeColor(vec3 c){
    float d=hash(gl_FragCoord.xy)-.5;
    float f=length(P-cameraPosition)*fogDensity;
    c=mix(c,mist,1.-exp(-f*f*.5));
    #if LAMP == 1
      c*=floorCue(P.x);
    #elif DECK == 0
      c*=.037+.225*footlights+.738*beamStrength;
    #endif
    #if WINGS == 1
      float fade=smoothstep(4.5,7.11,abs(P.x))*smoothstep(.38,.57,phase);
      if(fade>.0)c=mix(c,fromHall(normalize(P-cameraPosition)),fade);
    #endif
    gl_FragColor=vec4(max(c+(.01+.022*c)*d,0.),1.);
  }
`;function ks(c,e,t){let s=c==="Valance",n=e?new Nn({name:c,color:s?10357526:8456210,side:ge,fog:!1,toneMapped:!1}):new Z({name:c,color:s?10357526:8456210,metalness:0,roughness:.868,sheen:.97,sheenColor:13516878,sheenRoughness:.76,side:ge,fog:!1,toneMapped:!1});return e&&(n.defines=s?{MOBILE_STAGE:1,SWAG:1}:{MOBILE_STAGE:1}),n.customProgramCacheKey=()=>c+"-ruby"+(t?"-hybrid":""),n.onBeforeCompile=o=>{Object.assign(o.uniforms,me);let r=rn.slice(0,rn.indexOf("  void writeColor"))+(t?`
uniform sampler2D curtainLight;
`:"");t&&(o.defines.STATIC_CURTAIN=1),o.vertexShader=`varying vec3 P,N;
`+o.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      P=(modelMatrix*vec4(transformed,1.)).xyz;
      N=mat3(modelMatrix)*normal;
    `),o.fragmentShader=o.fragmentShader.replace("void main() {",r+`
void main() {`).replace("#include <opaque_fragment>",`
       vec3 nCloth=normalize(N);
       vec3 eye=normalize(cameraPosition-P);
       float facing=abs(dot(eye,nCloth));
       float brim=pow(clamp(1.-facing,0.,1.),2.);
       vec2 pFabric=vec2(P.x+.2*P.z,P.y);
       #ifdef MOBILE_STAGE
       float nap=.14*(noise2(pFabric*vec2(57.,16.))-.5);
       #else
       float nap=.088*(noise2(pFabric*vec2(57.,16.))-.5)
                +.116*(noise2(pFabric*vec2(285.,69.))-.5)
                +.10*(noise2(pFabric*vec2(19.,7.))-.5);
       #endif
       float front=clamp(.14+.88*nCloth.z,0.,1.);
       float houseEdge=1.-.7*smoothstep(4.44,5.54,abs(P.x));
       float pleat=clamp(.48+4.0*(P.z+2.45),0.,1.);
       float fold=(.32+.68*pleat)*(.44+.56*front);
       float hCloth=max(.01,P.y-.10);
       float lampX=1.30*(floor(P.x/1.30)+.5);
       float offX=P.x-lampX;
       float lampOn=floorCue(lampX)*(1.-smoothstep(4.66,5.01,abs(lampX)));
       #ifdef STATIC_CURTAIN
       vec2 washUV=(vec2(abs(offX)/.65,clamp((hCloth-.01)/6.39,0.,1.))*vec2(255.,383.)+.5)/vec2(256.,384.);
       vec3 wash=texture2D(curtainLight,washUV).rgb;
       float shaft=wash.r,halo=wash.g,hem=wash.b;
       #else
       float fanWidth=.058+.118*hCloth;
       float shaft=gauss(offX/fanWidth)*exp(-hCloth*.89);
       float halo=gauss(offX/(.19+.23*hCloth))*exp(-hCloth*.45);
       float hem=gauss(offX/.103)*gauss((hCloth-.04)/.28);
       #endif
       float zone=gauss(P.x/3.73);
       float fall=smoothstep(.01,.12,P.y);
       vec3 cloth=vec3(.012,.006,.011);
       vec3 velvetLight=sqrt(max(outgoingLight,vec3(0.)));
       #ifdef SWAG
          float roll=smoothstep(-.7,1.,nCloth.y*.68+nCloth.z*.7);
          float detail=smoothstep(.07,.82,nCloth.z);
          float crest=(.16+.84*roll)*(.42+.58*detail);
          cloth+=vec3(.435,.019,.053)*crest*footlights*(.66+.48*zone);
          cloth+=vec3(.163,.028,.049)*pow(roll,5.)*footlights;
          cloth+=velvetLight*vec3(.71,.55,.69)*(.21+.79*crest);
          float borderLight=pow(abs(nCloth.y),6.)*smoothstep(.0,.42,nCloth.z);
          cloth+=vec3(.118,.038,.045)*borderLight*footlights;
          cloth*=vec3(.725,.574,.65)*(1.-.54*smoothstep(4.34,5.58,P.y));
       #else
          float section=clamp(floor(P.x/2.14+.5),-2.,2.);
          float drapeU=abs((P.x-section*2.14)/1.372);
          float gather=pow(max(0.,1.-drapeU*drapeU),.64);
          float edgeY=5.46-gather*(abs(section)<.5?1.18:(abs(section)>1.5?1.38:1.48));
          float occlusion=1.-.79*smoothstep(edgeY-.47,edgeY+.07,P.y);
          cloth+=velvetLight*vec3(.89,.71,.83)*(.35+.74*fold);
          cloth+=vec3(.369,.016,.043)*fold*(.52+.58*zone)*footlights;
          cloth+=vec3(.122,.013,.024)*brim*footlights*pleat;
          cloth+=vec3(.14,.012,.018)*zone*fold*beamStrength*gauss((P.y-3.1)/2.21);
          cloth*=vec3(.618,.532,.594)*(.91+.09*zone);
          cloth+=lampOn*(vec3(.198,.018,.026)*halo*fold+
               vec3(.346,.105,.069)*shaft*(.27+.73*fold)+vec3(.174,.089,.059)*hem);
          cloth*=occlusion*(.46+.54*fall);
       #endif
       cloth*=houseEdge*(1.+nap);

       outgoingLight=cloth;
       #include <opaque_fragment>
      `),s&&!e&&(o.defines.SWAG=1)},n}var rs={Projector:`
   void main(){
     vec3 V=normalize(cameraPosition-P),n=normalize(N);
     float up=max(0.,dot(n,normalize(vec3(.21,.41,.83))));
     float edge=pow(1.-clamp(abs(dot(n,V)),0.,1.),3.);
     float redEdge=pow(abs(dot(n,normalize(vec3(-.69,.06,.65)))),9.);
     float glint=pow(max(.0,dot(n,normalize(V+vec3(.61,-.3,.51)))),22.);
     vec3 c=vec3(.042,.039,.043)+vec3(.115,.103,.086)*(up+.63*edge);
     c+=vec3(.087,.012,.014)*redEdge+vec3(.37,.32,.27)*glint;
     for(int i=0;i<3;i++){
       vec3 d=sources[i]-P;
       c+=vec3(.62,.42,.26)*beamStrength*exp(-dot(d,d)*28.)*max(0.,dot(n,normalize(d)));
     }
     writeColor(c);
   }
`,Lens:`
   void main(){
     float d=min(length(P-sources[0]),min(length(P-sources[1]),length(P-sources[2])));
     float rings=.91+.09*cos(d*380.);
     vec3 c=vec3(.08,.063,.056)+vec3(1.7,1.46,1.16)*beamStrength*rings*(1.-smoothstep(.127,.157,d)*.38);
     writeColor(c);
   }
`,Boards:`
void main(){
    vec3 V=normalize(cameraPosition-P);
    vec2 uv=P.xz;
    if(P.y<-.001){
      float y=-P.y;
      float slat=mod(P.x+.12,.24);
      float seams=smoothstep(.0,.009,min(slat,.24-slat));
      float wash=gauss((y-.24)/.42)*gauss(P.x/3.5);
      float grain=noise2(P.xy*vec2(38.,2.8));
      vec3 apron=vec3(.054,.027,.02)+vec3(.16,.069,.032)*wash*(.46+.47*grain)*(.62+.38*seams);
      apron+=vec3(.138,.075,.04)*gauss((y-.119)/.009)*wash;
      writeColor(apron*(1.-.64*smoothstep(.51,1.05,y))*(.099+.45*footlights+.45*beamStrength));
      return;
    }
    float board=(1.36-uv.y)/.18;
    float id=floor(board);
    float t=fract(board);
    float variation=hash(vec2(id,.184));
    float joint=fract(uv.x/2.54+variation);
    float knot=hash(vec2(id,floor(uv.x/2.54+variation)+.54));
    float x=uv.x+.2*id;
    float radial=length(vec2((joint-.45)*10.,(t-knot)*2.5));
    #ifdef MOBILE_STAGE
    float line=t+.061*sin(3.*x+id)+.16*gauss(radial*1.35);
    vec2 samplePt=vec2(x,line+id*3.);
    float streak=noise2(samplePt*vec2(5.,30.));
    float banding=noise2(samplePt*vec2(.73,5.));
    float grain=noise2(samplePt*vec2(16.2,91.));
    float wood=.633+.20*variation+.10*knot+.18*banding+.147*streak+.155*grain-.19*gauss(radial*3.1);
    #else
    float swirl=.16*gauss(radial*1.35);
    float irregular=(noise2(vec2(x*.85,id+1.5*t))-.5)*.117+
                    (noise2(uv*vec2(4.,28.))-.5)*.018;
    float line=t+.061*sin(3.*x+id)+irregular+swirl;
    vec2 samplePt=vec2(x,line+id*3.);
    float annual=line*88.+3.6*noise2(samplePt*vec2(1.7,3.9));
    float rings=sin(annual)*(.5+.5*noise2(uv*vec2(9.,35.)))*(1.-smoothstep(.6,4.,fwidth(annual)));
    float streak=noise2(samplePt*vec2(5.,30.));
    float banding=noise2(samplePt*vec2(.73,5.));
    float grain=noise2(samplePt*vec2(16.2,91.));
    float pores=noise2(samplePt*vec2(86.,120.));
    float wood=(.633+.20*variation+.10*knot+.18*banding+.147*streak+.155*grain+
              .11*(pores-.5)+.058*rings-.19*gauss(radial*3.1));
    #endif
    float gap=min(t,1.-t);
    float deriv=min(fwidth(board),.48);
    float groove=(1.-smoothstep(.003,.012+deriv,gap))/(1.+32.*deriv);
    float endgap=1.-smoothstep(.0,.0007+fwidth(uv.x)*.35,min(joint,1.-joint));
    float bevel=gauss((t-.034)/(.009+.34*deriv))*(1.-smoothstep(.02,.2,deriv));
    float wear=noise2(uv*vec2(32.,47.));
    float softness=noise2(uv*vec2(7.,23.))-.5;
    // The penumbra comes from actual cone cross sections on the floor.
    // Shadows are projected from each optical centre through the pole and head.
    float pool=0.,shadowed=0.;
    for(int i=0;i<3;i++){
      vec3 src=sources[i];
      float energy=(i==1?.49:.255)*envelope(P,src,targets[i],slopes[i]);
      float height=1.52;
      vec2 head=-src.xz*height/(src.y-height);
      float u=clamp(dot(uv,head)/dot(head,head),0.,1.);
      float offset=length(uv-u*head);
      float pole=1.-smoothstep(.008,.028+u*.026,offset);
      float cap=1.-smoothstep(.047,.122,length(uv-head));
      shadowed+=energy*max(.92*pole,.79*cap);
      pool+=energy;
    }
    float core=gauss(length(uv)/.51);
    float warm=gauss(length(uv)/1.83);
    float poolLight=beamStrength*max(0.,pool-shadowed);
    float finish=wood*(1.-.35*groove-.13*endgap);
    vec3 c=(vec3(.052,.027,.021)+vec3(.14,.064,.042)*warm)*finish;
    c*=.052+.11*house+.838*beamStrength;
    c+=vec3(.927,.757,.512)*poolLight*(.84+.09*core)*finish;
    c+=vec3(.167,.112,.069)*bevel*(warm+poolLight)*(.31+streak)*beamStrength;
    c+=vec3(.087,.073,.054)*(grain+wear*.32)*poolLight;
    float shoe=gauss(length(uv)/.144);
    c*=1.-.82*shoe;
    c*=1.-.71*(1.-smoothstep(.132,.173,length(uv)));
    // A restrained reflection directly below the stand breaks along the grain.
    float offset=abs(uv.x*V.z-uv.y*V.x+softness*.011);
    float reflection=gauss(offset/(.013+.069*abs(uv.y)))*smoothstep(.12,.22,uv.y);
    c+=vec3(.19,.132,.093)*reflection*(.34+.67*grain)*poolLight;
    c*=1.-.51*smoothstep(1.72,2.38,-uv.y);
    c*=1.-.89*smoothstep(2.4,6.18,abs(uv.x));
    vec2 m=vec2(abs(P.x)-.915,P.z-.794);
    vec2 box=abs(mat2(.946,.324,-.324,.946)*m)-vec2(.323,.222);
    c*=1.-.85*gauss(length(max(box,vec2(0.)))/.092);
    c*=1.-.71*smoothstep(.98,1.48,P.z+.014*P.x*P.x);
    c*=1.-.61*smoothstep(.54,.94,phase);
    c*=1.-.70*smoothstep(1.33,4.24,abs(P.x));
    float lip=abs(P.z+.014*P.x*P.x-1.355);
    c+=vec3(.21,.115,.061)*gauss(lip/.007)*beamStrength;
    c+=vec3(.012,.008,.006)*smoothstep(.91,1.27,P.z)*house;
    if(phase>.45){
      float reach=smoothstep(.45,.69,phase);
      float veil=reach*gauss(lip/.195);
      vec3 background=texture2D(hall,gl_FragCoord.xy/screenSize).rgb;
      c=mix(c,background+vec3(.017,.012,.008),veil*.86);
      c+=vec3(.047,.031,.022)*reach*gauss((lip-.046)/.026);
    }
    writeColor(c);
  }

`,StageLip:`
void main(){
    vec3 v=normalize(cameraPosition-P);
    float line=gauss((P.y+.014)/.006)+.56*gauss((P.y+.17)/.004);
    float glint=gauss((P.x+v.x-.28)/.36);
    float sp=.11+.52*gauss((P.x+v.x)/1.5)+.57*glint;
    float uneven=noise2(P.xy*vec2(9.,140.))*.28+noise2(P.xy*220.)*.21;
    vec3 c=vec3(.97,.672,.395)*sp*(.29+line)*(.74+uneven);
    c+=vec3(.4,.335,.325)*glint*line;
    writeColor(c);
  }

`,Cabinet:`
   void main(){
     vec3 V=normalize(cameraPosition-P),n=normalize(N);
     float edge=pow(clamp(1.-abs(dot(V,n)),0.,1.),3.);
     float key=max(.0,dot(n,normalize(sources[1]-P)));
     float grain=noise2((P.xy+P.zz*.45)*550.);
     vec3 c=vec3(.046,.044,.045)+vec3(.118,.105,.093)*(key+edge*.65)*(.7+.6*grain);
     float side=abs(P.x)-.915;
     float x=.946*side-.324*(P.z-.794);
     float z=.324*side+.946*(P.z-.794);
     float inset=band(x,.275,.005)*band(P.y-.14,.091,.005)*smoothstep(.216,.222,z);
     c*=1.-.56*inset;
     float bevel=gauss((abs(x)-.306)/.003)+gauss((P.y-.299)/.004);
     c+=vec3(.086,.077,.064)*bevel*smoothstep(.214,.222,z);
     c+=vec3(.012,.012,.014)*noise2(P.xy*120.);
     c+=vec3(.098,.053,.025)*edge;
     c*=smoothstep(-.05,.108,P.y);
     if(P.z<-.9)c+=vec3(.157,.036,.022)*smoothstep(.052,.15,P.y)*floorCue(P.x);
     else{
       float ventR=length(vec2(x,(z-.153)*1.3));
       float slot=smoothstep(.28,.65,sin(ventR*840.))*(1.-smoothstep(.003,.009,fwidth(ventR)));
       c*=1.-.57*slot*(1.-smoothstep(.051,.06,ventR))*smoothstep(.24,.28,P.y);
       c+=vec3(.045,.037,.031)*(.32+.68*key);
     }
     writeColor(c);
   }
`,SpeakerMesh:`
   void main(){
     vec3 V=normalize(cameraPosition-P),n=normalize(N);
     float x=.946*(abs(P.x)-.915)-.324*(P.z-.794);
     float z=.324*(abs(P.x)-.915)+.946*(P.z-.794);
     vec2 st=vec2(x,(P.y+z-.079)*.7071)/.0059;
     float footprint=max(length(dFdx(st)),length(dFdy(st)));
     st.y*=1.155;
     st.x+=mod(floor(st.y),2.)*.5;
     vec2 q=fract(st)-.5;
     q.y*=.866;
     float r=length(q);
     float detail=1.-smoothstep(.23,.58,footprint);
     float wire=mix(.404,smoothstep(.321,.468,r),detail);
     float glint=gauss((r-.416)/.059)*(.5+.5*normalize(vec2(.001)+q).y);
     float key=max(0.,dot(n,normalize(sources[1]-P)));
     float f=1.-abs(dot(V,n));
     vec3 metal=vec3(.185,.183,.191)*(.76+key*.55+f*.42)+vec3(.32,.33,.31)*mix(.13,glint,detail);
     writeColor(metal);
     gl_FragColor.a=wire;
   }
`,Drivers:`
   void main(){
     vec3 n=normalize(N),V=normalize(cameraPosition-P);
     if(!gl_FrontFacing)n=-n;
     float x=.946*(abs(P.x)-.915)-.324*(P.z-.794);
     float z=.324*(abs(P.x)-.915)+.946*(P.z-.794);
     float slant=(P.y+z-.079)*.707107;
     float r=length(vec2(abs(x)-.147,slant));
     float k=abs(dot(n,normalize(V+normalize(sources[1]-P))));
     float spec=pow(k,33.);
     float rolled=gauss((r-.113)/.009)+.45*gauss((r-.044)/.003);
     vec3 cone=vec3(.035,.035,.041)+vec3(.56,.54,.50)*(.29*rolled+.86*spec+.13*gauss(r/.033));
     if(abs(x)<.059&&slant>.078)cone=vec3(.032,.031,.034)+vec3(.16,.149,.14)*pow(k,5.);
     writeColor(cone);
   }
`,HeatSink:`
   void main(){
     vec3 n=normalize(N),V=normalize(cameraPosition-P);
     float edge=pow(1.-abs(dot(n,V)),2.);
     float k=abs(dot(n,normalize(V+vec3(.2,1.,.46))));
     float rear=abs(n.z);
     vec3 base=vec3(.033,.033,.036)+vec3(.11,.094,.084)*pow(k,6.);
     base+=vec3(.098,.09,.082)*smoothstep(.68,.95,rear);
     writeColor(base+.026*edge);
   }
`,Sockets:`
   void main(){
     writeColor(vec3(.051,.112,.17)+vec3(.12,.23,.37)*abs(normalize(N).y));
   }
`,RigMetal:`
   void main(){
     vec3 n=normalize(N),V=normalize(cameraPosition-P);
     float gloss=pow(max(0.,dot(n,normalize(V+normalize(sources[1]-P)))),8.);
     writeColor(vec3(.11,.095,.073)+vec3(.42,.33,.23)*gloss);
   }
`,Lamps:`
   void main(){
     vec2 local=vec2(mod(P.x,1.30)-.65,P.z+2.01);
     float core=1.-smoothstep(.032,.086,length(local));
     writeColor(vec3(.93,.39,.115)+vec3(.39,.40,.25)*core);
   }
`,Cable:`
   void main(){
     vec3 n=normalize(N),V=normalize(cameraPosition-P);
     float gleam=pow(max(0.,dot(n,normalize(V+normalize(sources[1]-P)))),14.);
     vec3 rubber=vec3(.024,.022,.021)+vec3(.36,.25,.16)*gleam+.054*max(0.,n.y);
     writeColor(rubber*(1.-.88*smoothstep(1.7,5.47,abs(P.x))));
   }
`,Grille:`
void main(){
    vec3 V=normalize(cameraPosition-P),n=normalize(N);
    float z=P.y-1.520;
    float theta=atan(P.x,P.z);
    // Crossed wire at a fixed metric pitch. Suppress unresolved detail at distance.
    vec2 s=vec2(theta*142.,z*3680.);
    vec2 t=vec2(s.x+s.y,s.x-s.y);
    float visible=1.-smoothstep(1.75,4.4,max(fwidth(t.x),fwidth(t.y)));
    float wire=pow(max(0.,max(cos(t.x),cos(t.y))),1.75);
    float mesh=mix(.41,wire,visible);
    float side=max(0.,dot(n,normalize(vec3(.81,1.,-.66))));
    float edge=abs(fract(z/.011+.5)-.5);
    float cavity=1.-.84*smoothstep(.05,.4,edge);
    float upper=smoothstep(.032,.067,z);
    float depth=pow(max(0.,dot(n,V)),.5);
    vec3 c=vec3(.024,.022,.022)+vec3(1.,.91,.83)*(.072+.053*side+upper*.23)*mesh;
    writeColor(c*(.56+.44*depth)*(.52+.48*cavity));
  }

`,Rubber:`
  void main(){writeColor(vec3(.029,.022,.021)+vec3(.042)*max(0.,normalize(N).x));}
`},Fs=`
uniform sampler2D probe;
  const float pi=3.14159265;
  // Fourth-root RGB encoding preserves the range of the hot light sources.
  vec3 incoming(vec3 r,float rough){
    vec2 uv=vec2(atan(r.x,r.z)/6.2831853,asin(clamp(r.y,-1.,1.))/pi)+.5;
    float footprint=max(length(dFdx(r)),length(dFdy(r)));
    float lod=clamp(log2(163.*(rough*rough+min(.31,footprint)*.24)),.1,4.35);
    vec3 pixel=textureLod(probe,uv,lod).rgb;
    return 16.*pixel*pixel*pixel*pixel;
  }
  float highlight(vec3 n,vec3 V,vec3 L,float width) {
    vec3 H=normalize(V+L);
    float nh=max(.0,dot(n,H));
    float size=width*width;
    float lobe=size/(1.+nh*nh*(size-1.));
    return lobe*lobe*max(0.,dot(n,L));
  }
  vec3 photograph(vec3 c){
    // Soft highlight roll-off, with a mostly neutral silver shoulder.
    c=max(vec3(.0),c);
    return pow(c/(c+.56),vec3(.56));
  }
  void main(){
    vec3 V=normalize(cameraPosition-P);
    vec3 N0=normalize(N);
    float satin=float(SATIN);
    vec2 coord=vec2(atan(P.x,P.z)*.042,P.y);
    float machining=noise2(coord*vec2(27.,1320.))-.5;
    float hair=noise2(coord*vec2(180.,2833.))-.5;
    float burnish=noise2(coord*vec2(372.,119.))-.5;
    float blemish=noise2(coord*vec2(96.,109.))-.5;
    // Stop subpixel lathe marks and narrow studio highlights from sparkling
    // on the long tubes. Leave the base, collar and head at full detail.
    float tube=smoothstep(.096,.104,P.y)*(1.-smoothstep(.88,.892,P.y))
      +smoothstep(.95,.96,P.y)*(1.-smoothstep(1.385,1.398,P.y));
    float unresolved=tube*smoothstep(.00022,.0012,fwidth(P.y));
    machining*=1.-unresolved;
    hair*=1.-unresolved;
    burnish*=1.-.85*unresolved;
    blemish*=1.-.75*unresolved;
    float roll=abs(P.x)-.004;
    float spine=gauss(roll/.00095)*smoothstep(.026,.034,abs(P.z))*(1.-smoothstep(.046,.068,abs(P.y-1.52)));
    N0=normalize(N0+vec3(sign(P.x)*.18*spine,0.,0.));
    vec3 n=normalize(N0+vec3(burnish*.006,(machining+hair*.65)*(.008+.018*satin),blemish*.004));
    float nv=clamp(dot(n,V),0.,1.);
    float z=P.y-1.52;
    float head=smoothstep(1.43,1.455,P.y);
    float rough=.128+.078*satin+.021*blemish+.012*machining+.068*unresolved;
    vec3 r=reflect(-V,n);
    // Offset the virtual studio flags for the height of the sampled surface.
    r=normalize(r+vec3(-P.x*.38,-z*.43,-P.z*.38));
    vec3 spec=incoming(r,rough);
    vec3 f0=mix(vec3(.72,.70,.67),vec3(.52,.476,.425),satin);
    vec3 F=f0+(vec3(1.)-f0)*pow(1.-nv,5.);
    vec3 light=spec*F;
    float spread=min(.12,.28*length(fwidth(n)));
    float shine=0.,fill=0.;
    for(int i=0;i<3;i++){
      vec3 key=normalize(sources[i]-P);
      float profile=envelope(P,sources[i],targets[i],slopes[i]);
      float amount=(i==1?.5:.25)*(.23+.77*profile);
      shine+=amount*highlight(n,V,key,rough*.39+.014+spread)*(.061/(.061+spread));
      fill+=amount*(.24*highlight(n,V,key,.25)+.032*max(0.,dot(n,key)));
    }
    light+=vec3(1.,.849,.629)*beamStrength*(15.*shine+fill);
    light+=vec3(.012,.01,.008)*(.31+satin);
    light+=vec3(.17,.115,.076)*pow(1.-nv,4.);
    float stripWidth=.016+min(.09,fwidth(r.y)*.65)*tube;
    light+=vec3(1.,.75,.48)*(.7*gauss((r.y-.83)/.085)+.96*gauss((r.y+.47)/stripWidth)*.016/stripWidth);
    // The lower shell catches a softened reflection of its own cradle.
    float shell=1.-smoothstep(.043,.047,abs(P.x));
    float rim=1.-smoothstep(.031,.039,abs(z));
    float under=gauss((z+.061)/.016);
    // Intersect a reflected ray with the cradle tangent and the spindle planes.
    // Their sizes and heights are taken from the metric model.
    if(z<-.033 && z>-.075 && r.y<-.01){
      vec2 reflected=P.xz+r.xz*((1.438-P.y)/r.y);
      float contact=band(reflected.y,.008,.003)*band(reflected.x,.023,.013);
      vec3 bounce=vec3(1.,.61,.34)*(.006+.23*gauss((reflected.y-.005)/.0019)+.066*gauss(reflected.y/.003));
      light=mix(light,bounce,.77*contact);
    }
    if(z<-.015 && z>-.070 && abs(P.x)<.044 && abs(r.x)>.05){
      vec2 ref=P.zy+r.zy*((sign(r.x)*.051-P.x)/r.x);
      float cradle=band(ref.x,.006,.003)*band(ref.y-1.482,.014,.017);
      float railLight=gauss((ref.x+.007)/.0014);
      light=mix(light,vec3(.008,.003,.002)+vec3(1.,.57,.25)*railLight,.86*cradle);
    }
    light*=1.-under*shell*.60;
    light+=under*shell*vec3(.35,.15,.046)*gauss((r.x+.37)/.34)*gauss((r.y+.75)/.14);
    light+=shell*vec3(1.,.014,.003)*.61*gauss((r.z-.051)/.10)*smoothstep(.0,.6,r.x);
    light+=vec3(1.,.78,.53)*3.2*gauss(length(r-normalize(vec3(.32,.68,-.58)))/.097);
    light+=vec3(1.,.69,.412)*.76*gauss(length(r-normalize(vec3(.44,.55,.69)))/.19);
    light+=vec3(1.,.76,.51)*.245*max(0.,n.y)*head*gauss((z-.061)/.017);
    light+=vec3(1.,.84,.64)*2.1*gauss(length(r-normalize(vec3(.4,.36,-.8)))/.08);
    light+=vec3(1.,.78,.53)*2.8*gauss(length(r-normalize(vec3(.23,.30,.9)))/.125);
    float sideSlot=abs(atan(P.x,abs(P.z)));
    float rail=(1.-smoothstep(.084,.117,sideSlot))*(1.-smoothstep(.043,.061,abs(z)));
    if(abs(z)<.066 && shell>.5){
      float cavity=smoothstep(.43,.88,abs(n.y))*rim;
      light*=1.-.80*cavity;
      float width=.00043+fwidth(P.x)*.52;
      float joint=gauss(roll/width)*.00043/width;
      light*=1.-joint*.39*(1.-smoothstep(.042,.065,abs(z)));
      light+=rail*vec3(.26,.177,.10)*(.19+.81*smoothstep(-.044,.051,z));
    }
    light*=.30+.70*smoothstep(0.,.061,P.y);
    if(P.y<.041)light*=.84-.798*abs(n.y);
    // Shaded joints and the knurled collar have less of a mirror response.
    float joint=gauss((P.y-1.433)/.003)+gauss((P.y-.949)/.004)+gauss((P.y-.092)/.004);
    light*=1.-.47*joint;
    light*=1.+.08*machining+.05*burnish;
    writeColor(photograph(light));
  }
`;function is(c,e,t){e&&(e.wrapS=Re,e.colorSpace=Tn),me.probe={value:e},Object.assign(me,t.uniforms),c.traverse(n=>{if(!n.isMesh||n.layers.isEnabled(2))return;let o=n.userData.role||n.name;if(!t.baked&&(o==="Velvet"||o==="Valance")){n.material.dispose(),n.material=ks(o,t.mobile,t.staticLights);return}let r=rs[o]||(["FlyBar","Projector","BarnDoors"].includes(o)?rs.Projector:Fs),l=n.geometry;if(["Grille","Satin","Cable","Lamps","Rubber"].includes(o))l.computeVertexNormals();else if(o==="Chrome"){let a=l.getAttribute("normal").clone();l.computeVertexNormals();let u=l.attributes.position,f=l.attributes.normal;for(let h=0;h<u.count;h++)u.getY(h)>1.42&&f.setXYZ(h,a.getX(h),a.getY(h),a.getZ(h))}n.material.dispose();let i=o==="SpeakerMesh";t.baked&&o!=="Chrome"&&o!=="Satin"?t.baked.apply(n,o,me):n.material=new J({uniforms:me,defines:{LAMP:o==="Lamps"?1:0,DECK:o==="Boards"?1:0,SATIN:o==="Satin"?1:0,WINGS:["Boards","Velvet","StageLip"].includes(o)?1:0},name:o,vertexShader:Bs,fragmentShader:rn+r,transparent:i,depthWrite:!i,side:["Drivers","SpeakerMesh","RigMetal","BarnDoors"].includes(o)?ge:We}),t.mobile&&!t.baked&&o==="Boards"&&(n.material.defines.MOBILE_STAGE=1),n.updateMatrix(),n.matrixAutoUpdate=!1});let s=c.getObjectByName("Cable")?.material;for(let n of[-1,1]){let o=[[1.2045,.104,.991],[1.224,.1,1.046],[1.265,.051,1.094],[1.351,.0103,1.125],[1.679,.0103,1.04],[1.91,.0103,.835],[2.18,.0103,.767],[2.59,.0103,.807],[3.36,.0103,.62],[4.33,.0103,.275],[5.62,.0103,-1.03],[6.26,.0103,-2.86]],r=new st(o.map(([a,u,f])=>new W(a*n,u,f)),!1,"centripetal"),l=r.getPoint.bind(r);r.getPoint=(a,u)=>{let f=l(a,u);return f.y=Math.max(.0103,f.y),f};let i=new Y(new In(r,t.mobile?80:156,.01,t.mobile?6:12,!1),s);i.name=n<0?"Lead L":"Lead R",t.baked?.apply(i,"Cable",me),c.add(i)}}function as(c,e,t){let s=2147,n=()=>(s=s*16807%2147483647,s/2147483647),o=[],r=[],l=[],i=t?t.profile==="low"?192:t.profile==="tablet"?360:288:matchMedia("(max-width: 890px)").matches?513:1287;for(let f=0;f<i;f++)o.push(Math.sqrt(n()),n(),n()*Math.PI*2),r.push(n()),l.push(f%3);let a=new de;a.setAttribute("position",new ie(o,3)),a.setAttribute("size",new ie(r,1)),a.setAttribute("slot",new ie(l,1));let u=new nt(a,new J({uniforms:{...me,worldDepth:{value:e},defocusAmount:{value:0}},defines:{OVERLAY:e?1:0},depthTest:!e,depthWrite:!1,transparent:!0,blending:qe,vertexShader:`
      attribute float size,slot;
      uniform vec2 screenSize;
      uniform float phase,clock,beamStrength,slopes[3],defocusAmount;
      uniform vec3 sources[3],targets[3];
      varying float strength;
      void main(){
        float t=fract(position.y+clock*(.006+.012*size));
        float angle=position.z+clock*.12+.19*sin(clock*.8+position.z);
        int i=int(slot+.5);
        vec3 delta=sources[i]-targets[i];
        vec3 tangent=normalize(cross(delta,vec3(0.,0.,1.)));
        vec3 bitangent=normalize(cross(delta,tangent));
        float rad=(.84+.075*sin(clock*.73+position.y*14.))*position.x*(1.-t)*length(delta)*slopes[i];
        vec3 p=mix(targets[i],sources[i],t)+(cos(angle)*tangent+sin(angle)*bitangent)*rad;
        p+=.021*normalize(delta)*sin(clock*1.08+position.z);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((6.3+16.*size*size)/max(.29,-mv.z),1.12,4.95);
        float fade=smoothstep(.012,.17,t)*(1.-smoothstep(.75,.96,t));
        strength=(.078+.52*pow(size,4.))*fade*beamStrength*(1.-smoothstep(.33,.61,phase))
          *(.77+.23*sin(clock*1.91+position.z*7.));
        #if OVERLAY
          float spread=1.+2.*defocusAmount;
          gl_PointSize*=spread;
          strength/=spread*spread;
          // Avoid bright moving points crossing the narrow chrome silhouette.
          vec4 a=projectionMatrix*viewMatrix*vec4(0.,0.,0.,1.);
          vec4 b=projectionMatrix*viewMatrix*vec4(0.,1.60,0.,1.);
          vec2 rel=.5*screenSize*(gl_Position.xy/gl_Position.w-a.xy/a.w);
          vec2 axis=.5*screenSize*(b.xy/b.w-a.xy/a.w);
          float u=clamp(dot(rel,axis)/max(1.,dot(axis,axis)),0.,1.);
          float r=mix(.016,.078,smoothstep(.84,.90,u));
          r*=.5*screenSize.y*projectionMatrix[1][1]/max(.1,mix(a.w,b.w,u));
          strength*=smoothstep(r+3.,r+8.,length(rel-u*axis));
        #endif
      }
`,fragmentShader:`
      varying float strength;
      uniform highp sampler2D worldDepth;
      void main(){
        #if OVERLAY
          if(gl_FragCoord.z>texelFetch(worldDepth,ivec2(gl_FragCoord.xy),0).r)discard;
        #endif
        vec2 p=gl_PointCoord-.5;
        gl_FragColor=vec4(vec3(1.,.89,.71),strength*exp(-16.*dot(p,p)));
      }
`}));return u.frustumCulled=!1,e&&u.layers.set(3),u.renderOrder=3,c.add(u),(f,h,m=0)=>{u.material.uniforms.defocusAmount.value=m,me.phase.value=f,me.clock.value=h,u.visible=f<.61}}function ls({deviceMemory:c,hardwareConcurrency:e,connection:t}=navigator,s=0){return c>0&&c<=4||e>0&&e<=4||t?.saveData?{profile:"low",dpr:1.3,fps:30,dust:15,hall:.36,radius:5,steps:4,beamScale:.4,idle:12,pip:24}:s>=600?{profile:"tablet",dpr:1.35,fps:60,dust:24,hall:.5,radius:8,steps:8,beamScale:.7,idle:15,pip:30}:{profile:"phone",dpr:1.55,fps:60,dust:24,hall:.43,radius:6,steps:6,beamScale:.48,idle:15,pip:30}}function Hs(){let c=0,e=0;return function(s,n){if(!n)return e=0,!0;if(e===n&&s+1<c)return!1;let o=1e3/n;return(e!==n||s-c>=o)&&(c=s),c+=o,e=n,!0}}function cs(c){let e=Hs(),t,s=0,n=0,o=0;return(r,l,i)=>{let a=r-t;return t=l?r:void 0,!l||!(a>0&&a<125)?s=n=o=0:c.fps>30&&(a>24&&n++,a>10&&a<12.5&&o++,++s===30&&(n>=12?(c.fps=30,c.dust=15):o>=25&&(c.fps=45),s=n=o=0)),e(r,l?c.fps:i?0:c.dust)}}var us=[["curtainLight",256,384,gn,4],["galleryLight",512,512,Ye,1]];function fs(c){if(!c)return null;let e=us.reduce((n,[,o,r,,l])=>n+o*r*l*2,0);if(c.byteLength!==e)throw Error("Desktop light field size mismatch");let t={},s=0;for(let[n,o,r,l,i]of us){let a=o*r*i,u=new Uint16Array(c,s,a).slice();s+=a*2;let f=o*i;for(let m=0;m<r;m++){let p=(m+1)*f;for(let d=m*f+i;d<p;d++)u[d]+=u[d-i]}let h=new et(u,o,r,l,pn);h.minFilter=h.magFilter=ve,h.generateMipmaps=!1,h.needsUpdate=!0,t[n]={value:h}}return t}var Oe=ce.smoothstep;async function vo({canvas:c,touchDevice:e,resources:t}){let s=new bn,n=new Ce(36,1,.072,36),o=new Vn({canvas:c,antialias:!1,alpha:!1,powerPreference:"high-performance"}),[r,l]=t,[i,a,u]=await Promise.all([new lt().parseAsync(r,""),import("./lod-HNCSGDGW.js"),e&&t[3]?import("./baked-Z2JXRTER.js"):null]),f=Wn(),h;if(u)try{h=u.bakedStage(t[3],i.scene,r.byteLength,f)}catch(C){console.warn("Using original stage lighting",C)}let m=new Ue(l??await ln());m.needsUpdate=!0;let p=e?ls(navigator,Math.min(innerWidth,innerHeight)):null,d=null;if(!e&&t[4])try{d=fs(t[4])}catch(C){console.warn("Using original desktop lighting",C)}let g=os(s,o,i.scene,p,h,d);is(i.scene,m,g),s.add(i.scene);let v=as(s,g.dustDepth,p),T=a.stageGeometry(s,i.scene,t[2],r.byteLength,h,e);(h||!e)&&(s.matrixWorldAutoUpdate=!1);let x=new st([[1.26,46.6,.686],[1.61,42,.684],[.707,48,.618],[.95,43,.5],[1.444,46,.265],[1.533,37.5,.26]].map(C=>new W(...C)),!1,"catmullrom",.42),y=new W,b,w,S,D;function G(C=!1){let L=e?p.profile==="low"?6e5:13e5:276e4,P=p?.dpr??1.55,N=Math.min(Math.max(1.3,devicePixelRatio),P,Math.sqrt(L/(innerWidth*innerHeight)));!C&&b===innerWidth&&w===innerHeight&&N===D||(b=innerWidth,w=innerHeight,S=b/w<=1.2,D=N,o.setDrawingBufferSize(b,w,D),g.resize())}function X(C,L){f.getPoint(L,C.position),x.getPoint(L,y),C.lookAt(0,y.x,0),C.fov=y.y;let P=b/w,N=S?(1-Oe(P,.53,.85))*Oe(L,0,.2)*(1-Oe(L,.2,.4)):0,Q=S?.5+.108*N:y.z-.014*Math.exp(-((L-.4)**2)/.006),H=S?.283+.018*N:.524-.033*Oe(L,.56,.99);C.zoom=S?Math.min(.525,P*(.77+.27*Oe(L,.05,.33)))*(1-.18*N):Math.min(1,P/1.68),C.setViewOffset(b,w,(.5-Q)*b,(.5-H)*w,b,w),C.updateMatrixWorld()}function V(C,L,P,N=0,Q=!1){X(n,C);let H=Oe(Math.abs(N),.014,.18);if(!e){let q=5*H;c.style.filter=q>=.01?`blur(${q.toFixed(2)}px)`:""}v(C,P,e?H:0);let ee=e&&Q&&C<.61;g.draw(n,C,L,ee,T,e?H*D*3.6:0)}return G(),e||V(.45,1.18,0),{draw:V,resize:G,budget:p,frameDue:p&&cs(p),dispose:()=>{for(let C of Object.values(d??{}))C.value.dispose();o.dispose()},prepare:p?(C,L)=>g.prepare(n,C,L,[0,.1].map(P=>()=>{let N=n.clone();X(N,P),g.warm(N,P,T,P===0?0:D*3.6)})):null,createFollower:()=>g.createFollower(n)}}export{vo as createScene};
