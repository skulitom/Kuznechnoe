// Package only the public build for a second computer without a web host.
// The private panorama viewer has its own, offline-only policy.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { brokers } from '../src/meeting.js'
const read = (name, encoding) => readFileSync(path.join('dist', name), encoding)
const mime = {
  mp3: 'audio/mpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
  txt: 'text/plain;charset=utf-8',
  bin: 'application/octet-stream',
  json: 'application/json',
}
function uri(file) {
  const type = mime[path.extname(file).slice(1)]
  if (!type) throw new Error('Unknown asset ' + file)
  return 'data:' + type + ';base64,' + read(file).toString('base64')
}
const assets = {}
for (const folder of ['audio', 'geo', 'photos', 'textures']) {
  for (const name of readdirSync(path.join('dist', folder))) {
    if (name.endsWith('.packed.bin') || name.endsWith('.avif')) continue
    const key = folder + '/' + name
    assets[key] = uri(key)
  }
}
for (const name of ['licenses.txt', 'CDLA-Permissive-2.0.txt']) assets[name] = uri(name)
let doc = read('index.html', 'utf8')
// The site itself gets several scripts.
if (doc.split('<script type="module"').length !== 2) throw new Error('Build with --mode friends, or use npm run friends')
const script = doc.match(/<script type="module"[^>]*src="([^"]+)"><\/script>/)
const style = doc.match(/<link rel="stylesheet"[^>]*href="([^"]+)">/)
const css = read(style[1], 'utf8').replace(
  /url\(\.?\/([^)]*\.woff2)\)/g,
  (_, file) => 'url(' + uri('assets/' + file) + ')',
)
const js = read(script[1], 'utf8').replaceAll('</script', '<\\/script')
const boot =
  'window.bundledAssets={};for(const [key,value] of Object.entries(' +
  JSON.stringify(assets) +
  ')){const [head,b64]=value.split(",");window.bundledAssets[key]=URL.createObjectURL(new Blob([Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:head.split(":")[1].split(";")[0]}))};'
const policy =
  "default-src 'none'; img-src blob: data:; media-src blob:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; worker-src blob:; connect-src blob: wss://0.peerjs.com " + brokers.map(url => new URL(url).origin).join(' ') + "; base-uri 'none'; form-action 'none'"
doc = doc
  .replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '">')
  .replace('<title>', '<title>Friends · ')
  .replace(/<script id="downloads">.*?<\/script>\s*/s, '')
  .replaceAll('./pine.svg', uri('pine.svg'))
  .replace(style[0], () => '<style>' + css + '</style>')
  .replace(script[0], '')
  .replace('</body>', () => '<script type="module">' + boot + js + '</script></body>')
const output = process.argv[2] || 'Kuznechnoe-Friends.html'
writeFileSync(output, doc)
console.log('Friends edition', output, Object.keys(assets).length, 'public assets')
