const path=require('path'),fs=require('fs'),assert=require('node:assert/strict'),ar=process.argv.includes('--ar')
const args=ar?['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+path.resolve('camera.y4m')]:[]
require('./shared.cjs').run(async (browser,url)=>{
 let p=await browser.newPage({viewport:ar?{width:640,height:480}:{width:360,height:720}})
 let errors=[]
 await p.addInitScript(()=>{
   window.seen=[]
   new MutationObserver(()=>{
     const state=document.documentElement?.dataset.state
     if(state&&window.seen.at(-1)!==state)window.seen.push(state)
   }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-state']})
 })
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,300));console.log(errors)}})
 const state=async name=>{await p.waitForFunction(s=>document.documentElement.dataset.state===s,name,{timeout:40000});console.log(name)}
 const snap=async name=>p.screenshot({path:'qa/'+(ar?'ar':'local')+'-'+name+'.jpg'})
 fs.mkdirSync('qa',{recursive:true})
 await p.goto(ar?url+'/?ar':require('url').pathToFileURL(path.resolve('OPEN.html')).href)
 if(!ar){await p.waitForTimeout(380);await snap('intro');await p.click('#play')}
 await state('awakening');await state('ritual');await p.waitForTimeout(320);await snap('ready')
 if(!ar){await p.mouse.move(200,200);await p.mouse.down();await p.waitForTimeout(550);await p.mouse.up();await p.waitForTimeout(350);await state('ritual')}
 await p.mouse.move(240,190);await p.mouse.down();await p.waitForTimeout(3100);await p.mouse.up()
 await state('eclipse');await state('breach');await p.waitForTimeout(4600);await snap('worm')
 await state('prophecy');await p.waitForTimeout(7650);await snap('name')
 await state('ended');await snap('end');assert.deepEqual(await p.evaluate(()=>window.seen.filter(x=>x!=='scanning')),['awakening','ritual','eclipse','breach','prophecy','return','ended'])
 if(!ar){await p.click('#replay');await state('awakening');await p.click('#escape');await state('ended')}
 assert.deepEqual(errors,[])
 console.log('PASS')
},args)
