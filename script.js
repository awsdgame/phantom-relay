
const cvs = document.getElementById('game'); const ctx = cvs.getContext('2d'); const W=cvs.width,H=cvs.height;

// Runner archetypes
const roster = [
  { name:'Aero', color:'#9fd', ability:'doubleJump' },
  { name:'Bolt', color:'#ffd37a', ability:'dash' },
  { name:'Glide', color:'#bda4ff', ability:'glide' }
];

// Team of 3 phantoms
let team = roster.map((r,i)=>({
  id:i, name:r.name, color:r.color, ability:r.ability,
  x:140, y:H-70, vx:0, vy:0, w:18, h:28, alive:true, usedAbility:false, jumpCount:0
}));
let activeIndex = 0; // which phantom currently controlled
let distance = 0;

// World obstacles
let obstacles = []; // each: {x,y,w,h}
let spawnTimer = 0;
let gameOver=false;

// Input
const keys = new Set();
addEventListener('keydown', e=>{ keys.add(e.key); if(['ArrowUp','ArrowLeft','ArrowRight','z','x','Z','X'].includes(e.key)) e.preventDefault(); });
addEventListener('keyup', e=> keys.delete(e.key));

function spawnObstacle(){
  const y = H-60; const w = 18 + Math.random()*28; const h = 18 + Math.random()*18;
  obstacles.push({ x: W+20, y: y - h + 6, w, h });
}

function swapRunner(){
  // find next alive
  for(let i=1;i<=team.length;i++){
    const idx = (activeIndex + i) % team.length;
    if(team[idx].alive){ activeIndex = idx; team[activeIndex].usedAbility=false; return; }
  }
}

function useAbility(r){
  if(r.usedAbility) return;
  if(r.ability==='doubleJump'){
    if(r.jumpCount<2){ r.vy = -10; r.jumpCount++; }
  } else if(r.ability==='dash'){
    r.vx += (keys.has('ArrowRight')?3 : (keys.has('ArrowLeft')?-3: 3));
  } else if(r.ability==='glide'){
    r.vy = Math.max(r.vy, -2); // slow fall
    r.glideUntil = Date.now() + 700;
  }
  r.usedAbility = true;
}

function update(){
  if(gameOver) return;
  // spawn obstacles gradually
  spawnTimer -= 1 + Math.floor(distance/500);
  if(spawnTimer<=0){ spawnObstacle(); spawnTimer = 60 + Math.random()*80; }

  // active control
  const p = team[activeIndex];
  if(!p.alive){ swapRunner(); }

  // input movement for active phantom
  if(keys.has('ArrowLeft')) p.vx -= 0.6;
  if(keys.has('ArrowRight')) p.vx += 0.6;
  // jump
  if(keys.has('ArrowUp')){
    if(p.onGround){ p.vy = -10; p.onGround=false; p.jumpCount=1; }
  }
  // swap
  if(keys.has('z') || keys.has('Z')){ // trigger once per press
    if(!swapPressed){ swapRunner(); swapPressed=true; }
  } else swapPressed=false;
  // ability
  if((keys.has('x')||keys.has('X')) && !abilityPressed){ useAbility(p); abilityPressed=true; } else if(!(keys.has('x')||keys.has('X'))) abilityPressed=false;

  // physics update for all team members (only active receives inputs)
  for(const r of team){
    // gravity
    if(!(r.ability==='glide' && r.glideUntil && Date.now()<r.glideUntil)) r.vy += 0.6; else r.vy += 0.12;
    r.vx *= 0.92; r.vy = Math.min(14, r.vy);
    r.x += r.vx; r.y += r.vy;
    // ground
    if(r.y > H-60){ r.y = H-60; r.vy = 0; r.onGround=true; r.jumpCount=0; }
  }

  // Scroll world left based on active runner speed (gives distance)
  const scroll = 2 + Math.abs(team[activeIndex].vx)*0.25 + Math.min(1.6, distance/2000);
  distance += scroll;
  for(const o of obstacles){ o.x -= scroll; }
  obstacles = obstacles.filter(o=> o.x + o.w > -40);

  // collisions: check each runner against obstacles
  for(const r of team){ if(!r.alive) continue; for(const o of obstacles){ if(r.x + r.w/2 > o.x && r.x - r.w/2 < o.x + o.w && r.y + r.h/2 > o.y){
      // collision
      r.alive = false;
      if(r.id === activeIndex){ // active died -> auto swap
        swapRunner();
      }
      break;
    } } }

  // check team alive
  if(team.every(t=>!t.alive)){ gameOver=true; setTimeout(()=>alert('All phantoms exhausted! Distance: '+Math.floor(distance)+' m'),50); }

  draw(); requestAnimationFrame(update);
}

let swapPressed=false, abilityPressed=false;

function draw(){
  ctx.clearRect(0,0,W,H);
  // background parallax
  ctx.fillStyle='#012633'; ctx.fillRect(0,0,W,H);
  for(let i=0;i<8;i++){ ctx.globalAlpha=0.05+0.02*i; ctx.fillStyle='#0a3a4d'; ctx.fillRect(0,(i*40 + (distance*0.02)%40),W,20); }
  ctx.globalAlpha=1;

  // draw obstacles
  ctx.fillStyle='#7a3a2a'; for(const o of obstacles){ ctx.fillRect(o.x, o.y, o.w, o.h); }

  // draw runners (left-to-right stack)
  for(let i=0;i<team.length;i++){
    const r = team[i];
    // slight vertical offset to show stacked ghosts
    const offsetY = (i - activeIndex) * -6;
    ctx.globalAlpha = r.alive?1:0.35;
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.ellipse(r.x, r.y + offsetY, r.w/2, r.h/2, 0,0,Math.PI*2); ctx.fill();
    // name
    ctx.fillStyle='#001'; ctx.font='11px system-ui'; ctx.fillText(r.name, r.x-18, r.y - 18 + offsetY);
    // active ring
    if(i===activeIndex){ ctx.strokeStyle='#ffd37a'; ctx.lineWidth=2; ctx.strokeRect(r.x-22, r.y-32 + offsetY, 44, 36); }
  }

  // UI
  document.getElementById('ui').textContent = `Distance: ${Math.floor(distance)} m  |  Active: ${team.filter(t=>t.alive).length}/${team.length}`;
}

// start positions
for(let i=0;i<team.length;i++){ team[i].x = 140 - i*10; team[i].y = H-60; }
update();
