import {readFileSync,writeFileSync} from 'node:fs';
const root = new URL('../', import.meta.url);
const source = name => readFileSync(new URL(name,root),'utf8');
if(process.argv.includes('--refresh-maps')){
  const jpg=name=>'data:image/jpeg;base64,'+readFileSync(new URL('../flat-earth-moon-face/assets/'+name+'.jpg',root)).toString('base64');
  const maps='// NASA Blue Marble and CGI Moon Kit from flat-earth-moon-face/assets.\n'+
    '// Inline data keeps texture pixels readable in a local file:// canvas.\n'+
    'const probeMaps={\n earth:"'+jpg('earth')+'",\n moon:"'+jpg('moon')+'"\n};\n';
  writeFileSync(new URL('probe-maps.js',root),maps);
}
const png = 'data:image/png;base64,'+readFileSync(new URL('cosmos.png',root)).toString('base64');
let html = source('index.html')
  .replace('<link rel="stylesheet" href="lab.css">',()=>'<style>'+source('lab.css')+'</style>')
  .replace('<link rel="preload" href="cosmos.png" as="image">','');
for(const name of ['physics.js','probe-maps.js','probe.js','view.js','lab.js']){
  const js=source(name).replace("'cosmos.png'","'"+png+"'").replace("location.protocol==='file:'?",'true?');
  html=html.replace('<script src="'+name+'"></script>',()=>'<script>\n'+js+'\n</script>');
}
if(!html.includes(png) || /<script[^>]+src=|<link[^>]+stylesheet/i.test(html))
  throw new Error('The portable build has unresolved dependencies. Check asset paths.');
writeFileSync(new URL('gravity-lab.html',root),html);
console.log('Updated gravity-lab.html');
