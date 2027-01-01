// Unduh font Google (Marcellus + Plus Jakarta Sans) agar di-host sendiri.
// Pemakaian: node scripts/fetch-fonts.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { createReadStream } from 'node:fs';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const cssUrl = 'https://fonts.googleapis.com/css2?family=Marcellus&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';
const res = await fetch(cssUrl, { headers: { 'User-Agent': UA } });
const css = await res.text();
await mkdirSync('public/fonts', { recursive: true });

// pisah per blok @font-face, ambil subset latin saja
const blocks = css.split('@font-face').slice(1);
let out = '';
for (const raw of blocks) {
  const body = raw.slice(0, raw.indexOf('}') + 1);
  const subsetMatch = raw.slice(raw.indexOf('}') + 1);
  if (!/\/\*\s*latin\s*\*\//.test(subsetMatch)) continue;
  const family = /font-family:\s*'([^']+)'/.exec(body)[1];
  const weight = /font-weight:\s*(\d+)/.exec(body)[1];
  const url = /url\((https:[^)]+\.woff2)\)/.exec(body)[1];
  const file = `${family.toLowerCase().replace(/\s+/g, '-')}-${weight}-latin.woff2`;
  const bin = Buffer.from(await (await fetch(url, { headers: { 'User-Agent': UA } })).arrayBuffer());
  writeFileSync(`public/fonts/${file}`, bin);
  out += `@font-face {\n  font-family: '${family}';\n  font-style: normal;\n  font-weight: ${weight};\n  font-display: swap;\n  src: url('/fonts/${file}') format('woff2');\n}\n`;
  console.log(file, bin.length, 'bytes');
}
writeFileSync('public/fonts/fonts.css', out);
console.log('fonts.css written,', out.length, 'chars');
