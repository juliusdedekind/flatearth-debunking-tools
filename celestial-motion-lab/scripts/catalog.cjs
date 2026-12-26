// Refresh only. Usage: node scripts/catalog.cjs [path/to/hip_main.dat]
const fs = require("node:fs"), crypto = require("node:crypto"), assert = require("node:assert/strict");
const url = "https://vizier.cfa.harvard.edu/ftp/cats/I/239/hip_main.dat";
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const fingerprint = "58ceabb104d647160d9437ce6e513a02a036bb4ad9f8879a5a22fd52943616e0";
function prepare(data) {
  assert.equal(sha(data), fingerprint, "Incomplete or changed CDS file. Review the upstream release.");
  const rows = data.toString("ascii").trimEnd().split("\n");
  assert.equal(rows.length, 118218);
  const ids = new Set(), stars = [], rejected = { noV:0, fainter:0, noPosition:[] };
  for (const row of rows) {
    const f = row.split("|");
    assert.equal(f[0],"H");
    const [id,ra,dec,pmRA,pmDE,plx,v,bv] = [1,8,9,12,13,11,5,37].map(i=>f[i].trim()?Number(f[i]):null);
    assert(id && !ids.has(id));
    ids.add(id);
    if (v == null) rejected.noV++;
    else if (v > 8.5) rejected.fainter++;
    else if (ra==null || dec==null) rejected.noPosition.push(id);
    else stars.push({id,ra,dec,pmRA,pmDE,plx,v,bv,row});
  }
  stars.sort((a,b)=>a.v-b.v||a.id-b.id);
  const buf = Buffer.alloc(36*stars.length);
  for (const [index,s] of stars.entries()) {
    const i=index*36;
    buf.writeUInt32LE(s.id,i);
    buf.writeDoubleLE(s.ra,i+4);
    buf.writeDoubleLE(s.dec,i+12);
    for (const [j,x] of [s.pmRA,s.pmDE,s.plx].entries()) buf.writeInt32LE(x==null?-2147483648:Math.round(100*x),i+20+j*4);
    buf.writeInt16LE(Math.round(s.v*100),i+32);
    buf.writeInt16LE(s.bv==null?-32768:Math.round(s.bv*1000),i+34);
  }
  const count = fn=>stars.filter(fn).length;
  const info = {
    version:"I/239/hip_main V8.5 v1",source:"ESA 1997, SP-1200 via CDS VizieR",url,
    license:"CC BY-NC 3.0 IGO",retrievedUTC:new Date().toISOString().slice(0,10),
    sourceSHA256:sha(data),extractSHA256:sha(buf),rows:rows.length,rejected,accepted:stars.length,
    north:count(s=>s.dec>=0),south:count(s=>s.dec<0),missingMotion:count(s=>s.pmRA==null||s.pmDE==null),
    missingColor:count(s=>s.bv==null),missingPlx:count(s=>s.plx==null),nonpositivePlx:count(s=>s.plx!=null&&s.plx<=0)
  };
  const fixtures = new Set([60718,61084,32349,104382,11767,71683]);
  for (const test of [s=>s.bv==null,s=>s.pmRA==null,s=>s.plx==null,s=>s.plx<0,s=>Math.abs(s.pmRA)>3000,s=>s.v===8.5]) {
    const s=stars.find(test);
    if(s) fixtures.add(s.id);
  }
  fs.writeFileSync("assets/hip-v1.bin",buf);
  fs.writeFileSync("assets/catalog.json",JSON.stringify(info,null,2)+"\n");
  fs.writeFileSync("tests/original.json",JSON.stringify(stars.filter(s=>fixtures.has(s.id)).map(s=>s.row),null,2)+"\n");
  console.log(info);
}
if (require.main===module) {
  if(process.argv[2]) prepare(fs.readFileSync(process.argv[2]));
  else fetch(url).then(r=>r.arrayBuffer()).then(b=>prepare(Buffer.from(b)));
}
module.exports = prepare;
