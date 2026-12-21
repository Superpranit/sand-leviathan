const sharp=require('sharp'),qr=require('qrcode'),fs=require('fs')
process.chdir(require('path').join(__dirname,'..'))
;(async()=>{
const url=process.argv[2]||'https://superpranit.github.io/sand-leviathan/?ar'
if(!url.startsWith('https://'))throw Error('Use an HTTPS link')
let code=await qr.toBuffer(url,{width:482,margin:4,errorCorrectionLevel:'Q',color:{dark:'#150b07',light:'#ffedc8'}})
await sharp('print/Eclipse.png').jpeg({quality:96}).toFile('site/eclipse.jpg')
const logo=await sharp('site/name.svg',{density:220}).resize(1710).png().toBuffer()
const markings=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="3200">
<g fill="none" stroke="#ffd192" stroke-width="3" opacity=".75"><path d="M90 260V90H260M2140 90h170v170M90 2940v170h170m1880 0h170v-170M400 2740H850m700 0h450"/>
<circle cx="1200" cy="848" r="732"/><circle cx="1200" cy="848" r="750" stroke-dasharray="2 27" stroke-width="12"/>
<path d="M1200 256v102m0 980v102M606 848h116m956 0h116M1200 740l64 108-64 108-64-108Z"/><circle cx="1200" cy="848" r="179"/><circle cx="1200" cy="848" r="58"/></g>
<g font-family="sans-serif" text-anchor="middle" fill="#ffe5b4"><text x="1200" y="2190" font-size="40" letter-spacing="21">THE DESERT CALLS</text><text x="1200" y="3070" letter-spacing="9" font-size="32">SCAN · ALLOW CAMERA · FRAME THIS PRINT</text></g></svg>`)
let base=await sharp('print/Eclipse.png').resize(2400,3200,{fit:'cover',position:'centre'}).composite([{input:markings},{input:logo,top:2270,left:345},{input:code,top:2503,left:959}]).jpeg({quality:96,chromaSubsampling:'4:4:4'}).toBuffer()
fs.writeFileSync('print/Vardaan.jpg',base)
await sharp(base).resize(900).jpeg({quality:93}).toFile('site/target.jpg')
fs.writeFileSync('print/URL.txt',url)
})()
