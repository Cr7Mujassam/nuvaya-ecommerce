const fs = require('fs');
const path = require('path');

const ver = String(Date.now());
const swPath = path.join(__dirname, '..', 'public', 'sw.js');
const verPath = path.join(__dirname, '..', 'public', 'version.json');

if (fs.existsSync(swPath)) {
  let sw = fs.readFileSync(swPath, 'utf8');
  sw = sw.replace(/const CACHE_NAME = '[^']+';/, `const CACHE_NAME = 'nuvaya-pwa-${ver}';`);
  fs.writeFileSync(swPath, sw, 'utf8');
}
fs.writeFileSync(verPath, JSON.stringify({ version: ver, updatedAt: new Date().toISOString() }, null, 2));
console.log('STAMPED_PWA_VERSION:', ver);
