// Refresh the 77 terms only from ERFA v2.0.1 src/nut00b.c. See assets/ERFA-LICENSE.txt.
const fs = require("node:fs");
const table=fs.readFileSync(process.argv[2],"utf8").split("} x[] = {")[1].split("};")[0];
const terms=Array.from(table.matchAll(/\{([^}]+)\}/g),m=>m[1].split(",").map(Number));
if(terms.length!==77||terms.some(row=>row.length!==11||!row.every(Number.isFinite))) throw Error("Unexpected table");
fs.writeFileSync("src/nutation.js","// ERFA nut00b, NumFOCUS Foundation © 2013–2023. See assets/ERFA-LICENSE.txt\nconst nutTerms = [\n"+terms.map(t=>"  "+JSON.stringify(t)).join(",\n")+"\n];\n");
