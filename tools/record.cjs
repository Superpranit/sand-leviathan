const fs=require('fs')
const test=process.argv[2]==='check'
const path=test?'/tmp/proof':'frames'
fs.mkdirSync(path,{recursive:true})
require('./shared.cjs').run(async (b,url)=>{
 const p=await b.newPage({viewport:test?{width:390,height:844}:{width:1080,height:608}})
 p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,700))})
 await p.goto(url+'/?render')
 await p.waitForFunction(()=>!!window.frameAt,null,{timeout:12000})
 await p.addStyleTag({content:'header,#escape,#status #badge,#endButtons{display:none!important}'})
 for(const i of test?[0,4.51,7,11.9,13,15,18,19.6,20.5,21.1,21.35,23,24.8,26.8,30,34,38]:Array.from({length:780},(_,i)=>i)){
  const t=test?i:i/20
  await p.evaluate(t=>window.frameAt(t),t)
  await p.screenshot({path:path+'/'+String(i).padStart(4,'0')+'.jpg',quality:94})
  if(test||i%40===0) console.log(t)
 }
})
