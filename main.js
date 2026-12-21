import * as T from 'three'
import {build} from './worm.js'
import {effects,ramp,resizeFX} from './effects.js'

const el=id=>document.getElementById(id),stage=el('stage'),plate=el('plate'),hold=el('hold')
const flags=new URLSearchParams(location.search),offline=!!window.GLB
const capture=flags.has('render'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const state=s=>document.documentElement.dataset.state=s
const now=()=>performance.now()*.001, music=new Audio(window.SCORE||'score.mp3')
const video=el('film')
let renderer,scene,camera,world,model,mind,anchor,found=false,locked=false
let ready=false,ar=false,playing=false,began=0,t=-1,previous=-1,elapsed=0,pausedAt=null,started=false,pressed=false,muted=false
let filmMode=false,still=false,wantAudio=false,status='',skip=false
let p={x:0,y:0,r:0},baseH=0,mouseX=0,mouseY=0,lastFrame=0
const V=T.Vector3
function resize(){
 const W=innerWidth,H=innerHeight
 resizeFX()
 baseH=Math.max(Math.min(H,W*1.98),W*.5628)
 const height=baseH
 plate.style.width=height*1672/941+'px'
 plate.style.height=height+'px'
 plate.style.top=Math.min(0,.267*(H-height))+'px'
 p={x:W/2-.0058*height,y:.264*Math.min(H,height),r:height*.201}
 if(!ar&&camera){
  camera.aspect=W/H;camera.updateProjectionMatrix();renderer.setSize(W,H)
 }
 const btn=el('summon')
 btn.style.width=btn.style.height=p.r*2+'px'
 btn.style.left=p.x+'px';btn.style.top=p.y+'px'
}
resize();addEventListener('resize',resize)
function say(text){
 if(status===text)return
 status=text
 el('status').innerHTML=text
}
function soundState(){
 el('sound').setAttribute('aria-pressed',String(wantAudio&&!muted))
 el('soundText').textContent=muted?'Muted':wantAudio?'Sound on':'Sound'
 music.muted=video.muted=muted
}
function playAudio(){
 if(capture||filmMode||muted)return
 wantAudio=true;soundState()
 music.play().catch(()=>{wantAudio=false;soundState()})
}
function prime(){
 if(capture)return
 wantAudio=true;soundState()
 if(filmMode)return
 // Authorise playback in a user gesture, then wait for the tracker.
 if(!playing){music.volume=0;music.play().then(()=>{if(!playing){music.pause();music.currentTime=0}music.volume=1}).catch(()=>{})}
 else playAudio()
}
el('sound').onclick=()=>{
 if(wantAudio)muted=!muted
 else if(playing)playAudio()
 else {muted=false;prime()}
 soundState()
}
const home=()=>{if(offline)location.reload();else location.href=location.pathname+'?home'}
el('home').onclick=el('back').onclick=home
function releaseCamera(){
 try{mind?.controller?.stopProcessVideo()}catch{}
 mind?.video?.srcObject?.getTracks().forEach(tr=>tr.stop())
}
addEventListener('pagehide',releaseCamera)
function fail(e){
 releaseCamera();playing=false;music.pause();el('scan').hidden=hold.hidden=true;say('')
 el('error').hidden=false
 el('error').querySelector('p').textContent=e?.message||'Allow camera access in Safari or Chrome, or watch without the camera.'
}
function vibrate(pattern){if(!reduced&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(pattern)}
function startHold(e){
 if(!playing||t<4.48||t>=7.2||pressed)return
 if(e.type==='pointerdown')hold.setPointerCapture(e.pointerId)
 pressed=true;started=true;began=now()-4.5;t=4.5;previous=4.48
 music.currentTime=4.5;music.volume=1;playAudio();vibrate(90)
}
function releaseHold(){
 pressed=false
 if(!playing||t>=7.2||t<4.49)return
 if(now()-began>=7.2)return
 t=4.5;previous=4.49;started=false
 music.pause();music.currentTime=4.5
}
hold.onpointerdown=startHold
hold.onpointerup=hold.onpointercancel=releaseHold
hold.oncontextmenu=e=>e.preventDefault()
hold.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();startHold(e)}}
hold.onkeyup=e=>{if(e.key===' '||e.key==='Enter')releaseHold()}
hold.onclick=e=>{if(e.detail===0&&!pressed)startHold(e)}
addEventListener('pointermove',e=>{mouseX=e.clientX/innerWidth-.5;mouseY=e.clientY/innerHeight-.5})
function introOff(){
 el('start').hidden=true;document.body.classList.add('playing')
 el('escape').hidden=false
}
function run(){
 locked=true;playing=true;previous=-1;t=0;began=now();started=false;pressed=false
 skip=false;pausedAt=null;lastFrame=0;still=false
 el('scan').hidden=true;el('finish').hidden=true;el('escape').hidden=false
 el('dark').style.opacity=0;introOff();say('');state('awakening')
 music.volume=1;music.currentTime=0;playAudio()
}
function beginFilm(gesture=true){
 releaseCamera()
 if(offline&&location.protocol==='file:')video.src='site/film.mp4'
 else video.src='film.mp4'
 filmMode=true;playing=false;music.pause();stage.hidden=true;plate.hidden=true;el('error').hidden=el('scan').hidden=true
 introOff();el('silt').hidden=true;say('');video.hidden=false;video.controls=true;video.muted=muted||!gesture
 video.onended=()=>{video.hidden=true;el('silt').hidden=false;plate.hidden=false;finish(39);state('ended')}
 video.onerror=()=>{video.hidden=true;fail(Error('Open site/film.mp4 inside the extracted folder to watch the film.'))}
 el('sound').hidden=true;video.play().catch(()=>{});state('video')
}
el('fallback').onclick=()=>beginFilm()
el('direct').onclick=()=>{releaseCamera();location.href=location.pathname+'?play'}
el('escape').onclick=()=>{
 if(!playing&&!filmMode)return home()
 if(filmMode){video.pause();video.onended();return}
 music.pause();finish(39)
}
el('replay').onclick=()=>{
 if(filmMode){el('finish').hidden=true;video.hidden=false;video.currentTime=0;video.play();return}
 if(ar){location.href=location.pathname+'?ar';return}
 prime();run()
}
function finish(time){
 playing=false;t=39;hold.hidden=true;say('');releaseCamera();stage.hidden=true;plate.hidden=false
 document.body.classList.remove('playing');el('escape').hidden=true;el('finish').hidden=false
 el('endButtons').hidden=false;el('caption').style.opacity=el('endLogo').style.opacity=1
 el('dark').style.opacity=.18;el('quote').style.opacity=0;el('flash').style.opacity=0
 el('silt').hidden=false;state('ended');resize()
}
async function start(tracked=false,gesture=true){
 if(ready||playing)return
 if(gesture)prime()
 introOff()
 if(flags.has('movie'))return beginFilm(gesture)
 if(tracked&&offline){
  el('error').hidden=false
  el('error').querySelector('p').textContent='This copy is the offline preview. Scan the printed QR with your phone after hosting the site folder over HTTPS.'
  return
 }
 ar=tracked
 try{
  if(!document.createElement('canvas').getContext('webgl2')){
   if(ar)throw Error('This browser cannot run AR. Try Chrome or Safari with WebGL enabled.')
   return beginFilm(gesture)
  }
  if(ar){
   if(!isSecureContext||!navigator.mediaDevices)throw Error('Open the hosted HTTPS link in Safari or Chrome to use the camera.')
   el('scan').hidden=false;el('guide').textContent='Allow camera access'
   const {MindARThree}=await import('mindar-image-three')
   mind=new MindARThree({container:stage,imageTargetSrc:'targets.mind',filterMinCF:.0001,filterBeta:.001,uiScanning:'no',uiLoading:'no',uiError:'no',maxTrack:1})
   ;({renderer,scene,camera}=mind)
   anchor=mind.addAnchor(0)
   anchor.onTargetFound=()=>{found=true};anchor.onTargetLost=()=>{found=false}
   world=new T.Group();world.matrixAutoUpdate=false;world.visible=false;scene.add(world)
   const prep=build(world,renderer)
   await Promise.race([mind.start(),new Promise((_,no)=>setTimeout(()=>no(Error('Camera timed out. Retry in Safari or Chrome.')),50000))])
   plate.hidden=true;model=await prep
   el('guide').textContent='Point at the full poster';state('scanning')
  }else{
   say('The desert stirs…')
   renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
   stage.replaceChildren(renderer.domElement)
   scene=new T.Scene();world=new T.Group();scene.add(world)
   camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.012,100)
   camera.position.z=.5/Math.tan(Math.PI*48/360)
   model=await build(world,renderer)
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));renderer.setSize(innerWidth,innerHeight)
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25
  resize();ready=true;stage.hidden=false
  if(!ar)run()
  if(capture){window.frameAt=u=>{t=u;draw(u,u)}}
 }catch(e){if(!tracked&&!capture)beginFilm(gesture);else fail(e)}
}
el('camera').onclick=()=>start(true)
el('summon').onclick=el('play').onclick=()=>start()
function project(){
 const mid=new V(0,.232,0).applyMatrix4(world.matrixWorld).project(camera)
 const edge=new V(.2,.232,0).applyMatrix4(world.matrixWorld).project(camera)
 p.x=(mid.x+1)*innerWidth/2;p.y=(1-mid.y)*innerHeight/2;p.r=Math.hypot((mid.x-edge.x)*innerWidth,(mid.y-edge.y)*innerHeight)/2
}
function setPhase(u){
 const info=u<4.49?'awakening':u<7.2?'ritual':u<11?'eclipse':u<21.6?'breach':u<32?'prophecy':'return'
 if(document.documentElement.dataset.state!==info)state(info)
}
function draw(u,tm){
 setPhase(u)
 if(u>=38.96){finish(u);effects(39,p,tm,reduced);return}
 if(ar&&u<21.7){
  if(found)world.matrix.copy(anchor.group.matrix).scale(new V(4/3,4/3,4/3))
  world.visible=true;world.updateMatrixWorld(true);camera.updateMatrixWorld();project()
 }else if(!ar){
  const h=baseH/innerHeight
  world.scale.setScalar(h)
  world.position.set((p.x/innerWidth-.5)*camera.aspect,.5-p.y/innerHeight-.232*h,0)
  if(!reduced){
   world.rotation.y=mouseX*.24;world.rotation.x=mouseY*.1
  }
 }
 if(u<21.14){
  model((u-11.3)*.846+3,camera,reduced)
  renderer.render(scene,camera)
 }else if(!stage.hidden){stage.hidden=true;releaseCamera();plate.hidden=false}
 const end=ramp(u,32.6,36.6)
 el('dark').style.opacity=String(.18*end+ramp(u,20.56,21.06)*(1-end))
 el('flash').style.opacity=reduced?0:String([4.5,5.4,6.3,11.6,20.72].reduce((n,b)=>n+(u>=b?.19*Math.exp(-(u-b)*7):0),0))
 if(u<4.48){
  say(u>1&&u<3.65?'Vardaan…':'')
 }else if(u<7.2){
  if(hold.hidden){hold.hidden=false;hold.focus({preventScroll:true})}
  say('<span id="badge">'+(capture||started?'Keep holding':'Press and hold the eclipse')+'</span>')
 }else{
  hold.hidden=true;say('')
 }
 if(u>=7.2&&u<8.4&&previous<7.2)vibrate(125)
 for(const b of [5.4,6.3,11.6,17,21.28])if(u>=b&&previous<b)vibrate(b>10?[100,50,130]:100)
 el('finish').hidden=u<25.4
 if(u>=25.4){
  el('endButtons').hidden=true
  el('quote').style.opacity=ramp(u,26.12,27)*(1-ramp(u,31.6,32.7))
  el('quote').querySelector('em').style.opacity=ramp(u,29.12,29.9)
  el('endLogo').style.opacity=ramp(u,33.5,35.45)
  el('caption').style.opacity=ramp(u,34.7,36.3)
 }
 effects(u,p,tm,reduced);previous=u
}
function tick(ms){
 if(capture&&ready)return
 requestAnimationFrame(tick)
 if(filmMode)return
 if(ar&&ready&&found&&!locked)run()
 if(!playing){effects(t<0?-1:39,p,ms*.001,reduced);return}
 if(document.hidden||pausedAt!==null)return
 let u=now()-began
 if(!started&&u>=4.5){
  if(t<4.5){music.pause();music.currentTime=4.5}
  u=4.5
 }
 if(started&&u>7.2)pressed=false
 t=u
 draw(t,ms*.001)
}
document.addEventListener('visibilitychange',()=>{
 if(!playing||capture)return
 if(document.hidden){pausedAt=now();music.pause()}
 else if(pausedAt!==null){began+=now()-pausedAt;pausedAt=null;if(t!==4.5)playAudio()}
})
requestAnimationFrame(tick)
if(offline)el('camera').hidden=true
if(flags.has('ar')||location.hash==='#ar')start(true,false)
else if(flags.has('play')||flags.has('preview')||capture)start(false,false)

