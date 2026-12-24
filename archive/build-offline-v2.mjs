import fs from 'node:fs';
import path from 'node:path';
const dir=path.join(import.meta.dirname,'v2');
let html=fs.readFileSync(path.join(dir,'template.html'),'utf8');
const scriptFiles=[...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map(match=>match[1]);
html=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+fs.readFileSync(path.join(dir,'style.css'),'utf8')+'</style>');
html=html.replace(/  <script src="[^"]+" defer><\/script>\n/g,'');
html=html.replace('href="icon.svg"','href="data:image/svg+xml;base64,'+fs.readFileSync(path.join(dir,'icon.svg')).toString('base64')+'"');
const scripts=scriptFiles.map(file=>{
  let code=fs.readFileSync(path.join(dir,file),'utf8');
  if(file==='songs.js')code=code.replace(/"(scores\/[^"\r\n]+\.(webp|jpg|png|svg|pdf|txt))"/g,(_,asset,extension)=>{
    const mime={webp:'image/webp',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',pdf:'application/pdf',txt:'text/plain;charset=utf-8'}[extension];
    return JSON.stringify('data:'+mime+';base64,'+fs.readFileSync(path.join(import.meta.dirname,'../public',asset)).toString('base64'));
  });
  if(file==='app.js')code=code.replace('<a class="btn secondary" href="musica-offline.html" download="音序_MUSICA_離線練習室.html">下載離線練習室 ↓</a>','<span class="pill">你正在使用完整離線版</span>');
  return '<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>';
}).join('\n');
html=html.replace('</body>',()=>scripts+'\n</body>');
fs.writeFileSync(path.join(import.meta.dirname,'../dist/musica-offline.html'),html);
console.log('Offline edition generated: '+Buffer.byteLength(html)+' bytes; no external runtime dependencies.');
