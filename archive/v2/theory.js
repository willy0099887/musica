(function (global) {
  'use strict';
  const mod = (n,m) => ((n%m)+m)%m;
  const natural = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  const roots = ['C','C#','Db','D','Eb','E','F','F#','Gb','G','Ab','A','Bb','B','Cb'];
  const names = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
  const pretty = n => n.replace(/#/g,'♯').replace(/b/g,'♭');
  function pitch(n){n=n.replace(/♯/g,'#').replace(/♭/g,'b');return natural[n[0]]+[...n.slice(1)].reduce((a,c)=>a+(c==='#'?1:-1),0);}
  function pc(n){return mod(pitch(n),12);}
  function rootMidi(root,octave=4){return 12*(octave+1)+pitch(root);}
  function spell(root, semitone, degree) {
    const letter='CDEFGAB'[mod('CDEFGAB'.indexOf(root[0])+degree-1,7)];
    let difference = mod(pc(root)+semitone-natural[letter]+6,12)-6;
    return letter+(difference>0?'#'.repeat(difference):'b'.repeat(-difference));
  }
  const scales={
    major:{name:'大調 Ionian',intervals:[0,2,4,5,7,9,11],degrees:[1,2,3,4,5,6,7],formula:'1  2  3  4  5  6  7',desc:'明亮、穩定的七聲音階。半音落在 3–4 與 7–1。'},
    minor:{name:'自然小調 Aeolian',intervals:[0,2,3,5,7,8,10],degrees:[1,2,3,4,5,6,7],formula:'1  2  ♭3  4  5  ♭6  ♭7',desc:'與同主音大調比較，第三、六、七級降低半音。'},
    harmonic:{name:'和聲小調',intervals:[0,2,3,5,7,8,11],degrees:[1,2,3,4,5,6,7],formula:'1  2  ♭3  4  5  ♭6  7',desc:'自然小調升高第七級，讓屬和弦擁有導音。'},
    melodic:{name:'旋律小調（爵士形式）',intervals:[0,2,3,5,7,9,11],degrees:[1,2,3,4,5,6,7],formula:'1  2  ♭3  4  5  6  7',desc:'這裡上下行相同；古典慣例常以下行自然小調處理，仍須依作品判斷。'},
    dorian:{name:'Dorian 多利安',intervals:[0,2,3,5,7,9,10],degrees:[1,2,3,4,5,6,7],formula:'1  2  ♭3  4  5  6  ♭7',desc:'小三度與大六度，是這個調式的重要色彩。'},
    phrygian:{name:'Phrygian 弗里吉安',intervals:[0,1,3,5,7,8,10],degrees:[1,2,3,4,5,6,7],formula:'1  ♭2  ♭3  4  5  ♭6  ♭7',desc:'主音上方的半音帶來鮮明的緊張感。'},
    lydian:{name:'Lydian 利底安',intervals:[0,2,4,6,7,9,11],degrees:[1,2,3,4,5,6,7],formula:'1  2  3  ♯4  5  6  7',desc:'升四級使大調色彩變得開闊；持續主音有助於聽見差異。'},
    mixolydian:{name:'Mixolydian 混合利底安',intervals:[0,2,4,5,7,9,10],degrees:[1,2,3,4,5,6,7],formula:'1  2  3  4  5  6  ♭7',desc:'大三度配小七度，常見於藍調、搖滾與屬和聲。'},
    locrian:{name:'Locrian 洛克里安',intervals:[0,1,3,5,6,8,10],degrees:[1,2,3,4,5,6,7],formula:'1  ♭2  ♭3  4  ♭5  ♭6  ♭7',desc:'主音上構成減三和弦；比其他調式更難形成穩定的主音感。'},
    majorPent:{name:'大調五聲音階',intervals:[0,2,4,7,9],degrees:[1,2,3,5,6],formula:'1  2  3  5  6',desc:'省去大調的第四與第七級，適合旋律與即興起步。'},
    minorPent:{name:'小調五聲音階',intervals:[0,3,5,7,10],degrees:[1,3,4,5,7],formula:'1  ♭3  4  5  ♭7',desc:'吉他即興的重要材料；請讓句子落在當下和弦的合適音上。'},
    blues:{name:'小調藍調音階',intervals:[0,3,5,6,7,10],degrees:[1,3,4,5,5,7],formula:'1  ♭3  4  ♭5  5  ♭7',desc:'在小調五聲加入降五級，常作經過音；真正 blue notes 也包含連續音高變化。'},
    whole:{name:'全音音階',intervals:[0,2,4,6,8,10],degrees:[1,2,3,4,5,7],formula:'1  2  3  ♯4  ♯5  ♭7',desc:'每一格相隔全音。此處採便於對照屬和弦的拼法；等音拼法依語境可不同。'},
    diminished:{name:'半全減音階',intervals:[0,1,3,4,6,7,9,10],degrees:[1,2,3,3,4,5,6,7],formula:'1  ♭2  ♭3  3  ♯4  5  6  ♭7',desc:'半音、全音交替，常作屬和弦的色彩材料。八音音階的拼寫取決於和聲語境。'},
    chromatic:{name:'半音階',intervals:[0,1,2,3,4,5,6,7,8,9,10,11],degrees:[1,1,2,2,3,4,4,5,5,6,6,7],formula:'全部 12 個音級',desc:'依上行升音寫法展示；記譜時需要依旋律方向與和聲選擇升降記號。'}
  };
  const chords={
    major:{name:'大三和弦',symbol:'',intervals:[0,4,7],degrees:[1,3,5],formula:'1  3  5'},
    minor:{name:'小三和弦',symbol:'m',intervals:[0,3,7],degrees:[1,3,5],formula:'1  ♭3  5'},
    dim:{name:'減三和弦',symbol:'dim',intervals:[0,3,6],degrees:[1,3,5],formula:'1  ♭3  ♭5'},
    aug:{name:'增三和弦',symbol:'aug',intervals:[0,4,8],degrees:[1,3,5],formula:'1  3  ♯5'},
    sus2:{name:'掛二和弦',symbol:'sus2',intervals:[0,2,7],degrees:[1,2,5],formula:'1  2  5'},
    sus4:{name:'掛四和弦',symbol:'sus4',intervals:[0,5,7],degrees:[1,4,5],formula:'1  4  5'},
    power:{name:'五和弦 Power chord',symbol:'5',intervals:[0,7],degrees:[1,5],formula:'1  5'},
    maj7:{name:'大七和弦',symbol:'maj7',intervals:[0,4,7,11],degrees:[1,3,5,7],formula:'1  3  5  7'},
    min7:{name:'小七和弦',symbol:'m7',intervals:[0,3,7,10],degrees:[1,3,5,7],formula:'1  ♭3  5  ♭7'},
    dom7:{name:'屬七和弦',symbol:'7',intervals:[0,4,7,10],degrees:[1,3,5,7],formula:'1  3  5  ♭7'},
    halfDim:{name:'半減七和弦',symbol:'m7♭5',intervals:[0,3,6,10],degrees:[1,3,5,7],formula:'1  ♭3  ♭5  ♭7'},
    dim7:{name:'減七和弦',symbol:'dim7',intervals:[0,3,6,9],degrees:[1,3,5,7],formula:'1  ♭3  ♭5  ♭♭7'},
    minMaj7:{name:'小大七和弦',symbol:'m(maj7)',intervals:[0,3,7,11],degrees:[1,3,5,7],formula:'1  ♭3  5  7'},
    add9:{name:'加九和弦',symbol:'add9',intervals:[0,4,7,14],degrees:[1,3,5,9],formula:'1  3  5  9'},
    maj9:{name:'大九和弦',symbol:'maj9',intervals:[0,4,7,11,14],degrees:[1,3,5,7,9],formula:'1  3  5  7  9'},
    min9:{name:'小九和弦',symbol:'m9',intervals:[0,3,7,10,14],degrees:[1,3,5,7,9],formula:'1  ♭3  5  ♭7  9'},
    dom9:{name:'屬九和弦',symbol:'9',intervals:[0,4,7,10,14],degrees:[1,3,5,7,9],formula:'1  3  5  ♭7  9'},
    six:{name:'大六和弦',symbol:'6',intervals:[0,4,7,9],degrees:[1,3,5,6],formula:'1  3  5  6'},
    sevenFlat9:{name:'屬七降九和弦',symbol:'7(♭9)',intervals:[0,4,7,10,13],degrees:[1,3,5,7,9],formula:'1  3  5  ♭7  ♭9'},
    sevenSharp11:{name:'屬七升十一和弦',symbol:'7(♯11)',intervals:[0,4,7,10,18],degrees:[1,3,5,7,11],formula:'1  3  5  ♭7  ♯11'},
    thirteen:{name:'屬十三（常見省略配置）',symbol:'13',intervals:[0,4,10,14,21],degrees:[1,3,7,9,13],formula:'1  3  ♭7  9  13'}
  };
  function notes(root, type, kind='scale'){const obj=(kind==='scale'?scales:chords)[type];return obj.intervals.map((v,i)=>spell(root,v,obj.degrees[i]));}
  function midi(root, type, kind='scale', octave=4, inv=0){const base=rootMidi(root,octave);let out=(kind==='scale'?scales:chords)[type].intervals.map(v=>base+v);for(let i=0;i<inv;i++){let n=out.shift();while(n<=out[out.length-1])n+=12;out.push(n);}return out;}
  function diatonic(root, mode='major', seventh=false){
    const s=scales[mode], ns=notes(root,mode);
    return s.intervals.map((v,i)=>{
      const ints=[0,2,4,...(seventh?[6]:[])].map(k=>s.intervals[(i+k)%7]+12*Math.floor((i+k)/7)-v);
      const quality=Object.keys(chords).find(k=>JSON.stringify(chords[k].intervals)===JSON.stringify(ints))||'major';
      const symbol=ns[i]+chords[quality].symbol;
      return {root:ns[i],quality,symbol,intervals:ints,midi:ints.map(n=>rootMidi(ns[i],3)+n)};
    });
  }
  const intervals=['純一度','小二度','大二度','小三度','大三度','純四度','三全音','純五度','小六度','大六度','小七度','大七度','純八度'];
  const api={mod,roots,names,pc,pitch,rootMidi,pretty,spell,scales,chords,notes,midi,diatonic,intervals};
  if(typeof module!=='undefined')module.exports=api;
  global.Music=api;
})(typeof window==='undefined'?globalThis:window);
