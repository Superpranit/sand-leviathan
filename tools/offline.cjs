// Bundle the model, type, art and sound into a preview that works on file://.
const esbuild=require('esbuild'),fs=require('fs'),path=require('path')
process.chdir(path.join(__dirname,'..'))
const data=(name,mime)=>'data:'+mime+';base64,'+fs.readFileSync('site/'+name).toString('base64')
const script=esbuild.buildSync({entryPoints:['site/main.js'],bundle:true,format:'iife',target:'es2020',minify:true,write:false,external:['mindar-image-three'],alias:{
 'three/addons':path.resolve('site/vendor'),'three':path.resolve('site/vendor/three.module.js')}}).outputFiles[0].text
let html=fs.readFileSync('site/index.html','utf8').replace(/<script type="importmap">.*?<\/script>/s,'')
for(const [name,type] of [['eclipse.jpg','image/jpeg'],['name.svg','image/svg+xml'],['vendor/marcellus.woff2','font/woff2'],['vendor/manrope.woff2','font/woff2']])
 html=html.split(name).join(data(name,type))
const vars='window.GLB="'+data('sandworm.glb','model/gltf-binary')+'";window.SCORE="'+data('score.mp3','audio/mpeg')+'";'
html=html.replace('<script type="module" src="main.js"></script>',()=>'<script>'+vars+script.replace(/<\/script/gi,'<\\/script')+'</script>')
fs.writeFileSync('OPEN.html',html)
