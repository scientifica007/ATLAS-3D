import * as T from './vendor/three.module.min.js'
import {Line,Ticker,clamp} from './line.mjs'
import {build,focus} from './world.mjs'
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas')
const {renderer,camera,scene,draw,targets,solids}=build(canvas)
let line=new Line(),tick=new Ticker(),mode=0,selected=null,track=null,yaw=0,pitch=.35,radius=14,drag,keys={},start=0
const target=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3()
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
resize();window.onresize=resize
const modes=['نظرة عامة','تجوّل','تحليق','تتبّع','سينمائي']
function view(i){
 mode=i;start=performance.now();selected=null;$('panel').replaceChildren();target.set(-.5,1.24,.32)
 yaw=-.69;pitch=.268;radius=15
 if(i===1||i===2){camera.position.set(-2,i===1?1.68:4,5.7);yaw=-.3;pitch=i===1?.06:.4}
 if(i===3){track=line.jobs.at(-1)?.id;radius=4;pitch=.46;yaw=-.43}
 ;[...$('bar').children].forEach((b,k)=>b.classList.toggle('active',i===k))
}
modes.forEach((name,i)=>{let b=document.createElement('button');b.innerText=name;b.onclick=()=>view(i);$('bar').append(b)})
view(0)
function inspect(i){
 view(0);selected=i;target.set(...focus[i]);radius=6;yaw=-.52
 let u=line.m[i]
 $('panel').innerHTML='<h3>'+u.name+'</h3><p>'+u.description+'</p><button id="fail"></button> <button id="close">إغلاق</button>'
 $('fail').onclick=()=>{line.switch(i,'fault');label()};function label(){$('fail').innerText=u.fault?'إصلاح':'إحداث عطل'}label()
 $('close').onclick=()=>view(0)
}
$('pause').onclick=()=>{line.toggle();$('pause').innerText=line.paused?'تشغيل':'تعليق'}
$('reset').onclick=()=>{line=new Line(false);view(0);$('pause').innerText='تعليق'}
window.onkeydown=e=>{keys[e.code]=1;if(e.code==='Escape')view(0)}
window.onkeyup=e=>keys[e.code]=0;window.onblur=()=>keys={}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,0]}
canvas.onpointermove=e=>{if(!drag)return;let dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY,drag[2]+Math.abs(dx)+Math.abs(dy)];yaw-=dx*.006;pitch+=dy*.006*(mode===1||mode===2?1:-1)}
canvas.onpointerup=e=>{
 if(drag&&drag[2]<5){
 const ray=new T.Raycaster();ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 for(let {object:o} of ray.intersectObjects(targets,true)){
 let root=o,ok=true;while(root){if(!root.visible)ok=false;root=root.parent}if(!ok)continue
 while(o&&o.userData.unit==null&&!o.userData.job)o=o.parent
 if(o?.userData.job){view(3);track=o.userData.job;break}
 if(o){inspect(o.userData.unit);break}
 }
 }
 drag=null
}
canvas.onwheel=e=>radius=clamp(radius*Math.exp(e.deltaY*.001),2,26)
function move(dt,now){
 const key=c=>keys[c]||0
 const walk=mode===1,free=walk||mode===2
 yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.45
 pitch=clamp(pitch+(key('ArrowUp')-key('ArrowDown'))*dt*(free?-1:1.0),free?-1.45:.04,1.49)
 if(mode===4){let t=(now-start)/1000;yaw=Math.sin(.19*t)*1.22;radius=12+Math.cos(t*.31)*3;pitch=.32+.14*Math.sin(.33*t);target.x=3.4*Math.sin(.19*t)}
 if(mode===3){let j=line.jobs.find(j=>j.id===track)??line.jobs.at(-1);if(j){track=j.id;target.set(j.x,j.y+.23,j.z)}}
 forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw))
 if(free){
 let speed=dt*(key('ShiftLeft')?6:3)
 let v=forward.multiplyScalar(key('KeyW')-key('KeyS')).addScaledVector(right,key('KeyD')-key('KeyA')).normalize().multiplyScalar(speed)
 const p=camera.position
 for(let axis of ['x','z']){
 let last=p[axis],max=axis==='x'?16.7:10.65;p[axis]=clamp(last+v[axis],-max,max)
 if(walk&&solids.some(([x,z,a,b])=>Math.abs(x-p.x)<a+.32&&Math.abs(z-p.z)<b+.32))p[axis]=last
 }
 if(!walk)p.y=clamp(p.y+(key('KeyE')-key('KeyQ'))*speed,.35,24)
 camera.rotation.set(-pitch,yaw,0,'YXZ')
 }else{
 camera.position.setFromSphericalCoords(radius,Math.PI/2-pitch,yaw).add(target);camera.lookAt(target)
 }
}
let last=performance.now()
function frame(now){
 let dt=Math.min((now-last)/1000,.25);last=now
 tick.advance(dt,()=>line.step());move(Math.min(dt,.08),now)
 draw(line,selected,false)
 $('data').innerText='المخزن  '+line.good+'     |     المرفوض  '+line.bad+'     |     قيد الإنتاج  '+line.jobs.length+'     |     الجودة  '+line.quality
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
