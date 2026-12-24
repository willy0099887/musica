import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {
  notes,
  pc,
  scales,
  chords,
  roots,
  diatonic,
  midi,
  rootMidi,
  meterInfo,
  stepSeconds,
  question,
} from '../src/music.ts'
import {
  songs,
  lessons,
  modules,
  normalize,
  initial,
  key,
  keyFollow,
  answerPatch,
  cleanFollow,
} from '../src/model.ts'
import { parseBackup, snapshot, applyBackup } from '../src/backup.ts'
import { detectHz } from '../src/tuning.ts'
import { importer } from '@coderline/alphatab'

const read = (f) => fs.readFileSync(f, 'utf8')
test('原有課程、題目、順序和樂譜目錄沒有遺漏', () => {
  const context = { window: {} }
  for (const f of ['curriculum', 'songs']) vm.runInNewContext(read('archive/v2/' + f + '.js'), context)
  assert.deepEqual({ modules, lessons }, JSON.parse(JSON.stringify(context.window.Curriculum)))
  assert.deepEqual(songs, JSON.parse(JSON.stringify(context.window.MusicaSongs)))
  assert.equal(new Set(lessons.map((x) => x.id)).size, 64)
  for (const x of lessons) assert.ok(x.quiz.options.includes(x.quiz.answer) && x.practice.length >= 2)
  assert.equal(songs.length, 23)
  assert.equal(songs[22].ordered.pages.length, 7)
  assert.match(songs[22].ordered.pageLabels[0], /173/)
})
test('離線快取、字型、音源、樂譜和下載檔完整', () => {
  const files = JSON.parse(read('dist/sw.js').split('files=')[1].split(';')[0])
  const refs = songs.flatMap((s) => [
    ...s.pages,
    ...(s.ordered?.pages || []),
    ...(s.downloads || []).map((x) => x.path),
  ])
  for (const file of [
    ...refs,
    'index.html',
    'font/Bravura.woff2',
    'soundfont/sonivox.sf2',
    'tools.png',
    'studio.png',
    'manifest.webmanifest',
  ])
    assert.ok(files.includes(file), file)
  for (const file of files)
    assert.ok(!file.startsWith('/') && fs.statSync('dist/' + file).size > 0, file)
  for (const s of songs)
    if (s.bars) assert.ok(cleanFollow({ regions: s.bars }, s.pages.length), s.title)
  assert.ok(!files.includes('mobile-check.html') && !fs.existsSync('dist/mobile-check.html'))
  assert.ok(read('dist/musica-offline.html').includes('data:image/webp;base64,'))
  assert.doesNotMatch(read('dist/index.html'), /(?:src|href)="\//)
})
test('全調音階、和弦等音拼寫與和弦轉位', () => {
  assert.deepEqual(notes('C', 'dim7', 'chord'), ['C', 'Eb', 'Gb', 'Bbb'])
  assert.deepEqual(notes('F#', 'major'), ['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#'])
  assert.equal(rootMidi('Cb'), 59)
  assert.equal(rootMidi('B#'), 72)
  for (const root of roots) {
    for (const [kind, dict] of [
      ['scale', scales],
      ['chord', chords],
    ])
      for (const [id, d] of Object.entries(dict)) {
        const names = notes(root, id, kind)
        assert.deepEqual(
          names.map(pc),
          d.intervals.map((v) => (v + pc(root)) % 12),
        )
        if (kind === 'chord')
          for (let inv = 0; inv < names.length; inv++) {
            const n = midi(root, id, kind, 4, inv)
            assert.ok(n.every((x, i) => !i || x > n[i - 1]))
            assert.equal(n[0] % 12, pc(names[inv]))
          }
      }
    for (const mode of ['major', 'minor'])
      for (const seventh of [true, false]) assert.equal(diatonic(root, mode, seventh).length, 7)
  }
})
test('複拍子與 Swing 的整小節時間不變', () => {
  for (const meter of ['4/4', '3/4', '5/4', '6/8', '9/8', '12/8'])
    for (const sub of [1, 2, 3, 4]) {
      const r = { meter, bpm: 90, swing: 65, sub },
        m = meterInfo(r)
      const sum = Array.from({ length: m.sub * m.beats }, (_, i) => stepSeconds(r, i)).reduce(
        (a, b) => a + b,
        0,
      )
      assert.ok(Math.abs(sum - (60 / 90) * m.beats) < 1e-6)
      if (meter === '6/8') {
        assert.equal(m.beats, 2)
        assert.equal(m.sub, 3)
      }
    }
})
test('測驗各模式都有唯一正確選項，錯題可移除', () => {
  for (const mode of ['reading', 'interval', 'chord', 'seventh', 'scale', 'review'])
    for (const advanced of [true, false])
      for (let i = 0; i < 20; i++) {
        const q = question(mode, advanced, 'down')
        assert.equal(new Set(q.options).size, 4)
        assert.ok(q.options.includes(q.answer))
        assert.ok(q.pitches.every(Number.isFinite))
      }
  const id = lessons[2].id,
    s = initial()
  Object.assign(s, answerPatch(s, false, 'lesson', id))
  assert.deepEqual(s.mistakes, [id])
  assert.deepEqual(answerPatch(s, true, 'review', id).mistakes, [])
})
class Storage {
  map = new Map()
  getItem(k) {
    return this.map.get(k) ?? null
  }
  setItem(k, v) {
    this.map.set(k, v)
  }
  removeItem(k) {
    this.map.delete(k)
  }
}
test('舊版備份還原、欄位清理與跟拍標記分版保存', () => {
  const id = lessons[0].id,
    old = {
      schema: 1,
      completed: [id, id, 'fake'],
      bookmarks: [id],
      notes: { [id]: '我的筆記', fake: 'error' },
      volume: 0.21,
      sessions: [{ date: '2026-12-01', seconds: 405 }],
    }
  const s = parseBackup(JSON.stringify(old)).data
  assert.deepEqual(s.completed, [id])
  assert.deepEqual(s.notes, { [id]: '我的筆記' })
  assert.equal(s.volume, 0.21)
  const storage = new Storage(),
    f = { bpm: 68, beats: 3, regions: [[[0.2, 0.3, 0.1, 0.25]]] }
  storage.setItem(keyFollow + '23-ordered-v1', JSON.stringify(f))
  const snap = parseBackup(JSON.stringify(snapshot(s, storage)))
  const other = new Storage()
  applyBackup(snap, initial(), other)
  assert.equal(snap.follows['23-ordered-v1'].regions.length, 7)
  assert.deepEqual(JSON.parse(other.getItem(key)), s)
  assert.deepEqual(JSON.parse(other.getItem(keyFollow + '23-ordered-v1')).regions[0], f.regions[0])
  assert.throws(() => parseBackup('{"schema":1}'))
  assert.throws(() => normalize({ schema: 99 }))
  assert.throws(() =>
    parseBackup(JSON.stringify({ ...old, follows: { 23: { regions: [[[0.5, 0.5, 0.9, 0.9]]] } } })),
  )
})
test('還原時儲存空間不足，不得留下半套新資料', () => {
  const db = new Storage(),
    s = initial()
  db.setItem(key, JSON.stringify(s))
  db.setItem(keyFollow + '1', JSON.stringify({ bpm: 75, regions: [] }))
  const original = db.getItem(keyFollow + '1'),
    set = db.setItem.bind(db)
  db.setItem = (k, v) => {
    if (k === key) throw Error('full')
    set(k, v)
  }
  assert.throws(() =>
    applyBackup({ data: { ...s, goal: 40 }, follows: { 1: { bpm: 60, regions: [] } } }, s, db),
  )
  assert.equal(db.getItem(keyFollow + '1'), original)
  assert.equal(JSON.parse(db.getItem(key)).goal, 20)
})
test('調音器可分辨低音弦、標準基準與靜音', () => {
  for (const hz of [41.203, 73.416, 82.407, 440, 659.25]) {
    const samples = Float32Array.from(
      { length: 4096 },
      (_, i) => 0.4 * Math.sin((2 * Math.PI * hz * i) / 48000),
    )
    assert.ok(Math.abs(1200 * Math.log2(detectHz(samples, 48000) / hz)) < 1)
  }
  assert.equal(detectHz(new Float32Array(4096), 48000), 0)
})
test('MusicXML 可載入多聲部與樂器名稱（僅空白小節）', () => {
  const part = (id) =>
    '<part id="' +
    id +
    '"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><rest/><duration>4</duration><type>whole</type></note></measure></part>'
  const xml =
    '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part><score-part id="P2"><part-name>Bass</part-name></score-part></part-list>' +
    part('P1') +
    part('P2') +
    '</score-partwise>'
  const score = importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(xml))
  assert.deepEqual(
    score.tracks.map((x) => x.name),
    ['Guitar', 'Bass'],
  )
})
