import * as T from './vendor/three.module.min.js'
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js'
import {pose,level,press,gate,clamp} from './line.mjs'
const PI=Math.PI,V=(...a)=>new T.Vector3(...a), white=0xdce6ec,steel=0x8498a6,ink=0x182631,dark=0x334453,blue=0x126c84,orange=0xff6611,yellow=0xffb626,teal=0x10ffcf,black=0x08131d
export const focus=[[-7,1.78,1.25],[.1,1,0],[press,1.62,0],[gate,1.45,0],[7,1.78,1.25]]
export function build(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.045,125)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.background=new T.Color(0xc1e3f7)
 scene.fog=new T.FogExp2(0xcde5fa,.014)
 const sceneLight=new T.HemisphereLight(0xe7f4ff,0xb1a69d,1.43)
 scene.add(sceneLight)
 const sun=new T.DirectionalLight(0xfff2d9,2.27)
 sun.position.set(-9,16,-7)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-16,top:16,near:1,far:54})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00024;sun.shadow.normalBias=.023
 scene.add(sun)
 const fill=new T.DirectionalLight(0xd6f3ff,1.12);fill.position.set(6,6,9);scene.add(fill)
 function texture(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 const sky=texture(1024,512,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h)
 ;['#b8cfde','#586877','#323947','#d4e5f0','#637180','#87919a'].forEach((v,i)=>g.addColorStop(i/5,v))
 c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='white'
 for(let i=0;i<16;i++){c.fillRect(i*64,196,46,55);c.fillRect(i*64,110,57,8)}
 })
 sky.mapping=T.EquirectangularReflectionMapping;scene.environment=sky;scene.environmentIntensity=.67
 const matCache=new Map(),geoCache=new Map(),groups=[],lamps=[],solids=[]
 function mat(color){
 if(color?.isMaterial)return color
 if(!matCache.has(color))matCache.set(color,new T.MeshStandardMaterial({color,roughness:color===steel?.29:.43,metalness:color===steel?.77:.32}))
 return matCache.get(color)
 }
 const lit=color=>new T.MeshBasicMaterial({color})
 const light=lit(0xf2ffff),aqua=lit(0x53fff4),glass=new T.MeshStandardMaterial({color:0x58bccc,transparent:true,opacity:.2,depthWrite:false,metalness:.55,roughness:.14,side:T.DoubleSide})
 function group(parent=scene,x=0,y=0,z=0){
 let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o
 }
 function mesh(p,g,m,x,y,z){
 let o=new T.Mesh(g,mat(m));o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=!o.material.transparent&&!o.material.isMeshBasicMaterial;p.add(o);return o
 }
 function box(p,m,x,y,z,w,h,d,r=0){
 let key=r?[w,h,d,r].join('/'):'box'
 if(!geoCache.has(key))geoCache.set(key,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry())
 let o=mesh(p,geoCache.get(key),m,x,y,z);if(!r)o.scale.set(w,h,d);return o
 }
 function cyl(p,m,x,y,z,r,h,axis='y',n=20){
 if(!geoCache.has(n))geoCache.set(n,new T.CylinderGeometry(1,1,1,n))
 let o=mesh(p,geoCache.get(n),m,x,y,z);o.scale.set(r,h,r)
 if(axis==='z')o.rotation.x=PI/2;if(axis==='x')o.rotation.z=PI/2
 return o
 }
 function beam(p,m,a,b,w,d=w){
 const v=V(...b).sub(V(...a)),mid=V(...a).addScaledVector(v,.5)
 const o=box(p,m,...mid.toArray(),w,v.length(),d)
 o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
 }
 // Collapse static objects per moving link / pickable assembly. Preserve material and UVs.
 function batch(p){
 p.updateWorldMatrix(true,true);const inv=p.matrixWorld.clone().invert(),sets=new Map()
 p.traverse(o=>{if(!o.isMesh||o.userData.live)return
 if(!sets.has(o.material))sets.set(o.material,[]);sets.get(o.material).push(o)})
 for(const [m,items] of sets){
 if(items.length<2)continue
 const size=items.reduce((s,o)=>s+(o.geometry.index?.count??o.geometry.attributes.position.count),0)
 const g=new T.BufferGeometry()
 for(const [name,n] of [['position',3],['normal',3],['uv',2]])g.setAttribute(name,new T.BufferAttribute(new Float32Array(size*n),n))
 let k=0
 for(let o of items){
 let q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 q.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 for(let attr in g.attributes)g.attributes[attr].array.set(q.attributes[attr].array,k*g.attributes[attr].itemSize)
 k+=q.attributes.position.count;o.removeFromParent()
 }
 mesh(p,g,m,0,0,0)
 }
 }
 function sign(p,txt,x,y,z,w,h,bg='#102837',fg='#f5fbff',angle=0){
 const tex=texture(512,128,(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.font='bold 90px DejaVu Sans';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,W/2,68,W-44)})
 let o=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z);o.rotation.y=angle;return o
 }
 const spot=texture(128,128,c=>{let g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'#ffffff');g.addColorStop(.52,'#ffffff99');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)})
 const shade=new T.MeshBasicMaterial({map:spot,transparent:true,color:0x081322,depthWrite:false,opacity:.64})
 function ao(p,x,z,w,d,y=.013,m=shade){let o=mesh(p,new T.PlaneGeometry(w,d),m,x,y,z);o.rotation.x=-PI/2;return o}
 const floor=texture(512,512,(c,w,h)=>{
 c.fillStyle='#8a9aa4';c.fillRect(0,0,w,h);let seed=33
 for(let i=0;i<95000;i++){seed=seed*16807%2147483647;c.fillStyle=i%2?'#ffffff0d':'#0000000d';c.fillRect(seed%w,(seed>>10)%h,2,2)}
 c.strokeStyle='#526371';c.lineWidth=2;c.strokeRect(0,0,w,h);c.strokeStyle='#b2c3cc';c.lineWidth=1;c.strokeRect(2,2,w-4,h-4)
 })
 floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(12,8)
 const ground=box(scene,new T.MeshStandardMaterial({map:floor,roughness:.36,metalness:.23}),0,-.08,0,36,.16,24)
 const hall=group(),roof=group(),decor=group()
 for(const s of [-1,1]){
 let z=s*11.95
 box(hall,white,0,1.6,z,36,3.2,.24)
 box(hall,blue,0,.66,z-s*.13,36,1.32,.06)
 for(let k=-6;k<=6;k++){
 let x=k*3
 box(hall,dark,x,5.7,z,.105,5,.12)
 if(k%2===0){
 box(hall,steel,x,4.2,z-s*.4,.36,8.4,.45)
 box(hall,ink,x,1,z-s*.4,.5,2,.6)
 box(hall,yellow,x,1.62,z-s*.4,.51,.18,.61)
 ao(hall,x,z-s*.4,2.5,3)
 }
 }
 for(let y of [3.2,4.8,6.4,8])box(hall,dark,0,y,z,36,.085,.14)
 for(let i=0;i<3;i++)cyl(hall,[orange,steel,blue][i],0,2.23+i*.245,z-s*.7,.087,36,'x')
 let x=s*17.9
 box(hall,white,x,4,0,.2,8,24)
 for(let k=-11;k<=11;k++)box(hall,steel,x-s*.13,4,k,.1,8,.035)
 box(hall,ink,x-s*.15,1,0,.2,2,24)
 for(let k=-1;k<=1;k++){
 box(hall,dark,x-s*.32,2.45,k*7,.25,4.9,5.4)
 for(let i=0;i<22;i++)box(hall,steel,x-s*.48,.12+i*.2,k*7,.1,.187,5)
 sign(hall,'DOCK  0'+(k+2),x-s*.5,5.51,k*7,3.2,.74,'#153544','#ffffff',-s*PI/2)
 }
 for(let z0 of [4.08,6.4])box(hall,yellow,0,.005,s*z0,32,.008,.08)
 for(let k=-7;k<=7;k++)box(hall,white,k*2,.005,s*5.24,.81,.009,.05)
 for(let x0 of [-10.6,10.6])box(hall,yellow,x0,.006,s*2.04,.08,.01,4.1)
 }
 box(roof,0x637483,0,8.64,0,36,.2,24).castShadow=false
 for(let k=-3;k<=3;k++){
 let x=k*6
 for(let y of [7.38,8.32])box(roof,dark,x,y,0,.23,.18,24)
 for(let j=-8;j<8;j++)beam(roof,steel,[x,j%2?8.32:7.38,j*1.5],[x,j%2?7.38:8.32,(j+1)*1.5],.1)
 }
 for(let j=-3;j<=3;j++){
 box(roof,ink,0,7.17,j*3.3,36,.1,.14)
 for(let i=-2;i<=2;i++){box(roof,white,i*6,7.05,j*3.3,4.85,.13,.33);box(roof,light,i*6,6.97,j*3.3,4.7,.04,.29)}
 }
 for(let z of [-7.45,7.45]){
 box(roof,yellow,0,6.02,z,35,.54,.48)
 for(let y of [5.73,6.32])box(roof,ink,0,y,z,35,.06,.63)
 }
 sign(roof,'A T L A S    /    0 1',0,6,-7.19,5,.5,'#f5a813','#182537')
 // racking
 for(let x of [-12,-6,7,13]){
 let z=-9;solids.push([x,z,2.75,1.08]);ao(decor,x,z,8,4)
 for(let a of [-2.62,0,2.62])for(let b of [-.93,.93])box(decor,blue,x+a,2.38,z+b,.11,4.76,.11)
 for(let i=0;i<3;i++){
 let y=.23+i*1.54
 box(decor,orange,x,y,z,5.35,.15,1.89)
 for(let a of [-1.3,1.3]){
 if(i===2&&a*x<0)continue
 box(decor,0xa88050,x+a,y+.15,z,2.24,.14,1.67)
 for(let b of [-.54,.54]){
 box(decor,i===1?steel:0xc7a276,x+a+b,y+.75,z,1.04,1.08,1.54,.03)
 box(decor,dark,x+a+b,y+.75,z,.053,1.09,1.56)
 box(decor,white,x+a+b+.26,y+.83,z+.78,.28,.2,.02)
 }
 }
 }
 }
 // control booth
 box(decor,ink,.55,1.86,-9.45,6,3.72,3.45,.11)
 solids.push([.55,-9.45,3,1.8])
 box(decor,blue,.55,.57,-7.69,5.96,1.07,.13)
 box(decor,glass,.55,2.03,-7.49,5.82,1.82,.08)
 for(let i=-2;i<=2;i++){
 box(decor,steel,.55+i*1.13,2,-7.43,.065,1.93,.1)
 box(decor,0x225476,.02+i*1.13,2.1,-7.66,.85,.52,.08)
 for(let j=0;j<4;j++)box(decor,aqua,.02+i*1.13,2.23-j*.09,-7.61,.44+.19*(j%2),.023,.02)
 }
 sign(decor,'01    /    CONTROL',.55,3.29,-7.67,4.66,.61)
 for(let x of [-12,12]){
 solids.push([x,0,.65,3.4])
 for(let z of [-2.3,0,2.3]){
 box(decor,white,x,1.28,z,1.2,2.56,2.15,.07)
 for(let i=0;i<7;i++)box(decor,dark,x-Math.sign(x)*.61,.43+i*.065,z,.03,.034,1.5)
 box(decor,blue,x-Math.sign(x)*.61,2.17,z,.025,.23,2.1)
 }
 }
 batch(decor);batch(roof);batch(hall)
 const assemblies=focus.map((_,i)=>{let g=group();g.userData.unit=i;return g})
 const belt=assemblies[1]
 solids.push([0,0,6.6,.78],[-1.35,0,1.24,1.29],[gate,0,.75,1])
 for(let x=-6;x<=6;x+=1.5){
 ao(belt,x,0,3.4,2.99)
 for(let s of [-1,1]){
 box(belt,steel,x,.44,s*.54,.105,.85,.105)
 cyl(belt,ink,x,.05,s*.54,.128,.1)
 box(belt,dark,x,.34,0,.1,.1,1.18)
 }
 }
 for(let s of [-1,1]){
 box(belt,white,0,.88,s*.62,13,.28,.11,.028)
 box(belt,blue,0,.87,s*.68,12.98,.11,.019)
 for(let i=-10;i<=10;i++)cyl(belt,steel,i*.61,.9,s*.699,.037,.024,'z',8)
 }
 box(belt,ink,0,.923,0,12.96,.2,1.15)
 for(let x of [-6,6])cyl(belt,steel,x,.86,0,.17,1.51,'z')
 const ribs=group();for(let i=0;i<64;i++)box(ribs,dark,-6.4+i*.2,1.03,0,.174,.02,1.1)
 batch(ribs);ribs.userData.unit=1
 const covers=group(),shoe=group(),scan=group()
 covers.userData.unit=shoe.userData.unit=2;scan.userData.unit=3
 for(let k of [2,3]){
 const x=k===2?press:gate,p=assemblies[k],w=k===2?2.38:1.3,h=k===2?3.22:2.69
 ao(p,x,0,w*2,4.8)
 box(p,dark,x,.37,0,w,.74,2.16,.09)
 box(p,white,x,.44,1.08,w-.16,.55,.075,.03)
 for(let a of [-1,1])for(let b of [-1,1]){
 box(p,white,x+a*(w/2-.127),1.74,b*.936,.218,h-1,.26,.044)
 box(p,ink,x+a*(w/2-.127),1.74,b*1.08,.064,h-1,.035)
 }
 box(p,white,x,h-.19,0,w+.04,.59,2.23,.11)
 box(p,blue,x,h-.39,0,w+.055,.13,2.247)
 box(p,aqua,x,h-.501,0,w-.35,.022,1.77)
 sign(p,k===2?'M01    /    ASSEMBLY':'Q01   /   VISION',x,h-.12,1.12,w-.25,.27)
 box(p,dark,x,1.69,-1,w-.28,1.85,.17)
 for(let a of [-1,1])box(p,aqua,x+a*.37,1.71,-.9,.04,1.38,.033)
 if(k===2){
 box(covers,glass,x,1.7,1,w-.43,1.98,.04)
 box(covers,ink,x,1.07,1.077,w-.45,.092,.08)
 for(let s of [-1,1]){
 cyl(p,steel,x+s*.77,1.81,0,.083,1.75)
 cyl(shoe,steel,x+s*.29,2.61,0,.118,1.07)
 }
 box(shoe,orange,x,2.12,0,1.34,.31,1.21,.047)
 box(shoe,steel,x,1.915,0,.93,.105,.88,.02)
 }else{
 box(scan,aqua,x,1.37,0,.025,.016,1.12)
 box(scan,new T.MeshBasicMaterial({color:0x14f7ff,transparent:true,opacity:.27,depthWrite:false}),x,1.78,0,.015,.85,1.09)
 cyl(p,ink,x,2.1,0,.23,.24);cyl(p,aqua,x,1.975,0,.177,.022)
 }
 }
 function beacon(i,x,y,z){
 let p=assemblies[i];cyl(p,ink,x,y+.145,z,.043,.29)
 const m=lit(teal);lamps.push([i,m]);cyl(p,m,x,y+.36,z,.08,.23);cyl(p,dark,x,y+.49,z,.085,.045)
 }
 beacon(2,press+.88,3.325,.82);beacon(3,gate+.43,2.79,.82);beacon(1,-3.7,1,.595)
 function robot(n){
 const i=n?4:0,p=assemblies[i],side=n?1:-1,x=side*7.35,z=1.35
 solids.push([x,z,1.97,2.25]);ao(p,x,z,3.9,3.9)
 box(p,ink,x,.139,z,1.57,.278,1.5,.078)
 for(let s of [-1,1])for(let a of [-1,1])cyl(p,steel,x+s*.62,.302,z+a*.59,.076,.078,'y',6)
 for(let [y,r,h,m] of [[.43,.637,.305,orange],[.612,.591,.078,ink],[.7,.56,.1,steel],[.866,.54,.259,orange]])cyl(p,m,x,y,z,r,h,'y',36)
 for(let a of [6,...(n?[8.65]:[])]){
 let xx=side*a
 ao(p,xx,2.7,2.6,2.6);box(p,dark,xx,.5,2.7,1.275,1,1.31,.065)
 box(p,a===8.65?0xc64728:blue,xx,.67,2.7,1.29,.5,1.326,.042)
 box(p,steel,xx,1,2.7,1.35,.08,1.335,.026)
 sign(p,a===8.65?'NG  /  HOLD':n?'OUT  /  01':'IN  /  01',xx,.683,3.37,1,.28)
 }
 beacon(i,x,.29,z-.63)
 const base=group(scene,x,1.46,z);base.userData.unit=i
 box(base,orange,0,-.297,0,.756,.83,.807,.157)
 function joint(g,y,r){
 cyl(g,orange,0,y,0,r,.77,'z',36)
 for(let s of [-1,1]){
 cyl(g,ink,0,y,s*.397,r*.84,.082,'z',32)
 cyl(g,steel,0,y,s*.45,r*.64,.04,'z',32)
 cyl(g,dark,0,y,s*.476,r*.41,.036,'z')
 for(let k=0;k<6;k++)cyl(g,white,r*.676*Math.cos(k*PI/3),y+r*.676*Math.sin(k*PI/3),s*.47,.025,.024,'z',6)
 }
 }
 joint(base,0,.435);batch(base)
 const A=1.76,B=1.61,upper=group(base),fore=group(base),hand=group(base)
 box(upper,orange,0,A*.5,0,.61,A,.59,.133)
 for(let s of [-1,1]){
 box(upper,ink,0,A*.52,s*.293,.32,.79,.05,.022)
 box(upper,orange,0,A*.52,s*.321,.229,.65,.025,.012)
 }
 cyl(upper,ink,-.35,.685,0,.135,.8);cyl(upper,steel,-.35,1.267,0,.075,.49)
 box(upper,dark,-.235,1.484,0,.43,.132,.19,.04)
 joint(upper,A,.369)
 box(fore,orange,0,.56,0,.511,1.35,.538,.106)
 cyl(fore,orange,0,1.23,0,.217,.72)
 cyl(fore,ink,0,1.176,0,.24,.12)
 cyl(fore,steel,0,1.27,0,.224,.065)
 box(fore,ink,0,-.325,0,.417,.445,.479,.065)
 for(let s of [-1,1]){
 box(fore,ink,0,.651,s*.264,.174,.574,.031,.014)
 for(let k=0;k<4;k++)box(fore,steel,0,.51+k*.09,s*.285,.116,.027,.012)
 }
 const hose=new T.CatmullRomCurve3([V(-.12,-.25,0),V(-.39,.12,0),V(-.36,.89,0),V(-.229,1.34,0)])
 mesh(fore,new T.TubeGeometry(hose,16,.052,8,false),ink,0,0,0)
 joint(fore,B,.215)
 cyl(hand,steel,0,-.176,0,.138,.23)
 cyl(hand,ink,0,-.31,0,.22,.12)
 box(hand,dark,0,-.41,0,.56,.104,.45,.025)
 for(let a of [-1,1])for(let b of [-1,1]){
 cyl(hand,steel,a*.176,-.49,b*.127,.038,.109)
 cyl(hand,black,a*.176,-.566,b*.127,.063,.05)
 }
 ;[upper,fore,hand].forEach(batch)
 return (t,reject)=>{
 let [X,Y,Z]=pose(n,t,reject)
 const dx=X-x,dz=Z-z,r=Math.hypot(dx,dz),dy=Y+(n?.88:.747)-1.46
 base.rotation.y=Math.atan2(-dz,dx)
 const b=Math.acos(clamp((r*r+dy*dy-A*A-B*B)/(2*A*B),-1,1))
 const a=Math.atan2(dy,r)+Math.atan2(B*Math.sin(b),A+B*Math.cos(b))
 upper.rotation.z=a-PI/2;fore.position.set(A*Math.cos(a),A*Math.sin(a),0)
 fore.rotation.z=a-b-PI/2;hand.position.set(r,dy,0)
 }
 }
 const arms=[robot(0),robot(1)];assemblies.forEach(batch);batch(shoe)
 const pool=Array.from({length:13},()=>{
 const p=group()
 box(p,ink,0,.05,0,.893,.1,.78,.045)
 box(p,0x168d7b,0,.119,0,.83,.056,.72,.018)
 box(p,black,0,.157,0,.341,.025,.31)
 for(let s of [-1,1])for(let i=-2;i<=2;i++)box(p,0xf9b735,s*.324,.157,i*.124,.112,.023,.061)
 batch(p)
 const lid=group(p)
 box(lid,white,0,.212,0,.862,.141,.742,.051)
 box(lid,ink,0,.283,0,.584,.02,.42,.009)
 const status=lit(teal);box(lid,status,0,.296,0,.358,.008,.072)
 return {p,lid,status}
 })
 const ring=mesh(scene,new T.RingGeometry(.72,.75,56),aqua,0,.023,0)
 ring.rotation.x=-PI/2
 function draw(l,selected,section){
 ring.visible=selected!=null
 if(ring.visible){let [x,,z]=focus[selected];ring.position.set(x,.026,z);ring.scale.setScalar([2.8,1.55,2.32,1.96,2.8][selected])}
 roof.visible=camera.position.y<5.42&&!section;covers.visible=!section
 ribs.position.x=l.dist%.2
 let a=l.jobs.find(j=>j.stage===2),q=l.jobs.find(j=>j.stage===4)
 shoe.position.y=a?-.537*Math.min(1,Math.sin(PI*a.t)*1.5):0
 scan.visible=!!q;scan.position.x=q?(q.t-.5)*.9:0
 arms.forEach((fn,i)=>fn(l.robot[i],l.reject))
 for(let [i,m] of lamps)m.color.set(l.m[i].fault||l.trip?0xff183d:l.m[i].off||l.paused?yellow:l.m[i].active?teal:0x6a9199)
 pool.forEach(({p,lid,status},k)=>{
 let j=l.jobs[k];p.visible=!!j
 if(!j)return
 p.userData.job=j.id;p.position.set(j.x,j.y,j.z)
 lid.visible=j.stage>2||j.stage===2&&j.t>.5
 status.color.set(j.pass===undefined?0x2999ff:j.pass?teal:0xff3020)
 })
 renderer.render(scene,camera)
 }
 return {scene,renderer,camera,draw,solids,targets:[...assemblies,covers,shoe,scan,ribs,...pool.map(t=>t.p),...scene.children.filter(o=>o.userData.unit!=null)]}
}
