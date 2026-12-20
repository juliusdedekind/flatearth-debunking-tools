'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {Script} = require('node:vm');
const root = path.resolve(__dirname,'..');
const output = path.join(root,'Four_Cities.html');
const texture = path.resolve(root,'../looking-south-problem/assets/natural-earth.jpg');
const read=name=>fs.readFileSync(path.join(root,'src',name),'utf8').replace(/\r\n/g,'\n');
function fill(template,token,value){
  const parts=template.split('{{'+token+'}}');
  if(parts.length!==2)throw Error('Expected exactly one '+token+' placeholder');
  return parts[0]+value+parts[1];
}
function build(){
  const jpeg=fs.readFileSync(texture);
  if(jpeg.readUInt16BE(0)!==0xffd8)throw Error('The Natural Earth JPEG is invalid');
  const files=['geometry.js','camera.js','surface.js','renderer.js','controls.js'];
  const code=fill(files.map(read).join('\n'),'TEXTURE',jpeg.toString('base64'));
  const script='(function(){\n'+code+'\n})();';
  new Script(script,{filename:'four-cities.js'});
  return fill(fill(read('index.template.html'),'STYLES',read('styles.css')),'SCRIPT',script);
}
if(require.main===module){
  fs.writeFileSync(output,build());
  console.log('Built '+output);
}
module.exports={build,output,texture};
