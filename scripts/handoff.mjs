import { createHash } from 'node:crypto'
import fs from 'node:fs'
const files = [
  'README.md',
  'CONTRIBUTING.md',
  'CHANGELOG.md',
  'package.json',
  'vite.config.ts',
  'tsconfig.json',
  'index.html',
  'public/manifest.webmanifest',
  '.github/workflows/pages.yml',
  '.github/workflows/windows.yml',
  'src-tauri/tauri.conf.json',
  'src-tauri/Cargo.toml',
  'src-tauri/build.rs',
  'src-tauri/capabilities/desktop.json',
  'src-tauri/src/main.rs',
]
for (const dir of ['src', 'scripts', 'tests']) {
  for (const name of fs.readdirSync(dir, { recursive: true }).sort()) {
    const path = dir + '/' + name.replaceAll('\\', '/')
    if (fs.statSync(path).isFile() && /\.(tsx?|json|css|m?js|py|ps1)$/.test(path)) files.push(path)
  }
}
const output = files
  .map((path) => {
    const source = fs.readFileSync(path)
    const hash = createHash('sha256').update(source).digest('hex')
    return (
      '===== BEGIN ' +
      path +
      ' | SHA-256 ' +
      hash +
      ' | ' +
      source.length +
      ' bytes =====\n' +
      source.toString('utf8') +
      '\n===== END ' +
      path +
      ' ====='
    )
  })
  .join('\n\n')
fs.writeFileSync(
  'MUSICA-SOURCE.txt',
  '\ufeff音序 MUSICA 3.0 原始碼閱讀版 · UTF-8\nhttps://github.com/willy0099887/musica\n閱讀用；完整鎖檔、備援與圖片樂譜請從儲存庫下載。\n\n' +
    output +
    '\n',
)
console.log(files.length + ' 個文字檔已合併。')
