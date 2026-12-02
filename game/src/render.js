import { CARS, COLORS, ROAD, VIEW } from './settings.js';
import { CIRCUIT, paintCircuit, pointAt } from './circuit.js';
import { driveDescription, formatTime, racePosition } from './race.js';

const FONT = 'ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif';
const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let scale = 1, offsetX = 0, offsetY = 0, pixelRatio = 1;
  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * pixelRatio); canvas.height = Math.round(h * pixelRatio);
    scale = Math.min(w / VIEW.width, h / VIEW.height);
    offsetX = (w - VIEW.width * scale) / 2; offsetY = (h - VIEW.height * scale) / 2;
  }
  function toWorld(clientX, clientY) { return { x: (clientX - offsetX) / scale, y: (clientY - offsetY) / scale }; }
  window.addEventListener('resize', resize); resize();

  function text(value, x, y, size, color, align = 'left', weight = 600, family = FONT) {
    ctx.font = `${weight} ${size}px ${family}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y);
  }
  function panel(x, y, w, h, fill = COLORS.ink, stroke = 'rgba(242,230,200,.13)', radius = 12) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function line(points, fill, width = 1) {
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    if (width) { ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = width; ctx.stroke(); }
  }

  function seaAndCliffs() {
    const sky = ctx.createLinearGradient(0, 105, 0, 790); sky.addColorStop(0, '#657a70'); sky.addColorStop(1, '#596c5f');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    line([[0,221],[83,214],[151,244],[182,293],[144,341],[82,380],[0,365]], '#36747a');
    line([[0,221],[83,214],[151,244],[182,293],[144,341],[82,380],[0,365]], '#43878a', 0);
    line([[714,170],[1207,167],[1280,202],[1280,365],[1199,381],[1145,335],[1100,294],[1050,266],[966,248],[858,243],[765,253],[699,226]], '#34747b', 0);
    line([[714,170],[1207,167],[1280,202],[1280,365],[1199,381],[1145,335],[1100,294],[1050,266],[966,248],[858,243],[765,253],[699,226]], 'rgba(24,53,56,.36)', 0);
    line([[0,365],[81,379],[143,346],[166,317],[180,343],[162,390],[101,423],[0,419]], '#9b8b6e', 0);
    line([[1055,266],[1102,279],[1153,319],[1202,359],[1280,368],[1280,439],[1206,426],[1158,390],[1121,355],[1082,329]], '#93856a', 0);
    // Low headland strata make the sea edge read as a place rather than a flat colour patch.
    ctx.strokeStyle = 'rgba(234,209,157,.28)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(5, 275 + i * 17); ctx.bezierCurveTo(70, 258 + i * 14, 119, 291 + i * 12, 167, 316 + i * 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1080 + i * 4, 286); ctx.bezierCurveTo(1144 + i * 4, 307 + i * 10, 1200, 365 + i * 11, 1279, 373 + i * 13); ctx.stroke();
    }
    // A distant ridge frames the bridge without hiding the road.
    line([[275,294],[317,227],[371,259],[417,184],[463,241],[511,198],[553,253],[601,190],[648,243],[699,203],[744,251],[802,207],[860,246],[920,203],[967,246],[1030,218],[1085,268],[1016,285],[900,282],[782,292],[650,302],[530,302],[405,296]], '#59695b', 0);
    line([[317,227],[371,259],[417,184],[463,241],[511,198],[553,253],[601,190],[648,243],[699,203],[744,251],[802,207],[860,246],[920,203],[967,246],[1030,218],[1085,268],[1016,285],[900,282],[782,292],[650,302],[530,302],[405,296]], 'rgba(197,187,146,.22)', 0);
    // Water glints: repeated, deterministic brush marks.
    ctx.strokeStyle = 'rgba(194,220,195,.27)'; ctx.lineWidth = 2;
    for (let i = 0; i < 17; i++) {
      const x = 726 + (i * 83) % 480, y = 183 + (i * 47) % 112;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 15 + (i % 4) * 5, y - 2); ctx.stroke();
    }
  }

  function scenery() {
    seaAndCliffs();
    // Lichen and heather beds are scattered from a fixed integer hash, never a runtime random source.
    for (let i = 0; i < 94; i++) {
      const x = 24 + (i * 193 + (i % 7) * 37) % 1232;
      const y = 145 + (i * 127 + (i % 11) * 23) % 590;
      if (tooNearRoad(x, y, 108)) continue;
      const r = 2 + i % 5;
      ctx.fillStyle = i % 3 ? 'rgba(207,190,137,.19)' : 'rgba(43,72,59,.22)';
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.6, r, (i % 4) * 0.5, 0, TAU); ctx.fill();
    }
    for (const [x,y,s] of [[268,326,.82],[341,318,.62],[844,319,.68],[1008,357,.73],[220,597,.7],[1003,610,.64],[644,585,.58]]) drawPine(x,y,s);
    drawRuinedLight(300, 335);
    drawHarborHut(987, 359);
    drawRoadSigns();
    paintCircuit(ctx);
    paintCliffRocks();
  }

  function tooNearRoad(x, y, radius) {
    for (let i = 0; i < CIRCUIT.samples.length; i += 7) {
      const p = CIRCUIT.samples[i]; if (Math.hypot(x - p.x, y - p.y) < radius) return true;
    }
    return false;
  }
  function drawPine(x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(16,35,31,.2)'; ctx.beginPath(); ctx.ellipse(3, 17, 18, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#503f31'; ctx.fillRect(-3, -5, 6, 25);
    for (const [yy, width, fill] of [[-21,22,'#344e43'],[-11,28,'#3e5a48'],[0,34,'#4c674e']]) {
      ctx.beginPath(); ctx.moveTo(0, yy - 23); ctx.lineTo(width, yy + 5); ctx.lineTo(-width, yy + 5); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    }
    ctx.restore();
  }
  function drawRuinedLight(x,y) {
    ctx.save(); ctx.translate(x,y);
    ctx.fillStyle = '#d5c59f'; ctx.fillRect(-15,-24,30,42); ctx.fillStyle = '#746b57'; ctx.beginPath(); ctx.moveTo(-22,-24);ctx.lineTo(0,-40);ctx.lineTo(22,-24);ctx.closePath();ctx.fill();
    ctx.fillStyle='#192b2c'; ctx.fillRect(-5,-12,10,17); ctx.fillStyle='#f1c87c';ctx.beginPath();ctx.arc(0,-30,5,0,TAU);ctx.fill();
    ctx.restore();
  }
  function drawHarborHut(x,y) {
    ctx.save(); ctx.translate(x,y); ctx.fillStyle='#bfad86';ctx.fillRect(-21,-15,42,25);ctx.fillStyle='#574d40';ctx.beginPath();ctx.moveTo(-28,-15);ctx.lineTo(0,-31);ctx.lineTo(28,-15);ctx.closePath();ctx.fill();
    ctx.fillStyle='#29474a';ctx.fillRect(-13,-9,8,9);ctx.fillRect(5,-9,8,9);ctx.fillStyle='#d59158';ctx.fillRect(-3,-2,8,12);ctx.restore();
  }
  function drawRoadSigns() {
    for (const [x,y,label,color] of [[296,355,'CLIFF ROAD','#f0c57d'],[916,339,'HARBOR  ·  12 KM','#a2ded0'],[670,330,'ASHFALL CUT','#e8d6af']]) {
      panel(x-52,y-12,104,23,'rgba(25,39,41,.88)',null,5); ctx.fillStyle=color;ctx.fillRect(x-52,y-12,3,23);text(label,x,y,8,'#f3e8ca','center',800);
    }
  }
  function paintCliffRocks() {
    const rocks = [[78,340,31,9],[1198,430,31,11],[109,397,19,7],[1197,308,20,7],[705,235,18,5],[1070,269,18,5]];
    for (const [x,y,w,h] of rocks) { ctx.fillStyle='#9a8968';ctx.beginPath();ctx.ellipse(x,y,w,h,-.2,0,TAU);ctx.fill();ctx.fillStyle='rgba(237,207,153,.45)';ctx.beginPath();ctx.ellipse(x-3,y-2,w*.62,h*.34,-.2,0,TAU);ctx.fill(); }
  }

  function drawCar(car, distance, lane, player, race) {
    const p = pointAt(distance / CIRCUIT.length, lane);
    ctx.save(); ctx.translate(p.x, p.y);
    const yaw = player && car.drifting ? -Math.sign(pointAt(distance / CIRCUIT.length).curve) * 0.23 : 0;
    ctx.rotate(p.angle + yaw);
    ctx.fillStyle = 'rgba(13,24,25,.32)'; ctx.beginPath(); ctx.ellipse(-1, 4, 31, 16, 0, 0, TAU); ctx.fill();
    if (player && car.drifting) {
      ctx.strokeStyle = 'rgba(23,31,30,.92)';ctx.lineWidth=4.5;ctx.lineCap='round';
      for (const side of [-10,10]) { ctx.beginPath();ctx.moveTo(-53,side-3);ctx.lineTo(-24,side+1);ctx.stroke(); }
      for (let i=0;i<5;i++) { const t=(race.elapsed*34+i*17)%58;const puff=1+t*.075;ctx.fillStyle=`rgba(231,229,204,${.25-i*.033})`;ctx.beginPath();ctx.arc(-31-t*.48,sideSmoke(i),puff*4,0,TAU);ctx.fill(); }
    }
    if (player && car.gravel && car.sparks > .12) {
      ctx.strokeStyle='#ffd18c';ctx.lineWidth=2;for(let i=0;i<5;i++){const k=(i*19+Math.floor(race.elapsed*42))%44;ctx.beginPath();ctx.moveTo(29,-12+k*.55);ctx.lineTo(39+k*.3,-21+k*.9);ctx.stroke();}
    }
    // Wheels and bumpers make the three chassis profiles read even at contact-sheet size.
    ctx.fillStyle='#172125';ctx.fillRect(-22,-14,12,5);ctx.fillRect(9,-14,12,5);ctx.fillRect(-22,9,12,5);ctx.fillRect(9,9,12,5);
    ctx.fillStyle=car.color;
    ctx.beginPath();
    if (car.shape === 'sprinter') {
      ctx.moveTo(31,0);ctx.lineTo(23,-9);ctx.lineTo(5,-11);ctx.lineTo(-8,-8);ctx.lineTo(-24,-8);ctx.lineTo(-29,-4);ctx.lineTo(-29,4);ctx.lineTo(-24,8);ctx.lineTo(-8,8);ctx.lineTo(5,11);ctx.lineTo(23,9);ctx.closePath();
    } else if (car.shape === 'climber') {
      ctx.moveTo(25,0);ctx.lineTo(18,-12);ctx.lineTo(-11,-13);ctx.lineTo(-25,-9);ctx.lineTo(-29,-5);ctx.lineTo(-29,5);ctx.lineTo(-25,9);ctx.lineTo(-11,13);ctx.lineTo(18,12);ctx.closePath();
    } else {
      ctx.roundRect(-29,-11,58,22,7);
    }
    ctx.fill();
    ctx.fillStyle='rgba(20,39,43,.92)';
    if(car.shape==='sprinter'){ctx.beginPath();ctx.moveTo(14,-7);ctx.lineTo(24,-5);ctx.lineTo(26,0);ctx.lineTo(24,5);ctx.lineTo(14,7);ctx.lineTo(6,5);ctx.lineTo(6,-5);ctx.closePath();ctx.fill();}
    else {ctx.beginPath();ctx.roundRect(4,-8,17,16,5);ctx.fill();}
    ctx.fillStyle=car.stripe;
    if(car.shape==='climber'){ctx.fillRect(-4,-11,6,22);ctx.fillRect(-25,-2,16,4);}
    else {ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(-5,-2);ctx.lineTo(4,-1);ctx.lineTo(23,0);ctx.lineTo(4,2);ctx.lineTo(-5,2);ctx.closePath();ctx.fill();}
    ctx.fillStyle='#fff1c8';ctx.fillRect(25,-7,3,4);ctx.fillRect(25,3,3,4);
    ctx.fillStyle='#f27e63';ctx.fillRect(-29,-7,3,4);ctx.fillRect(-29,3,3,4);
    if(player){ctx.strokeStyle='#fff6da';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-31,-14,64,28,8);ctx.stroke();}
    ctx.restore();
    if (!player && Math.abs(distance - race.player.distance) < 530) {
      const label = car.name; ctx.fillStyle='rgba(17,31,34,.84)';ctx.fillRect(p.x-29,p.y-31,58,13);text(label,p.x,p.y-24,7,'#f4e7c8','center',800);
    }
  }
  function sideSmoke(i) { return (i % 2 ? -1 : 1) * (8 + (i * 7) % 11); }

  function drawSpeedStreaks(race) {
    if (!race || race.player.speed < 178) return;
    const intensity = Math.min(.32,(race.player.speed-170)/260);
    ctx.save();ctx.globalAlpha=intensity;ctx.strokeStyle='#fff2d2';ctx.lineWidth=2;
    for(let i=0;i<15;i++){
      const x=(i*151+Math.floor(race.elapsed*62)*(i%3+1))%1280;
      const y=122+(i*91)%568;
      if(tooNearRoad(x,y,93))continue;
      const length=14+(i*13)%29;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-length,y+4);ctx.stroke();
    }
    ctx.restore();
  }

  function drawRaceWorld(game) {
    const race=game.race;
    scenery();
    drawSpeedStreaks(race);
    if (!race) return;
    if (race.player.gravel) {
      const p=pointAt(race.player.distance/CIRCUIT.length,race.player.lane);
      ctx.fillStyle='rgba(237,126,88,.32)';ctx.beginPath();ctx.arc(p.x,p.y,42+race.player.sparks*8,0,TAU);ctx.fill();
    }
    for (const rival of race.rivals) drawCar(rival,rival.distance,rival.lane,false,race);
    drawCar({ ...race.player.car, drifting:race.player.drifting, gravel:race.player.gravel },race.player.distance,race.player.lane,true,race);
  }

  function drawMiniMap(race) {
    const x=1068,y=13,w=183,h=77;
    panel(x,y,w,77,'rgba(19,33,39,.94)','rgba(241,221,177,.24)',9);
    text('COASTAL STAGE  /  04',x+10,y+11,7,'#9db1a3','left',800);
    const mx=x+11,my=y+23,mw=159,mh=46;
    ctx.save();ctx.beginPath();ctx.rect(mx,my,mw,mh);ctx.clip();ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();for(let i=0;i<CIRCUIT.samples.length;i+=5){const p=CIRCUIT.samples[i],px=mx+p.x/1280*mw,py=my+p.y/800*mh;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();
    ctx.strokeStyle='#7f8b76';ctx.lineWidth=13;ctx.stroke();ctx.strokeStyle='#263438';ctx.lineWidth=8;ctx.stroke();
    for(const rival of race?.rivals??[]){const p=pointAt(rival.distance/CIRCUIT.length,rival.lane);ctx.fillStyle=rival.color;ctx.beginPath();ctx.arc(mx+p.x/1280*mw,my+p.y/800*mh,2.5,0,TAU);ctx.fill();}
    if(race){const p=pointAt(race.player.distance/CIRCUIT.length,race.player.lane);ctx.fillStyle='#fff6d4';ctx.beginPath();ctx.arc(mx+p.x/1280*mw,my+p.y/800*mh,3.8,0,TAU);ctx.fill();ctx.strokeStyle='#58d6bc';ctx.lineWidth=1.3;ctx.stroke();}
    ctx.restore();
  }

  function drawHeader(game) {
    ctx.fillStyle='#101b21';ctx.fillRect(0,0,1280,104);ctx.fillStyle='#60d4b6';ctx.fillRect(0,99,1280,2);
    ctx.fillStyle='#edbd70';ctx.fillRect(24,21,4,48);
    text('ASHFALL',42,32,19,'#f3e8ca','left',850,'Georgia,serif');text('CIRCUIT',42,55,19,'#f3e8ca','left',850,'Georgia,serif');
    text('COASTAL RALLY  ·  STAGE 04',42,78,8,'#9aafa3','left',800);
    if(game.race){const r=game.race; panel(365,20,118,57,'#1a2b30',null,8);text(`LAP  ${String(Math.min(r.lap,3)).padStart(2,'0')}  /  03`,424,39,14,'#f4e7c8','center',800);text(r.phase==='finish'?'FINISH LINE':r.phase==='grid'?'GRID LIGHTS':'COASTAL LOOP',424,61,8,'#9fb4a8','center',750);
      const place=racePosition(r);panel(500,20,90,57,place===1?'#335e51':'#25363a',null,8);text(`P${place}`,545,41,23,place===1?'#c2f0c8':'#f2e6c8','center',850);text('OF 6 CARS',545,63,8,'#afc0ae','center',750);
      panel(606,20,136,57,'#1a2b30',null,8);text(formatTime(r.elapsed),674,41,17,'#f4e7c8','center',800);text(`BEST  ${formatTime(r.bestLap)}`,674,62,8,'#9fb4a8','center',750);
      drawMiniMap(r);
    }else{panel(382,25,405,50,'#1a2b30',null,8);text('A HARBOR LOOP ABOVE THE ASHFALL SEA',584,43,11,'#f2e6c8','center',800);text('ONE LONG BRIDGE  ·  TWO HAIRPINS  ·  THREE LAPS',584,61,8,'#91aa9d','center',750);drawMiniMap(null);}
  }

  function drawFooter(game) {
    ctx.fillStyle='#101b21';ctx.fillRect(0,712,1280,88);ctx.fillStyle='rgba(241,221,177,.15)';ctx.fillRect(0,712,1280,1);
    if(!game.race){text('SELECT A LINE  ·  THE COAST WILL KEEP SCORE',640,750,11,'#adc0b1','center',800);return;}
    const r=game.race,p=r.player;
    ctx.strokeStyle='rgba(240,224,185,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(56,755,30,Math.PI*.8,Math.PI*2.2);ctx.stroke();
    ctx.strokeStyle=p.speed>170?'#f1bd72':'#66d8bb';ctx.lineWidth=3;ctx.beginPath();ctx.arc(56,755,30,Math.PI*.8,Math.PI*.8+Math.PI*1.4*Math.min(p.speed/240,1));ctx.stroke();
    text(String(Math.round(p.speed)),56,752,19,'#fff1cf','center',850);text('KM/H',56,772,7,'#a9b9aa','center',800);
    text('SPEED',101,737,8,'#9fb1a6','left',800);text(p.gravel?'GRAVEL EDGE':'AUTO-CRUISE',101,755,10,p.gravel?'#f19b6c':'#f1e7cf','left',800);text(`LAST ${formatTime(r.lastLap)}`,101,773,8,'#8fa497','left',700);
    text('DRIFT CHARGE',275,735,8,'#9fb1a6','left',800);
    panel(275,747,218,15,'#243538',null,7);ctx.beginPath();ctx.roundRect(277,749,214*p.boost/100,11,5);ctx.fillStyle=p.boost>65?'#edbd70':'#5fd0b0';ctx.fill();
    text(p.drifting?'SLIDE TO CHARGE':'SPACE  ·  DRIFT',275,777,8,p.drifting?'#edbd70':'#a4b8a8','left',750);
    const message=driveDescription(r);panel(533,733,315,39,'#1a2b30','rgba(241,221,177,.1)',8);ctx.fillStyle=p.gravel?'#ef956d':r.slipstream?'#edbd70':'#62cdb0';ctx.fillRect(533,733,3,39);text(message,690,753,8,'#e6e2cf','center',800);
    text('← → LINE',889,742,8,'#e9dec3','center',800);text('↓ BRAKE',974,742,8,'#e9dec3','center',800);text('↑ BOOST',1064,742,8,'#e9dec3','center',800);text('P PAUSE  ·  R RESTART',1173,742,8,'#9aafa3','center',750);
    text('BRAKE BEFORE TURN-IN',930,770,8,'#8fa498','center',750);text('SLIPSTREAM THE CAR AHEAD',1092,770,8,'#8fa498','center',750);
  }

  function drawTitle(game) {
    ctx.fillStyle='rgba(9,20,24,.62)';ctx.fillRect(0,104,1280,608);
    panel(264,139,752,548,'rgba(18,31,36,.97)','rgba(239,218,175,.32)',19);
    ctx.fillStyle='#62d6ba';ctx.fillRect(300,172,4,68);
    text('A RALLY ABOVE THE ASHFALL SEA',328,176,9,'#9cc6b0','left',850);
    text('ASHFALL',324,215,37,'#f4e6c4','left',900,'Georgia,serif');
    text('CIRCUIT',324,255,37,'#f4e6c4','left',900,'Georgia,serif');
    text('The coast is narrow. Your line is yours.',328,286,13,'#b6c2ac','left',550);
    text('CHOOSE YOUR CAR',324,329,9,'#e5bd7b','left',850);
    CARS.forEach((car,i)=>{
      const x=318+i*215,y=354,selected=i===game.selected;
      panel(x,y,199,162,selected?'#25463f':'#202f32',selected?'#5ed5b3':'rgba(242,230,200,.12)',11);
      ctx.fillStyle=car.color;ctx.fillRect(x+14,y+15,4,28);
      text(car.name,x+28,y+24,11,'#f5e9cb','left',850);
      text(car.line,x+14,y+53,7,'#9fb3a6','left',800);
      drawCarIcon(x+100,y+89,car);
      text(car.blurb,x+99,y+125,8,'#c0c5ae','center',600);
      text(`${i+1}  /  PICK`,x+99,y+148,8,selected?'#77e0be':'#899e91','center',850);
    });
    text('3 LAPS  ·  5 RIVALS  ·  ONE CIRCUIT',640,551,10,'#f0d19a','center',850);
    text('← → STEER   ·   ↓ BRAKE   ·   SPACE DRIFT   ·   ↑ BOOST',640,579,9,'#bdc7b4','center',750);
    text('AUTO-CRUISE ON  /  FALSE START = +3 SEC',640,600,8,'#879d91','center',750);
    panel(489,619,302,42,'#69d5b7',null,8);text('ENTER  /  START THE LIGHTS',640,640,11,'#14272b','center',900);
    text('CLICK A CAR TO SELECT  ·  P PAUSE  ·  R INSTANT RESTART',640,677,8,'#93a99c','center',750);
  }
  function drawCarIcon(x,y,car){ctx.save();ctx.translate(x,y);ctx.rotate(-.08);ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(0,5,39,15,0,0,TAU);ctx.fill();ctx.fillStyle='#182528';ctx.fillRect(-25,-13,11,5);ctx.fillRect(12,-13,11,5);ctx.fillRect(-25,8,11,5);ctx.fillRect(12,8,11,5);ctx.fillStyle=car.color;ctx.beginPath();if(car.shape==='sprinter'){ctx.moveTo(38,0);ctx.lineTo(25,-10);ctx.lineTo(-24,-8);ctx.lineTo(-32,0);ctx.lineTo(-24,8);ctx.lineTo(25,10);}else if(car.shape==='climber'){ctx.moveTo(30,0);ctx.lineTo(22,-13);ctx.lineTo(-25,-12);ctx.lineTo(-31,-6);ctx.lineTo(-31,6);ctx.lineTo(-25,12);ctx.lineTo(22,13);}else ctx.roundRect(-31,-11,62,22,7);ctx.closePath();ctx.fill();ctx.fillStyle=car.stripe;ctx.fillRect(-20,-2,48,4);ctx.fillStyle='#20383c';ctx.beginPath();ctx.roundRect(4,-8,18,16,5);ctx.fill();ctx.restore();}

  function drawRaceOverlay(game) {
    const r=game.race;if(!r)return;
    if(r.phase==='grid'){
      panel(548,327,184,148,'rgba(17,31,35,.93)','rgba(242,230,200,.22)',16);
      text('START LIGHTS',640,351,9,'#bac6ae','center',850);
      for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(584+i*56,391,17,0,TAU);ctx.fillStyle=r.countdown<=(3-i)?'#ef745e':'#573f39';ctx.fill();ctx.strokeStyle='#c9a779';ctx.lineWidth=2;ctx.stroke();}
      text(r.penalty>0?'FALSE START':String(Math.max(1,Math.ceil(r.countdown))),640,438,15,r.penalty>0?'#f39370':'#f5e7c8','center',850);
    }
    if(game.screen==='paused'){
      ctx.fillStyle='rgba(9,19,23,.5)';ctx.fillRect(0,104,1280,608);panel(476,329,328,139,'rgba(19,34,38,.96)','rgba(239,218,175,.3)',14);text('PIT LANE PAUSE',640,367,19,'#f1e6c8','center',850,'Georgia,serif');text('P  /  ESC  TO REJOIN',640,411,10,'#6ed7b7','center',850);text('R RESTARTS THE WHOLE RACE',640,438,8,'#a5b5a4','center',700);
    }
    if(r.phase==='finish'){
      ctx.fillStyle='rgba(10,21,25,.63)';ctx.fillRect(0,104,1280,608);panel(408,195,464,426,'rgba(17,32,36,.97)','rgba(239,218,175,.38)',18);
      ctx.fillStyle='#edbd70';ctx.fillRect(408,195,464,4);
      text('ASHFALL CIRCUIT',640,235,10,'#9bc6af','center',850);text('CHEQUERED',640,282,31,'#f5e8ca','center',900,'Georgia,serif');
      const result=r.result;const suffix=result.position===1?'ST':result.position===2?'ND':result.position===3?'RD':'TH';
      text(`${result.position}${suffix}`,640,363,55,result.position===1?'#edbd70':'#d2ded0','center',900);
      text('FINAL POSITION',640,402,9,'#9fb2a4','center',850);
      ctx.fillStyle='rgba(244,229,197,.12)';ctx.fillRect(456,430,368,1);
      text('TOTAL TIME',537,461,8,'#9fb2a4','center',800);text(formatTime(result.time),537,488,18,'#f1e6c8','center',850);
      text('BEST LAP',741,461,8,'#9fb2a4','center',800);text(formatTime(result.bestLap),741,488,18,'#f1e6c8','center',850);
      text('A LONG BRIDGE. A LATE BRAKE. A CLEAN LINE HOME.',640,535,8,'#d0c4a7','center',750);
      panel(493,567,294,39,'#65d4b5',null,8);text('R  /  RUN IT AGAIN',640,587,10,'#152a2b','center',900);
    }
    if(game.flashTime>0&&r.phase==='drive'&&game.flash&&game.flash!=='GO!'){
      panel(512,118,256,30,'rgba(21,36,39,.86)','rgba(240,220,180,.12)',8);text(game.flash,640,133,9,'#f1d9a7','center',850);
    }
    if(game.flashTime>0&&game.flash==='GO!'&&r.phase==='drive'){
      panel(542,333,196,66,'rgba(19,38,39,.9)','rgba(113,224,188,.45)',14);text('GO!',640,366,32,'#79e0bd','center',900,'Georgia,serif');
    }
  }

  function draw(game) {
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0e181d';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(pixelRatio*scale,0,0,pixelRatio*scale,pixelRatio*offsetX,pixelRatio*offsetY);
    const speed=game.race?.player.speed??0, shake=game.screen==='race'&&game.race?.phase==='drive'?Math.max(0,speed-205)*.012:0;
    ctx.save();if(shake)ctx.translate(Math.sin(game.race.elapsed*46)*shake,Math.cos(game.race.elapsed*37)*shake);
    drawRaceWorld(game);ctx.restore();
    drawHeader(game);drawFooter(game);
    if(game.screen==='title')drawTitle(game);
    drawRaceOverlay(game);
  }
  return { draw, toWorld };
}
