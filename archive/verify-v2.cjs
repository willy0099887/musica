const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const M=require('./v2/theory.js');
let checks=0;function ok(v,msg){assert.ok(v,msg);checks++;}function eq(a,b,msg){assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),msg);checks++;}
eq(M.notes('C','dim7','chord'),['C','Eb','Gb','Bbb'],'diminished seventh spelling');
eq(M.notes('Db','dom7','chord'),['Db','F','Ab','Cb'],'tritone-substitute spelling');
eq(M.notes('F#','major'),['F#','G#','A#','B','C#','D#','E#'],'F sharp major');
eq(M.notes('Cb','major'),['Cb','Db','Eb','Fb','Gb','Ab','Bb'],'C flat major');
eq(M.rootMidi('Cb',4),59,'C-flat octave boundary');
eq(M.rootMidi('B#',4),72,'B-sharp octave boundary');
for(const root of M.roots)for(const kind of ['scale','chord']){
  for(const [type,obj] of Object.entries(kind==='scale'?M.scales:M.chords)){
    const notes=M.notes(root,type,kind);
    eq(notes.map(M.pc),obj.intervals.map(i=>M.mod(M.pc(root)+i,12)),root+' '+type+' pitch spelling');
    const midi=M.midi(root,type,kind);
    ok(midi.every((n,i)=>i===0||n>midi[i-1]),'ascending pitches');
    if(kind==='chord')for(let inv=0;inv<notes.length;inv++){
      const voiced=M.midi(root,type,kind,4,inv);
      eq(voiced[0]%12,M.pc(notes[inv]),'inversion bass');
      ok(voiced.every((n,i)=>i===0||n>voiced[i-1]),'ascending inversion');
    }
  }
  if(kind==='scale')for(const mode of ['major','minor']){
    eq(M.diatonic(root,mode).map(x=>x.quality),mode==='major'?['major','minor','minor','major','major','minor','dim']:['minor','dim','major','minor','minor','major','major'],'triad qualities');
    eq(M.diatonic(root,mode,true).map(x=>x.quality),mode==='major'?['maj7','min7','min7','maj7','dom7','min7','halfDim']:['min7','halfDim','maj7','min7','min7','maj7','dom7'],'seventh qualities');
  }
}
class Element{
  constructor(){this.innerHTML='';this.textContent='';this.value='';this.dataset={};this.hidden=false;this.disabled=false;this.className='';this.classList={add(){},remove(){},toggle(){return false;},contains(){return false;}};}
  addEventListener(){}setAttribute(){}focus(){}showModal(){}close(){}appendChild(){}remove(){}click(){}
}
const elements=new Map(),events={};
const document={querySelector(s){if(!elements.has(s))elements.set(s,new Element());return elements.get(s);},querySelectorAll(){return[];},addEventListener(n,fn){(events[n]??=[]).push(fn);},activeElement:{tagName:'BODY'},createElement(){return new Element();},body:new Element(),hidden:false};
const saved=new Map(),context={document,console,Math,Date,JSON,Number,String,Set,Map,Array,Object,Uint8Array,Blob,URL,Error,SyntaxError,Promise,location:{hash:'#home'},localStorage:{getItem(k){return saved.get(k)||null;},setItem(k,v){saved.set(k,v);}},setTimeout(){return 1;},clearTimeout(){},setInterval(){return 1;},clearInterval(){},requestAnimationFrame(){return 1;},cancelAnimationFrame(){},scrollTo(){},addEventListener(){}};
context.window=context;vm.createContext(context);
for(const file of ['theory.js','curriculum.js','app.js'])vm.runInContext(fs.readFileSync('./archive/v2/'+file,'utf8'),context,{filename:file});
const C=context.Curriculum,A=context.MusicaApp;
eq(C.modules.length,8,'eight modules');eq(C.lessons.length,64,'64 lessons');
eq(new Set(C.lessons.map(l=>l.id)).size,64,'unique lesson ids');
for(const mod of C.modules)eq(C.lessons.filter(l=>l.module===mod.id).length,8,'eight lessons each');
for(const l of C.lessons){
  ok(l.body.length===2&&l.body.join('').length>=100,'substantive lesson body '+l.id);
  ok(l.practice.length>=2&&l.formula&&l.example&&l.caution,'complete lesson structure '+l.id);
  eq(new Set(l.quiz.options).size,3,'distinct quiz options '+l.id);
  ok(l.quiz.options.includes(l.quiz.answer),'included answer');
}
const routes=['home','courses',...C.modules.map(m=>'courses/'+m.id),...C.lessons.map(l=>'lesson/'+l.id),'lab','lab/chord','lab/circle','rhythm','ear','ear/review','compose','journal','resources','settings'];
for(const r of routes){
  context.location.hash='#'+r;A.navigate();
  const html=elements.get('#content').innerHTML;
  ok(html.length>200,'route renders '+r);
  ok(!/\bundefined\b|\bNaN\b/.test(html),'no missing values '+r);
}
for(const mode of ['interval','chord','seventh','scale','reading']){
  A.setEarMode(mode);
  for(let i=0;i<60;i++){
    const q=A.makeEarQuestion();eq(new Set(q.options).size,4,'four unique choices');
    ok(q.options.includes(q.answer),'answer included');
    ok(q.notes.every(n=>Number.isFinite(n)&&n>=0&&n<=127),'playable question');
  }
}
const rhythm=A.getRhythm();rhythm.meter='6/8';rhythm.bpm=60;
eq(A.meterInfo().beats,2,'compound meter large beats');
eq(A.meterInfo().sub,3,'compound meter divisions');
ok(Math.abs(Array.from({length:6},(_,i)=>A.rhythmStepDuration(i)).reduce((a,b)=>a+b)-2)<1e-9,'6/8 at dotted quarter=60 is 2 seconds');
rhythm.meter='4/4';rhythm.sub=2;rhythm.swing=67;
ok(Math.abs(A.rhythmStepDuration(0)+A.rhythmStepDuration(1)-1)<1e-9,'swing preserves total beat');
ok(Math.abs(A.rhythmStepDuration(0)-.67)<1e-9,'swing first part');
const original=A.getState(),copy=A.sanitize(JSON.parse(JSON.stringify(original)));eq(copy,original,'backup roundtrip');
const tainted={...original,notes:{"__proto__":"bad","not-real":"bad","chords-1":"<script>user note</script>"},completed:['chords-1','invalid','chords-1'],sessions:[{date:'bad',seconds:Infinity}],history:[{date:'2026-10-06',correct:true,kind:'hacked'}],volume:100};
const clean=A.sanitize(tainted);eq(clean.completed,['chords-1'],'dedupe known ids');eq(Object.keys(clean.notes),['chords-1'],'notes whitelist');eq(clean.sessions,[],'invalid sessions');eq(clean.volume,.7,'volume bounded');
assert.throws(()=>A.sanitize({schema:999}));checks++;
const midi=A.midiBytes();eq(Buffer.from(midi.slice(0,4)).toString(),'MThd','MIDI header');eq(Buffer.from(midi.slice(14,18)).toString(),'MTrk','MIDI track');eq(Buffer.from(midi.slice(-3)).toString('hex'),'ff2f00','MIDI end marker');
const trackLength=(midi[18]<<24)+(midi[19]<<16)+(midi[20]<<8)+midi[21];eq(trackLength,midi.length-22,'MIDI track size');
const prog=A.getProgression();
for(const mode of ['major','minor'])for(const seventh of [false,true])for(const root of M.roots){
  Object.assign(prog,{mode,seventh,root});
  const voices=A.progressionVoicings(),chords=M.diatonic(root,mode,seventh);
  voices.forEach((v,i)=>eq([...new Set(v.map(n=>n%12))].sort(),[...new Set(chords[prog.degrees[i]].midi.map(n=>n%12))].sort(),'voice leading preserves chord'));
}
const offline=fs.readFileSync('./dist/musica-offline.html','utf8');
ok(!/<script[^>]+src=/.test(offline),'offline has no external scripts');
ok(!/<link[^>]+href="style.css"/.test(offline),'offline has inline styling');
ok(offline.includes('你正在使用完整離線版'),'offline self-contained download state');
for(const block of offline.matchAll(/<script>([\s\S]*?)<\/script>/g)){new vm.Script(block[1]);checks++;}
console.log('PASS: '+checks+' checks. Theory, 64 lessons, '+routes.length+' route renderings, randomized questions, rhythm timing, backup validation, voicing, MIDI, and offline bundle.');
console.log('Verification limit: lightweight DOM stubs, not a browser rendering or real audio playback test.');
