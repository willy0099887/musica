"""Reflow the supplied full-score photos; never infer or redraw unreadable notes.

Requires Pillow, PyMuPDF and reportlab. Run from the repository root.
The original four photo files and their existing reader/annotation IDs are retained.
"""
from pathlib import Path
from io import BytesIO
import base64
import html
import json
import fitz
from PIL import Image
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'public/scores/lost-and-found'
OUT = ASSETS / 'ordered'
OUT.mkdir(exist_ok=True)

# Coordinates are clipping windows for page layout, not alterations to the photos.
# The final spread has no visible page numbers; do not label them as verified 178/179.
PAGES = [
    (1, (699, 0, 1425, 864), '第 173 頁', '曲名、演奏路線與 A 段開頭'),
    (2, (65, 15, 754, 860), '第 174 頁', 'A 段續頁'),
    (2, (754, 15, 1400, 860), '第 175 頁', 'A 段續頁與 B 段開頭'),
    (3, (40, 0, 760, 864), '第 176 頁', 'B 段續頁'),
    (3, (760, 0, 1400, 864), '第 177 頁', 'B 段續頁與 C 段開頭'),
    (4, (70, 5, 815, 864), '後續左頁（頁碼未入鏡）', 'C 段續頁'),
    (4, (815, 5, 1420, 864), '後續右頁（頁碼未入鏡）', 'C 段續頁與 D 段開頭'),
]
ROUTE = [
    'A → B → C → D → E',
    'D.S.1 → B → Coda 1',
    'D.S.2 → C → Coda 2 → F → G',
    'D.S.3 → C → Coda 3 → H',
]
guide = '''LOST AND FOUND｜全聲部重寫準備
整理日期：2026-12-09

本檔是頁面與演奏路線轉寫，尚未完成逐音電子總譜。
範圍：主唱、電吉他 I、電吉他 II、電吉他 III、電貝斯、鼓。
原譜標示速度：四分音符 = 200 BPM。
三把吉他均標示 Drop D；貝斯亦標示最低弦降一個全音。

【書本閱讀順序】
1. 4184：只讀右頁第 173 頁；左頁第 172 頁是前一首曲子。
2. 4185：先左頁第 174 頁，再右頁第 175 頁。
3. 4186：先左頁第 176 頁，再右頁第 177 頁。
4. 4187：先左頁，再右頁；這張照片的頁碼未入鏡。

【原譜列出的演奏路線】
''' + '\n'.join(ROUTE) + '''

上述保留 D.S. 與 Coda 跳轉文字，並非已展開的逐小節演奏版。
目前只拍到 D 段開頭，E～H 及後續跳轉的完整內容缺少原稿。

【完整逐音重寫尚缺】
- 第 173 頁起的清晰逐頁原圖或掃描 PDF；目前整張 1536 × 864 像素，
  一張拍兩頁，部分品位、附點、連結線及鼓記號無法可靠判讀。
- D 段之後到 H 段結尾的所有頁面。
- 照片中的手寫圈選與筆記，預設不當成出版原譜的音符內容。

【後續電子檔目標】
全部聲部的可編輯 MusicXML，加上可列印 PDF；保留拍號、時值、
吉他弦位與品位、調弦、演奏法、段落及反覆／跳轉。
待核對的位置必須標明，不用推測的音符填補原稿。
'''
guide_name = 'Lost_And_Found_Transcription_Notes.txt'
(ASSETS / guide_name).write_text(guide, encoding='utf-8')

font = fitz.Font('cjk')
pdfmetrics.registerFont(TTFont('ScoreCJK', BytesIO(font.buffer)))
W, H = 595.276, 841.89
pdf_name = 'Lost_And_Found_Ordered_Reference.pdf'
pdf = canvas.Canvas(str(ASSETS / pdf_name), pagesize=(W, H))
pdf.setTitle('LOST AND FOUND - 全聲部逐頁參考版（非重打電子譜）')
pdf.setAuthor('MUSICA')

def txt(x, y, text, size=10, color='#253531'):
    pdf.setFillColor(color)
    pdf.setFont('ScoreCJK', size)
    pdf.drawString(x, H-y, text)

def rule(y):
    pdf.setStrokeColor('#d7dfda')
    pdf.setLineWidth(.6)
    pdf.line(40, H-y, W-40, H-y)

txt(40, 54, 'LOST AND FOUND', 27)
txt(40, 86, '全聲部逐頁參考版', 18)
txt(40, 111, '原圖整理 · 尚未重打成逐音電子總譜', 11, '#875b23')
rule(132)
txt(40, 162, '閱讀順序', 15)
for i, (_, _, label, desc) in enumerate(PAGES):
    txt(40, 192+i*25, f'{i+1}. {label}', 11)
    txt(296, 192+i*25, desc, 9)
