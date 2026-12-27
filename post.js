// HDR render pipeline: planar reflections, volumetric light, emissive bloom, colour grading, FXAA.
// Also holds the shared shader pieces that the street materials use.
'use strict';
const GFX = {
  time: { value: 0 }, tRef: { value: null }, refM: { value: new THREE.Matrix4() }, refP: { value: new THREE.Vector4(0, 1, 0, 0) }, refK: { value: 0 }, wet: { value: 0 }, rain: { value: 0 },
  NOISE: 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}',
  // wet road: puddles, rain ripples and the mirrored street
  road(mat) {
    mat.onBeforeCompile = s => {
      for (const k of ['time', 'tRef', 'refM', 'refP', 'refK', 'wet', 'rain']) s.uniforms['g_' + k] = GFX[k];
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec4 vRef;uniform mat4 g_refM;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;vRef=g_refM*vec4(vWp,1.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWp;varying vec4 vRef;uniform sampler2D g_tRef;uniform vec4 g_refP;uniform float g_time,g_refK,g_wet,g_rain;${GFX.NOISE}
vec2 ripple(vec2 p){vec2 r=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(1.6+float(k)*.9)+float(k)*7.3,i=floor(q),f=fract(q)-.5;float h=h21(i+float(k)*31.),t=fract(g_time*(.7+h*.5)+h*9.);vec2 c=f-(vec2(h,h21(i+5.))-.5)*.5;float d=length(c),w=sin((d-t*.5)*42.)*smoothstep(.09,0.,abs(d-t*.5))*(1.-t);r+=c/max(d,.01)*w;}return r;}
float pud=0.,film=0.;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
film=g_wet;float pn=vn(vWp.xz*.13)*.55+vn(vWp.xz*.47)*.33+vn(vWp.xz*1.9)*.12;pud=smoothstep(.76-g_wet*.3,.83-g_wet*.24,pn)*step(.02,g_wet);
roughnessFactor=mix(mix(roughnessFactor,.34,film),.05,pud);diffuseColor.rgb*=1.-.5*max(pud,film*.62);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=normalize(mix(normal,nonPerturbedNormal,max(pud*.97,film*.5)));vec2 rp=vec2(0.);if(g_rain>.01){rp=ripple(vWp.xz)*g_rain*max(pud,.25)*smoothstep(45.,8.,length(vViewPosition));normal=normalize(normal+(viewMatrix*vec4(rp.x,0.,rp.y,0.)).xyz*.5);}`)
        .replace('#include <opaque_fragment>', `if(g_refK>0.){float nv=max(dot(normalize(vViewPosition),normal),0.),F=.05+.95*pow(1.-nv,4.),pl=1.-smoothstep(.3,1.7,abs(dot(g_refP.xyz,vWp)+g_refP.w));
float k=g_refK*pl*max(pud,film*.62);vec2 u=vRef.xy/vRef.w+rp*.05+(normal.xy-nonPerturbedNormal.xy)*.05;float lod=mix(2.6,.3,pud),st=mix(.02,.001,pud);vec3 rc=vec3(0.);for(int i=0;i<5;i++)rc+=textureLod(g_tRef,u+vec2(0.,(float(i)-2.)*st),lod).rgb;
outgoingLight=mix(outgoingLight,min(rc*.2,vec3(6.)),clamp(F*1.35*k,0.,.92));}
#include <opaque_fragment>`);
    };
    return mat;
  },
  // metallic flakes under a smooth clear coat
  paint(color, t, brk) { // red channel of the ORM map: 0 bodywork, half trim and glass, full lamp
    const m = new THREE.MeshPhysicalMaterial({ color, map: t.map, normalMap: t.nrm, normalScale: new THREE.Vector2(.9, .9), roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1, clearcoat: GFX.coat ? 1 : 0, clearcoatRoughness: .03, envMapIntensity: 1.25 });
    m.onBeforeCompile = s => { s.uniforms.g_brk = brk;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvOb=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;uniform float g_brk;float pm,em;vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}')
        .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 orm=texture2D(roughnessMap,vRoughnessMapUv).rgb;pm=1.-smoothstep(.12,.34,orm.r);em=smoothstep(.72,.95,orm.r);diffuseColor.rgb=mix(sampledDiffuseColor.rgb,diffuseColor.rgb,pm);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nfloat fk=smoothstep(2.2,.35,length(fwidth(vOb))*260.);normal=normalize(normal+(h33(floor(vOb*260.))-.5)*.36*fk*pm);')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=max(pm,smoothstep(.3,.18,orm.g)*(1.-orm.b*.8));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat rd=step(vOb.z,0.);totalEmissiveRadiance+=diffuseColor.rgb*em*mix(2.6,.55+g_brk*5.5,rd);'); };
    return m;
  },
  // instanced meshes: every copy gets its own tint and movement from its position, on the GPU
  inst(o, mode) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
    m.onBeforeCompile = s => {
      s.uniforms.g_time = GFX.time; const sway = { tree: 'float a=max(transformed.y-1.6,0.)*.02;transformed.x+=sin(g_time*1.3+ih*6.3+position.y)*a;transformed.z+=cos(g_time*1.1+ih*9.)*a;', grass: 'float a=transformed.y*transformed.y*.55;transformed.x+=sin(g_time*2.1+ih*6.3+ip.x*.2)*a;transformed.z+=cos(g_time*1.7+ih*5.)*a*.6;', crowd: 'float up=step(.72,ih);transformed.y+=abs(sin(g_time*(3.+ih*3.)+ih*20.))*.13*step(.35,ih);if(position.y>1.02&&abs(position.x)>.2)transformed.y+=up*.42+sin(g_time*7.+ih*30.)*.09*up;transformed.x+=sin(g_time*2.+ih*17.)*.03*position.y;' }[mode] || '';
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float g_time;varying float vIh;${GFX.NOISE}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 ip=vec3(0.);\n#ifdef USE_INSTANCING\nip=instanceMatrix[3].xyz;\n#endif\nfloat ih=h21(ip.xz*.73+.17);vIh=ih;${sway}`);
      const tint = mode === 'crowd' ? 'if(vColor.r>.9&&vColor.b>.9){vec3 q=.5+.5*cos(6.283*(vIh*3.7+vec3(0.,.33,.67)));diffuseColor.rgb*=mix(q,vec3(.9,.88,.84),step(.6,fract(vIh*17.)));}else if(vColor.g>.2&&vColor.r>.4)diffuseColor.rgb*=mix(.35,1.1,fract(vIh*7.));' : 'diffuseColor.rgb*=.78+.42*vIh;';
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vIh;').replace('#include <color_fragment>', `#include <color_fragment>\n${tint}`);
    };
    m.customProgramCacheKey = () => 'inst-' + mode; return m;
  },
  cone(color, k) { // a shaft of lit air; brightest through its middle, fading along its length (uv.y 1 at the lamp)
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color).multiplyScalar(k) } }, vertexShader: 'varying vec3 n,p;varying float h;void main(){vec4 q=vec4(position,1.);vec3 m=normal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;m=mat3(instanceMatrix)*m;\n#endif\nq=modelViewMatrix*q;n=normalMatrix*m;p=-q.xyz;h=uv.y;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,p;varying float h;uniform vec3 c;void main(){float d=length(p),f=pow(abs(dot(normalize(n),p/d)),2.4);gl_FragColor=vec4(c*f*h*h*smoothstep(1.5,7.,d)*smoothstep(170.,60.,d),1.);\n#include <colorspace_fragment>\n}' });
  }
};

