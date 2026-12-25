// Build one portable file. No runtime URLs, npm modules, or web server.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read=(name,enc='utf8')=>fs.readFileSync(path.join(root,name),enc);
const encoded=name=>read(name, 'base64');
const media = {
  still1: encoded('assets/14-01-55.png'),
  still2: encoded('assets/14-02-30.png'),
  clip: encoded('assets/dioptra.mp4'),
  earth: encoded('../looking-south-problem/assets/natural-earth.jpg'),
  ocean: encoded('../angular-sun-size/assets/ocean.png')
};
const parts={
  style:read('src/style.css').replace('@@font@@',()=>encoded('../angular-sun-size/assets/inter.woff2')),
  sources:['geometry','water','visuals','app'].map(f=>read('src/'+f+'.js')).join('\n;\n'),
  media:JSON.stringify(media),
  license:read('../angular-sun-size/assets/INTER-LICENSE.txt'),
  track:JSON.stringify(JSON.parse(read('assets/flight.json')))
};
const html = read('src/index.html').replace(/@@(\w+)@@/g,(_,key)=>{
  if(!(key in parts))throw Error(key);
  return parts[key];
});
const output = path.join(root,'Horizon_Dip.html');
fs.writeFileSync(output,html);
console.log('Horizon_Dip.html, '+(fs.statSync(output).size/1e6).toFixed(2)+' MB');
