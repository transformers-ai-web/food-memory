const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'extension/manifest.json'), 'utf8'));
if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) throw new Error('Expected a three-part version');
const files = ['manifest.json', 'core.js', 'adapter.js', 'content.js', 'popup.html', 'popup.js', 'popup.css'];
const icons = Object.values({ ...manifest.icons, ...manifest.action.default_icon });
files.push(...new Set(icons));
for (const script of manifest.content_scripts.flatMap(item => item.js)) {
  if (!files.includes(script)) throw new Error(`Missing packaged script: ${script}`);
}
if (!files.includes(manifest.action.default_popup)) throw new Error('Popup missing from package');
const content = fs.readFileSync(path.join(root, 'extension/content.js'), 'utf8');
if (!content.includes(`Food Memory · ${manifest.version}`)) throw new Error('Visible version differs from manifest');
for (const file of files.filter(file => file.endsWith('.js'))) execFileSync(process.execPath, ['--check', path.join(root, 'extension', file)]);
const entries = files.map(name => ({ name, data: fs.readFileSync(path.join(root, 'extension', name)) }));
for (const name of ['PRIVACY.md', 'LICENSE']) entries.push({ name, data: fs.readFileSync(path.join(root, name)) });
entries.push({ name: 'INSTALL.txt', data: Buffer.from(`Food Memory ${manifest.version}\n\n1. Extract to a permanent folder.\n2. Open chrome://extensions (or edge://extensions).\n3. Enable Developer mode.\n4. Load unpacked: select the folder containing manifest.json.\n5. Refresh Swiggy and click Remember this dish.\n\nUpdates: replace files in the SAME installed folder and click Reload.\nDo not uninstall: uninstalling deletes saved notes. GitHub updates are manual.\nNotes belong to the browser profile, not the Swiggy account.\nExport and import are available in the toolbar popup.\nRead PRIVACY.md for details.\n`) });
// ZIP STORE format, using no dependencies. Fixed timestamps make builds reproducible.
function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
const localParts = [], centralParts = [];
let offset = 0;
for (const { name, data } of entries) {
  const filename = Buffer.from(name), crc = crc32(data);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50); local.writeUInt16LE(20, 4); local.writeUInt16LE(33, 12);
  local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(filename.length, 26);
  localParts.push(local, filename, data);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(33, 14);
  central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(filename.length, 28); central.writeUInt32LE(offset, 42);
  centralParts.push(central, filename);
  offset += local.length + filename.length + data.length;
}
const central = Buffer.concat(centralParts), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
end.writeUInt32LE(central.length, 12); end.writeUInt32LE(offset, 16);
const zip = Buffer.concat([...localParts, central, end]);
const name = `food-memory-${manifest.version}.zip`;
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', name), zip);
fs.writeFileSync(path.join(root, 'dist', name + '.sha256'), crypto.createHash('sha256').update(zip).digest('hex') + '  ' + name + '\n');
console.log(`Created dist/${name} (${zip.length} bytes) and SHA-256 checksum.`);
