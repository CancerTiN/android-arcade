(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const world = $('world'), keys = new Set();
  const saveKey = 'arcade.nightwatch.dev.run.1';
  const time = seconds => [Math.floor(seconds/60), Math.floor(seconds%60)]
    .map(n => ('0'+n).slice(-2)).join(':');
  let unit, offset, stick, run, savedAt, previous = 0, screen, canSave = true;
  let blocked = false;

  function warn(message) {
    $('warning').hidden = false;
    $('warning').textContent = message;
  }
  function load() {
    let raw;
    try { raw = localStorage.getItem(saveKey); }
    catch (_) { canSave=false; warn('本机存储不可用，本次游玩不会保存'); }
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (NightGame.valid(data)) return ['play','level'].includes(data.mode) ? data : null;
    } catch (_) { /* Leave the unreadable slot untouched. */ }
    blocked = true;
    warn('旧存档读取失败，已保留原件。本局不会覆盖它');
    return null;
  }
  function save() {
    savedAt = run.time;
    if (!canSave || blocked) return;
    try {
      if (['won','lost'].includes(run.mode)) localStorage.removeItem(saveKey);
      else localStorage.setItem(saveKey, JSON.stringify(run));
    } catch (_) {
      canSave = false;
      warn('本机存储写入失败，最新进度没有保存');
    }
  }
  function fit() {
    const width = window.innerWidth, height = window.innerHeight;
    unit = Math.min(width/360,height/640);
    const rows = Math.min(840, Math.floor(height/unit));
    offset = Math.round((rows-640)/2);
    document.documentElement.style.fontSize = unit+'px';
    $('stage').style.height = rows+'rem';
    Art.init(world,rows);
    stick=null;
    draw();
  }
  function draw() {
    if (screen==='home') { Art.camp(performance.now()/1000); return; }
    Art.paint(run,stick,keys.size>0 || !!stick);
    const p=run.player, boss=run.enemies.find(e=>e.kind==='boss');
    update('hp',p.hp+' / '+p.maxHp);
    update('timer',time(run.time));
    update('kills',String(run.kills));
    update('lv','Lv. '+run.level);
    $('exp').style.width=Math.min(100,100*run.xp/run.need)+'%';
    $('boss').hidden=!boss;
    if (boss) $('bossHP').style.width=boss.hp*100/boss.maxHp+'%';
    $('help').hidden=run.time>5 || run.level>1 || screen!=='play';
  }
  function update(id,value) {
    if ($(id).textContent!==value) $(id).textContent=value;
  }
  function button(text,kind,click) {
    const el=document.createElement('button');
    el.className=kind;
    el.textContent=text;
    el.onclick=click;
    $('actions').appendChild(el);
    return el;
  }
  function release() {
    stick=null;
    keys.clear();
  }
  function show(next) {
    if (next==='home' && run && ['won','lost'].includes(run.mode)) run=null;
    screen=next;
    release();
    previous=performance.now();
    $('home').hidden=next!=='home';
    $('hud').hidden=next==='home';
    $('shade').hidden=next==='home' || next==='play';
    $('pause').disabled=next!=='play';
    $('start').textContent=run ? '继续夜巡' : '出发夜巡';
    update('tip',run ? '第 '+run.level+' 级　·　已巡守 '+time(run.time) : '拖动移动　·　自动射击');
    $('actions').textContent='';
    if (next==='level') {
      update('eyebrow','LEVEL  '+(run.level+1));
      update('heading','选择强化');
      update('summary','选择一项，本次夜巡生效');
      run.choices.forEach((id,i)=>{
        const option=NightGame.upgrades[id];
        const el=button('','card',()=>{
          if (NightGame.choose(run,i)) { save();show('play'); }
        });
        const icon=document.createElement('canvas');
        icon.width=icon.height=18;
        Art.icon(icon,id);
        const name=document.createElement('b'), desc=document.createElement('small');
        name.textContent=option.name;
        desc.textContent=option.desc;
        el.append(icon,name,desc);
      });
    } else if (next==='pause' || next==='lost' || next==='won') {
      const paused = next==='pause', victory = next==='won';
      update('eyebrow',paused?'PAUSED':victory?'DAWN':'NIGHTFALL');
      update('heading',paused?'夜巡暂停':victory?'守到黎明':'夜巡结束');
      update('summary',time(run.time)+'　·　第 '+run.level+' 级　·　击败 '+run.kills+' 只');
      button(paused?'继续夜巡':'再来一局','gold',()=>paused?show('play'):start());
      button('返回营地','dark',()=>show('home'));
    }
    draw();
  }
  function start() {
    if (!run || ['won','lost'].includes(run.mode)) { run=NightGame.create();save(); }
    show(run.mode);
  }
  function pause() {
    release();
    if (screen==='play') { save();show('pause'); }
  }
  window.pausePatrol=pause;
  $('start').onclick=start;
  $('pause').onclick=pause;
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) pause(); });
  window.addEventListener('blur',pause);
  window.addEventListener('pagehide',pause);
  window.addEventListener('resize',fit);

  const controls={
    ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],
    KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]
  };
  window.addEventListener('keydown',e=>{
    if (e.code==='Escape' && !e.repeat) {
      if (screen==='pause') show('play'); else pause();
    }
    if (screen==='play' && controls[e.code]) { keys.add(e.code); e.preventDefault(); }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  function point(e) {
    const rect=world.getBoundingClientRect();
    return [(e.clientX-rect.left)/unit,(e.clientY-rect.top)/unit-offset];
  }
  world.addEventListener('pointerdown',e=>{
    if (screen!=='play' || stick || e.button!==0) return;
    const [x,y]=point(e);
    world.setPointerCapture(e.pointerId);
    stick={x,y,id:e.pointerId,dx:0,dy:0};
  });
  world.addEventListener('pointermove',e=>{
    if (!stick || e.pointerId!==stick.id) return;
    const [x,y]=point(e), dx=x-stick.x,dy=y-stick.y;
    const scale=Math.max(30,Math.hypot(dx,dy));
    stick.dx=dx/scale;stick.dy=dy/scale;
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture'])
    world.addEventListener(event,e=>{ if(stick && stick.id===e.pointerId) stick=null; });

  function frame(now) {
    const dt=Math.min(.1,Math.max(0,(now-previous)/1000));
    if (screen==='home' && now-previous>50) {
      previous=now; draw();
    } else if (screen==='play') {
      previous=now;
      let x=stick?stick.dx:0, y=stick?stick.dy:0;
      keys.forEach(key=>{x+=controls[key][0];y+=controls[key][1];});
      NightGame.step(run,x,y,dt);
      if (run.mode!=='play') {
        save();
        show(run.mode);
      } else {
        if (run.time-savedAt>=1) save();
        draw();
      }
    }
    requestAnimationFrame(frame);
  }
  run=load();savedAt=run?run.time:0;
  Art.title($('title'));
  screen='home';fit();show('home');
  requestAnimationFrame(frame);
})();
