const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const output=path.join(root,"Celestial_Motion_Lab.html");
const read=p=>fs.readFileSync(path.join(root,p)),text=p=>read(p).toString().replace(/\r\n/g,"\n");
const b64=(p,hash)=>{
  const data=read(p);
  if(crypto.createHash("sha256").update(data).digest("hex")!==hash)throw Error("Unexpected or incomplete asset: "+p);
  return data.toString("base64");
};
function build(){
  const info=JSON.parse(text("assets/catalog.json"));
  const data={
    map:b64("../looking-south-problem/assets/natural-earth.jpg","e067cb202fb40cd24ce979cc6b2cf30f3b4e15a9bb9046a59f3a2b5de90e820f"),
    photo:b64("assets/potw2150a.jpg","be1432e31e0c5aeaf260ddf5798721cc73305ef27ba78798a5f3c491fbce07ca"),
    catalog:b64("assets/hip-v1.bin",info.extractSHA256),
    version:info.version,css:text("src/styles.css"),
    notice:text("assets/ERFA-LICENSE.txt").replaceAll("&","&amp;").replaceAll("<","&lt;")
  };
  const fill=s=>s.replace(/\{\{(\w+)\}\}/g,(_,k)=>{
    if(!data[k])throw Error("Missing "+k);
    return data[k];
  });
  const files=["nutation","astronomy","model","photo","diagrams","app","controls","files"];
  data.script=fill('(()=>{\n"use strict";\n'+files.map(f=>text("src/"+f+".js")).join("\n")+'\n})();');
  new vm.Script(data.script);
  return fill(text("src/index.html"));
}
if(require.main===module){
  fs.writeFileSync(output,build());
  console.log("Built",output,fs.statSync(output).size,"bytes");
}
module.exports={build,output};
