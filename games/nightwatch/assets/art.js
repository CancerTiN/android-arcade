// All artwork uses a 360-pixel-wide grid. Bake the landscape once per resize.
const Art = (() => {
  'use strict';
  let c, sky, glade, height, offset, seed;
  const TAU = Math.PI * 2, S = Math.sin, C = Math.cos, round = Math.round;
  const random = n => Math.floor(((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n);
  const ink = '#071726', cream = '#fff4c2', gold = '#ffbc53', aqua = '#74fbea';
  function box(x,y,w,h,color) {
    c.fillStyle = color;
    c.fillRect(round(x),round(y),round(w),round(h));
  }
  function disk(x,y,r,color) {
    for(let i=-r;i<=r;i++) {
      const d = round(Math.sqrt(r*r-i*i));
      box(x-d,y+i,2*d+1,1,color);
    }
  }
  function glow(x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,'rgba(0,0,0,0)');
    box(x-r,y-r,r*2,r*2,g);
  }
  function haze(top,bottom,colors) {
    const g=c.createLinearGradient(0,top,0,bottom);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    box(0,top,360,bottom-top,g);
  }
  function streak(x,y,X,Y,width,color) {
    const steps=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
    for(let i=0;i<=steps;i++) box(x+(X-x)*i/steps,y+(Y-y)*i/steps,width,width,color);
  }
  function star(x,y,size,color) {
    box(x-size,y,2*size+1,1,color);box(x,y-size,1,size*2+1,color);
    if(size>=3) box(x-1,y-1,3,3,color);
  }
  function sprite(rows,x,y,k,palette,flip=false) {
    for(let j=0;j<rows.length;j++) {
      const row=rows[j];
      for(let i=0;i<row.length;i++) if(palette[row[i]])
        box(x+(flip ? row.length-1-i : i)*k,y+j*k,k,k,palette[row[i]]);
    }
  }

  // Sixteen-unit glyphs, with separate outlines, shaded faces and raised edges.
  function title(canvas) {
    c=canvas.getContext('2d');
    const glyphs=[
      // 夜
      [[7,0,8,1],[1,3,14,3],[5,5,0,10],[3,8,3,15],[10,5,6,9],[9,6,14,6],
       [14,6,13,9],[13,9,9,13],[9,13,6,15],[8,9,12,13],[12,13,15,15],[11,8,11,8]],
      // 巡
      [[0,1,2,3],[0,6,3,6],[3,6,3,12],[0,14,3,12],[3,12,6,14],[6,14,15,14],
       ...[7,11,15].flatMap(x=>[[x,1,x-2,6],[x-2,6,x,11]])],
      // 小
      [[8,0,8,14],[5,14,8,14],[3,5,2,9],[2,9,0,11],[12,5,15,11]],
      // 队
      [[0,1,5,1],[0,1,0,15],[5,1,3,6],[3,6,5,8],[5,8,5,11],[3,11,5,11],
       [10,0,10,6],[10,6,8,11],[8,11,5,15],[10,6,12,11],[12,11,15,15]]
    ];
    const face=c.createLinearGradient(0,4,0,68);
    face.addColorStop(0,'#ffffe4');face.addColorStop(.55,'#ffe7a0');face.addColorStop(1,'#ffb34f');
    function layer(pad,dy,tint) {
      glyphs.forEach((g,i)=>g.forEach(([x,y,X,Y])=>{
        const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
        for(let j=0;j<=n;j++)
          box(7+i*73+4*round(x+(X-x)*j/n)-pad,4+4*round(y+(Y-y)*j/n)-pad+dy,7+2*pad,7+2*pad,tint);
      }));
    }
    layer(3,5,'#071225');layer(3,0,'#101b33');layer(0,4,'#ad4d27');layer(0,2,'#eb8235');layer(0,0,face);
  }

  function pine(x,base,h,dark,edge) {
    const top=base-h, w=h*.20;
    box(x-h*.019,top+4,Math.max(2,h*.038),h-4,dark);
    for(let i=0;i<6;i++) {
      const y=top+i*h*.125, half=w*(.3+.14*i), high=h*.23;
      for(let j=0;j<high;j+=2) {
        const width=round(half*(j/high)**1.3)+random(3);
        box(x-width,y+j,2*width+1,3,dark);
        if(edge && j<high*.76) box(x-width,y+j,Math.min(1+random(4),width),2,edge);
      }
      for(let j=0;j<5;j++) box(x-half+random(half*2),y+high-3,3,2+random(h*.045),dark);
    }
  }

  function tower(x,y) {
    // Wooden lookout, tiled roof, signal fire and a pennant.
    box(x-20,y-72,40,73,'#102439');
    box(x-16,y-60,13,59,'#293c4b');
    for(let i=0;i<10;i++) box(x-17+random(20),y-48+random(43),random(7)+3,2,'#192e40');
    box(x-25,y-73,50,9,'#091a30');
    box(x-20,y-89,40,16,'#ff9a39');
    box(x-18,y-88,23,12,'#ffe483');
    [-21,-12,-3,6,17].forEach(i=>box(x+i,y-92,4,23,'#291e29'));
    for(let i=-26;i<=25;i+=7) box(x+i,y-78,2,14,'#112133');
    box(x-28,y-80,56,3,'#101d31'); box(x-29,y-69,58,4,'#111d32');
    box(x-28,y-69,52,1,'#ac6540');
    box(x-1,y-136,2,30,'#162137');
    for(let i=0;i<21;i++) box(x+1+i,y-135+S(i*.24)*2,1,11-i*.38,'#da5940');
    for(let i=0;i<24;i++) {
      const l=3+Math.floor(i*.52+i*i*.023);
      box(x-l,y-116+i,2*l,4,'#101931');
      box(x-l,y-116+i,l*.95,3,i%6<2?'#a64c38':'#7f3640');
      box(x-l,y-116+i,2,2,'#e48843');
    }
    box(x-33,y-94,66,4,ink);box(x-31,y-95,62,1,'#ca6540');
    box(x-9,y-46,6,12,'#0d1930');box(x-8,y-45,3,9,gold);
    box(x+6,y-26,6,10,'#201b2f');box(x+7,y-25,3,8,gold);
    glow(x-8,y-83,43,'#ffac3b50');
  }

  function campsite() {
    const slope=height-640, horizon=332+slope*.61, moon=222+slope*.44;
    haze(0,height,['#09132f','#1b3862','#5089a0','#ef9760','#092335','#071726']);
    for(let i=0;i<192;i++) {
      const x=random(360),y=random(horizon-30);
      if(i%16===0) star(x,y,2,cream);
      else box(x,y,1+random(2),1,'#c7ebf299');
    }
    glow(109,moon,107,'#9bf3e588');
    disk(109,moon,42,'#c8f1de');disk(109,moon-2,40,'#fffaca');
    for(let i=0;i<20;i++) {
      const a=random(100),r=random(30);
      box(106+C(a)*r,moon+S(a)*r,3+random(8),2+random(3),'#f3edb2');
    }
    for(let j=0;j<10;j++) {
      const x=random(340)-20,y=moon-42+random(110);
      for(let i=0;i<7;i++) box(x+random(48),y+random(9),8+random(60),1+random(3),'#b2dada65');
    }
    for(let i=0;i<5;i++) {
      const x=115+i*12,y=moon-1+S(i*.96)*5-i*3;
      streak(x-3,y-1,x,y+1,1,'#243751'); streak(x,y+1,x+4,y-2,1,'#243751');
    }
    for(let layer=0;layer<3;layer++) {
      let walk=0;
      for(let x=0;x<360;x+=2) {
        walk=walk*.93+random(5)-2;
        const y=horizon-56+layer*24+S(x*.042+layer*2)*14+S(x*.083)*5+walk-Math.abs(x-161)*.15;
        box(x,y,2,200,['#3f6a82','#295274','#173857'][layer]);
      }
    }
    haze(horizon-22,horizon+66,['#2d6786','#4d9ba1','#204e65']);
    for(let i=0;i<240;i++) {
      const d=random(80);
      box(102+random(25+d)-d*.5,horizon-19+d,random(5+d*.3)+2,1,d%2?'#ade5cd88':'#9dded76a');
    }
    tower(252,horizon+2);
    for(let layer=0;layer<3;layer++) {
      for(let x=-8;x<370;x+=4+random(8)) {
        const d=Math.abs(x-137);
        const y=horizon+15+layer*21+26*Math.exp(-d*.02)-Math.min(d,120)*.23;
        box(x-7,y,16,105,['#1a455d','#11374c','#0d293d'][layer]);
        if(d>27+layer*12) pine(x,y+5,17+random(26)+Math.min(60,d*.21),['#215269','#123b53','#0d293d'][layer]);
      }
    }
    const land=horizon+55;
    haze(land, height,['#1c5053','#102e40','#081c2a','#041523']);
    for(let i=0;i<85;i++) {
      const w=8+i*.57;
      box(132+S(i*.063)*24-w+random(8),land+i,w*2,2,['#306262','#2c5257','#376060'][random(3)]);
    }
    for(let i=0;i<720;i++) {
      const y=random(108);
      box(random(360),land+y,random(8)+1,random(2)+1,['#143344','#3b6f6c','#112b3b','#2d5251'][random(4)]);
    }
    for(const [x,l,h] of [[44,9,154],[315,1,145],[64,38,97],[296,27,98],[32,42,179],[338,44,208],[4,48,269],[365,68,268]]) {
      pine(x,land+l,h,'#071f30','#18505c');
    }
    for(const x of [-10,369]) {
      pine(x,land+87,334,'#061929','#103646');
      for(let i=0;i<11;i++) {
        const d=random(86),y=land+61+random(55);
        pine(x+(x<0?d:-d),y,25+random(40),'#071927','#174752');
      }
    }
    for(let i=0;i<60;i++) {
      const x=random(360),y=land+random(90);
      if(x>85 && x<265) continue;
      streak(x,y,x+3,y-6,2,'#247065');box(x-3,y-2,4,2,'#338879');
      if(i%3===0) box(x,y-7,3,3,i%2?'#ffc962':'#69e8c2');
    }
    haze(land+64,height,['#04162200','#041322','#051421']);
  }

  const ranger = [
    '......kkkkkk.....','....kkabbbbbkk...','...kaabbbbbbbbk..','..kabbcccbbccbck.',
    '..kbbccccccaaabk.','.kbbcccbbbaaaaabk','.kbbccbbaaaaabbck','.kbbcbbaakkkkkkkk',
    '.kbccbakkkkfkfk..','..kccbkekkkykyk..','..kccckkeekkkekk.','...kkkrrrrroook..',
    '.krrroooorrrrkk..','krokkkrrttttbrk..','kk..kcbjbbbbjck..','...kcbtjbbbjjfk..',
    '...kcbjjyyytjkk..','..kcccbttttbbck..','..kkkkkkkkkkkkk..','....kttkk..kttkk.',
    '....kkkkk..kkkkk.'
  ];
  const palette={k:'#081525',a:'#96efe0',b:'#409399',c:'#1e4861',e:'#392839',f:cream,y:'#ffbf52',r:'#bf3b2c',o:'#ff763e',t:'#5f3941',j:'#9e6042'};
  const fox = [
    '...k.....k..','..kok...kok.','..kffkkkffk.','..kfooooofk.','..koooooook.',
    'kkkfkfofkfk.','kokfffffffk.','kookffkffk..','.koorrrrk...','..kfooofk...','..kkkfkkk...'
  ];
  function camp(t) {
    c.drawImage(sky,0,0);
    const y=433+(height-640)*.61;
    for(let i=0;i<28;i++) {
      const x=(i*137+8*S(i+t))%360, z=y-50+S(i*71)*62+S(i+t*.65)*12;
      if(S(t*1.4+i)>.1) {glow(x,z,6,'#ffdf7255'); box(x,z,2,2,gold);}
    }
    glow(200,y-3,81,'#ff85297d');
    disk(133,y,14,'#102733');box(97,y,72,7,'#0e2631');
    sprite(ranger,96,y-60+round(S(t*2.5)),3,palette);
    sprite(fox,235,y-28+round(S(t*3)),3,palette,true);
    for(let i=0;i<8;i++) disk(201+C(i*.785)*21,y+S(i*.785)*5,4,'#49343a');
    streak(182,y-5,217,y+6,6,'#402633');streak(182,y+4,219,y-6,4,'#a7522e');
    for(let i=-3;i<=3;i++) {
      const h=13+round(S(i*2+t*11)*5+10*(1-Math.abs(i)/4));
      box(198+i*4,y-h-3,5,h,'#e34a25');box(198+i*4,y-h+5,5,h-6,'#ff9825');
      if(Math.abs(i)<3) box(198+i*4,y-h/2,5,h/2,'#fff08c');
    }
    glow(201,y-19,35,'#ffba4455');
    for(let i=0;i<11;i++) {
      const d=(t*31+i*23)%62;
      box(199+S(i*34+t)*13+d*.12,y-9-d,2,3,d>37?'#fc8338':cream);
    }
  }

  function forest() {
    // Keep value contrast low on the ground so pickups and telegraphs stay visible.
    haze(0,height,['#07192e','#174049','#174344','#14363c','#091827']);
    for(let i=0;i<780;i++) {
      const x=random(360),y=random(height);
      const color=['#143d42','#1a4647','#1d4948','#143940','#103638'][random(5)];
      box(x,y,random(10)+3,random(6)+2,color);box(x+5,y-2,random(8)+1,2,color);
      if(i%4===0) {
        streak(x,y,x-2,y-4,1,'#306051');box(x+1,y-3,1,4,'#356155');
        box(x+3,y-5,1,4,'#306051');box(x-1,y+1,6,1,'#11373a');
      }
    }
    for(let i=0;i<26;i++) {
      const x=random(360), y=offset+random(538)+60;
      box(x-2,y+1,10,4,'#0d3038');box(x,y,7,4,'#265156');box(x+1,y-1,4,2,'#3e6665');
    }
    for(let i=0;i<65;i++) {
      const x=i*6-7;
      pine(x,offset+48+random(29),67+random(85),'#0c2735','#175154');
      pine(x,height+30,offset+15+random(46),'#0a2431','#144245');
    }
    for(let y=0;y<height+48;y+=20) {
      for(const x of [random(12)-9,357+random(12)]) {
        pine(x,y,35+random(47),'#0b2735','#175054');
        if(random(3)===0) box(x,y-8,2,2,gold);
      }
    }
    for(const x of [26,334]) for(const y of [offset+72,offset+583]) {
      box(x-4,y,8,8,'#102136');box(x-2,y-13,4,17,'#684337');
      box(x-5,y-17,10,10,ink);box(x-3,y-16,6,7,gold);box(x-2,y-15,4,4,cream);
      box(x-6,y-19,12,3,'#152337');box(x-3,y-21,6,2,'#27505b');glow(x,y-13,27,'#ffae4255');
    }
    haze(0,offset+83,['#041322','#041322de','#04132200']);
    haze(height-offset-46,height,['#04132200','#061724cc','#061724']);
  }

  const monsters = {
    slime:['...kkkkk...','..khlgggk..','.khlgggggk.','.klggggggk.','kggkkggkkgk','kgghhgghhgk','kgggggggggk','.kdddddddk.','..kkkkkkk..'],
    bat:['kk.........kk','kpk.k...k.kpk','kppkkkkkkkppk','kppkpppppkppk','.kpkfkfkpkpk.','..kkrrrrrkk..','....kkkkk....'],
    wolf:['.k.......k...','.kk.....kk...','.kpkkkkkpk...','.kpppppppk..k','kbbpppppbbkkp','kffbpppbffkpk','.kbbbbbbbbkp.','.kkhhkkhhkk..','..kbbbbbbk...','..kkk..kkk...'],
    boss:['.kk...........kk.','.kyk...y.y...kyk.','kkkyk..yyy..kykkk','kryykkyryrykkyyrk',
      '.krybbbbbbbbbyrk.','..kkppbbbbbppkk..','..kpppppppppppk..','.kbbrrppppprrbbk.',
      '.kbbffrppprffbbk.','kkpbbbbbbbbbbbpkk','kppbbkhkkkhkbbppk','krppbkfkrkfkbpprk',
      'krrppbkkkkkbpprrk','.krkbbpppppbbkrk.','..kkkyyrrryykkk..','..kbbk.....kbbk..','.kkkkk.....kkkkk.']
  };
  const colors={k:ink,h:'#e3ffbb',l:'#a9eb7b',g:'#61bd70',d:'#277b66',p:'#9660b1',r:'#f9665d',b:'#3c3161',f:'#fff2b0',y:gold};
  const flash=Object.assign({},colors,{g:cream,d:gold,l:cream,p:cream,b:'#ffbb87',k:'#ee8655'});
  function monster(e,t) {
    const x=round(e.x),y=round(e.y),k=e.kind==='boss'?3:2;
    const rows=monsters[e.kind], fly=e.kind==='bat';
    box(x-e.r+2,y+e.r-3,e.r*2-4,5,'#03171a88');
    const bob=round(S(t*(fly?14:7)+e.id)*(fly?3:1.3));
    sprite(rows,x-rows[0].length*k/2,y-rows.length*k/2+bob-(fly?4:0),k,e.flash>0?flash:colors);
    if(e.warn>0) {
      box(x-1,y-e.r-12,3,6,gold);box(x-1,y-e.r-4,3,2,gold);
    }
    if(e.hp<e.maxHp && e.kind!=='boss') {
      box(x-8,y-e.r-5,16,2,ink);box(x-8,y-e.r-5,16*e.hp/e.maxHp,2,'#ff955a');
    }
  }

  function paint(s,stick,moving) {
    const t=s.time,p=s.player,x=round(p.x),y=round(p.y);
    c.drawImage(glade,0,0);
    c.save();c.translate(0,offset);
    for(const e of s.enemies) if(e.warn>0) {
      const count=e.kind==='boss'?3:0;
      for(let i=-count;i<=count;i++) {
        const a=e.aim+i*Math.PI/8;
        for(let r=e.r;r<(count?310:115);r+=8)
          box(e.x+C(a)*r,e.y+S(a)*r,3,3,e.warn>.23?'#ff835a99':'#ffb075ee');
      }
    }
    for(const d of s.drops) {
      const h=d.y+S(t*5+d.x)*2;
      box(d.x-2,h-5,5,11,'#1e8dc6');box(d.x-4,h-2,9,5,'#3edee9');
      box(d.x-2,h-3,5,6,'#73f4ff');box(d.x-1,h-3,2,3,'#ecffff');
    }
    for(const e of s.enemies) monster(e,t);
    for(const a of s.shots) {
      if(a.hostile) {
        disk(a.x,a.y,6,'#a52e48');disk(a.x,a.y,4,'#fc6246');disk(a.x,a.y,2,cream);
      } else {
        streak(a.x-a.vx*.043,a.y-a.vy*.043,a.x,a.y,2,'#f3a844');
        box(a.x-2,a.y-2,5,5,cream);
      }
    }
    box(x-11,y+10,22,6,'#051a25a8');
    if(p.inv>0 && round(t*12)%2) c.globalAlpha=.48;
    sprite(ranger,x-17,y-25+(moving?round(S(t*19)*2):0),2,palette,C(p.aim)<0);
    c.globalAlpha=1;
    const a=p.aim;
    for(let i=-6;i<7;i++) box(x+16*C(a+i*.12),y+16*S(a+i*.12),2,2,gold);
    streak(x+12*C(a),y+12*S(a),x+20*C(a),y+20*S(a),2,cream);
    for(const f of s.effects) {
      const d=1-f.life/f.duration;
      const color=({hit:cream,kill:gold,hurt:'#ff735c',spawn:'#ff7851',pickup:aqua,level:gold})[f.kind];
      const r=({hit:10,kill:21,hurt:30,spawn:78,pickup:13,level:58})[f.kind];
      for(let i=0;i<(r>30?30:8);i++) {
        const angle=i*TAU/(r>30?30:8)+d;
        box(f.x+C(angle)*r*d,f.y+S(angle)*r*d,4-d*3,4-d*3,color);
      }
      if(f.kind==='hurt') box(0,-offset,360,height,'rgba(255,63,29,'+(.21*(1-d))+')');
    }
    if(stick) {
      c.beginPath();c.arc(stick.x,stick.y,34,0,TAU);
      c.strokeStyle='#d3ffe685';c.lineWidth=2;c.stroke();
      disk(stick.x+stick.dx*27,stick.y+stick.dy*27,12,'#d5ffeb88');
    }
    c.restore();
  }

  function icon(canvas,id) {
    const original=c;c=canvas.getContext('2d');
    if(id==='heart') {
      sprite(['.rr.rr.','rffrrrr','rfrrrrr','.rrrrr.','..rrr..','...r...'],2,3,2,{r:'#ff7866',f:cream});
    } else if(id==='wind') {
      for(let i=0;i<3;i++) {
        box(1+i*2,5+i*4,12-i,2,aqua);box(12+i,3+i*4,2,3,aqua);box(10+i,3+i*4,3,1,cream);
      }
    } else {
      if(id==='power') {disk(9,9,8,'#b35a39');disk(9,9,6,'#714138');}
      if(id==='pierce') {box(6,1,2,16,'#55bbad');box(10,1,2,16,'#55bbad');}
      if(id==='haste') {streak(1,11,8,4,1,aqua);streak(5,16,12,9,1,aqua);}
      for(const shift of (id==='split'?[-5,0,5]:[0])) {
        const x=shift/2,y=shift/2;
        streak(4+x,13+y,12+x,5+y,2,gold);box(4+x,12+y,1,4,cream);box(2+x,14+y,4,1,cream);
        box(10+x,3+y,5,2,cream);box(13+x,3+y,2,5,cream);
      }
    }
    c=original;
  }
  function init(canvas,h) {
    height=h;offset=round((h-640)/2);
    canvas.height=h;
    seed=195;
    function bake(painter) {
      const layer=document.createElement('canvas');
      layer.width=360;layer.height=h;c=layer.getContext('2d');
      painter();return layer;
    }
    sky=bake(campsite);glade=bake(forest);
    c=canvas.getContext('2d');
    c.imageSmoothingEnabled=false;
  }
  return {title,init,camp,paint,icon};
})();
