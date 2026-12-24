/* Image scores: measure-level timing, with editable regions; no note recognition. */
window.ScoreFollow=(()=>{
  let song,id,page,go,audio,regions=[],cursor=0,bpm=80,beats=4,running=false,editing=false,corner=null,clock=0,raf=0,timer=0,next=0,start=0,epoch=0,lastBar=-1;
  const $=s=>document.querySelector(s),key=()=>`musica-score-follow-${id}`;
  function save(){try{localStorage.setItem(key(),JSON.stringify({regions,bpm,beats}));}catch{}}
  function load(){let v;try{v=JSON.parse(localStorage.getItem(key()));}catch{}regions=v?.regions||song.bars||song.pages.map(()=>[]);bpm=v?.bpm||80;beats=v?.beats||4;cursor=0;}
  function list(){return regions.flatMap((rows,p)=>rows.map((r,i)=>({r,p,i})));}
  function stop(){epoch++;running=false;clearInterval(timer);cancelAnimationFrame(raf);audio?.stop();paint();}
  function paint(){
    const all=list(),index=Math.min(all.length-1,Math.max(0,Math.floor(cursor/beats))),item=all[index],beat=Math.floor(cursor%beats)+1;
    if($('#follow-status'))$('#follow-status').textContent=all.length?`小節 ${index+1} / ${all.length} · 第 ${beat} / ${beats} 拍`:'此頁尚無小節，請用「標記小節」框選。';
    if($('#follow-play')){$('#follow-play').textContent=running?'暫停':'開始跟拍';$('#follow-play').disabled=!all.length;}
    document.querySelectorAll('.follow-region').forEach(e=>{const active=Number(e.dataset.bar)===index;e.classList.toggle('current',active);e.style.setProperty('--progress',`${(cursor%beats)/beats*100}%`);});
    return item;
  }
  function tick(){if(!running)return;const t=audio.ctx.currentTime;cursor=Math.max(0,(t-start)*bpm/60);const all=list();if(cursor>=all.length*beats){cursor=0;stop();return;}
    const item=all[Math.floor(cursor/beats)];if(item&&item.p!==page){go(item.p);requestAnimationFrame(()=>$('.follow-region.current')?.scrollIntoView({block:'center',behavior:'smooth'}));}
    paint();const bar=Math.floor(cursor/beats);if(bar!==lastBar){lastBar=bar;const e=$('.follow-region.current');if(e){const r=e.getBoundingClientRect();if(r.top<100||r.bottom>innerHeight-50)e.scrollIntoView({block:'center',behavior:'smooth'});}}raf=requestAnimationFrame(tick);
  }
  async function play(){if(running){stop();return;}const token=++epoch;if(!await audio.init()||token!==epoch)return;
    audio.stop();running=true;start=audio.ctx.currentTime+.1-cursor*60/bpm;next=Math.ceil(cursor);const total=list().length*beats;
    function schedule(){while(next<total&&start+next*60/bpm<audio.ctx.currentTime+.12){const when=start+next*60/bpm;if(when>=audio.ctx.currentTime)audio.click(when,next%beats===0);next++;}}
    schedule();timer=setInterval(schedule,25);raf=requestAnimationFrame(tick);paint();
  }
  function overlays(){const layer=$('#follow-layer');if(!layer)return;let n=0;layer.innerHTML=regions.map((rows,p)=>rows.map(r=>{const index=n++;if(p!==page)return '';return `<button class="follow-region" data-bar="${index}" aria-label="從第 ${index+1} 小節開始" style="left:${r[0]*100}%;top:${r[1]*100}%;width:${r[2]*100}%;height:${r[3]*100}%"><span>${index+1}</span></button>`;}).join('')).join('');paint();}
  function mount(s,sid,p,changePage,adapter){
    if(id!==sid){stop();song=s;id=sid;load();}song=s;page=p;go=changePage;audio=adapter;
    const paper=$('.score-paper'),img=$('.score-image');if(!paper||!img)return;
    const controls=document.createElement('section');controls.className='card card-pad follow-controls';controls.innerHTML=`<div class="follow-actions"><button class="btn" id="follow-play">開始跟拍</button><button class="btn secondary" id="follow-reset">回到開頭</button><label class="field">速度 BPM<input id="follow-bpm" type="number" min="30" max="240" value="${bpm}"></label><label class="field">每小節拍數<select id="follow-beats">${[2,3,4,5,6,7,9,12].map(n=>`<option ${n===beats?'selected':''}>${n}</option>`).join('')}</select></label><button class="btn secondary" id="follow-edit" aria-pressed="${editing}">${editing?'完成標記':'標記小節'}</button><button class="btn secondary" id="follow-undo">刪除本頁最後標記</button></div><strong id="follow-status" role="status"></strong><p class="muted">小節跟拍：依設定拍數前進，並非逐音符辨識，也不偵測實際彈奏。預設 80 BPM、每小節 4 拍，請依譜調整。自動框線可能誤判，點選小節可重設起點；標記模式依序點小節左上角、右下角。反覆段落請手動點選起點。</p>`;
    paper.before(controls);const stage=document.createElement('div');stage.className='follow-stage';stage.style.width=img.style.width;img.style.width='100%';img.replaceWith(stage);stage.append(img);const layer=document.createElement('div');layer.id='follow-layer';stage.append(layer);overlays();
    $('#follow-play').onclick=play;$('#follow-reset').onclick=()=>{stop();cursor=0;go(0);};
    $('#follow-bpm').oninput=e=>{const value=Number(e.target.value);if(value>=30&&value<=240){stop();bpm=value;save();}};
    $('#follow-bpm').onchange=e=>{const value=Number(e.target.value);stop();bpm=Math.max(30,Math.min(240,value||80));e.target.value=bpm;save();};
    $('#follow-beats').onchange=e=>{stop();beats=Number(e.target.value);cursor=0;save();paint();};
    $('#follow-edit').onclick=()=>{stop();editing=!editing;corner=null;mountRefresh();};
    $('#follow-undo').onclick=()=>{stop();regions[page]?.pop();save();overlays();};
    function mountRefresh(){go(page);}
    layer.classList.toggle('editing',editing);layer.onclick=e=>{
      if(editing){const rect=stage.getBoundingClientRect(),point=[(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height];if(!corner){corner=point;$('#follow-status').textContent='請點此小節右下角';return;}
        const x=Math.min(corner[0],point[0]),y=Math.min(corner[1],point[1]),w=Math.abs(point[0]-corner[0]),h=Math.abs(point[1]-corner[1]);corner=null;if(w>.015&&h>.005){(regions[page]??=[]).push([x,y,w,h]);regions[page].sort((a,b)=>Math.abs(a[1]-b[1])<.015?a[0]-b[0]:a[1]-b[1]);save();overlays();}return;}
      const b=e.target.closest('[data-bar]');if(b){stop();cursor=Number(b.dataset.bar)*beats;paint();}
    };
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')stop();});
  document.addEventListener('click',e=>{if(e.target.closest('[data-action="stop-audio"]'))stop();});
  return {mount,stop};
})();
