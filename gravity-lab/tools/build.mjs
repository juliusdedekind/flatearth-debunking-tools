import {readFileSync,writeFileSync} from 'node:fs';
const root = new URL('../', import.meta.url);
const source = name => readFileSync(new URL(name,root),'utf8');
const png = 'data:image/png;base64,'+readFileSync(new URL('cosmos.png',root)).toString('base64');
let html = source('index.html')
  .replace('<link rel="stylesheet" href="lab.css">',()=>'<style>'+source('lab.css')+'</style>')
  .replace('<link rel="preload" href="cosmos.png" as="image">','');
for(const name of ['physics.js','view.js','lab.js']){
  const js=source(name).replace("'cosmos.png'","'"+png+"'").replace("location.protocol==='file:'?",'true?');
  html=html.replace('<script src="'+name+'"></script>',()=>'<script>\n'+js+'\n</script>');
}
if(!html.includes(png) || /<script[^>]+src=|<link[^>]+stylesheet/i.test(html))
  throw new Error('The portable build has unresolved dependencies. Check asset paths.');
writeFileSync(new URL('gravity-lab.html',root),html);
console.log('Updated gravity-lab.html');
