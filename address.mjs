/* Puts the site's full web address into the preview tags of every page.
   Chat apps only show a preview picture when its address is complete.
   Use: node address.mjs https://example.com/flowers */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const given = process.argv[2];
let base;
try { base = new URL(given.endsWith('/') ? given : given + '/'); } catch { /* handled below */ }
if (!base || !/^https?:$/.test(base.protocol)) {
  console.error('Give the full address, for example: node address.mjs https://example.com/flowers');
  process.exit(1);
}
for (const page of readdirSync('.').filter(f => f.endsWith('.html'))) {
  const was = readFileSync(page, 'utf8');
  const now = was.replace(/(<meta (?:property|name)="(?:og|twitter):image" content=")[^"]*share\.jpg"/g, `$1${new URL('share.jpg', base)}"`);
  if (now !== was) { writeFileSync(page, now); console.log(page); }
}
