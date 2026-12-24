(function(){
  'use strict';
  const M=window.Music, C=window.Curriculum, $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths={
    home:'M3 10l9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z M9 21v-8h6v8',
    book:'M3 4h6c2 0 3 1 3 2 0-1 1-2 3-2h6v15h-6c-2 0-3 1-3 2-1-1-2-2-4-2H3z M12 6v15',
    piano:'M3 5h18v15H3z M8 12v8 M13 12v8 M18 12v8 M7 5v7h3V5 M14 5v7h3V5',
    rhythm:'M7 21h10L13 3h-2z M5 21h14 M12 15l6-8 M10 17h4',
    ear:'M8 15c-3-2-3-7 0-10s8-2 10 1c3 5-1 8-3 10-1 1-1 5-4 5-2 0-3-1-3-3 M10 11c-2-4 4-5 4-1 0 2-3 2-3 4',
    chord:'M4 3v18 M9 3v18 M14 3v18 M19 3v18 M3 7h18 M3 12h18 M3 17h18 M7 7h4 M12 12h4 M17 17h4',
    circle:'M12 3a9 9 0 1 0 9 9 M12 3v5 M21 12h-5 M12 21v-5 M3 12h5 M16 3h5v5 M21 3l-6 6',
    guitar:'M15 7l5-5 2 2-5 5 M16 8l-5 5 M8 10c-2-3-7 1-5 4-4 4 1 9 5 7 4-1 6-4 3-7 3-1 4-5 1-6z M7 16h.01',
    pen:'M12 20H4v-8 M8 16l2-6L19 1l4 4-9 9z M17 3l4 4',
    note:'M9 18V5l11-2v13 M9 8l11-2 M9 18c0 4-7 4-7 1s7-4 7-1 M20 16c0 4-7 4-7 1s7-4 7-1',
    calendar:'M4 5h16v16H4z M8 2v6 M16 2v6 M4 11h16',
    flame:'M12 2c4 6-1 7 2 10 1-2 3-3 3-5 8 11-2 19-9 13-6-5 2-10 4-18z',
    clock:'M12 8v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
    play:'M7 4l14 8-14 8z',arrow:'M4 12h16 M14 6l6 6-6 6',
    bookmark:'M6 3h12v18l-6-4-6 4z',
    check:'M5 12l4 4L20 5',
    volume:'M11 5L6 9H3v6h3l5 4z M15 8a6 6 0 0 1 0 8 M18 5a10 10 0 0 1 0 14',
    muted:'M11 5L6 9H3v6h3l5 4z M16 9l5 6 M21 9l-5 6',
    settings:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6',
    globe:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M3 12h18 M12 3c-5 4-5 14 0 18 5-4 5-14 0-18'
  };
  const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[n]||paths.note)+'"/></svg>';
  const key='musica-progress-v1';
  const initial=()=>({schema:1,completed:[],bookmarks:[],notes:{},dailyNotes:{},sessions:[],history:[],mistakes:[],completedDates:{},lastLesson:'foundations-1',volume:.35,muted:false,savedRhythm:null,savedProgression:null});
  let storageProblem=false;
  function sanitize(raw,strict=false){
    if(!raw||typeof raw!=='object'||raw.schema!==1)throw new Error('不支援這份資料格式，請選擇音序匯出的 JSON 備份。');
    const base=initial(), ids=new Set(C.lessons.map(l=>l.id));
    for(const k of ['completed','bookmarks','mistakes'])base[k]=[...new Set((Array.isArray(raw[k])?raw[k]:[]).filter(x=>ids.has(x)))];
    for(const k of ['notes','dailyNotes'])if(raw[k]&&typeof raw[k]==='object')for(const [id,value] of Object.entries(raw[k]))if(typeof value==='string'&&(k==='notes'?ids.has(id):/^\d{4}-\d{2}-\d{2}$/.test(id)))base[k][id]=value.slice(0,50000);
    if(raw.completedDates&&typeof raw.completedDates==='object')for(const [id,d] of Object.entries(raw.completedDates))if(ids.has(id)&&/^\d{4}-\d{2}-\d{2}$/.test(d))base.completedDates[id]=d;
    base.sessions=(Array.isArray(raw.sessions)?raw.sessions:[]).filter(s=>s&&typeof s.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s.date)&&Number.isFinite(s.seconds)&&s.seconds>=0&&s.seconds<=86400).slice(-10000).map(s=>({date:s.date,seconds:s.seconds}));
    base.history=(Array.isArray(raw.history)?raw.history:[]).filter(h=>h&&typeof h.correct==='boolean'&&typeof h.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(h.date)).slice(-10000).map(h=>({date:h.date,correct:h.correct,kind:['lesson','ear','reading','review'].includes(h.kind)?h.kind:'ear',lessonId:ids.has(h.lessonId)?h.lessonId:undefined}));
    base.lastLesson=ids.has(raw.lastLesson)?raw.lastLesson:'foundations-1';
    base.volume=Number.isFinite(raw.volume)?Math.min(.7,Math.max(0,raw.volume)):.35;
    base.muted=raw.muted===true;
    if(raw.savedRhythm&&typeof raw.savedRhythm==='object'){const r=raw.savedRhythm;if(['4/4','3/4','2/4','5/4','6/8','9/8','12/8'].includes(r.meter)&&[1,2,3,4].includes(r.sub)&&Number.isFinite(r.bpm)&&Array.isArray(r.pattern)&&r.pattern.every(x=>typeof x==='boolean'))base.savedRhythm={meter:r.meter,sub:r.sub,bpm:Math.max(30,Math.min(240,r.bpm)),swing:Math.max(50,Math.min(75,Number(r.swing)||50)),pattern:r.pattern.slice(0,24),click:r.click!==false};}
    if(raw.savedProgression&&M.roots.includes(raw.savedProgression.root)&&['major','minor'].includes(raw.savedProgression.mode)&&Array.isArray(raw.savedProgression.degrees)&&raw.savedProgression.degrees.length===4&&raw.savedProgression.degrees.every(n=>Number.isInteger(n)&&n>=0&&n<7))base.savedProgression={root:raw.savedProgression.root,mode:raw.savedProgression.mode,degrees:raw.savedProgression.degrees,seventh:!!raw.savedProgression.seventh,bpm:Math.max(40,Math.min(180,Number(raw.savedProgression.bpm)||80)),bars:raw.savedProgression.bars===2?2:1,smooth:raw.savedProgression.smooth!==false};
    return base;
  }
  let state;
  try{state=localStorage.getItem(key)?sanitize(JSON.parse(localStorage.getItem(key))):initial();}catch(e){state=initial();storageProblem=true;}
  function save(){try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{storageProblem=true;toast('紀錄暫時無法儲存，請到「資料備份」匯出本次內容。');return false;}}
  function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toast.timeout);toast.timeout=setTimeout(()=>$('#toast').classList.remove('visible'),3400);}
  const option=(value,label,current)=>'<option value="'+esc(value)+'"'+(String(value)===String(current)?' selected':'')+'>'+esc(label)+'</option>';
  const rootOptions=r=>M.roots.map(n=>option(n,M.pretty(n),r)).join('');
  const heading=(en,title,desc,extra='')=>'<div class="page-heading"><div><div class="eyebrow">'+en+'</div><h1>'+title+'</h1><p>'+desc+'</p></div>'+extra+'</div>';
  const getLesson=id=>C.lessons.find(l=>l.id===id);
  const getModule=id=>C.modules.find(m=>m.id===id);
  let route=[],courseFilter='all',courseQuery='',earMode='interval',earDifficulty='beginner',earDirection='up',earQuestion=null,reviewQuestion=null;
  let explorer={kind:'scale',root:'C',scale:'major',chord:'maj7',inv:0,instrument:'piano',tuning:'standard',degrees:false,drone:false};
  let rhythm=state.savedRhythm||{meter:'4/4',sub:4,bpm:66,swing:50,pattern:Array.from({length:16},(_,i)=>i%4===0),click:true};
  let progression=state.savedProgression||{root:'C',mode:'major',degrees:[0,4,5,3],seventh:false,bpm:80,bars:1,smooth:true};
  let questionAnswered=false,lessonAnswered=false,taps=[];
  const navItems=[['home','學習總覽','home'],['courses','樂理學習地圖','book','64'],['lab','聲音實驗室','piano'],['rhythm','節奏練習室','rhythm'],['ear','聽力與視譜','ear'],['compose','和弦創作台','chord'],['scores','我的樂譜','book',String((window.MusicaSongs||[]).length)],['journal','我的學習筆記','pen'],['resources','延伸閱讀','globe']];
  function renderNav(){
    $('#nav').innerHTML=navItems.map((n,i)=>(i===2?'<div class="nav-label">PRACTICE & EXPLORE</div>':i===6?'<div class="nav-label">MY COLLECTION</div>':'')+'<a href="#'+n[0]+'" class="nav-item '+((route[0]===n[0]||(route[0]==='lesson'&&n[0]==='courses'))?'active':'')+'">'+icon(n[2])+n[1]+(n[3]?'<span class="nav-count">'+n[3]+'</span>':'')+'</a>').join('');
    $('#page-label').textContent=(navItems.find(n=>n[0]===route[0])||['','課程閱讀'])[1];
    if(route[0]==='settings')$('#page-label').textContent='資料備份與設定';
  }
  function navigate(){
    route=location.hash.slice(1).split('/');if(!route[0])route=['home'];
    window.ScoreFollow?.stop();Audio.stop();questionAnswered=false;lessonAnswered=false;earQuestion=null;reviewQuestion=null;
    $('#sidebar').classList.remove('open');$('#menu-toggle').setAttribute('aria-expanded','false');
    renderNav();
    const renderers={home:renderHome,courses:renderCourses,lesson:renderLesson,lab:renderLab,rhythm:renderRhythm,ear:renderEar,compose:renderCompose,journal:renderJournal,resources:renderResources,scores:renderScores,settings:renderSettings};
    (renderers[route[0]]||renderHome)();
    syncVolumeControls();
    window.scrollTo({top:0,behavior:'instant'});
    document.title=($('#page-label').textContent||'練習室')+'｜音序 MUSICA';
  }
  function heroArt(){
    return '<svg viewBox="0 0 440 300" role="img" aria-label="琴鍵、聲波與音符的音樂插畫"><defs><pattern id="art-lines" width="440" height="15" patternUnits="userSpaceOnUse"><path d="M0 14h440" stroke="#ccd6bf" stroke-width=".8"/></pattern><filter id="art-shadow"><feDropShadow dx="0" dy="9" stdDeviation="7" flood-color="#7d906e" flood-opacity=".17"/></filter></defs><circle cx="278" cy="117" r="87" fill="#dbe5c0"/><circle cx="278" cy="117" r="65" fill="none" stroke="#bfd099"/><circle cx="278" cy="117" r="45" fill="none" stroke="#bfd099"/><circle cx="278" cy="117" r="23" fill="#bccd97"/><circle cx="278" cy="117" r="5" fill="#e8ecdf"/><path d="M35 112h370M35 125h370M35 138h370M35 151h370M35 164h370" stroke="#b4c29e" stroke-width="1" opacity=".6"/><g transform="translate(61 120) rotate(-12 147 58)" filter="url(#art-shadow)"><rect x="-5" y="-8" width="292" height="111" rx="11" fill="#253e36"/><rect width="282" height="95" rx="5" fill="#fffdf2"/><path d="M35 0v95M70 0v95M105 0v95M140 0v95M175 0v95M210 0v95M245 0v95" stroke="#c9cdbc"/><g fill="#293e35"><rect x="25" width="22" height="59" rx="3"/><rect x="60" width="22" height="59" rx="3"/><rect x="129" width="22" height="59" rx="3"/><rect x="164" width="22" height="59" rx="3"/><rect x="199" width="22" height="59" rx="3"/></g><rect x="106" y="61" width="33" height="32" fill="#dceaa7"/><circle cx="122" cy="79" r="4" fill="#6f8651"/></g><g fill="#bd603d"><ellipse cx="91" cy="76" rx="13" ry="9" transform="rotate(-20 91 76)"/><path d="M101 74V34l30-7v39h-3V37l-24 6v31z"/><ellipse cx="119" cy="69" rx="12" ry="8" transform="rotate(-20 119 69)"/><circle cx="365" cy="210" r="7"/></g><path d="M339 207q22-52 50-13" stroke="#879c6c" fill="none" stroke-width="2"/><text x="184" y="79" font-family="Georgia" font-size="14" fill="#7e9166" transform="rotate(-12 184 79)">C — E — G</text><path d="M59 221l-8 8M53 220l7 9M335 48v12M329 54h12" stroke="#819769" stroke-width="1.5"/><circle cx="56" cy="78" r="3" fill="#b9ca91"/></svg>';
  }
  function stats(){
    const active=new Set([...state.sessions.map(s=>s.date),...state.history.map(s=>s.date),...Object.values(state.completedDates)]);
    const h=state.history.filter(h=>h.kind==='ear'||h.kind==='reading'),correct=h.filter(h=>h.correct).length;
    return {active,minutes:Math.floor(state.sessions.reduce((s,x)=>s+x.seconds,0)/60),accuracy:h.length?Math.round(correct/h.length*100):null,questions:h.length};
  }
  function renderHome(){
    const s=stats(),done=state.completed.length,next=getLesson(state.lastLesson)&&!state.completed.includes(state.lastLesson)?getLesson(state.lastLesson):C.lessons.find(l=>!state.completed.includes(l.id))||C.lessons[0],mod=getModule(next.module);
    const day=new Date().toLocaleDateString('zh-TW',{month:'long',day:'numeric',weekday:'long'});
    const tools=[['lab','piano','音階與和弦','讓抽象的音程，成為聽得到的關係。','SOUND LAB'],['rhythm','rhythm','節奏與拍子','從穩定脈動，到自由的節奏。','FIND YOUR GROOVE'],['ear','ear','訓練你的耳朵','聽見差異，建立真正的音樂直覺。','EAR TRAINING']];
    $('#content').innerHTML=heading('YOUR MUSICAL JOURNEY','今天，聽見更多一點。','不急著學完。讓每一次練習，都離音樂更近。','<div class="date-label">'+icon('calendar')+day+'</div>')+
      '<section class="hero"><div class="hero-copy"><div class="eyebrow">FROM UNDERSTANDING TO EXPRESSION</div><h2>從第一個音，<br>到<em>一輩子的音樂。</em></h2><p>64 個單元，一張持續探索的地圖。<br>把樂理讀懂，也把它彈出來、聽進去。</p><div class="hero-actions"><a href="#lesson/'+next.id+'" class="btn">'+icon('play')+(done?'繼續我的學習':'開始第一個單元')+'</a><a href="#courses" class="text-link">探索學習地圖 ↗</a></div></div><div class="hero-art">'+heroArt()+'<span class="hero-note">LISTEN. UNDERSTAND. CREATE.</span></div></section>'+
      '<div class="stats-strip">'+[
        ['book',done,'/ 64','已完成的學習單元'],['clock',s.minutes,'分鐘','累積專注練習'],['flame',s.active.size,'天','留下音樂的日子'],['ear',s.accuracy===null?'—':s.accuracy,'%','聽力與視譜正確率']
      ].map(x=>'<div class="stat-card"><span class="stat-icon">'+icon(x[0])+'</span><div><div class="stat-number">'+x[1]+'<span class="stat-unit">'+x[2]+'</span></div><div class="stat-caption">'+x[3]+'</div></div></div>').join('')+'</div>'+
      '<div class="dashboard-grid"><div><div class="section-title"><h2>接續你的旅程<span class="small-label">CONTINUE LEARNING</span></h2><a href="#courses" class="text-link">全部課程 ↗</a></div><div class="card journey-card"><div class="lesson-art">'+String(C.modules.indexOf(mod)+1).padStart(2,'0')+'</div><div class="journey-info"><span class="pill">'+mod.name+'</span><h3>'+next.title+'</h3><p>單元 '+next.index+' / 8 · 建議練習 '+next.minutes+' 分鐘</p><div class="progress-track"><div class="progress-fill" style="width:'+done/64*100+'%"></div></div><div class="progress-caption"><span>每一步都算數</span><span>'+done+' / 64</span></div></div><a href="#lesson/'+next.id+'" class="btn secondary small" aria-label="開始'+next.title+'">→</a></div>'+
      '<div class="section-title"><h2>讓音樂發生<span class="small-label">YOUR PRACTICE TOOLS</span></h2></div><div class="tool-grid">'+tools.map(t=>'<a href="#'+t[0]+'" class="card tool-card"><div class="tool-card-icon">'+icon(t[1])+'</div><h3>'+t[2]+'</h3><p>'+t[3]+'</p><div class="tool-card-foot"><span>'+t[4]+'</span><span>↗</span></div></a>').join('')+'</div></div>'+
      '<div class="dashboard-side"><div class="section-title"><h2>今日的小練習</h2><span class="pill outline">20 MIN</span></div><section class="card daily-card"><div class="section-title"><h3>給音樂 20 分鐘</h3><span class="small-label">DAILY RITUAL</span></div>'+[['rhythm','喚醒節奏感','5 分鐘 · 用 66 BPM 找到脈動'],['lesson/'+next.id,'理解一個新概念','10 分鐘 · '+next.title],['ear','用耳朵記住它','5 分鐘 · 聽辨，然後唱出來']].map((x,i)=>'<a class="daily-step" href="#'+x[0]+'"><span class="step-number">'+(i+1)+'</span><div><strong>'+x[1]+'</strong><small>'+x[2]+'</small></div><span>↗</span></a>').join('')+'</section><div class="card quote-card"><blockquote>「不只知道下一個音在哪裡，<br>也知道，為什麼想走向它。」</blockquote><small>你的耳朵，是最重要的老師。</small></div></div></div>'+
      (storageProblem?'<div class="caution">目前瀏覽器的儲存功能受限。練習後請匯出資料，避免離開頁面後遺失。</div>':'');
  }
  function lessonRow(l){
    return '<a class="lesson-row" href="#lesson/'+l.id+'"><span class="lesson-index">'+String(l.index).padStart(2,'0')+'</span><span>'+esc(l.title)+'</span><span class="lesson-time">'+l.minutes+' 分</span><span class="'+(state.completed.includes(l.id)?'complete-dot':'row-arrow')+'">'+(state.completed.includes(l.id)?'✓':'↗')+'</span></a>';
  }
  function renderCourses(){
    if(route[1]&&C.modules.some(m=>m.id===route[1]))courseFilter=route[1];
    $('#content').innerHTML=heading('THE LEARNING ATLAS','一張地圖，走向更多可能。','8 大主題 · 64 個實作單元 · 從任何你感興趣的地方開始。')+
    '<div class="path-note"><strong>第一次來？</strong> 建議從「基本語言 → 節奏 → 音階 → 和弦」開始，再把和聲帶進吉他與創作。已經有基礎，可以直接跳到需要的單元。</div>'+
    '<div class="filter-bar"><input class="search-input" id="course-search" type="search" value="'+esc(courseQuery)+'" placeholder="搜尋課程、概念、英文關鍵字" aria-label="搜尋課程">'+[['all','全部課程'],['unfinished','尚未完成'],['bookmarks','我的收藏'],...C.modules.map(m=>[m.id,m.name])].map(x=>'<button class="chip '+(courseFilter===x[0]?'active':'')+'" data-action="course-filter" data-value="'+x[0]+'">'+x[1]+'</button>').join('')+'</div><div id="course-results"></div>';
    renderCourseResults();
  }
  function matches(l,q){return (l.title+' '+l.lead+' '+l.body.join(' ')+' '+l.formula+' '+getModule(l.module).en).toLowerCase().includes(q.toLowerCase());}
  function renderCourseResults(){
    const list=C.lessons.filter(l=>(courseFilter==='all'||courseFilter==='unfinished'&&!state.completed.includes(l.id)||courseFilter==='bookmarks'&&state.bookmarks.includes(l.id)||l.module===courseFilter)&&matches(l,courseQuery));
    $('#course-results').innerHTML=list.length?'<div class="course-grid">'+C.modules.map((m,i)=>{const ls=list.filter(l=>l.module===m.id);return ls.length?'<section class="card course-module"><div class="module-header"><span class="module-index">'+String(i+1).padStart(2,'0')+'</span><div><h3>'+m.name+'</h3><p>'+m.desc+'</p></div><span class="pill outline">'+state.completed.filter(id=>id.startsWith(m.id+'-')).length+'/8</span></div>'+ls.map(lessonRow).join('')+'</section>':'';}).join('')+'</div>':'<div class="empty"><h3>這裡還沒有符合的單元</h3><p>試試其他關鍵字，或切換至全部課程。</p></div>';
  }
  function renderLesson(){
    const l=getLesson(route[1]);if(!l){$('#content').innerHTML='<div class="empty">找不到這個單元。<a class="btn" href="#courses">返回課程</a></div>';return;}
    const mod=getModule(l.module),index=C.lessons.indexOf(l),done=state.completed.includes(l.id),bookmarked=state.bookmarks.includes(l.id);
    state.lastLesson=l.id;save();
    const choices=shuffle([...l.quiz.options]);
    $('#content').innerHTML='<div class="note-meta"><a href="#courses">← 學習地圖</a><span>/</span><a href="#courses/'+mod.id+'">'+mod.name+'</a><span>/</span><span>'+l.index+' / 8</span></div><div class="reading-layout"><article class="card lesson-content"><div class="eyebrow">'+mod.en+' / '+String(l.index).padStart(2,'0')+'</div><h1>'+esc(l.title)+'</h1><div class="note-meta"><span class="pill">'+mod.level+'</span><span>建議閱讀與練習 '+l.minutes+' 分鐘</span></div><p class="lead">'+esc(l.lead)+'</p><h2>理解這個概念</h2>'+l.body.map(p=>'<p>'+esc(p)+'</p>').join('')+'<div class="formula">'+esc(l.formula)+'</div><div class="example-box"><strong>放進音樂裡 · A CONCRETE EXAMPLE</strong><p>'+esc(l.example)+'</p></div><h2>現在，讓它發生</h2><ol class="practice-list">'+l.practice.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ol><div class="lesson-tools"><a class="btn secondary" href="#'+mod.tool+'">'+icon(mod.icon)+'打開對應練習工具 ↗</a><a class="btn secondary" href="#ear">聽力與視譜練習</a></div><div class="caution"><strong>容易忽略的地方</strong><br>'+esc(l.caution)+'</div><div class="quiz-card"><div class="eyebrow">A QUICK CHECK</div><h3>'+esc(l.quiz.question)+'</h3><div class="choices">'+choices.map(o=>'<button class="choice" data-action="lesson-answer" data-answer="'+esc(o)+'">'+esc(o)+'</button>').join('')+'</div><div class="feedback" id="lesson-feedback" aria-live="polite">先想一想，再選出你的答案。</div></div><p class="source-note">本單元為音序的原創教學整理。延伸教材與不同理論的適用範圍，請見<a href="#resources">閱讀來源</a>。可從瀏覽器列印保存本頁。</p><div class="lesson-nav">'+(index>0?'<a href="#lesson/'+C.lessons[index-1].id+'" class="btn secondary">← 上一單元</a>':'<span></span>')+'<button class="btn" data-action="lesson-complete">'+(done?'✓ 已完成 · 取消標記':'我已完成這個單元 ✓')+'</button>'+(index<C.lessons.length-1?'<a href="#lesson/'+C.lessons[index+1].id+'" class="btn secondary">下一單元 →</a>':'<a href="#compose" class="btn secondary">開始創作 →</a>')+'</div></article><aside class="lesson-aside"><section class="card"><h3>你的學習腳印</h3><div class="roadmap">'+C.lessons.filter(x=>x.module===l.module).map(x=>'<a href="#lesson/'+x.id+'" class="'+(state.completed.includes(x.id)?'done':x.id===l.id?'current':'')+'" title="'+esc(x.title)+'"></a>').join('')+'</div><p class="muted" style="font-size:11px">這個主題已完成 '+state.completed.filter(id=>id.startsWith(mod.id+'-')).length+' / 8</p><button class="btn secondary small" data-action="bookmark">'+icon('bookmark')+(bookmarked?'已收藏 · 取消收藏':'收藏這個單元')+'</button></section><section class="card"><h3>用自己的話記住它</h3><textarea class="note-input" id="lesson-note" maxlength="50000" placeholder="我今天理解了什麼？可以用在哪首歌？" aria-label="此單元的私人筆記">'+esc(state.notes[l.id]||'')+'</textarea><div class="note-saved" id="note-status">自動保存在此瀏覽器，可在資料備份頁匯出。</div></section><section class="card"><h3>把理解留在聲音裡</h3><p class="muted" style="font-size:11px">看懂之後，試著不看畫面解釋一次，再用樂器或聲音工具驗證。</p><a href="#journal" class="text-link">打開練習日誌 ↗</a></section></aside></div>';
  }
  function shuffle(array){for(let i=array.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[array[i],array[j]]=[array[j],array[i]];}return array;}
  function recordAnswer(correct,kind,lessonId){
    state.history.push({date:today(),correct,kind,lessonId});state.history=state.history.slice(-10000);
    if(lessonId){if(correct)state.mistakes=state.mistakes.filter(id=>id!==lessonId);else if(!state.mistakes.includes(lessonId))state.mistakes.push(lessonId);}
    save();
  }
  const Audio={
    ctx:null,master:null,active:[],scheduler:null,raf:null,queue:[],endTimer:null,epoch:0,mode:null,
    async init(){
      try{if(!this.ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('no audio');this.ctx=new AC();this.master=this.ctx.createGain();this.master.gain.value=state.muted?0:state.volume;this.master.connect(this.ctx.destination);}if(this.ctx.state==='suspended')await this.ctx.resume();return true;}catch{toast('瀏覽器暫時無法播放聲音，請確認音訊權限或更換支援 Web Audio 的瀏覽器。');return false;}
    },
    tone(midi,time,duration=.45,gain=.22,type='triangle'){
      const ctx=this.ctx;if(!ctx)return;
      const osc=ctx.createOscillator(),env=ctx.createGain();osc.type=type;osc.frequency.value=440*Math.pow(2,(midi-69)/12);env.gain.setValueAtTime(0,time);env.gain.linearRampToValueAtTime(gain,time+.012);env.gain.exponentialRampToValueAtTime(Math.max(.004,gain*.25),time+Math.max(.025,duration*.55));env.gain.exponentialRampToValueAtTime(.0001,time+duration+.09);osc.connect(env);env.connect(this.master);osc.start(time);osc.stop(time+duration+.1);
      this.active.push(osc);osc.onended=()=>{osc.disconnect();env.disconnect();this.active=this.active.filter(x=>x!==osc);};
    },
    click(time,strong=false,pattern=false){this.tone(pattern?76:(strong?91:84),time,.035,pattern?.35:.17,pattern?'triangle':'sine');},
    stop(){
      this.epoch++;if(this.scheduler)clearInterval(this.scheduler);this.scheduler=null;if(this.raf)cancelAnimationFrame(this.raf);this.raf=null;clearTimeout(this.endTimer);this.queue=[];for(const n of this.active){try{n.stop();}catch{}}this.active=[];this.mode=null;$('#audio-bar').hidden=true;
      $$('.rhythm-step.playing,.progression-slot.playing').forEach(e=>e.classList.remove('playing'));$$('.beat-light.on').forEach(e=>e.classList.remove('on'));
      $$('[data-action="rhythm-play"]').forEach(e=>e.textContent='開始練習 ▶');$$('[data-action="progression-play"]').forEach(e=>e.textContent='循環播放 ▶');
    },
    label(text){$('#audio-description').textContent=text;$('#audio-bar').hidden=false;},
    async sequence(notes,{together=false,spacing=.38,duration=.6,drone=null,label='聲音示範'}={}){
      this.stop();const epoch=this.epoch;if(!await this.init()||epoch!==this.epoch)return;
      const t=this.ctx.currentTime+.04;notes.forEach((n,i)=>this.tone(n,t+(together?0:i*spacing),duration,together?.17:.27));
      const total=(together?0:(notes.length-1)*spacing)+duration+.15;
      if(drone!==null)this.tone(drone,t,total,.09,'sine');
      this.label(label);this.endTimer=setTimeout(()=>{if(epoch===this.epoch){$('#audio-bar').hidden=true;this.mode=null;}},(total+.1)*1000);
    },
    animate(callback){
      const tick=()=>{if(!this.ctx)return;while(this.queue.length&&this.queue[0].time<=this.ctx.currentTime){callback(this.queue.shift());}if(this.scheduler)this.raf=requestAnimationFrame(tick);};this.raf=requestAnimationFrame(tick);
    }
  };
  function volumePercent(){return Math.round(state.volume/.7*100);}
  function volumeLabel(){return state.muted?'靜音':volumePercent()+'%';}
  function volumeRange(label){return '<input class="volume" type="range" min="0" max="100" step="1" value="'+volumePercent()+'" aria-label="'+label+'" aria-valuetext="'+volumePercent()+'%'+(state.muted?'，目前靜音':'')+'">';}
  function syncVolumeControls(){
    $$('.volume').forEach(input=>{input.value=volumePercent();input.setAttribute('aria-valuetext',volumePercent()+'%'+(state.muted?'，目前靜音':''));});
    $$('.volume-value').forEach(output=>output.textContent=volumeLabel());
    const button=$('[data-action="toggle-mute"]');
    button.innerHTML=icon(state.muted||state.volume===0?'muted':'volume');
    button.setAttribute('aria-pressed',String(state.muted));
    button.title=state.muted?'取消靜音，恢復 '+volumePercent()+'% 音量':'靜音';
  }
  function applyVolume(){
    if(Audio.master){const now=Audio.ctx.currentTime;Audio.master.gain.cancelScheduledValues(now);Audio.master.gain.setTargetAtTime(state.muted?0:state.volume,now,.02);}
    syncVolumeControls();
  }
  function degreeLabel(semi,degree){const base=[0,2,4,5,7,9,11][(degree-1)%7]+12*Math.floor((degree-1)/7),d=semi-base;return (d<0?'♭'.repeat(-d):'♯'.repeat(d))+degree;}
  function pianoHTML(selected,root){
    const pcs=selected.map(M.pc), whites=[];for(let n=60;n<=84;n++)if([0,2,4,5,7,9,11].includes(n%12))whites.push(n);
    const label=n=>M.pretty(selected.find(x=>M.pc(x)===n%12)||M.names[n%12]);
    let html=whites.map(n=>'<button class="piano-key white '+(pcs.includes(n%12)?'selected ':'')+(M.pc(root)===n%12?'root':'')+'" data-action="note" data-midi="'+n+'" aria-label="播放 '+label(n)+(Math.floor((n-M.pitch(label(n)))/12)-1)+'">'+label(n)+'</button>').join('');
    for(let n=61;n<84;n++)if(![0,2,4,5,7,9,11].includes(n%12)){const before=whites.filter(x=>x<n).length;html+='<button class="piano-key black '+(pcs.includes(n%12)?'selected ':'')+(M.pc(root)===n%12?'root':'')+'" style="left:'+(before/whites.length*100-1.85)+'%" data-action="note" data-midi="'+n+'" aria-label="播放 '+label(n)+(Math.floor((n-M.pitch(label(n)))/12)-1)+'">'+label(n)+'</button>';}
    return '<div class="piano-wrap"><div class="piano">'+html+'</div></div><div class="instrument-hint"><span>點琴鍵即可發聲 · 淺綠為所選音級 · 圓點標示根音</span><span>C4 — C6 · 所有八度的同名音一起標示</span></div>';
  }
  function fretboardHTML(selected,root,obj){
    const tunings={standard:[64,59,55,50,45,40],dropd:[64,59,55,50,45,38],bass:[43,38,33,28]},tuning=tunings[explorer.tuning];
    let html='<div class="fret-label">弦／格</div>'+Array.from({length:13},(_,f)=>'<div class="fret-label">'+f+'</div>').join('');
    tuning.forEach((open,string)=>{
      html+='<div class="fret-string">'+(string+1)+' · '+M.pretty(M.names[open%12])+'</div>';
      for(let f=0;f<=12;f++){const midi=open+f,idx=selected.findIndex(n=>M.pc(n)===midi%12),isRoot=midi%12===M.pc(root);html+='<div class="fret-cell '+(f===0?'nut ':'')+([3,5,7,9,12].includes(f)&&string===2?'marker':'')+'"><button data-action="note" data-midi="'+midi+'" aria-label="第 '+(string+1)+' 弦第 '+f+' 格 '+M.pretty(M.names[midi%12])+'" class="'+(idx>=0?'fret-note '+(isRoot?'tonic':''):'fret-empty')+'">'+(idx>=0?(explorer.degrees?degreeLabel(obj.intervals[idx],obj.degrees[idx]):M.pretty(selected[idx])):'')+'</button></div>';}
    });
    return '<div class="fretboard-wrap"><div class="fretboard">'+html+'</div></div><div class="instrument-hint"><span>上方是第 1 弦（最細弦）· 左側 0 格為空弦 · 點任一格可播放</span><span>顯示全指板音級位置，不代表這些音要同時按下。</span></div>';
  }
  function renderLab(){
    const tab=route[1]||'scale';explorer.kind=tab==='chord'?'chord':'scale';
    $('#content').innerHTML=heading('THE SOUND LAB','把樂理，變成聽得見的聲音。','換一個音、換一種色彩。在琴鍵與指板之間，找到相同的關係。')+'<div class="tabs"><a class="tab '+(tab==='scale'?'active':'')+'" href="#lab/scale">音階探索</a><a class="tab '+(tab==='chord'?'active':'')+'" href="#lab/chord">和弦字典</a><a class="tab '+(tab==='circle'?'active':'')+'" href="#lab/circle">五度圈</a></div><div id="lab-body"></div>';
    if(tab==='circle'){renderCircle();return;}renderExplorer();
  }
  function renderExplorer(){
    const kind=explorer.kind,obj=(kind==='scale'?M.scales:M.chords)[explorer[kind]],ns=M.notes(explorer.root,explorer[kind],kind);
    if(explorer.inv>=obj.intervals.length)explorer.inv=0;
    const choices=kind==='scale'?M.scales:M.chords;
    $('#lab-body').innerHTML='<section class="card lab-main"><div class="control-row"><label class="field">主音 / 根音<select id="lab-root">'+rootOptions(explorer.root)+'</select></label><label class="field grow">'+(kind==='scale'?'音階 / 調式':'和弦類型')+'<select id="lab-type">'+Object.entries(choices).map(([k,v])=>option(k,v.name,explorer[kind])).join('')+'</select></label>'+(kind==='chord'?'<label class="field">低音配置<select id="lab-inversion">'+obj.intervals.map((_,i)=>option(i,i===0?'原位':i<4?'第 '+i+' 轉位':'第 '+(i+1)+' 個和弦音置低音',explorer.inv)).join('')+'</select></label>':'')+'<div class="volume-control"><span>音量</span>'+volumeRange('音量')+'<span class="volume-value" aria-hidden="true">'+volumeLabel()+'</span></div></div><div class="lab-title-row"><div><h2>'+M.pretty(explorer.root)+(kind==='chord'?M.chords[explorer.chord].symbol:'')+' <span style="font-size:17px;font-family:inherit">'+obj.name+'</span></h2><p>'+(obj.desc||'先聽整體色彩，再播放琶音，辨認每個和弦音的角色。')+'</p></div><span class="pill">'+obj.intervals.length+' 個音</span></div><div class="formula">'+obj.formula+'</div><div class="degree-line">'+ns.map((n,i)=>'<button class="note-badge" data-action="note" data-midi="'+(M.rootMidi(explorer.root,4)+obj.intervals[i])+'" aria-label="播放 '+M.pretty(n)+'"><b>'+M.pretty(n)+'</b><small>'+degreeLabel(obj.intervals[i],obj.degrees[i])+'</small></button>').join('')+'</div><div class="control-row"><button class="btn" data-action="lab-play">'+icon('play')+(kind==='scale'?'播放音階':'播放和弦')+'</button><button class="btn secondary" data-action="lab-arpeggio">'+(kind==='scale'?'上行＋下行':'逐音播放')+'</button>'+(kind==='scale'?'<label class="inline-switch"><input type="checkbox" id="lab-drone" '+(explorer.drone?'checked':'')+'> 加入主音持續音</label>':'<span class="muted" style="font-size:11px">最低音：'+M.pretty(ns[explorer.inv])+' · '+(explorer.inv?'使用所選音置於低音的開放排列':'根音在低音')+'</span>')+'</div><hr class="lab-divider"><div class="control-row"><div class="tabs" style="margin:0"><button class="tab '+(explorer.instrument==='piano'?'active':'')+'" data-action="instrument" data-value="piano">鋼琴鍵盤</button><button class="tab '+(explorer.instrument==='guitar'?'active':'')+'" data-action="instrument" data-value="guitar">吉他 / Bass 指板</button></div>'+(explorer.instrument==='guitar'?'<label class="field">調弦<select id="lab-tuning">'+option('standard','吉他標準調弦',explorer.tuning)+option('dropd','吉他 Drop D',explorer.tuning)+option('bass','四弦 Bass',explorer.tuning)+'</select></label><label class="inline-switch"><input type="checkbox" id="lab-degrees" '+(explorer.degrees?'checked':'')+'> 顯示級數</label>':'')+'</div>'+(explorer.instrument==='piano'?pianoHTML(ns,explorer.root):fretboardHTML(ns,explorer.root,obj))+'</section><div class="info-grid"><div class="info-card"><h3>01 · 先唱，再按</h3><p>先想像下一個音，再按鍵核對。讓眼睛、耳朵和手慢慢接上。</p></div><div class="info-card"><h3>02 · 一次改一個條件</h3><p>保留主音只換類型，最容易聽到大、小三度或升降級數的差別。</p></div><div class="info-card"><h3>03 · 名稱與聲音都有意義</h3><p>例如 Cdim7 的七音是 B♭♭，與 A 等音；工具保留理論上的音名拼寫。</p></div></div>';
  }
  function circleSVG(){
    const keys=['C','G','D','A','E','B','F#','Db','Ab','Eb','Bb','F'],point=(r,a)=>[220+r*Math.cos(a),220+r*Math.sin(a)];
    let svg='<svg class="circle-svg" viewBox="0 0 440 440" role="group" aria-label="互動五度圈">';
    keys.forEach((k,i)=>{
      const start=(-105+i*30)*Math.PI/180,end=start+Math.PI/6,a=point(197,start),b=point(197,end),c=point(139,end),d=point(139,start),t=point(167,(start+end)/2),minor=point(112,(start+end)/2);
      svg+='<g class="circle-key '+(k===explorer.root?'active':'')+'" tabindex="0" role="button" data-action="circle-key" data-value="'+k+'" aria-label="'+M.pretty(k)+' 大調"><path class="circle-segment" d="M'+a+' A197 197 0 0 1 '+b+' L'+c+' A139 139 0 0 0 '+d+' Z"/><text x="'+t[0]+'" y="'+t[1]+'" font-size="23">'+M.pretty(k)+'</text></g><text x="'+minor[0]+'" y="'+minor[1]+'" text-anchor="middle" dominant-baseline="middle" font-family="Georgia" font-size="14" fill="#899979">'+M.pretty(M.spell(k,9,6))+'m</text>';
    });
    svg+='<circle cx="220" cy="220" r="75" fill="#edf1e3"/><text x="220" y="213" text-anchor="middle" font-family="Georgia" font-size="31" fill="#344b38">'+M.pretty(explorer.root)+'</text><text x="220" y="239" text-anchor="middle" font-size="10" fill="#86947a">CIRCLE OF FIFTHS</text></svg>';return svg;
  }
  function renderCircle(){
    if(!['C','G','D','A','E','B','F#','Db','Ab','Eb','Bb','F'].includes(explorer.root))explorer.root='C';
    const root=explorer.root,relative=M.spell(root,9,6),signs={C:0,G:1,D:2,A:3,E:4,B:5,'F#':6,Db:-5,Ab:-4,Eb:-3,Bb:-2,F:-1}[root],symbol=signs>0?'♯':'♭',count=Math.abs(signs),signature=signs===0?'沒有升降記號':(signs>0?['F','C','G','D','A','E','B']:['B','E','A','D','G','C','F']).slice(0,count).map(n=>n+symbol).join(' · '),chords=M.diatonic(root);
    $('#lab-body').innerHTML='<section class="card lab-main"><div class="circle-layout">'+circleSVG()+'<div><div class="eyebrow">ONE KEY, MANY CONNECTIONS</div><h2 style="font:36px Georgia,serif">'+M.pretty(root)+' <span style="font:20px sans-serif">大調</span></h2><div class="degree-line"><span class="note-badge"><small>關係小調</small><b>'+M.pretty(relative)+'m</b></span><span class="note-badge"><small>調號</small><b>'+count+(count?symbol:'')+'</b></span></div><p class="muted" style="font-size:13px">'+signature+'</p><p style="font-size:13px;line-height:2">外圈是大調，內圈是共享調號的關係小調。順時針走一格，主音上行純五度；相鄰兩個調通常只差一個調號。</p><div class="lesson-tools"><button class="btn" data-action="circle-scale">聽這個大調 ▶</button><button class="btn secondary" data-action="circle-compose">用這個調創作 ↗</button></div><p class="muted" style="font-size:10px">底部以 F♯／D♭ 銜接，採常見的等音調簡寫；不是把所有等音調同時列出。</p></div></div><hr class="lab-divider"><h3>這個調裡的七個三和弦</h3><div class="diatonic-row">'+chords.map((c,i)=>'<button class="degree-card" data-action="diatonic-play" data-root="'+esc(c.root)+'" data-quality="'+c.quality+'"><small>'+['I','ii','iii','IV','V','vi','vii°'][i]+'</small><strong>'+M.pretty(c.symbol)+'</strong><small>'+M.chords[c.quality].name+'</small></button>').join('')+'</div><p class="muted" style="font-size:11px">點和弦聽聲音。大調第七級的七和弦是半減七，並非全減七。</p></section>';
  }
  function meterInfo(meter=rhythm.meter){const n=Number(meter.split('/')[0]),compound=meter.endsWith('/8');return {beats:compound?n/3:n,compound,sub:compound?3:rhythm.sub,unit:compound?'附點四分音符':'四分音符'};}
  function normalizeRhythm(){
    const inf=meterInfo(),length=inf.beats*inf.sub;if(rhythm.pattern.length!==length)rhythm.pattern=Array.from({length},(_,i)=>i%inf.sub===0);
  }
  function renderRhythm(){
    normalizeRhythm();const inf=meterInfo();
    $('#content').innerHTML=heading('FIND YOUR GROOVE','穩住脈動，讓節奏自由。','點選起音位置、跟著播放練習；空白的時間，也要在心裡數完。')+
    '<section class="card lab-main"><div class="rhythm-panel"><div class="tempo-control"><div><div class="eyebrow">TEMPO</div><div class="bpm-display"><span id="bpm-value">'+rhythm.bpm+'</span><small>BPM</small></div><p class="muted" style="font-size:10px;margin:12px 0 0">'+inf.unit+'＝每分鐘 '+rhythm.bpm+' 拍</p></div><div class="tempo-buttons"><button class="icon-button" data-action="tempo-step" data-value="-1" aria-label="慢一拍">−</button><label class="field"><input type="number" id="bpm-number" min="30" max="240" value="'+rhythm.bpm+'" aria-label="BPM 速度"></label><button class="icon-button" data-action="tempo-step" data-value="1" aria-label="快一拍">+</button></div><input type="range" id="bpm-range" min="30" max="240" value="'+rhythm.bpm+'" aria-label="拖曳調整速度"><button class="tap-button" data-action="tap-tempo">點擊測速 TAP</button><div class="beat-lights">'+Array.from({length:inf.beats},(_,i)=>'<span class="beat-light" data-beat="'+i+'" aria-label="第 '+(i+1)+' 拍"></span>').join('')+'</div><button class="btn" data-action="rhythm-play">開始練習 ▶</button></div><div><div class="control-row"><label class="field">拍號<select id="rhythm-meter">'+['4/4','3/4','2/4','5/4','6/8','9/8','12/8'].map(x=>option(x,x,rhythm.meter)).join('')+'</select></label><label class="field">每個大拍的細分<select id="rhythm-sub" '+(inf.compound?'disabled':'')+'>'+[1,2,3,4].map(x=>option(x,{1:'1 · 四分音符',2:'2 · 八分音符',3:inf.compound?'3 · 八分音符（三等分）':'3 · 八分三連音',4:'4 · 十六分音符'}[x],inf.sub)).join('')+'</select></label><label class="inline-switch"><input type="checkbox" id="rhythm-click" '+(rhythm.click?'checked':'')+'>大拍節拍器</label></div><div class="note-meta"><span class="pill">'+inf.beats+' 大拍 × '+inf.sub+' 細分</span><span>綠色＝起音 · 空格＝不起音</span></div><div id="rhythm-grid"></div><div class="control-row"><label class="field" style="min-width:200px">Swing <span id="swing-value">'+(inf.sub===2?rhythm.swing:50)+'%（50% 為直拍，67% 約 2:1）</span><input type="range" id="rhythm-swing" min="50" max="75" value="'+rhythm.swing+'" '+(inf.sub!==2?'disabled':'')+' aria-label="Swing 比例"></label><button class="btn secondary small" data-action="rhythm-clear">全部清空</button><button class="btn secondary small" data-action="rhythm-save">儲存這個節奏</button></div><div class="presets">'+[['quarters','每拍起音'],['offbeat','反拍'],['dotted','附點起音'],['sixteenth','1 · & · a'],['all','全部細分']].map(x=>'<button class="chip" data-action="rhythm-preset" data-value="'+x[0]+'">'+x[1]+'</button>').join('')+'</div><div class="caution"><strong>起音格 ≠ 完整樂譜</strong><br>這裡精確呈現「何時起音」。附點、延音與休止的實際長度，仍要依你的譜決定；未勾選的位置不會另外發音。</div><p class="rhythm-help">'+(inf.compound?rhythm.meter+' 以附點四分音符作大拍，每大拍三個八分音符；不是把每個八分音符都叫一拍。':'十六分細分讀作 1 e & a；& 是第三格，a／ah 是第四格。三連音讀作 1 la li。')+'</p></div></div></section><div class="info-grid"><div class="info-card"><h3>01 · 嘴巴數，腳踩拍</h3><p>讓腳維持大拍，嘴巴數所有細分，雙手只演奏指定起音。</p></div><div class="info-card"><h3>02 · 從你能控制的速度開始</h3><p>先連續穩定 60 秒，再增加速度。錯誤密集時，縮短練習片段。</p></div><div class="info-card"><h3>03 · 留在前景練習</h3><p>音訊以精確時鐘排程；切到背景或螢幕鎖定時會停止，避免瀏覽器節流造成不規則播放。</p></div></div>';
    renderRhythmGrid();
  }
  function renderRhythmGrid(){
    const inf=meterInfo(),labels=inf.sub===4?['','e','&','a']:inf.sub===3?['','la','li']:['','&'],columns=Math.min(rhythm.pattern.length,inf.sub===3?6:inf.sub*2);
    $('#rhythm-grid').innerHTML='<div class="rhythm-grid" style="grid-template-columns:repeat('+columns+',minmax(0,1fr))">'+rhythm.pattern.map((hit,i)=>'<button class="rhythm-step '+(hit?'hit ':'')+(i%inf.sub===0?'strong':'')+'" data-action="rhythm-step" data-index="'+i+'" aria-pressed="'+hit+'" aria-label="第 '+(Math.floor(i/inf.sub)+1)+' 拍第 '+(i%inf.sub+1)+' 格"><span>'+(i%inf.sub===0?Math.floor(i/inf.sub)+1:labels[i%inf.sub])+'</span><span class="step-dot"></span></button>').join('')+'</div>';
  }
  function rhythmStepDuration(index){
    const inf=meterInfo(),beat=60/rhythm.bpm;if(inf.sub===2)return beat*(index%2===0?rhythm.swing/100:1-rhythm.swing/100);return beat/inf.sub;
  }
  async function startRhythm(){
    if(Audio.mode==='rhythm'){Audio.stop();return;}Audio.stop();const epoch=Audio.epoch;if(!await Audio.init()||epoch!==Audio.epoch)return;
    let next=Audio.ctx.currentTime+.06,index=0;Audio.mode='rhythm';Audio.label(rhythm.meter+' · '+rhythm.bpm+' BPM · 節奏練習');$('[data-action="rhythm-play"]').textContent='停止練習 ■';
    const schedule=()=>{while(next<Audio.ctx.currentTime+.13){const inf=meterInfo();if(rhythm.click&&index%inf.sub===0)Audio.click(next,index===0);if(rhythm.pattern[index])Audio.click(next+.002,false,true);Audio.queue.push({time:next,index,beat:Math.floor(index/inf.sub)});next+=rhythmStepDuration(index);index=(index+1)%rhythm.pattern.length;}};
    schedule();Audio.scheduler=setInterval(schedule,25);Audio.animate(e=>{$$('.rhythm-step.playing').forEach(x=>x.classList.remove('playing'));$('.rhythm-step[data-index="'+e.index+'"]')?.classList.add('playing');$$('.beat-light').forEach((x,i)=>x.classList.toggle('on',i===e.beat));});
  }
  function makeEarQuestion(){
    let answer,options,notes,together=false,meta='';
    const root=48+Math.floor(Math.random()*18);
    if(earMode==='interval'){
      const set=earDifficulty==='beginner'?[0,3,4,5,7,12]:Array.from({length:13},(_,i)=>i),interval=shuffle([...set])[0];answer=M.intervals[interval];options=shuffle(set.filter(n=>n!==interval)).slice(0,3).map(n=>M.intervals[n]);notes=[root,root+(earDirection==='down'?-interval:interval)];together=earDirection==='harmonic';meta=interval+' 個半音';
    }else if(earMode==='chord'||earMode==='seventh'){
      const set=earMode==='chord'?['major','minor','dim','aug']:['maj7','min7','dom7','halfDim','dim7','minMaj7'];const type=shuffle([...set])[0];answer=M.chords[type].name;options=shuffle(set.filter(x=>x!==type)).slice(0,3).map(x=>M.chords[x].name);notes=M.chords[type].intervals.map(n=>root+n);together=true;meta=M.chords[type].formula;
    }else if(earMode==='scale'){
      const set=earDifficulty==='beginner'?['major','minor','majorPent','minorPent']:['major','minor','harmonic','melodic','dorian','phrygian','lydian','mixolydian'];const type=shuffle([...set])[0];answer=M.scales[type].name;options=shuffle(set.filter(x=>x!==type)).slice(0,3).map(x=>M.scales[x].name);notes=[...M.scales[type].intervals,12].map(n=>root+n);meta=M.scales[type].formula;
    }else if(earMode==='reading'){
      const bass=earDifficulty==='advanced',step=(bass?14:28)+Math.floor(Math.random()*15),letter='CDEFGAB'[step%7],octave=Math.floor(step/7);
      answer=letter+octave;const all=Array.from({length:15},(_,i)=>{const n=i+(bass?14:28);return 'CDEFGAB'[n%7]+Math.floor(n/7);});options=shuffle(all.filter(x=>x!==answer)).slice(0,3);notes=[12*(octave+1)+M.pc(letter)];meta=bass?'低音譜號':'高音譜號';return {answer,options:shuffle([answer,...options]),notes,together:false,meta,step,bass,played:true};
    }
    return {answer,options:shuffle([answer,...options]),notes,together,meta,played:false};
  }
  function staffSVG(step,bass){
    const bottom=bass?18:30,y=116-(step-bottom)*8,x=195,lines=[52,68,84,100,116];
    let svg='<svg class="staff-svg" viewBox="0 0 380 175" role="img" aria-label="'+(bass?'低音':'高音')+'譜號上的音符，請辨認音名與八度">'+lines.map(y=>'<path d="M40 '+y+'h290" stroke="#809175" stroke-width="1"/>').join('');
    if(bass)svg+='<path d="M66 73c0-18 33-20 32 0 0 18-20 34-34 38 16-10 27-21 27-36 0-10-7-17-17-9 12-2 12 13 2 13-6 0-10-4-10-6z" fill="#314a3c"/><circle cx="107" cy="60" r="3" fill="#314a3c"/><circle cx="107" cy="77" r="3" fill="#314a3c"/>';
    else svg+='<text x="59" y="117" font-family="Bravura,Segoe UI Symbol,Noto Music,serif" font-size="88" fill="#314a3c">𝄞</text>';
    if(y>=132)for(let n=132;n<=y;n+=16)svg+='<path d="M179 '+n+'h33" stroke="#64795a" stroke-width="1.4"/>';
    if(y<=36)for(let n=36;n>=y;n-=16)svg+='<path d="M179 '+n+'h33" stroke="#64795a" stroke-width="1.4"/>';
    svg+='<ellipse cx="'+x+'" cy="'+y+'" rx="11" ry="7.5" fill="#243f32" transform="rotate(-18 '+x+' '+y+')"/><path d="M'+(y<84?185:205)+' '+y+'v'+(y<84?45:-45)+'" stroke="#243f32" stroke-width="2"/></svg>';
    return svg;
  }
  function renderEar(){
    if(route[1]==='review')earMode='review';
    $('#content').innerHTML=heading('LISTEN FIRST','讓耳朵，也讀懂音樂。','先聽、再判斷。答題之後，把正確的聲音唱一次。')+
      '<div class="filter-bar">'+[['interval','音程聽辨'],['chord','三和弦'],['seventh','七和弦'],['scale','音階色彩'],['reading','五線譜辨音'],['review','樂理錯題複習']].map(x=>'<button class="chip '+(earMode===x[0]?'active':'')+'" data-action="ear-mode" data-value="'+x[0]+'">'+x[1]+'</button>').join('')+'</div><div id="ear-body"></div>';
    if(earMode==='review'){renderReview();return;}
    if(!earQuestion)earQuestion=makeEarQuestion();renderEarBody();
  }
  function renderEarBody(){
    const q=earQuestion,s=stats(),history=state.history.filter(h=>h.kind==='ear'||h.kind==='reading'),correct=history.filter(h=>h.correct).length;
    $('#ear-body').innerHTML='<div class="quiz-layout"><section class="card ear-stage"><div class="control-row" style="justify-content:center">'+(['interval','scale','reading'].includes(earMode)?'<label class="field">'+(earMode==='reading'?'譜號':'範圍')+'<select id="ear-difficulty">'+option('beginner',earMode==='reading'?'高音譜號 · C4–C6':'入門',earDifficulty)+option('advanced',earMode==='reading'?'低音譜號 · C2–C4':'進階',earDifficulty)+'</select></label>':'')+(earMode==='interval'?'<label class="field">發聲方式<select id="ear-direction">'+[['up','旋律音程 · 上行'],['down','旋律音程 · 下行'],['harmonic','和聲音程 · 同時']].map(x=>option(x[0],x[1],earDirection)).join('')+'</select></label>':'')+'</div>'+
      (earMode==='reading'?staffSVG(q.step,q.bass):'<div class="ear-symbol">'+icon('ear')+'</div>')+'<h2>'+(earMode==='reading'?'這個音的音名與八度是？':'這次，你聽見了什麼？')+'</h2><p>'+(earMode==='reading'?'以科學音高記號表示，中央 C 是 C4。':'點播放聽聲音，可以重播；答案會在你作答後顯示。')+'</p><div class="ear-actions">'+(earMode==='reading'?'':'<button class="btn" data-action="ear-play">'+icon('play')+(q.played?'再聽一次':'播放題目')+'</button>')+'<button class="btn secondary" data-action="ear-next">換一題 →</button></div><div class="choices" id="ear-choices">'+q.options.map(o=>'<button class="choice" data-action="ear-answer" data-answer="'+esc(o)+'" '+(!q.played?'disabled':'')+'>'+esc(o)+'</button>').join('')+'</div><div class="feedback" id="ear-feedback" aria-live="polite">'+(q.played?'選出你認為正確的答案。':'聽過題目後，就可以選擇答案。')+'</div><button class="btn secondary small" data-action="ear-reveal" style="margin-top:16px">不確定，顯示答案</button></section><aside><section class="card card-pad"><h3>每一次聆聽，都會留下痕跡</h3><div class="score-row"><div class="score-item"><strong>'+history.length+'</strong><span>累積作答</span></div><div class="score-item"><strong>'+correct+'</strong><span>答對題數</span></div><div class="score-item"><strong>'+(s.accuracy===null?'—':s.accuracy+'%')+'</strong><span>正確率</span></div></div><p class="muted" style="font-size:12px;line-height:2">題目會更換起始音，避免只記固定音高。聽辨使用合成音與原位和弦；練穩後，再到真實歌曲中找相同關係。</p><a href="#lesson/ear-2" class="text-link">先看聽辨方法 ↗</a></section><div class="card quote-card"><blockquote>先把兩種聲音的差別聽清楚，<br>再慢慢增加選項。</blockquote><small>答題是練習，不是評價你的音樂天分。</small></div></aside></div>';
  }
  function renderReview(){
    const pool=state.mistakes.map(getLesson).filter(Boolean);
    if(!pool.length){$('#ear-body').innerHTML='<div class="empty"><h3>目前沒有待複習的錯題</h3><p>課程中的自我檢查答錯後會收進這裡。你也可以直接從課程開始。</p><a class="btn" href="#courses">打開學習地圖</a></div>';return;}
    reviewQuestion=shuffle([...pool])[0];const l=reviewQuestion;questionAnswered=false;
    $('#ear-body').innerHTML='<section class="card lesson-content" style="max-width:800px"><div class="eyebrow">REVIEW · '+pool.length+' 個待複習概念</div><h2>'+esc(l.quiz.question)+'</h2><div class="choices">'+shuffle([...l.quiz.options]).map(o=>'<button class="choice" data-action="review-answer" data-answer="'+esc(o)+'">'+esc(o)+'</button>').join('')+'</div><div class="feedback" id="review-feedback" aria-live="polite">答對會從待複習清單移除，之後仍可回課程重練。</div><div class="lesson-nav"><a class="btn secondary" href="#lesson/'+l.id+'">回到這個單元</a><button class="btn" data-action="review-next">下一個概念 →</button></div></section>';
  }
  function progressionChords(){return M.diatonic(progression.root,progression.mode,progression.seventh);}
  function progressionVoicings(){
    const chords=progressionChords(),base=progression.degrees.map(i=>chords[i].midi);
    if(!progression.smooth)return base;
    const result=[base[0]];
    for(let i=1;i<base.length;i++){
      const prev=result[i-1];let best=base[i],score=Infinity;
      for(let inv=0;inv<base[i].length;inv++)for(const shift of [-12,0,12]){
        const v=base[i].map((n,j)=>n+(j<inv?12:0)+shift).sort((a,b)=>a-b);if(v[0]<43||v.at(-1)>84)continue;
        const cost=v.reduce((sum,n,j)=>sum+Math.abs(n-prev[j]),0);if(cost<score){score=cost;best=v;}
      }result.push(best);
    }return result;
  }
  function renderCompose(){
    const chords=progressionChords(),roman=progression.mode==='major'?['I','ii','iii','IV','V','vi','vii°']:['i','ii°','♭III','iv','v','♭VI','♭VII'],voicings=progressionVoicings();
    $('#content').innerHTML=heading('MAKE SOMETHING YOURS','四個和弦，一個新的開始。','選擇級數、聽見聲部的流動，再把自己的旋律放進去。')+'<section class="card lab-main"><div class="control-row"><label class="field">主音<select id="compose-root">'+rootOptions(progression.root)+'</select></label><label class="field">調性<select id="compose-mode">'+option('major','大調',progression.mode)+option('minor','自然小調',progression.mode)+'</select></label><label class="field">和弦<select id="compose-seventh">'+option('no','三和弦',progression.seventh?'yes':'no')+option('yes','七和弦',progression.seventh?'yes':'no')+'</select></label><label class="field">速度 · ♩ BPM<input id="compose-bpm" type="number" min="40" max="180" value="'+progression.bpm+'"></label><label class="field">每個和弦<select id="compose-bars">'+option(1,'1 小節 · 4 拍',progression.bars)+option(2,'2 小節 · 8 拍',progression.bars)+'</select></label></div><div class="filter-bar">'+[['pop','流行 · I–V–vi–IV'],['ballad','抒情 · vi–IV–I–V'],['jazz','爵士 · ii–V–I–I'],['minor','小調 · i–♭VI–♭III–♭VII']].map(x=>'<button class="chip" data-action="compose-preset" data-value="'+x[0]+'">'+x[1]+'</button>').join('')+'</div><div class="progression-slots">'+progression.degrees.map((idx,i)=>{const c=chords[idx];return '<div class="progression-slot" data-slot="'+i+'"><small>CHORD 0'+(i+1)+'</small><h3>'+M.pretty(c.symbol)+'</h3><select data-compose-slot="'+i+'" aria-label="第 '+(i+1)+' 個和弦">'+chords.map((c,j)=>option(j,roman[j]+' · '+M.pretty(c.symbol),idx)).join('')+'</select><p style="font-size:10px;margin:12px 0 8px">'+M.notes(c.root,c.quality,'chord').map(M.pretty).join(' · ')+'</p><button data-action="compose-one" data-index="'+i+'">聽這個配置 ▷</button><div class="muted" style="font-size:9px;margin-top:7px">配置最低音 '+M.pretty(M.names[voicings[i][0]%12])+'</div></div>';}).join('')+'</div><div class="control-row"><button class="btn" data-action="progression-play">循環播放 ▶</button><button class="btn secondary" data-action="progression-save">儲存進行</button><button class="btn secondary" data-action="progression-export">下載 MIDI</button><label class="inline-switch"><input type="checkbox" id="compose-smooth" '+(progression.smooth?'checked':'')+'> 內聲部就近連接</label></div><div class="caution">和弦符號顯示根音與性質；開啟「就近連接」會調整上方和弦配置，另有根音低音支撐。自然小調模式使用調內 v，若要練 V7→i，請到和弦字典比較屬七與主小和弦。</div></section><div class="info-grid"><div class="info-card"><h3>只用三個音</h3><p>在同一進行上，用三個音寫問句與答句。試著讓句尾落在當下和弦音。</p></div><div class="info-card"><h3>聽一條聲部</h3><p>先唱低音，再找相鄰和弦的共同音。少量音符移動，也能帶出完整的和聲方向。</p></div><div class="info-card"><h3>帶回你的音樂軟體</h3><p>MIDI 包含目前四個和弦、所選配置與根音低音；匯入 DAW 後可自由換音色與編排。</p></div></div>';
  }
  async function startProgression(){
    if(Audio.mode==='progression'){Audio.stop();return;}Audio.stop();const epoch=Audio.epoch;if(!await Audio.init()||epoch!==Audio.epoch)return;
    const chords=progressionChords(),voices=progressionVoicings(),beat=60/progression.bpm,total=4*progression.bars;let next=Audio.ctx.currentTime+.08,index=0,beatIndex=0;
    Audio.mode='progression';Audio.label(M.pretty(progression.root)+' · '+progression.bpm+' BPM · 和弦循環');$('[data-action="progression-play"]').textContent='停止播放 ■';
    const schedule=()=>{while(next<Audio.ctx.currentTime+.13){if(beatIndex===0){voices[index].forEach(n=>Audio.tone(n,next,total*beat*.86,.16));Audio.tone(36+M.pc(chords[progression.degrees[index]].root),next,total*beat*.82,.22,'sine');Audio.queue.push({time:next,index});}Audio.click(next,beatIndex%4===0);next+=beat;beatIndex++;if(beatIndex>=total){beatIndex=0;index=(index+1)%4;}}};
    schedule();Audio.scheduler=setInterval(schedule,25);Audio.animate(e=>{$$('.progression-slot').forEach((el,i)=>el.classList.toggle('playing',i===e.index));});
  }
  function midiBytes(){
    const ppq=480,track=[],write=(delta,bytes)=>{const v=[];let n=delta;v.unshift(n&127);while(n>>=7)v.unshift((n&127)|128);track.push(...v,...bytes);},tempo=Math.round(60000000/progression.bpm);
    write(0,[255,81,3,(tempo>>16)&255,(tempo>>8)&255,tempo&255]);write(0,[255,88,4,4,2,24,8]);write(0,[192,0]);
    const voices=progressionVoicings(),chords=progressionChords(),length=ppq*4*progression.bars;
    voices.forEach((v,i)=>{const ns=[36+M.pc(chords[progression.degrees[i]].root),...v];ns.forEach(n=>write(0,[144,n,76]));ns.forEach((n,j)=>write(j===0?length:0,[128,n,0]));});
    write(0,[255,47,0]);const n=track.length;return new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,ppq>>8,ppq&255,77,84,114,107,(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255,...track]);
  }
  const practiceTimer={remaining:900,running:false,started:0,ends:0,handle:null};
  function timerText(){const n=Math.max(0,Math.ceil(practiceTimer.remaining));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
  function logSession(seconds){if(seconds<1)return;state.sessions.push({date:today(),seconds:Math.round(seconds)});state.sessions=state.sessions.slice(-10000);save();}
  function pauseTimer(finished=false){
    if(!practiceTimer.running)return;
    const elapsed=Math.min((Date.now()-practiceTimer.started)/1000,(practiceTimer.ends-practiceTimer.started)/1000);
    logSession(elapsed);practiceTimer.remaining=Math.max(0,(practiceTimer.ends-Date.now())/1000);practiceTimer.running=false;clearInterval(practiceTimer.handle);
    if(finished)toast('這段練習完成了。寫一句今天的新發現吧。');if(route[0]==='journal')renderJournal();
  }
  function startTimer(){
    if(practiceTimer.running){pauseTimer();return;}if(practiceTimer.remaining<=0)practiceTimer.remaining=900;
    practiceTimer.started=Date.now();practiceTimer.ends=Date.now()+practiceTimer.remaining*1000;practiceTimer.running=true;
    practiceTimer.handle=setInterval(()=>{practiceTimer.remaining=Math.max(0,(practiceTimer.ends-Date.now())/1000);if($('#timer-counter'))$('#timer-counter').textContent=timerText();if(practiceTimer.remaining<=0)pauseTimer(true);},500);
    if(route[0]==='journal')renderJournal();
  }
  function weekChart(){
    return '<div class="weekly-bars">'+Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),minutes=state.sessions.filter(s=>s.date===day).reduce((sum,s)=>sum+s.seconds/60,0);return '<div class="day-bar"><span>'+Math.floor(minutes)+'m</span><div class="bar-fill" style="height:'+Math.min(62,minutes*2+3)+'px"></div><span>'+d.toLocaleDateString('zh-TW',{weekday:'short'}).replace('週','')+'</span></div>';}).join('')+'</div>';
  }
  function renderJournal(){
    const bookmarked=C.lessons.filter(l=>state.bookmarks.includes(l.id)),notes=C.lessons.filter(l=>state.notes[l.id]?.trim()),s=stats();
    $('#content').innerHTML=heading('YOUR MUSICAL FOOTPRINTS','把進步，留下一點痕跡。','一段專注練習，一句自己的理解。這些都會慢慢成為你的音樂。','<a class="btn secondary small" href="#settings">匯出備份 ↗</a>')+
    '<div class="journal-grid"><section class="card journal-card"><div class="eyebrow">FOCUS SESSION</div><h3>留一段時間給音樂</h3><div class="timer-counter" id="timer-counter">'+timerText()+'</div><div class="filter-bar">'+[5,15,20,30].map(n=>'<button class="chip" data-action="timer-set" data-value="'+n+'">'+n+' 分</button>').join('')+'</div><div class="export-actions"><button class="btn" data-action="timer-toggle">'+(practiceTimer.running?'暫停並記錄':'開始專注練習')+'</button></div><p>計時可跨頁繼續；暫停或完成時記入時數。重新整理會中止未記錄的這一段，離開前請先暫停。</p></section><section class="card journal-card"><div class="eyebrow">THIS WEEK</div><h3>每天一點，慢慢累積</h3>'+weekChart()+'<p>累積 '+s.minutes+' 分鐘專注練習 · '+s.active.size+' 天留下學習紀錄。圖表只計算練習計時器記錄的分鐘。</p><a href="#ear/review" class="text-link">'+state.mistakes.length+' 個樂理概念待複習 ↗</a></section><section class="card journal-card"><div class="eyebrow">TODAY · '+today()+'</div><h3>今天，我聽見了什麼？</h3><p>記下速度、練習片段、卡住的地方，以及明天的一個小目標。</p><textarea id="daily-note" class="note-input" maxlength="50000" aria-label="今日練習日誌" placeholder="例如：66 BPM 的反拍刷弦，第 4 拍容易搶拍。下一次先只練兩小節。">'+esc(state.dailyNotes[today()]||'')+'</textarea><div class="note-saved" id="daily-status">自動儲存 · 建議定期匯出備份。</div></section><section class="card journal-card"><div class="eyebrow">SAVED FOR LATER</div><h3>想再回來的單元</h3>'+(bookmarked.length?bookmarked.map(lessonRow).join(''):'<p>在課程按下「收藏」，它就會出現在這裡。</p><a class="text-link" href="#courses">尋找下一個感興趣的概念 ↗</a>')+'</section></div><div class="section-title"><h2>我的樂理筆記</h2><span class="pill">'+notes.length+' 則</span></div>'+
      (notes.length?'<div class="journal-grid">'+notes.map(l=>'<section class="card journal-card"><div class="eyebrow">'+getModule(l.module).name+'</div><a href="#lesson/'+l.id+'"><h3>'+esc(l.title)+' ↗</h3></a><div class="journal-note">'+esc(state.notes[l.id])+'</div></section>').join('')+'</div>':'<div class="empty"><p>讀課程時，用右側筆記把概念寫成自己的話；這裡會自動整理。</p></div>')+
      '<div class="section-title"><h2>過去的練習日誌</h2></div>'+Object.keys(state.dailyNotes).filter(d=>d!==today()&&state.dailyNotes[d].trim()).sort().reverse().map(d=>'<section class="card journal-card" style="margin-bottom:12px"><span class="eyebrow">'+d+'</span><div class="journal-note">'+esc(state.dailyNotes[d])+'</div></section>').join('');
  }
  const sources=[
    ['Open Music Theory','開放式大學樂理教材：基礎、和聲、對位、曲式與爵士章節。','https://viva.pressbooks.pub/openmusictheory/'],
    ['musictheory.net · Lessons','以精簡圖解建立五線譜、音程、音階與和弦基礎。','https://www.musictheory.net/lessons'],
    ['Compound Meter and Time Signatures','核對複拍子的大拍、細分與拍號：6/8、9/8、12/8。','https://viva.pressbooks.pub/openmusictheory/chapter/compound-meters-and-time-signatures/'],
    ['Diatonic Modes','理解調式的主音中心、特徵音，以及不同音樂傳統的差異。','https://viva.pressbooks.pub/openmusictheory/chapter/diatonic-modes/'],
    ['Writing Intervals','先判斷字母度數，再以半音數決定音程性質與升降拼寫。','https://www.musictheory.net/lessons/32'],
    ['Leading-Tone Chord','導音和弦、半減七與全減七，以及古典聲部解決語境。','https://viva.pressbooks.pub/openmusictheory/chapter/leading-tone-chord/'],
    ['Chord Symbols','閱讀三和弦、七和弦、延伸音與斜線低音等符號。','https://viva.pressbooks.pub/openmusictheory/chapter/chord-symbols/'],
    ['Seventh Chord Inversion','用最低音辨認七和弦原位與第一、第二、第三轉位。','https://www.musictheory.net/lessons/47'],
    ['Substitutions','深入了解屬和弦替代與三全音替代的實際和聲關係。','https://viva.pressbooks.pub/openmusictheory/chapter/substitutions/'],
    ['Berklee · 音樂傳統與學習歷程','從演奏者經驗了解 maqam、調律與文化語彙，拓展西方理論以外的視野。','https://valencia.berklee.edu/news/the-clarinet-prodigy-serkan-hakki-mm-24-s-journey-from-aleppo-syria-to-international-acclaim']
  ];

  let scoreQuery='',scoreType='all',scoreCollection='all';
  const scoreSource=s=>s.sourceName||'久久音樂工作室';
  const scorePageLabel=(s,i)=>s.pageLabels?.[i]||'第 '+(i+1)+' 頁';
  function renderScores(){
    if(route[1]){renderScoreViewer();return;}
    $('#content').innerHTML=heading('MY SONGBOOK','把喜歡的歌，放進練習裡。',window.MusicaSongs.length+' 份樂譜，收藏自己的照片，也繼續練習喜歡的歌曲。')+
      '<section class="card card-pad score-controls"><label class="field">搜尋歌名<input id="score-search" type="search" placeholder="例如：LOST AND FOUND、彩虹" value="'+esc(scoreQuery)+'"></label><label class="field">收藏來源<select id="score-collection">'+option('all','全部樂譜',scoreCollection)+option('mine','我的照片',scoreCollection)+option('studio','練習曲庫',scoreCollection)+'</select></label><label class="field">編制<select id="score-type">'+option('all','全部編制',scoreType)+[...new Set(window.MusicaSongs.map(s=>s.type))].map(t=>option(t,t,scoreType)).join('')+'</select></label></section><p class="muted">點選樂譜可放大與翻頁。我的照片保留原始拍攝內容；練習曲庫來源為 <a href="https://chiuchiu-music-studio.com.tw/category/notation/" target="_blank" rel="noopener noreferrer">久久音樂工作室</a>。</p><div id="score-results" aria-live="polite"></div>';
    renderScoreResults();
  }
  function renderScoreResults(){
    const songs=window.MusicaSongs.filter(s=>s.title.toLocaleLowerCase().includes(scoreQuery.trim().toLocaleLowerCase())&&(scoreType==='all'||s.type===scoreType)&&(scoreCollection==='all'||(s.collection||'studio')===scoreCollection)).sort((a,b)=>Number(b.collection==='mine')-Number(a.collection==='mine'));
    $('#score-results').innerHTML='<p class="muted">共 '+songs.length+' 份</p><div class="score-grid">'+songs.map(s=>'<article class="card card-pad score-card"><span class="pill">'+esc(s.type)+' · '+esc(s.detail)+'</span><h2>'+esc(s.title)+'</h2><p class="muted">'+esc(scoreSource(s))+'</p><a class="btn secondary" href="#scores/'+(window.MusicaSongs.indexOf(s)+1)+'">開始練習 · '+(s.ordered||s).pages.length+' '+esc((s.ordered||s).pageUnit||'頁')+'</a></article>').join('')+'</div>'+(songs.length?'':'<div class="card card-pad">找不到符合的樂譜，試試其他歌名、來源或編制。</div>');
  }


  let scorePage=0,scoreZoom=100,scoreSelected='',scoreFormat='ordered';
  function currentScoreSong(){
    const base=window.MusicaSongs[Number(route[1])-1];
    return base?.ordered&&scoreFormat==='ordered'?{...base,...base.ordered}:base;
  }
  function renderScoreViewer(){
    const base=window.MusicaSongs[Number(route[1])-1];
    if(!base||!base.pages){location.hash='scores';return;}
    if(scoreSelected!==route[1]){scoreSelected=route[1];scorePage=0;scoreZoom=100;scoreFormat='ordered';}
    const song=currentScoreSong(),unit=song.pageUnit||'頁',label=scorePageLabel(song,scorePage),inlinePhoto=!song.url&&song.pages[scorePage].startsWith('data:');
    const pageExt=/\.svg$/.test(song.pages[scorePage])||song.pages[scorePage].startsWith('data:image/svg+xml')?'svg':'jpg',viewLabel=base.ordered&&scoreFormat==='ordered'?'此頁':'原圖';
    const formats=base.ordered?'<div class="tabs" aria-label="樂譜閱讀方式">'+[['ordered','依頁序閱讀'],['original','原始跨頁照片']].map(([value,text])=>'<button class="tab '+(scoreFormat===value?'active':'')+'" data-score-format="'+value+'" aria-pressed="'+(scoreFormat===value)+'">'+text+'</button>').join('')+'</div>':'';
    const files=song.downloads?'<div class="export-actions">'+song.downloads.map(f=>'<a class="btn secondary" href="'+esc(f.path)+'" download="'+esc(f.name)+'">'+esc(f.label)+'</a>').join('')+'</div>':'';
    const performance=song.performanceRoute?'<details class="card card-pad score-order"><summary>原譜演奏順序</summary>'+song.performanceRoute.map(line=>'<p>'+esc(line)+'</p>').join('')+'<p class="muted">依原譜保留 D.S. 與 Coda 跳轉指示；後續頁面尚待補齊。</p></details>':'';
    $('#content').innerHTML='<a class="text-link" href="#scores">回到我的樂譜</a>'+heading('SCORE PRACTICE',song.title,'樂譜：'+scoreSource(song))+formats+(song.notice?'<p class="caution">'+esc(song.notice)+'</p>':'')+files+performance+
      '<section class="score-toolbar card card-pad" aria-label="樂譜工具"><button class="btn secondary" data-score="prev" '+(scorePage===0?'disabled':'')+'>上一'+unit+'</button><label class="field">'+(song.pageUnit==='張'?'照片／書本頁碼':'頁碼')+'<select id="score-page">'+song.pages.map((p,i)=>'<option value="'+i+'" '+(i===scorePage?'selected':'')+'>'+(i+1)+' / '+song.pages.length+(song.pageLabels?' · '+esc(scorePageLabel(song,i)):'')+'</option>').join('')+'</select></label><button class="btn secondary" data-score="next" '+(scorePage===song.pages.length-1?'disabled':'')+'>下一'+unit+'</button><button class="btn secondary" data-score="out" aria-label="縮小樂譜">縮小</button><span aria-live="polite">'+scoreZoom+'%</span><button class="btn secondary" data-score="in" aria-label="放大樂譜">放大</button><button class="btn secondary" data-score="fit">符合寬度</button><a class="btn secondary" href="'+esc(song.url||song.pages[scorePage])+'" '+(inlinePhoto?'download="MUSICA-score-'+route[1]+'-'+(scorePage+1)+'.'+pageExt+'"':'target="_blank" rel="noopener noreferrer"')+'>'+(song.url?'原始來源':(inlinePhoto?'下載':'開啟')+viewLabel)+'</a></section>'+
      '<div class="score-paper"><img class="score-image" style="width:'+scoreZoom+'%;max-width:none" src="'+esc(song.pages[scorePage])+'" alt="'+esc(song.title+' · '+label)+'，第 '+(scorePage+1)+' '+unit+'，共 '+song.pages.length+' '+unit+'"></div><p class="muted">第 '+(scorePage+1)+' / '+song.pages.length+' '+unit+(song.pageLabels?' · '+esc(label):'')+' · 電腦可用左右方向鍵翻頁，手機可放大後左右捲動。</p>';
    window.ScoreFollow.mount(song,song.followId||route[1],scorePage,p=>{scorePage=p;renderScoreViewer();},Audio);
  }
  document.addEventListener('click',e=>{
    const format=e.target.closest('[data-score-format]');
    if(format){window.ScoreFollow.stop();scoreFormat=format.dataset.scoreFormat;scorePage=0;scoreZoom=100;renderScoreViewer();return;}
    const b=e.target.closest('[data-score]');if(!b)return;
    const song=currentScoreSong();if(!song)return;
    window.ScoreFollow.stop();if(b.dataset.score==='prev')scorePage=Math.max(0,scorePage-1);
    if(b.dataset.score==='next')scorePage=Math.min(song.pages.length-1,scorePage+1);
    if(b.dataset.score==='in')scoreZoom=Math.min(250,scoreZoom+25);
    if(b.dataset.score==='out')scoreZoom=Math.max(50,scoreZoom-25);
    if(b.dataset.score==='fit')scoreZoom=100;
    renderScoreViewer();
  });
  document.addEventListener('change',e=>{if(e.target.id==='score-page'){window.ScoreFollow.stop();scorePage=Number(e.target.value);renderScoreViewer();}});
  document.addEventListener('keydown',e=>{
    if(route[0]!=='scores'||!route[1]||!['ArrowLeft','ArrowRight'].includes(e.key)||e.target.closest('input,select,textarea,button'))return;
    const song=currentScoreSong();if(!song)return;e.preventDefault();window.ScoreFollow.stop();
    scorePage=Math.max(0,Math.min(song.pages.length-1,scorePage+(e.key==='ArrowRight'?1:-1)));renderScoreViewer();
  });

  function renderResources(){
    $('#content').innerHTML=heading('KEEP EXPLORING','地圖之外，還有更大的音樂。','本站的課程是起點；深入閱讀、合奏與作品，讓理解繼續生長。')+
      '<div class="card card-pad" style="margin-bottom:24px"><h3>這份網站的範圍</h3><p style="font-size:13px;line-height:2;margin-top:13px">以西方常用記譜、十二平均律，以及古典、流行、搖滾與爵士的核心概念為主。64 個單元提供可反覆練習的地圖，並不代表已囊括所有音樂文化。更專門的對位、配器、曲式與非西方傳統，適合搭配完整教材與老師深入。</p><p class="muted" style="font-size:11px;margin:0">課程文字與練習為本站原創整理；以下是查核概念與進一步學習的第一方教育來源，並非對原書逐章翻譯。聲音工具使用 A4＝440 Hz 的十二平均律合成音。</p></div>'+
      '<div class="resource-list">'+sources.map((s,i)=>'<a href="'+s[2]+'" target="_blank" rel="noopener noreferrer" class="card resource-item"><span class="module-index" style="font-size:24px">'+String(i+1).padStart(2,'0')+'</span><div><strong>'+esc(s[0])+'</strong><p>'+esc(s[1])+'</p></div><span>↗</span></a>').join('')+'</div>'+
      '<div class="info-grid"><div class="info-card"><h3>下一階段 · 古典</h3><p>四部和聲、種對位、樂句與曲式、管弦樂法。從完整作品與聲部閱讀開始。</p></div><div class="info-card"><h3>下一階段 · 爵士與流行</h3><p>轉位配置、導引音、旋律採譜、節奏風格、歌曲形式與重新配和聲。</p></div><div class="info-card"><h3>下一階段 · 更廣的音樂</h3><p>調律、微分音、不同節奏系統，以及各文化的口傳、即興和演奏慣例。</p></div></div>';
  }
  let pendingImport=null;
  function renderSettings(){
    $('#content').innerHTML=heading('MADE TO STAY WITH YOU','讓學習紀錄，跟著你走。','這個練習室不依賴額外音源服務；你的進度與筆記，保存在目前使用的瀏覽器。')+
    '<div class="settings-grid"><section class="card card-pad"><div class="eyebrow">YOUR BACKUP</div><h3>匯出與還原紀錄</h3><p>換電腦、清除瀏覽資料或長期保存之前，下載 JSON 備份。包含完成進度、收藏、課程筆記、日誌、練習時數、答題紀錄，以及你儲存的節奏與進行。</p><div class="export-actions"><button class="btn" data-action="export-data">下載學習備份 ↓</button><button class="btn secondary" data-action="import-data">匯入備份 ↑</button></div><input id="import-file" type="file" accept=".json,application/json" hidden><div id="import-result" class="import-result" aria-live="polite"></div><p><strong>沒有自動跨裝置同步。</strong> 同一帳號換瀏覽器也可能看不到原本紀錄；請用匯出與匯入搬移。還原前會先顯示內容摘要。</p></section><section class="card card-pad"><div class="eyebrow">TAKE IT WITH YOU</div><h3>下載完整離線版</h3><p>把課程與互動工具帶走：下載單一 HTML 後，在 Windows 11 使用 Edge 或 Chrome 開啟，就能閱讀、播放與練習，不必安裝程式。</p><a class="btn secondary" href="musica-offline.html" download="音序_MUSICA_離線練習室.html">下載離線練習室 ↓</a><p style="margin-top:17px">離線檔與線上網站是不同的儲存位置。下載後請另行匯入學習備份；瀏覽器對本機檔儲存的支援可能不同，定期匯出最可靠。</p></section><section class="card card-pad"><div class="eyebrow">A COMFORTABLE SOUND</div><h3>聲音與操作</h3><label class="field">整體播放音量<span class="settings-volume">'+volumeRange('整體播放音量')+'<span class="volume-value" aria-hidden="true">'+volumeLabel()+'</span></span></label><p>每一頁右上方都能調整 0–100% 音量，點喇叭圖示可靜音，再點一次恢復。拖曳滑桿會取消靜音；設定會自動儲存在此瀏覽器。</p><p style="margin-top:17px">第一次播放需要你點一下按鈕，瀏覽器才會允許音訊。切換工具會停止前一個聲音；右下方浮動播放列也能立即停止。背景分頁會停止播放。</p><p>快捷鍵：<strong>/</strong> 開啟搜尋；<strong>Esc</strong> 停止聲音或關閉搜尋。所有點擊練習也可用 Tab 移動焦點，再以 Enter 操作。</p></section><section class="card card-pad"><div class="eyebrow">A PRACTICE, NOT A RACE</div><h3>如何長期使用</h3><p>讀一個概念，去聲音工具驗證，回樂器彈一次，再寫一句自己的理解。課程可以重讀，測驗可以重做；完成標記只代表學過，不代表永久精熟。</p><p>每週備份一次，定期用錄音回顧真正的演奏。讀完 64 個單元後，挑選一個方向深入，並持續分析與創作實際音樂。</p><a href="#resources" class="text-link">查看教材與進階方向 ↗</a></section></div>';
    if(storageProblem)$('#import-result').innerHTML='<div class="caution">目前無法可靠存入瀏覽器。請先匯出，並檢查瀏覽器的網站儲存設定。</div>';
  }
  function download(data,name,mime='application/json'){
    const blob=data instanceof Blob?data:new Blob([data],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function searchResults(q){
    const results=C.lessons.filter(l=>matches(l,q)).slice(0,12);$('#search-results').innerHTML=q.trim()?(results.length?results.map(lessonRow).join(''):'<div class="empty"><p>沒有找到結果，試試比較簡短的關鍵字。</p></div>'):'<p class="muted" style="font-size:12px">可搜尋音程、附點、和弦、CAGED、轉調、節奏……</p>';
  }
  function setTempo(value){
    Audio.stop();rhythm.bpm=Math.min(240,Math.max(30,Math.round(Number(value)||66)));
    if($('#bpm-value'))$('#bpm-value').textContent=rhythm.bpm;
    if($('#bpm-number'))$('#bpm-number').value=rhythm.bpm;
    if($('#bpm-range'))$('#bpm-range').value=rhythm.bpm;
    const label=$('.tempo-control .muted');if(label)label.textContent=meterInfo().unit+'＝每分鐘 '+rhythm.bpm+' 拍';
  }
  function markChoices(selector,answer,chosen){
    $$(selector).forEach(b=>{b.disabled=true;if(b.dataset.answer===answer)b.classList.add('correct');else if(b.dataset.answer===chosen)b.classList.add('incorrect');});
  }
  function playEar(){
    if(!earQuestion)return;earQuestion.played=true;
    if(!questionAnswered)renderEarBody();
    Audio.sequence(earQuestion.notes,{together:earQuestion.together,spacing:earMode==='scale'?.31:.62,duration:earQuestion.together?1.5:.55,label:earMode==='reading'?'視譜音高':'聽力題目'});
  }
  document.addEventListener('click',async e=>{
    if(e.target.closest('#search-results a'))$('#search-dialog').close();
    const b=e.target.closest('[data-action]');if(!b)return;
    const action=b.dataset.action,value=b.dataset.value;
    if(action==='search-open'){$('#search-dialog').showModal();$('#global-search').value='';searchResults('');$('#global-search').focus();}
    else if(action==='search-close')$('#search-dialog').close();
    else if(action==='stop-audio')Audio.stop();
    else if(action==='toggle-mute'){state.muted=!state.muted;applyVolume();save();}
    else if(action==='course-filter'){courseFilter=value;route[1]='';renderCourses();}
    else if(action==='bookmark'){
      const id=route[1];state.bookmarks=state.bookmarks.includes(id)?state.bookmarks.filter(x=>x!==id):[...state.bookmarks,id];save();renderLesson();toast(state.bookmarks.includes(id)?'已加入收藏':'已取消收藏');
    }
    else if(action==='lesson-complete'){
      const id=route[1];if(state.completed.includes(id)){state.completed=state.completed.filter(x=>x!==id);delete state.completedDates[id];}else{state.completed.push(id);state.completedDates[id]=today();}save();renderLesson();
    }
    else if(action==='lesson-answer'){
      if(lessonAnswered)return;lessonAnswered=true;const l=getLesson(route[1]),correct=b.dataset.answer===l.quiz.answer;recordAnswer(correct,'lesson',l.id);markChoices('[data-action="lesson-answer"]',l.quiz.answer,b.dataset.answer);
      $('#lesson-feedback').className='feedback '+(correct?'good':'bad');$('#lesson-feedback').textContent=correct?'答對了。試著不看說明，再用自己的話解釋一次。':'正確答案：'+l.quiz.answer+'。已加入錯題複習，回看上方的實例再試一次。';
    }
    else if(action==='note'){Audio.sequence([Number(b.dataset.midi)],{duration:.75,label:'單音試聽'});}
    else if(action==='instrument'){Audio.stop();explorer.instrument=value;renderExplorer();}
    else if(action==='lab-play'||action==='lab-arpeggio'){
      const kind=explorer.kind,type=explorer[kind];let ns=M.midi(explorer.root,type,kind,4,kind==='chord'?explorer.inv:0);
      if(kind==='scale'){ns.push(ns[0]+12);if(action==='lab-arpeggio')ns=ns.concat(ns.slice(0,-1).reverse());}
      Audio.sequence(ns,{together:kind==='chord'&&action==='lab-play',spacing:.36,duration:kind==='chord'&&action==='lab-play'?1.8:.5,drone:kind==='scale'&&explorer.drone?M.rootMidi(explorer.root,3):null,label:M.pretty(explorer.root)+' · '+(kind==='scale'?M.scales[type].name:M.chords[type].name)});
    }
    else if(action==='circle-key'){Audio.stop();explorer.root=value;renderCircle();}
    else if(action==='circle-scale')Audio.sequence([...M.midi(explorer.root,'major'),M.rootMidi(explorer.root,5)],{label:M.pretty(explorer.root)+' 大調'});
    else if(action==='circle-compose'){progression.root=explorer.root;progression.mode='major';location.hash='compose';}
    else if(action==='diatonic-play')Audio.sequence(M.midi(b.dataset.root,b.dataset.quality,'chord'),{together:true,duration:1.5,label:M.pretty(b.dataset.root)+M.chords[b.dataset.quality].symbol});
    else if(action==='rhythm-play')startRhythm();
    else if(action==='rhythm-step'){const i=Number(b.dataset.index);rhythm.pattern[i]=!rhythm.pattern[i];b.classList.toggle('hit',rhythm.pattern[i]);b.setAttribute('aria-pressed',String(rhythm.pattern[i]));}
    else if(action==='tempo-step')setTempo(rhythm.bpm+Number(value));
    else if(action==='tap-tempo'){
      const now=Date.now();if(taps.length&&now-taps.at(-1)>2200)taps=[];taps.push(now);taps=taps.slice(-7);if(taps.length>1){const diff=(taps.at(-1)-taps[0])/(taps.length-1);setTempo(60000/diff);}else toast('繼續點擊 3–6 次，估算你的速度。');
    }
    else if(action==='rhythm-clear'){Audio.stop();rhythm.pattern.fill(false);renderRhythmGrid();}
    else if(action==='rhythm-save'){state.savedRhythm=JSON.parse(JSON.stringify(rhythm));if(save())toast('已儲存節奏，重新開啟也能繼續練。');}
    else if(action==='rhythm-preset'){
      Audio.stop();if(['offbeat','dotted','sixteenth'].includes(value)){if(meterInfo().compound)rhythm.meter='4/4';rhythm.sub=value==='offbeat'?2:4;}
      const inf=meterInfo();rhythm.pattern=Array.from({length:inf.beats*inf.sub},(_,i)=>value==='all'?true:value==='quarters'?i%inf.sub===0:value==='offbeat'?i%2===1:value==='dotted'?[0,3].includes(i%4):[0,2,3].includes(i%4));renderRhythm();
    }
    else if(action==='ear-mode'){Audio.stop();earMode=value;route[1]='';earQuestion=null;questionAnswered=false;renderEar();}
    else if(action==='ear-play')playEar();
    else if(action==='ear-next'){Audio.stop();earQuestion=makeEarQuestion();questionAnswered=false;renderEarBody();if(earMode!=='reading')playEar();}
    else if(action==='ear-answer'||action==='ear-reveal'){
      if(questionAnswered||!earQuestion)return;if(action==='ear-answer'&&!earQuestion.played)return;
      questionAnswered=true;const correct=action==='ear-answer'&&b.dataset.answer===earQuestion.answer;recordAnswer(correct,earMode==='reading'?'reading':'ear');renderEarBody();markChoices('[data-action="ear-answer"]',earQuestion.answer,b.dataset.answer);
      $('#ear-feedback').className='feedback '+(correct?'good':'bad');$('#ear-feedback').textContent=(correct?'答對了！':'這題的答案是 ')+earQuestion.answer+' · '+earQuestion.meta+(action==='ear-reveal'?'（這次記為尚未答對）':'')+'。再聽一次，把特徵記進耳朵。';
      if(earMode==='reading')Audio.sequence(earQuestion.notes,{duration:.8,label:'正確音高 '+earQuestion.answer});
    }
    else if(action==='review-answer'){
      if(questionAnswered)return;questionAnswered=true;const l=reviewQuestion,correct=b.dataset.answer===l.quiz.answer;recordAnswer(correct,'review',l.id);markChoices('[data-action="review-answer"]',l.quiz.answer,b.dataset.answer);$('#review-feedback').className='feedback '+(correct?'good':'bad');$('#review-feedback').textContent=correct?'答對，已從待複習清單移除。':'正確答案：'+l.quiz.answer+'。'+l.example;
    }
    else if(action==='review-next')renderReview();
    else if(action==='compose-preset'){
      Audio.stop();const p={pop:{degrees:[0,4,5,3],mode:'major',seventh:false},ballad:{degrees:[5,3,0,4],mode:'major',seventh:false},jazz:{degrees:[1,4,0,0],mode:'major',seventh:true},minor:{degrees:[0,5,2,6],mode:'minor',seventh:false}}[value];Object.assign(progression,p);renderCompose();
    }
    else if(action==='compose-one'){Audio.sequence(progressionVoicings()[Number(b.dataset.index)],{together:true,duration:1.8,label:'和弦配置試聽'});}
    else if(action==='progression-play')startProgression();
    else if(action==='progression-save'){state.savedProgression=JSON.parse(JSON.stringify(progression));if(save())toast('已儲存這個和弦進行。');}
    else if(action==='progression-export'){download(midiBytes(),'Musica_'+progression.root+'_'+progression.bpm+'BPM.mid','audio/midi');toast('已匯出 4 個和弦的 MIDI，可帶入音樂軟體。');}
    else if(action==='timer-set'){pauseTimer();practiceTimer.remaining=Number(value)*60;renderJournal();}
    else if(action==='timer-toggle')startTimer();
    else if(action==='export-data'){
      download(JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2),'Musica_學習備份_'+today()+'.json');toast('備份已下載，請保留在你常用的資料夾。');
    }
    else if(action==='import-data')$('#import-file').click();
    else if(action==='import-cancel'){pendingImport=null;$('#import-result').textContent='已取消匯入，目前紀錄保持原樣。';}
    else if(action==='import-confirm'){
      if(!pendingImport)return;pauseTimer();state=pendingImport;pendingImport=null;const ok=save();if(state.savedRhythm)rhythm=state.savedRhythm;if(state.savedProgression)progression=state.savedProgression;renderSettings();applyVolume();$('#import-result').textContent=ok?'還原完成。你的學習紀錄已載入。':'已載入，但瀏覽器儲存失敗；離開前請先匯出備份。';
    }
  });
  document.addEventListener('change',e=>{if(e.target.id==='score-type'){scoreType=e.target.value;renderScoreResults();}});
  document.addEventListener('change',e=>{if(e.target.id==='score-collection'){scoreCollection=e.target.value;renderScoreResults();}});
  document.addEventListener('input',e=>{
    const id=e.target.id;
    if(id==='score-search'){scoreQuery=e.target.value;renderScoreResults();}
    else if(id==='global-search')searchResults(e.target.value);
    else if(id==='course-search'){courseQuery=e.target.value;renderCourseResults();}
    else if(id==='lesson-note'){state.notes[route[1]]=e.target.value;const ok=save();$('#note-status').textContent=ok?'✓ 已儲存在此瀏覽器':'儲存失敗，請先匯出備份';}
    else if(id==='daily-note'){state.dailyNotes[today()]=e.target.value;const ok=save();$('#daily-status').textContent=ok?'✓ 已儲存今日的練習日誌':'儲存失敗，請先匯出備份';}
    else if(id==='bpm-range')setTempo(e.target.value);
    else if(id==='rhythm-swing'){Audio.stop();rhythm.swing=Number(e.target.value);$('#swing-value').textContent=rhythm.swing+'%（50% 為直拍，67% 約 2:1）';}
    else if(e.target.classList.contains('volume')){const value=Number(e.target.value);if(!Number.isFinite(value))return;state.volume=Math.min(100,Math.max(0,value))/100*.7;state.muted=false;applyVolume();save();}
  });
  document.addEventListener('change',async e=>{
    const id=e.target.id,value=e.target.value;
    if(id.startsWith('lab-')){
      Audio.stop();if(id==='lab-root')explorer.root=value;if(id==='lab-type'){explorer[explorer.kind]=value;explorer.inv=0;}if(id==='lab-inversion')explorer.inv=Number(value);if(id==='lab-tuning')explorer.tuning=value;if(id==='lab-degrees')explorer.degrees=e.target.checked;if(id==='lab-drone')explorer.drone=e.target.checked;renderExplorer();
    }else if(id==='rhythm-meter'||id==='rhythm-sub'){
      Audio.stop();if(id==='rhythm-meter')rhythm.meter=value;else rhythm.sub=Number(value);normalizeRhythm();renderRhythm();
    }else if(id==='rhythm-click')rhythm.click=e.target.checked;
    else if(id==='bpm-number')setTempo(value);
    else if(id==='ear-difficulty'||id==='ear-direction'){Audio.stop();if(id==='ear-difficulty')earDifficulty=value;else earDirection=value;earQuestion=makeEarQuestion();questionAnswered=false;renderEarBody();}
    else if(id.startsWith('compose-')||e.target.dataset.composeSlot!==undefined){
      Audio.stop();if(id==='compose-root')progression.root=value;if(id==='compose-mode')progression.mode=value;if(id==='compose-seventh')progression.seventh=value==='yes';if(id==='compose-bpm')progression.bpm=Math.max(40,Math.min(180,Math.round(Number(value)||80)));if(id==='compose-bars')progression.bars=Number(value);if(id==='compose-smooth')progression.smooth=e.target.checked;if(e.target.dataset.composeSlot!==undefined)progression.degrees[Number(e.target.dataset.composeSlot)]=Number(value);renderCompose();
    }else if(id==='import-file'){
      const file=e.target.files?.[0];if(!file)return;
      try{if(file.size>5*1024*1024)throw new Error('檔案超過 5 MB，請確認是音序的 JSON 備份。');pendingImport=sanitize(JSON.parse(await file.text()),true);$('#import-result').innerHTML='<div class="caution">找到 '+pendingImport.completed.length+' 個完成單元、'+Object.keys(pendingImport.notes).length+' 則筆記、'+pendingImport.history.length+' 筆答題。<br><strong>還原會取代目前瀏覽器的紀錄；建議先下載目前備份。</strong></div><div class="export-actions"><button class="btn" data-action="import-confirm">確認還原並取代紀錄</button><button class="btn secondary" data-action="import-cancel">取消</button></div>';}catch(err){pendingImport=null;$('#import-result').textContent='無法匯入：'+(err instanceof SyntaxError?'檔案不是有效的 JSON。':err.message);}e.target.value='';
    }
  });
  $('#menu-toggle').addEventListener('click',()=>{const open=$('#sidebar').classList.toggle('open');$('#menu-toggle').setAttribute('aria-expanded',String(open));});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){Audio.stop();$('#sidebar').classList.remove('open');$('#menu-toggle').setAttribute('aria-expanded','false');}
    if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();$('#search-dialog').showModal();$('#global-search').value='';searchResults('');$('#global-search').focus();}
    if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('circle-key')){e.preventDefault();explorer.root=e.target.dataset.value;renderCircle();}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)Audio.stop();});
  window.addEventListener('hashchange',navigate);
  window.addEventListener('pagehide',()=>{Audio.stop();if(practiceTimer.running)pauseTimer();});
  window.addEventListener('beforeunload',e=>{if(practiceTimer.running){e.preventDefault();e.returnValue='';}});
  window.MusicaApp={sanitize,stats,makeEarQuestion,meterInfo,rhythmStepDuration,progressionVoicings,midiBytes,staffSVG,degreeLabel,navigate,
    getState:()=>state,getRhythm:()=>rhythm,getProgression:()=>progression,setEarMode:m=>{earMode=m;earQuestion=null;},getAudio:()=>Audio};
  navigate();
})();
