import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const dir = 'desktop-dist'
const hash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const catalog = JSON.parse(fs.readFileSync('src/data/songs.json', 'utf8'))
const curr = JSON.parse(fs.readFileSync('src/data/curriculum.json', 'utf8'))
assert.ok(curr.lessons.length >= 64 && catalog.length >= 23)
const assets = catalog.flatMap((song) => [
  ...song.pages,
  ...(song.ordered?.pages ?? []),
  ...(song.downloads || []).map((d) => d.path),
])
for (const ref of [...assets, 'tools.png', 'studio.png']) {
  assert.equal(hash(path.join('public', ref)), hash(path.join(dir, ref)), ref)
}
for (const file of ['font/Bravura.woff2', 'soundfont/sonivox.sf2', 'index.html'])
  assert.ok(fs.statSync(path.join(dir, file)).size > 0, file)
for (const file of ['sw.js', 'musica-offline.html'])
  assert.ok(!fs.existsSync(path.join(dir, file)), file)
const html = fs.readFileSync(dir + '/index.html', 'utf8').replace(/<link[^>]*rel="manifest"[^>]*>/g, '')
assert.doesNotMatch(html, /(?:src|href)="https?:/)
fs.writeFileSync(dir + '/index.html', html)
fs.rmSync(dir + '/manifest.webmanifest', { force: true })
const licenses = [
  'react/LICENSE',
  'react-dom/LICENSE',
  'scheduler/LICENSE',
  'lucide-react/LICENSE',
  '@coderline/alphatab/LICENSE',
  '@coderline/alphatab/dist/font/Bravura-OFL.txt',
  '@coderline/alphatab/dist/soundfont/LICENSE',
  '@tauri-apps/api/LICENSE-MIT',
]
fs.writeFileSync(
  dir + '/credits.txt',
  '音序 MUSICA · Windows 版\nTauri 2, Tauri Plugins (MIT): https://github.com/tauri-apps\nalphaTab (MPL-2.0): https://github.com/CoderLine/alphaTab\n' +
    licenses.map((x) => '\n' + x + '\n' + fs.readFileSync('node_modules/' + x, 'utf8')).join('\n'),
)
console.log(
  'Desktop offline checks:',
  curr.lessons.length,
  'lessons,',
  catalog.length,
  'scores,',
  assets.length,
  'verified files.',
)
