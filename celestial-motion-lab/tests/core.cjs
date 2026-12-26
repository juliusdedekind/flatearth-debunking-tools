const fs=require("node:fs");
const code=["nutation","astronomy","model"].map(name=>fs.readFileSync("src/"+name+".js","utf8")).join("\n");
module.exports=new Function("bytes",code+`
const stars=decode(bytes);
return {stars,names,sites,SID,DAY,D,PI,TAU,dot,cross,unit,scale,add,polar,norm,angle,observer,horizontal,sunAltitude,
  lmst,gmst,epoch,initialState,place,defaults,hit,rotate,ray,quadratic,createSky,calibrate,snapshot,measurements,
  transit,compare,rotationResidual,motion,camera,wrap,refract};
`)(fs.readFileSync("assets/hip-v1.bin"));
