import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8')
const {outputFiles}=await build({
  entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2023',
  loader:{'.jpg':'dataurl','.png':'dataurl','.woff2':'dataurl'},outfile:'app.js',legalComments:'inline'
})
const file=ext=>outputFiles.find(f=>f.path.endsWith(ext)).text
const credits=['node_modules/three/LICENSE','node_modules/lucide/LICENSE','assets/INTER-LICENSE.txt'].map(read).join('\n')
const html=read('src/page.html')
  .replace('/* css */',()=>file('.css'))
  .replace('/* js */',()=>file('.js').replace(/<\\?\/script/gi,'<\\/script'))
  .replace('<!-- licenses -->',()=>'<\!--\n'+credits+'\n-->')
writeFileSync('index.html',html)
console.log('Built offline index.html ('+(Buffer.byteLength(html)/1e6).toFixed(2)+' MB)')
