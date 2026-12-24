import fs from 'node:fs'
import { createHash } from 'node:crypto'
import '../archive/build-offline-v2.mjs'
const licences = [
  'react/LICENSE',
  'react-dom/LICENSE',
  'scheduler/LICENSE',
  'lucide-react/LICENSE',
  '@coderline/alphatab/LICENSE',
  '@coderline/alphatab/dist/font/Bravura-OFL.txt',
  '@coderline/alphatab/dist/soundfont/LICENSE',
]
fs.writeFileSync(
  'dist/credits.txt',
  '音序 MUSICA · 開源套件與資源授權\nhttps://github.com/CoderLine/alphaTab\n' +
    licences.map((x) => '\n' + x + '\n' + fs.readFileSync('node_modules/' + x, 'utf8')).join('\n'),
)
const files = fs
  .readdirSync('dist', { recursive: true })
  .filter((x) => fs.statSync('dist/' + x).isFile())
  .map((x) => x.replaceAll('\\', '/'))
  .filter(
    (x) =>
      !['musica-offline.html', 'sw.js'].includes(x) &&
      (!x.startsWith('font/') || x.endsWith('.woff2')) &&
      (!x.startsWith('soundfont/') || x.endsWith('.sf2')),
  )
  .sort()
const hash = createHash('sha256')
for (const f of files) hash.update(f).update(fs.readFileSync('dist/' + f))
const uid = hash.digest('hex').slice(0, 16)
const part = fs.readFileSync('scripts/service-worker.js', 'utf8')
fs.writeFileSync(
  'dist/sw.js',
  'const version=' + JSON.stringify(uid) + ',files=' + JSON.stringify(files) + ';\n' + part,
)
console.log('PWA', uid, files.length, 'assets')
