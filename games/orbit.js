// Orbit Shift — the scene is rasterised once at the game's native resolution.
(() => {
  'use strict';
  const W = 480, H = 270, CX = W / 2, CY = H / 2;
  const TAU = Math.PI * 2, START = -Math.PI * 0.75;
  const INNER = 87, OUTER = 116;
  const { floor, round, sin, cos, sqrt, min, max } = Math;

  function surface(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function sprite(rows, colors) {
    const c = surface(rows[0].length, rows.length);
    const p = c.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      p.fillStyle = colors[ch];
      p.fillRect(x, y, 1, 1);
    }));
    return c;
  }

  const rocket = sprite([
    '......kkkk...............',
    '...kkkrrrkk..............',
    '.kkrrrhhrrrk.............',
    '.krrrrrsssrwkkkkkk.......',
    '..kssrkwppwwwwwwwwkk.....',
    '...kkkpwppwwwwwwwwwrkk...',
    '..kmmpwpppwwwkkkkpprrrk..',
    '..kddpwpppwwkcwcckprrrrk.',
    '..kmmpwpppppkccbbkprrrk..',
    '...kkkmmmmmpbkkkkmmrkk...',
    '..kssrkmmmmmmmmmmmkk.....',
    '.krrrrrsssrskkkkkk.......',
    '.kkrrrssrrrk.............',
    '...kkkrrrkk..............',
    '......kkkk...............'
  ], {
    k:'#090c21', r:'#ff4d35', s:'#ad2845', h:'#ffad72',
    m:'#7282aa', d:'#334277', w:'#fffede', p:'#cce7f1', c:'#28ebff', b:'#1381dc'
  });
  const rock = sprite([
    '.......rrrrrr......',
    '....rrrohhwworr....',
    '...rohhggghhhhhr...',
    '..rhgpppggghhhphrr.',
    '..ohgsspppggpppphr.',
    '.rhgskksppppppsspor',
    '.rogsssspppsssspgor',
    'rhhgppppppskkksspor',
    'roggpppgpsskkksspor',
    'ropppgpgppssssspsor',
    '.rppassppppsspppsor',
    '.roassssppppsasssr.',
    '.roskksspapsssskkr.',
    '..rosksspsassskkr..',
    '...roosssskkskkor..',
    '....rrroskkkkorr...',
    '.......rrrrrr......'
  ], {
    r:'#e44539',o:'#ff763d',h:'#ffa956',w:'#ffdda5',g:'#bd8075',
    p:'#85546a',s:'#54314f',k:'#2d193f',a:'#ff7845'
  });
  const star = sprite([
    '......g......',
    '.....gyg.....',
    '.....ywy.....',
    '....gywyg....',
    'ggggywyyygggg',
    '.gywwyyyyyyg.',
    '..gyyyyyyyg..',
    '...gyyyyog...',
    '...gyyyyog...',
    '..gyyyoyyog..',
    '..gyog.gyog..',
    '..gg.....gg..'
  ], { g:'#ff8d24',y:'#ffdf4a',w:'#fffdd3',o:'#ffbb22' });
  const heart = sprite([
    '.rrr..rrr.', 'rhhrrrrrrr', 'rhrrrrrrrr', 'rrrrrrrrrs',
    '.rrrrrrss.', '..rrrrss..', '...rrss...', '....ss....'
  ], { r:'#ff523f',h:'#ffcb9e',s:'#be3050' });
  const numerals = [
    '75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'
  ];

  function makeSpace() {
    const canvas = surface(W,H), pen = canvas.getContext('2d');
    // A repeatable field of interstellar dust behind the play area.
    let seed = 7521;
    const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
    const grid = Float32Array.from({ length: 256 * 256 }, random);
    function noise(x,y) {
      const u = floor(x), v = floor(y);
      const i = ((u & 255) + (v & 255) * 256);
      const a = x - u, b = y - v;
      const top = grid[i] * (1-a) + grid[(i+1)&65535] * a;
      const bot = grid[(i+256)&65535] * (1-a) + grid[(i+257)&65535] * a;
      return top * (1-b) + bot * b;
    }
    const fill = (x,y,w,h,color) => {
      pen.fillStyle = color;
      pen.fillRect(x,y,w,h);
    };
    const shades = [0x070c20,0x09112b,0x0b1838,0x10204b,0x162758,0x1b336d,0x223b7c,0x2e438a];
    const purple = [0x070c20,0x0f102d,0x15143c,0x23184f,0x311e62,0x40266e,0x562c82,0x74328f];
    const skyPixels = pen.createImageData(W,H);
    const pixels = skyPixels.data;
    let offset = 0;
    for (let y=0; y<H; y++) {
      for (let x=0; x<W; x++) {
        const n = noise(x/56,y/38) + .52*noise(x/17,y/9) + .24*noise(x/5,y/4);
        const d = y + .43*x - 223 + (n-.91)*75;
        const strength = max(0, 1 - Math.abs(d)/103);
        const palette = d < -28 ? purple : shades;
        const level = (n-.3) * (1.1 + strength*4.8) + random()*.32;
        const color = palette[min(7,max(0,floor(level)))];
        pixels[offset++] = color >> 16;
        pixels[offset++] = (color >> 8) & 255;
        pixels[offset++] = color & 255;
        pixels[offset++] = 255;
      }
    }
    pen.putImageData(skyPixels,0,0);
    const stars = ['#3b5277','#9e87cd','#5d81c4','#d8eaff','#81ebff'];
    for (let i=0; i<1140; i++) {
      const x = floor(random()*W), y = floor(random()*H);
      const color = stars[floor(random()**2*5)];
      if (i<26) {
        fill(x-1,y,3,1,color);
        fill(x,y-2,1,5,color);
        fill(x,y,1,1,'#e1faff');
      } else {
        fill(x,y,1,1,color);
      }
    }
    // Distant meteors.
    for (const [x,y,length] of [[30,128,65],[68,129,24],[360,75,84],[359,53,33],[403,109,20]]) {
      for (let j=0; j<length; j++) {
        pen.globalAlpha = 1 - j/length;
        fill(x+j,y-floor(j*.5),2,1,j<10?'#ccfcff':'#46a7ff');
        fill(x+j,y-floor(j*.5)+1,3,1,'#2854b8');
      }
      pen.globalAlpha = 1;
      fill(x-1,y,3,2,'#efffff');
    }

    function planet(cx, cy, r, palette) {
      for (let y=-r-16; y<=r+16; y++) {
        for (let x=-r-16; x<=r+16; x++) {
          const d = sqrt(x*x+y*y), nx = x/r, ny = y/r;
          if (d>r) {
            pen.globalAlpha = max(0,1-(d-r)/16)**3 * .55;
            fill(cx+x,cy+y,1,1,palette[7]);
            continue;
          }
          pen.globalAlpha = 1;
          const nz = sqrt(max(0,1-nx*nx-ny*ny));
          // Project the curved bands and streaks onto a lit sphere.
          const lat = (ny*.97 + nx*.22 + nz*.27)*r;
          const curl = noise(x*.033, lat*.12)*4 + noise(x*.12,lat*.42);
          const band = sin((lat+curl)*.32) + .47*sin((lat+curl)*.9);
          const cloud = noise((x+lat*.5)/16,(lat+curl)/3) + .32*noise(x/6,lat);
          const light = -.63*nx - .68*ny + .38*nz;
          let k = 3.65 + light*4.2 + band*1.14 + (cloud-.6)*2 + random()*.42;
          if (cloud > .96 && light > -.25) k+=2;
          if (d>r-2) k = max(k+1, 3 + light*5);
          if (d>r-1) k = 7 + light*4;
          fill(cx+x,cy+y,1,1,palette[min(palette.length-1,max(0,floor(k)))]);
        }
      }
      pen.globalAlpha = 1;
    }
    const cyan = [
      '#120e3c','#191755','#172171','#193a99','#154eae','#0c68c2',
      '#098ed5','#09b3ed','#2addf4','#66f7fa','#b0ffff','#eeffff'
    ];
    const coral = [
      '#1b1241','#341948','#522159','#8f3064','#c13d60','#e65359',
      '#ef795d','#fc9764','#ffbe7a','#ffd89d','#ffeac6','#fff9da'
    ];
    planet(81,58,18,coral);
    planet(112,38,5,coral);
    planet(414,192,11,cyan);
    planet(CX,CY,65,cyan);
    for (const r of [INNER, OUTER]) {
      for (let i=0; i<TAU*r; i+=.66) {
        const a = i/r;
        fill(round(CX+r*cos(a)),round(CY+r*sin(a)),1,1,
          i%6 < 4 ? '#588dc0' : '#2f557f');
      }
    }
    return canvas;
  }

  function position(a,r) {
    return { x:round(CX+cos(START+a)*r), y:round(CY+sin(START+a)*r) };
  }

  let sky;
  window.createOrbit = (canvas, { sound, onEnd }) => {
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    sky ||= makeSpace();

    const STEP = TAU / 8;
    const pattern = [
      [INNER,star], [OUTER,star], [INNER,rock], [OUTER,star],
      [OUTER,rock], [INNER,star], [INNER,rock]
    ];
    const objects = pattern.map(([r,icon], i) => ({ a:(i+1)*STEP, r, icon }));
    const sparks = [];
    let angle = 0, target = INNER, radius = INNER, next = 8;
    let score = 0, lives = 3, time = 0, immunity = 0;
    let state = 'ready', lastTime, frame;
    const trail = Array.from({length:26}, (_,i) => position(-i*.023,INNER));
    const priorTouch = canvas.style.touchAction;
    canvas.style.touchAction = 'none';

    function burst(x,y,colors) {
      for (let i=0; i<18; i++) {
        const dir = Math.random()*TAU, speed = 16+Math.random()*62;
        sparks.push({ x,y, vx:cos(dir)*speed, vy:sin(dir)*speed,
          t:.18+Math.random()*.32, color:colors[i%colors.length] });
      }
    }
    function update(dt) {
      time += dt;
      immunity = max(0,immunity-dt);
      const lap = floor(angle/TAU);
      angle += dt * min(2.12,1.10 + time*.023);
      const step = dt*182;
      radius += min(step,max(-step,target-radius));
      const ship = position(angle,radius);
      const tip = trail[0];
      if (Math.hypot(ship.x-tip.x,ship.y-tip.y)>=1.9) {
        trail.unshift(ship);
        if (trail.length>26) trail.pop();
      }
      if (floor(angle/TAU)>lap) {
        score += 5;
        sound('point');
      }
      for (const item of objects) {
        if (item.used || Math.abs(item.a-angle)>.2) continue;
        const {x,y} = position(item.a,item.r);
        const distance = Math.hypot(ship.x-x,ship.y-y);
        if (item.icon===star && distance<14) {
          score+=10;
          item.used = true;
          burst(x,y,['#ffaf39','#ffe553','#fff5a8']);
          sound('pick');
        } else if (item.icon===rock && !immunity && distance<12) {
          lives--;
          immunity = 1.18;
          item.used = true;
          burst(x,y,['#ff543b','#ffac50','#fff9c1']);
          sound('lose');
        }
      }
      if (objects[0].a < angle-.47) objects.shift();
      // Reveal a new gate only when the rocket has cleared it on the prior lap.
      if (next*STEP-angle < TAU-.68) {
        const i = next++;
        const obstacle = i%2===0 || (i>22 && i%4===1);
        let r = Math.random() < .5 ? INNER : OUTER;
        // Avoid long runs of rocks in one lane that reward idling.
        if (obstacle && objects.filter(o=>o.icon===rock).slice(-2).every(o=>o.r===r)) {
          r = r===INNER ? OUTER : INNER;
        }
        objects.push({a:i*STEP, r, icon:obstacle?rock:star});
      }
      for (let i=sparks.length-1; i>=0; i--) {
        const s = sparks[i];
        s.x+=dt*s.vx;
        s.y+=dt*s.vy;
        s.t-=dt;
        if (s.t<=0) sparks.splice(i,1);
      }
    }

    function draw() {
      ctx.drawImage(sky,0,0);
      for (const [x,y,s] of [[60,181,1],[440,56,2],[396,130,3],[109,213,4],[349,207,5],[120,97,6]]) {
        ctx.globalAlpha = .5+.5*sin(time*3+s*3.1);
        ctx.fillStyle = '#9df8ff';
        ctx.fillRect(x-2,y,5,1);
        ctx.fillRect(x,y-2,1,5);
      }
      ctx.globalAlpha = 1;
      for (const item of objects) {
        if (item.used) continue;
        const {x,y} = position(item.a,item.r);
        const hot = item.icon===star;
        ctx.globalAlpha = min(1, max(0, (.47+item.a-angle)*4));
        if (hot) {
          ctx.fillStyle = '#ffae2624';
          ctx.beginPath();
          ctx.arc(x,y,10+sin(time*5+item.a),0,TAU);
          ctx.fill();
        }
        ctx.drawImage(item.icon,x-floor(item.icon.width/2),y-floor(item.icon.height/2));
      }
      ctx.globalAlpha = 1;
      for (let i=trail.length-1; i>=0; i--) {
        const {x,y} = trail[i];
        const size = i<10 ? 5 : i<18 ? 3 : 2;
        ctx.globalAlpha = 1-i/trail.length;
        ctx.fillStyle = i<7 ? '#ffffb9' : i<12 ? '#ffa533' : '#fc4f2e';
        ctx.fillRect(x-floor(size/2),y-floor(size/2),size,size);
      }
      const ship = position(angle,radius);
      ctx.save();
      if (immunity>0 && floor(immunity*10)%2) ctx.globalAlpha = .48;
      ctx.translate(ship.x,ship.y);
      ctx.rotate(START+angle+Math.PI/2 - Math.sign(target-radius)*.47);
      ctx.drawImage(rocket,-12,-7);
      ctx.restore();
      for (const s of sparks) {
        ctx.fillStyle = s.color;
        ctx.fillRect(round(s.x),round(s.y),2,2);
      }
      ctx.drawImage(star,13,12);
      let left = 32;
      ctx.fillStyle = '#fffefa';
      for (const c of String(score).padStart(4,'0')) {
        const digit = numerals[c];
        for (let j=0;j<5;j++) for (let k=0;k<3;k++) {
          if (digit[j] & (4>>k)) ctx.fillRect(left+2*k,13+j*2,2,2);
        }
        left+=9;
      }
      for (let i=0; i<3; i++) {
        ctx.globalAlpha = i<lives ? 1 : .22;
        ctx.drawImage(heart,W-68+i*20,12,15,12);
      }
      ctx.globalAlpha = 1;
    }

    function switchOrbit(event) {
      if (state!=='running' || event.defaultPrevented) return;
      if (event.type==='keydown') {
        if (!['Space','ArrowUp'].includes(event.code) || event.altKey || event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        if (event.repeat) return;
      } else {
        if (!event.isPrimary || event.button!==0) return;
        event.preventDefault();
      }
      target = target===INNER ? OUTER : INNER;
      sound('jump');
    }
    function stop(status) {
      state = status;
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown',switchOrbit);
      canvas.removeEventListener('pointerdown',switchOrbit);
    }
    function tick(now) {
      if (state!=='running') return;
      const dt = min(.08, max(0,(now-lastTime)/1000));
      lastTime = now;
      update(dt);
      draw();
      if (!lives) {
        stop('ended');
        onEnd(score);
      } else {
        frame = requestAnimationFrame(tick);
      }
    }
    function run() {
      state = 'running';
      window.addEventListener('keydown',switchOrbit);
      canvas.addEventListener('pointerdown',switchOrbit);
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
    draw();
    return {
      start() { if (state==='ready') run(); },
      pause() { if (state==='running') stop('paused'); },
      resume() { if (state==='paused') run(); },
      destroy() {
        stop('destroyed');
        canvas.style.touchAction = priorTouch;
      }
    };
  };
})();
