// Fails if Catalan and Spanish message files don't have exactly the same keys.
import fs from 'node:fs';
const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
let bad = 0;
for (const f of fs.readdirSync('messages/ca')) {
  const ca = new Set(keys(JSON.parse(fs.readFileSync(`messages/ca/${f}`, 'utf8'))));
  if (!fs.existsSync(`messages/es/${f}`)) { console.error(`missing messages/es/${f}`); bad++; continue; }
  const es = new Set(keys(JSON.parse(fs.readFileSync(`messages/es/${f}`, 'utf8'))));
  for (const k of ca) if (!es.has(k)) { console.error(`${f}: missing in es → ${k}`); bad++; }
  for (const k of es) if (!ca.has(k)) { console.error(`${f}: missing in ca → ${k}`); bad++; }
}
if (bad) process.exit(1);
console.log('messages: ca/es parity OK');
