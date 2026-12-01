const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const [,, inp, out, w='1024', h='1024'] = process.argv;
 const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
 await p.setContent(`<style>body{margin:0;background:${process.env.BG||"#fff"}}svg{width:100%;height:100vh;display:block}</style>${fs.readFileSync(inp,'utf8')}`); await p.screenshot({ path: out }); await b.close(); })();
