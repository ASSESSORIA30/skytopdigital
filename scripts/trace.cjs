const potrace = require('potrace'); const fs=require('fs');
const [,, inp, out, color] = process.argv;
potrace.trace(inp, { turdSize: 20, optTolerance: 0.4, threshold: 128, color }, (err, svg) => { if (err) throw err; fs.writeFileSync(out, svg); console.log('traced', out); });
