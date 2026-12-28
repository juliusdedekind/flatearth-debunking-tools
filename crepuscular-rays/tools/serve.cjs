// Optional local preview. The standalone HTML and index.html also open directly.
const {createServer}=require('node:http');
const {createReadStream,statSync}=require('node:fs');
const {resolve,extname}=require('node:path');
const files=new Set(['index.html','style.css','volume.js','sky.js','renderer.js','flight.js',
  'app.js','controls.js','assets/mark.svg','assets/ISS029-E-31270.jpg','assets/flight.mp4']);
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.jpg':'image/jpeg','.mp4':'video/mp4','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{
  const route=req.url.split('?')[0].slice(1)||'index.html';
  if(!files.has(route)||!['GET','HEAD'].includes(req.method)){res.writeHead(404).end();return}
  const path=resolve(__dirname,'..',route);
  const stat=statSync(path,{throwIfNoEntry:false});
  if(!stat){res.writeHead(404).end();return}
  let start=0,end=stat.size-1;
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){
    start=Number(range[1]);
    if(range[2])end=Math.min(end,Number(range[2]));
    if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+stat.size}).end();return}
    res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+stat.size);
  }
  res.writeHead(range?206:200,{'Content-Type':types[extname(path)],'Accept-Ranges':'bytes','Content-Length':end-start+1,'Cache-Control':'no-cache'});
  if(req.method==='HEAD')return res.end();
  const stream=createReadStream(path,{start,end});
  res.on('close',()=>stream.destroy());
  stream.on('error',()=>res.destroy());
  stream.pipe(res);
});
server.listen(Number(process.argv[2]||4173),'127.0.0.1',()=>{
  console.log('Sunlight & Shadow at http://127.0.0.1:'+server.address().port+'/');
});