const Post = (() => {
  let R, on = false, W = 1, H = 1, main, half = [], vol, ldr, ref, opt = {}, msaa = 0, fr = 0;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(); quad.frustumCulled = false; sc.add(quad);
  const V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 v;\n' + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...o }), U = x => ({ value: x });
  const bright = M('uniform sampler2D t;uniform vec2 px;uniform float th;vec3 g(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*1.8,l);return c/(1.+l*.12);}void main(){gl_FragColor=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25,1.);}', { t: U(null), px: U(new THREE.Vector2()), th: U(1.1) });
  const down = M('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=texture2D(t,v+o*px).rgb;}gl_FragColor=vec4(c/8.,1.);}', { t: U(null), px: U(new THREE.Vector2()) });
  const up = M('uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=texture2D(t,v+o*px).rgb*2.;}c+=texture2D(t,v+vec2(2,0)*px).rgb+texture2D(t,v-vec2(2,0)*px).rgb+texture2D(t,v+vec2(0,2)*px).rgb+texture2D(t,v-vec2(0,2)*px).rgb;gl_FragColor=vec4(c/12.*k,1.);}', { t: U(null), px: U(new THREE.Vector2()), k: U(1) }, { blending: THREE.AdditiveBlending, transparent: true });
  // sunlight marched through the air against the sun's own shadow map
  const march = M(`#include <packing>
uniform sampler2D d,s;uniform mat4 ip,cw,sm;uniform vec3 sd,sc,lc,sp,sv;uniform float n,g0,den,hs,lk;
void main(){float z=texture2D(d,v).r;vec4 q=ip*vec4(vec3(v,z)*2.-1.,1.);q/=q.w;vec3 o=cw[3].xyz,w=(cw*vec4(q.xyz,1.)).xyz-o;float D=length(w);vec3 r=w/D;D=min(D,95.);
float st=D/n,t=st*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),a=0.,b=0.;float mu=dot(r,sd),ph=.09+.55*pow(max(mu,0.),5.)+.9*pow(max(mu,0.),28.);
for(int i=0;i<24;i++){if(float(i)>=n)break;vec3 p=o+r*t;float e=exp(-max(p.y-g0,0.)*.045);vec4 c=sm*vec4(p,1.);c.xyz/=c.w;vec2 f=abs(c.xy-.5);float in1=smoothstep(.5,.42,max(f.x,f.y)),l=.45;if(hs>.5&&in1>0.)l=mix(.45,step(c.z-.0015,unpackRGBAToDepth(texture2D(s,c.xy))),in1);a+=l*e;
if(lk>0.){vec3 h=p-sp;float m=length(h),k=smoothstep(.9,.985,dot(h/m,sv));b+=k*e/(1.+m*m*.035);}t+=st;}
gl_FragColor=vec4(min(sc*a*st*den*ph+lc*b*st*lk,vec3(4.)),1.);}`, { d: U(null), s: U(null), ip: U(new THREE.Matrix4()), cw: U(new THREE.Matrix4()), sm: U(new THREE.Matrix4()), sd: U(new THREE.Vector3()), sc: U(new THREE.Color()), lc: U(new THREE.Color('#ffe7bd')), sp: U(new THREE.Vector3()), sv: U(new THREE.Vector3()), n: U(12), g0: U(0), den: U(0), hs: U(1), lk: U(0) });
  const ACES = 'vec3 aces(vec3 c){c*=ex/.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}';
  const comp = M(`uniform sampler2D t,bl,vo;uniform vec2 px,vp;uniform float ex,kb,kv,gr,sat,con,tm,bo;uniform vec3 sh,hi;${ACES}
void main(){vec2 q=v-.5;float r2=dot(q,q);vec3 c;float ca=bo*.006;if(ca>.0001)c=vec3(texture2D(t,v-q*r2*ca*4.).r,texture2D(t,v).g,texture2D(t,v+q*r2*ca*4.).b);else c=texture2D(t,v).rgb;c=clamp(c,0.,60.);
if(kv>0.){vec3 a=vec3(0.);for(int i=0;i<4;i++)a+=texture2D(vo,v+vec2(i<2?-.75:.75,(i==0||i==2)?-.75:.75)*vp).rgb;c+=a*.25*kv;}
if(kb>0.)c+=texture2D(bl,v).rgb*kb;c=aces(c);
c=mix(c*12.92,1.055*pow(max(c,.0031308),vec3(1./2.4))-.055,step(.0031308,c));
if(gr>0.){float l=dot(c,vec3(.2126,.7152,.0722));vec3 g=mix(vec3(l),c,sat);g=mix(g,g*g*(3.-2.*g),con);g+=sh*(1.-smoothstep(0.,.55,l))+hi*smoothstep(.4,1.,l);g*=1.-r2*.55;c=mix(c,g,gr);c+=(fract(sin(dot(gl_FragCoord.xy+tm*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022*gr;}
gl_FragColor=vec4(clamp(c,0.,1.),1.);}`, { t: U(null), bl: U(null), vo: U(null), px: U(new THREE.Vector2()), vp: U(new THREE.Vector2()), ex: U(1), kb: U(0), kv: U(0), gr: U(1), sat: U(1), con: U(0), tm: U(0), bo: U(0), sh: U(new THREE.Vector3()), hi: U(new THREE.Vector3()) });
  const fxaa = M(`uniform sampler2D t;uniform vec2 px;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 m=texture2D(t,v).rgb;float a=L(texture2D(t,v+vec2(-1,-1)*px).rgb),b=L(texture2D(t,v+vec2(1,-1)*px).rgb),c=L(texture2D(t,v+vec2(-1,1)*px).rgb),d=L(texture2D(t,v+vec2(1,1)*px).rgb),e=L(m),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.04,hi*.1)){gl_FragColor=vec4(m,1.);return;}
vec2 r=vec2(-((a+b)-(c+d)),((a+c)-(b+d)));float rd=max((a+b+c+d)*.03125,.0078);r=clamp(r/(min(abs(r.x),abs(r.y))+rd),-8.,8.)*px;vec3 A=.5*(texture2D(t,v+r*(1./3.-.5)).rgb+texture2D(t,v+r*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(t,v-r*.5).rgb+texture2D(t,v+r*.5).rgb);float l=L(B);gl_FragColor=vec4(l<lo||l>hi?A:B,1.);}`, { t: U(null), px: U(new THREE.Vector2()) });
  const pass = (m, rt, clear = true) => { quad.material = m; R.setRenderTarget(rt); const a = R.autoClear; R.autoClear = clear; R.render(sc, cam); R.autoClear = a; };
  const HF = o => ({ type: THREE.HalfFloatType, depthBuffer: false, ...o });
  function free() { for (const t of [main, vol, ldr, ref, ...half]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } main = vol = ldr = ref = null; half = []; GFX.tRef.value = null; GFX.refK.value = 0; }
  function build() {
    free(); if (!on) return; const s = R.getDrawingBufferSize(new THREE.Vector2()); W = Math.max(2, s.x); H = Math.max(2, s.y);
    main = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: msaa }); main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    let w = W, h = H; for (let i = 0; i < opt.levels; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); half.push(new THREE.WebGLRenderTarget(w, h, HF())); }
    vol = new THREE.WebGLRenderTarget(Math.ceil(W / 3), Math.ceil(H / 3), HF()); if (!msaa) ldr = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
    ref = new THREE.WebGLRenderTarget(Math.ceil(W * opt.rs), Math.ceil(H * opt.rs), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); GFX.tRef.value = ref.texture;
  }
  // the scene mirrored in the plane of the road, drawn from below
  const vc = new THREE.PerspectiveCamera(), pn = new THREE.Vector3(), pp = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), rm = new THREE.Matrix4(), pl = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4();
  function planar(scene, view, S) {
    pn.copy(S.normal); pp.copy(S.point); view.updateMatrixWorld(); a.setFromMatrixPosition(view.matrixWorld); if (b.subVectors(a, pp).dot(pn) < .05) { GFX.refK.value = 0; return; }
    const mir = (v, d) => v.addScaledVector(pn, -2 * (d ? v.dot(pn) : b.subVectors(v, pp).dot(pn)));
    rm.extractRotation(view.matrixWorld); c.set(0, 0, -1).applyMatrix4(rm); mir(c, 1); const u = new THREE.Vector3(0, 1, 0).applyMatrix4(rm); mir(u, 1); mir(a, 0); vc.position.copy(a); vc.up.copy(u); vc.lookAt(a.clone().add(c)); vc.near = view.near; vc.far = view.far; vc.updateMatrixWorld();
    vc.projectionMatrix.copy(view.projectionMatrix); vc.projectionMatrix.elements[8] *= -1; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    GFX.refM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse); GFX.refP.value.set(pn.x, pn.y, pn.z, -pn.dot(pp));
    pl.setFromNormalAndCoplanarPoint(pn, pp.clone().addScaledVector(pn, .04)).applyMatrix4(vc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = vc.projectionMatrix.elements; q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    const was = []; for (const m of S.hide) if (m.visible) { was.push(m); m.visible = false; } const sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(ref); R.render(scene, vc); R.shadowMap.autoUpdate = sh; for (const m of was) m.visible = true; GFX.refK.value = 1;
  }
  return {
    get on() { return on; }, opt,
    init(r) { R = r; const g = r.getContext(); this.can = !!(r.capabilities.isWebGL2 && (g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'))); },
    set(o) { Object.assign(opt, o); on = this.can && opt.level > 0; msaa = opt.msaa; this.resize(); }, key: '',
    resize() { if (!R) return; const s = R.getDrawingBufferSize(new THREE.Vector2()), k = [on, s.x, s.y, opt.msaa, opt.levels, opt.rs].join(); if (k === this.key) return; this.key = k; build(); },
    // draw a group once with nothing culled, so every shader, texture and mesh is ready before the race
    warm(scene, view, group, hide) { const w = []; group.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) { w.push([o, o.frustumCulled, o.visible]); o.frustumCulled = false; } if (!o.visible) { w.push([o, o.frustumCulled, false]); o.visible = true; } }); const au = R.shadowMap.autoUpdate; R.setRenderTarget(on ? main : null); R.render(scene, view); if (on && opt.reflect && GFX.wet.value > .02) { for (const m of hide) m.visible = false; R.shadowMap.autoUpdate = false; R.setRenderTarget(ref); R.render(scene, view); for (const m of hide) m.visible = true; } R.shadowMap.autoUpdate = au; R.setRenderTarget(null); for (const [o, f, v] of w.reverse()) { o.frustumCulled = f; o.visible = v; } },
    // S: per-frame state from the game
    render(scene, view, S) {
      if (!on) { GFX.refK.value = 0; R.setRenderTarget(null); R.render(scene, view); return; }
      fr++; if (opt.reflect && GFX.wet.value > .02) { if (fr % opt.every === 0 || GFX.refK.value === 0) planar(scene, view, S); } else GFX.refK.value = 0;
      R.setRenderTarget(main); R.render(scene, view);
      const doV = opt.volume && S.den > 0; if (doV) { const u = march.uniforms, L = S.sun; view.updateMatrixWorld(); u.d.value = main.depthTexture; u.hs.value = L.castShadow && L.shadow.map ? 1 : 0; u.s.value = L.shadow.map ? L.shadow.map.texture : null; u.sm.value.copy(L.shadow.matrix); u.ip.value.copy(view.projectionMatrixInverse); u.cw.value.copy(view.matrixWorld); u.sd.value.copy(S.sunDir); u.sc.value.copy(L.color).multiplyScalar(L.intensity); u.n.value = opt.steps; u.g0.value = S.point.y; u.den.value = S.den; u.lk.value = S.spot; u.sp.value.copy(S.spotPos); u.sv.value.copy(S.spotDir); pass(march, vol); }
      if (opt.bloom) { bright.uniforms.t.value = main.texture; bright.uniforms.px.value.set(.5 / W, .5 / H); pass(bright, half[0]); for (let i = 1; i < half.length; i++) { const p = half[i - 1]; down.uniforms.t.value = p.texture; down.uniforms.px.value.set(1 / p.width, 1 / p.height); pass(down, half[i]); } for (let i = half.length - 1; i > 0; i--) { const p = half[i]; up.uniforms.t.value = p.texture; up.uniforms.px.value.set(.5 / p.width, .5 / p.height); up.uniforms.k.value = .85; pass(up, half[i - 1], false); } }
      const u = comp.uniforms, G = S.grade; u.t.value = main.texture; u.bl.value = half[0].texture; u.vo.value = vol.texture; u.vp.value.set(1 / vol.width, 1 / vol.height); u.kb.value = opt.bloom ? S.bloom : 0; u.kv.value = doV ? 1 : 0; u.ex.value = R.toneMappingExposure; u.gr.value = opt.grade ? 1 : 0; u.sat.value = G.sat; u.con.value = G.con; u.sh.value.set(...G.sh); u.hi.value.set(...G.hi); u.tm.value = fr % 97; u.bo.value = S.boost;
      if (ldr) { pass(comp, ldr); fxaa.uniforms.t.value = ldr.texture; fxaa.uniforms.px.value.set(1 / W, 1 / H); pass(fxaa, null); } else pass(comp, null);
    }
  };
})();
