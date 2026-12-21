// Screen effects are centred on the 3D projection of the tracked eclipse.
const {PI,cos,sin,sqrt,pow,abs,exp}=Math,T=2*PI
const clamp=x=>Math.min(1,Math.max(0,x))
export function ramp(x,a,b){let u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const c=document.querySelector('#silt'),ctx=c.getContext('2d')
let W,H,ratio,seed=53,letters=[]
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const dust=Array.from({length:3000},()=>[rand(),rand(),rand(),rand(),rand()])
const title=document.querySelector('#endLogo')
function sampleLogo(){
 let cv=document.createElement('canvas');cv.width=1170;cv.height=120
 const pen=cv.getContext('2d');pen.drawImage(title,0,0,1170,120)
 const pix=pen.getImageData(0,0,1170,120).data;letters=[]
 for(let j=3;j<pix.length;j+=4)if(pix[j]>60&&rand()<.19){
  let i=(j-3)/4
  letters.push([(i%1170)/1170-.5,(Math.floor(i/1170)-60)/1170,rand(),rand(),rand()])
 }
}
title.decode().then(sampleLogo).catch(()=>{})
export function resizeFX(){
 W=innerWidth;H=innerHeight;ratio=Math.min(1.6,devicePixelRatio)
 c.width=W*ratio;c.height=H*ratio;ctx.setTransform(ratio,0,0,ratio,0,0)
}
function ring(x,y,r,a,b,width,color){
 ctx.beginPath();ctx.arc(x,y,Math.max(1,r),a,b)
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function light(x,y,r,gain,col='255,141,36'){
 if(gain<.001)return
 let grad=ctx.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,'rgba('+col+','+clamp(gain)+')')
 grad.addColorStop(.23,'rgba('+col+','+clamp(gain*.36)+')')
 grad.addColorStop(1,'rgba('+col+',0)')
 ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2)
}
const palette=['#ff8a26','#ffba52','#ffd88a','#fff4d9']
export function effects(t,p,time,reduce){
 const {x,y,r}=p,tf=reduce?time*.16:time
 ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter'
 const active=t>=0,glow=active?1-ramp(t,17,22):1
 if(glow>.01){
  // Suspension, spill and lift through the eclipse.
  const lift=ramp(t,7,11),collapse=ramp(t,11,15)
  for(let i=0;i<(active?1750:390);i++){
   let [a,b,j,d,k]=dust[i],u=(a+tf*(.017+.052*j))%1,v=b+.022*sin(tf*1.6+j*30)
   let X=u*W,Y=H*(.5+v*.52)-lift*(.22+j*.8)*H
   if(i>=390){
    if(t<4.45)break
    const theta=a*T+tf*(d-.52)*.33
    const index=clamp((t-4.5)/3)
    let rad=r*(1+((j+tf*.21)%1)**2*(2.6+collapse*2))*index
    X=x+cos(theta)*rad;Y=y+sin(theta)*rad+.1*r*k
    if(!index)continue
   }
   let f=.32+.68*abs(sin(k*123+tf*d*3))
   ctx.globalAlpha=f*(i<390?.69:.84)*glow*(i<390?1:ramp(t,4.6,7))
   ctx.fillStyle=palette[i%4]
   const z=.46+1.46*k*k
   ctx.fillRect(X,Y,z,z+(lift-collapse)*j*3)
  }
  ctx.globalAlpha=1
 }
 if(t>=0&&t<12.5){
  let a=ramp(t,.2,1)*(1-ramp(t,8.3,11.8))
  ctx.globalAlpha=a
  for(let i=0;i<144;i++){
   const ang=i*T/144+t*.045,dx=cos(ang),dy=sin(ang),R=r*(i%12===0?1.17:i%3===0?1.125:1.10)
   ctx.beginPath();ctx.moveTo(x+dx*r*1.063,y+dy*r*1.063);ctx.lineTo(x+dx*R,y+dy*R)
   ctx.strokeStyle=i%12?'#e4a4558f':'#fff4d7';ctx.lineWidth=i%12?.9:1.6;ctx.stroke()
  }
  ring(x,y,1.21*r,0,T,.65,'#ffc07196')
  if(t<7.25){
   const pulse=(Math.sin(tf*4)*.5+.5),v=Math.min(r*.35,48)
   light(x,y,v*2.3,.18+pulse*.22)
   ring(x,y,v*(1+pulse*.23),0,T,.9,'#ffc36e')
   ring(x,y,v*.72,0,T,1,'#ffdf9b')
   ctx.fillStyle='#ffe3a7';ctx.save();ctx.translate(x,y);ctx.rotate(PI*.25);ctx.fillRect(-6,-6,12,12);ctx.restore()
   if(t>4.5)ring(x,y,r*.91,-PI/2,-PI/2+T*clamp((t-4.5)/2.7),3.5,'#ffe9b3')
  }
  for(const beat of [4.5,5.4,6.3]){
   const u=(t-beat)/1.57
   if(u<0||u>1)continue
   ctx.globalAlpha=(1-u)**2
   const rad=(.24+u*3.35)*r
   ring(x,y,rad,0,T,4-3*u,'#fff2b4');ring(x,y,rad+8,0,T,1,'#ffb94d')
   light(x,y,rad*1.2,.78)
  }
  ctx.globalAlpha=1
 }
 if(t>8.15&&t<12.8){
  // The sun goes dark, then its corona ignites.
  const g=ramp(t,8.15,9.2)*(1-ramp(t,10.4,12.8))
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=g;ctx.fillStyle='#080200'
  ctx.beginPath();ctx.arc(x,y,1.014*r,0,T);ctx.fill()
  ring(x,y,1.016*r,0,T,1.4,'#ffad52')
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1
  for(let i=0;i<44;i++){
   const ang=i*2.4+.41*time,rad=r*(1.01+.021*sin(time*2+ang))
   light(x+rad*cos(ang),y+rad*sin(ang),r*.17,.18*g)
  }
 }
 if(t>19.5&&t<24.4){
  for(let [a,b,j,d,k] of dust.slice(0,880)){
   const u=(b+tf*.45)%1,theta=a*T+tf*.06,L=.7*Math.hypot(W,H)*u**3,X=cos(theta),Y=sin(theta)
   ctx.globalAlpha=(1-ramp(t,21.5,22.35))*ramp(t,19.7,21)*u
   ctx.strokeStyle=palette[Math.floor(d*4)];ctx.lineWidth=1+j
   ctx.beginPath();ctx.moveTo(W*.5+X*L,H*.5+Y*L);ctx.lineTo(W*.5+X*L*(1.05+.24*k),H*.5+Y*L*(1.05+.24*k));ctx.stroke()
  }
  ctx.globalAlpha=1
 }
 // A single point separates into thousands of grains and writes the name.
 if(t>=22.65){
  let size=Math.min(W*.82,H*1.15),cx=W/2,cy=H*(.5-.11*ramp(t,25.8,27)),build=ramp(t,23.2,26.45)
  light(cx,cy,60+17*sin(t*3),ramp(t,22.65,23.4)*(1-ramp(t,23.8,24.9)))
  const fade=1-ramp(t,32.2,34)
  for(let [a,b,d,j,k] of letters){
   const u=ramp(t,23.13+.71*k,25.68+.81*k)
   const out=ramp(t,30.85+1.2*(a+.5)+d*.56,33.88)
   const ang=j*T+(1-u)*5.4+d+out
   const spread=Math.sin(PI*u)*(.035+.42*d*d)*size
   const X=cx+size*(a*u+out*(.54+d*.4))+cos(ang)*spread
   const Y=cy+size*(b*u+out*(j-.7)*.71)+sin(ang)*spread*.67
   ctx.globalAlpha=(.33+.58*abs(sin(k*33+time*2.3)))*fade*ramp(t,22.8,23.6)
   ctx.fillStyle=palette[Math.floor(4*j)]
   const z=Math.min(2.3,.9+size*.001)*(1.19-.4*k)
   ctx.fillRect(X,Y,z,z)
  }
  ctx.globalAlpha=1
  if(t>33){
   for(let [a,b,j,d,k] of dust.slice(0,420)){
    const X=W*((a+tf*.017*(1+j))%1),Y=H*(b+.025*sin(a*43+tf))
    ctx.fillStyle=palette[Math.floor(4*k)];ctx.globalAlpha=ramp(t,33,35)*(.5+.42*Math.sin(tf+j*22))
    ctx.fillRect(X,Y,1+d,1+d)
   }
  }
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
}