rule(373)
txt(40, 404, '原譜的演奏路線', 15)
for i, route in enumerate(ROUTE):
    txt(40, 435+i*27, route, 13)
txt(40, 555, '保留原譜的跳轉指示；不是已展開的逐小節演奏版。', 10)
rule(578)
txt(40, 610, '完整重寫所需原稿', 15)
for i, line in enumerate([
    '目前照片只到 D 段開頭，尚缺 E～H 等後續頁面。',
    '請提供逐頁清晰照片或掃描 PDF，以核對細小品位與節奏記號。',
    '重寫範圍保留主唱、三把吉他、貝斯與鼓。',
    '第一張左側第 172 頁不屬於本曲，已從逐頁閱讀版排除。',
    '最後兩頁的頁碼未入鏡，因此只標示左頁與右頁。',
]):
    txt(40, 641+i*24, line, 10)
txt(40, 810, 'MUSICA · 2026-12-09', 9, '#63756d')
pdf.showPage()

paths, labels = [], []
for idx, (photo, box, label, desc) in enumerate(PAGES, 1):
    source = ASSETS / f'{photo}.jpg'
    raw = source.read_bytes()
    im = Image.open(BytesIO(raw))
    iw, ih = im.size
    x0, y0, x1, y1 = box
    cw, ch = x1-x0, y1-y0
    mime = 'image/webp' if im.format == 'WEBP' else 'image/jpeg'
    encoded = base64.b64encode(raw).decode('ascii')
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="800" height="1132" viewBox="0 0 800 1132" role="img" aria-label="{html.escape(label)}">
<rect width="800" height="1132" fill="white"/>
<g font-family="Noto Sans TC,Microsoft JhengHei,sans-serif" fill="#253531">
<text x="40" y="44" font-size="21" font-weight="700">LOST AND FOUND</text>
<text x="40" y="78" font-size="21">{html.escape(label)}</text>
<text x="40" y="108" font-size="16" fill="#63756d">{html.escape(desc)} · 全聲部原圖</text>
</g>
<svg x="30" y="130" width="740" height="940" viewBox="{x0} {y0} {cw} {ch}" overflow="hidden" preserveAspectRatio="xMidYMid meet">
<image x="0" y="0" width="{iw}" height="{ih}" xlink:href="data:{mime};base64,{encoded}"/>
</svg>
<text x="40" y="1102" font-family="Noto Sans TC,Microsoft JhengHei,sans-serif" font-size="15" fill="#63756d">閱讀頁 {idx} / 7 · 原圖整理，尚非逐音重寫版</text>
</svg>'''
    target = OUT / f'{idx:02d}.svg'
    target.write_text(svg, encoding='utf-8')
    paths.append(target.relative_to(ROOT / 'public').as_posix())
    labels.append(label)

    txt(35, 35, 'LOST AND FOUND', 18)
    txt(35, 61, label, 14)
    txt(35, 82, desc+' · 全聲部原圖', 9, '#63756d')
    scale = min((W-50)/cw, (H-130)/ch)
    dw, dh = cw*scale, ch*scale
    left = (W-dw)/2
    bottom = 39+(H-130-dh)/2
    clip = pdf.beginPath()
    clip.rect(left, bottom, dw, dh)
    pdf.saveState()
    pdf.clipPath(clip, stroke=0)
    pdf.drawImage(ImageReader(im), left-x0*scale, bottom-(ih-y1)*scale,
                  width=iw*scale, height=ih*scale, mask='auto')
    pdf.restoreState()
    txt(35, 819, f'閱讀頁 {idx} / 7 · 原圖整理，尚非逐音重寫版', 8, '#63756d')
    pdf.showPage()
pdf.save()

catalog = ROOT / 'src/data/songs.json'
data = json.loads(catalog.read_text().removeprefix('window.MusicaSongs=').strip().removesuffix(';'))
song = data[22]
assert song['title'] == 'LOST AND FOUND'
song['ordered'] = {
    'pages': paths, 'pageLabels': labels, 'pageUnit': '頁',
    'followId': '23-ordered-v1',
    'notice': '已按書本順序整理成 7 個閱讀頁，從第 173 頁開始；原照片仍可切換查看。這是全聲部原圖整理，尚未重打成電子音符。照片目前只到 D 段開頭，完整重寫需補清晰原圖與後續 E～H 段。',
}
song['performanceRoute'] = ROUTE
song['downloads'] = [
    {'label':'下載逐頁參考 PDF','path':'scores/lost-and-found/'+pdf_name,'name':pdf_name},
    {'label':'下載順序與重寫說明','path':'scores/lost-and-found/'+guide_name,'name':guide_name},
]
catalog.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Created 7 ordered page layouts, an 8-page reference PDF, and the transcription notes.')
