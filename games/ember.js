// Ember Run. Draw the static pixel scenery once and scroll it in layers.
window.createEmber = function createEmber(canvas, { sound, onEnd }) {
  const W = 480, H = 270, ground = 211, runner = 86;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingEnabled = false;
  const previousTouch = canvas.style.touchAction;
  canvas.style.touchAction = "none";
  let seed = 864;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const roll = max => Math.floor(random() * max);

  function rect(c, color, x, y, w = 1, h = 1) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function layer(width, height, paint) {
    const sheet = document.createElement("canvas");
    sheet.width = width;
    sheet.height = height;
    paint(sheet.getContext("2d"), width, height);
    return sheet;
  }

  function twinkle(c, x, y, color, size) {
    rect(c, color, x - size, y, 2 * size + 1);
    rect(c, color, x, y - size, 1, 2 * size + 1);
    rect(c, "#fffdeb", x, y);
  }

  function planet(c, x, y, radius) {
    function ring(front) {
      for (let i = -65; i <= 65; i++) {
        const r = Math.sqrt(65 * 65 - i * i) / 6;
        const j = y - i * 0.29 + (front ? r : -r);
        rect(c, front ? "#ff8e67" : "#c85e7a", x + i, j, 1, 3);
        rect(c, "#ffe4a3", x + i, j, 1, 1);
        rect(c, "#ffb78f", x + i, j + (front ? 5 : -3));
      }
    }
    ring(false);
    const colors = ["#ffdeb0", "#ffba7f", "#ff925f", "#ff704c", "#e74a56", "#b4315a", "#802768"];
    for (let j = -radius; j <= radius; j++) {
      const span = Math.floor(Math.sqrt(radius ** 2 - j * j));
      for (let i = -span; i <= span; i++) {
        const band = j + i * .29 + Math.cos(i * .05) * 2;
        const shade = Math.hypot(i + 14, j + 23) / 13;
        const stripe = Math.sin(Math.floor(band / 3) * 8) * .75;
        const tone = Math.max(0, Math.min(6, Math.floor(shade + stripe + .6)));
        const rim = i * i + j * j > (radius - 1.3) ** 2;
        rect(c, rim && band < 1 ? "#ffe5af" : colors[tone], x + i, y + j);
      }
    }
    ring(true);
  }

  const sky = layer(W, H, c => {
    const bands = ["#080e28", "#0b1232", "#0f1741", "#121e4e", "#14275f", "#163372",
      "#18418a", "#1a559d", "#2172ad", "#3699bc", "#68c5cd", "#ffcda6"];
    bands.forEach((color, i) => rect(c, color, 0, i * 14, W, 14));
    for (let i = 0; i < 290; i++) {
      rect(c, ["#5182a8", "#fff4d8", "#5092dc", "#9dcef1"][roll(4)], roll(W), roll(128));
    }
    for (const [x, y] of [[56, 70], [157, 30], [206, 84], [285, 16], [432, 46]]) {
      twinkle(c, x, y, "#8cdaf8", 1);
    }
    for (let i = 0; i < 44; i++) {
      rect(c, i < 4 ? "#fffede" : i < 17 ? "#60d6ed" : "#3472ac", 185 + i, 61 - i * .46);
    }
    planet(c, 315, 62, 36);
    for (let i = 0; i < 38; i++) {
      const x = roll(W), y = 93 + roll(66);
      const color = y < 120 ? "#4155a3" : "#727dc2";
      rect(c, color, x, y, 24 + roll(62), 2);
      rect(c, color, x + 17, y - 3, 10 + roll(24), 3);
      rect(c, "#fc939d", x + 10, y + 2, 20 + roll(27));
    }
  });

  function pine(c, x, y, height, color, edge) {
    rect(c, color, x - 1, y - height, 3, height);
    for (let j = 0; j < height * .92; j++) {
      const width = Math.floor((j * .115 + 1) * (.58 + .53 * (j % 10) / 10) + random() * 2);
      const top = y - height + j;
      rect(c, color, x - width, top, 2 * width + 1);
      if (random() < .6) rect(c, edge, x + width, top, 1 + roll(2));
    }
  }

  const peaks = layer(768, H, (c, w) => {
    for (let i = 0; i < 2; i++) {
      for (let x = 0; x < w; x++) {
        const t = 2 * Math.PI * x / w;
        const ridge = Math.sin(t * 3 + i) * 24 + 11 * Math.sin(t * 7) + 6 * Math.sin(t * 13);
        const y = Math.floor(142 + i * 23 + ridge + 3 * Math.sin(t * 51)) + roll(3);
        rect(c, i ? "#164572" : "#3167a2", x, y, 1, H - y);
        if (Math.cos(3 * t + i) < -.1) {
          rect(c, i ? "#185681" : "#4784b6", x, y, 1, 2 + roll(9));
        }
        if (i && roll(6) === 0) pine(c, x, y + 3, 4 + roll(13), "#174476", "#20557c");
      }
    }
    rect(c, "#1c6b92", 0, 174, w, H - 174);
    for (let i = 0; i < 300; i++) {
      const x = roll(w);
      rect(c, Math.abs(x - 315) < 56 ? "#ffc1a2" : "#3399b8", x, 174 + roll(35), 2 + roll(13));
    }
  });

  function forest(base, amplitude, tree, color, edge) {
    return layer(720, H, (c, w) => {
      for (let x = 0; x < w; x++) {
        const t = 2 * Math.PI * x / w;
        const hill = (1 + Math.cos(t * 3)) / 2;
        const y = Math.round(base - hill * amplitude - 4 * Math.sin(t * 9));
        rect(c, color, x, y, 1, H - y);
        if (x > 12 && x < w - 12 && roll(6) === 0) {
          pine(c, x, y + 4, 8 + Math.floor((.36 + hill) * roll(tree)), color, edge);
        }
      }
    });
  }
  const grove = forest(207, 42, 44, "#0b435a", "#107082");
  const trees = forest(226, 36, 76, "#081d37", "#08615e");
  const rock = layer(512, H - ground, (c, w, h) => {
    rect(c, "#090f23", 0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      const x = roll(w), y = roll(h), size = 4 + roll(14);
      const color = y < 20 ? "#172743" : "#111a33";
      rect(c, color, x, y, size, size - 2);
      rect(c, color, x - 2, y + 2, size, size - 6);
      rect(c, "#070d21", x - 1, y - 2, size, 2);
      if (roll(5) === 0) rect(c, "#245367", x + 3, y, 4);
    }
    rect(c, "#09515b", 0, 0, w, 7);
    for (let x = 0; x < w; x += 2) {
      rect(c, "#0b424e", x, 6, 2, 1 + roll(6));
      if (roll(7) === 0) rect(c, "#0c6265", x, 1, 2, 6 + roll(16));
      rect(c, "#108179", x, 1, 2, 1 + roll(6));
      rect(c, "#26b698", x, 0, 2, 1 + roll(4));
      rect(c, roll(3) ? "#5ce0ae" : "#b2f3ae", x, 0, 2);
    }
  });

  function cliff(left, right) {
    if (left > W || right < 0) return;
    for (let x = Math.max(0, left); x < Math.min(W, right);) {
      const src = (x + Math.floor(distance)) % rock.width;
      const size = Math.min(rock.width - src, right - x, W - x);
      ctx.drawImage(rock, src, 0, size, rock.height, x, ground, size, rock.height);
      x += size;
    }
    for (let i = 0; i < 2; i++) {
      const x = i ? right : left, dir = i ? -1 : 1;
      for (let j = 0; j < 5; j++) {
        rect(ctx, j ? "#122a41" : "#1ca584", x + dir * (j % 3) - 2, ground + 2 + 11 * j, 4, 10);
      }
    }
    const world = Math.floor(distance);
    for (let x = 7 - (world % 7); x < Math.min(W, right - 4); x += 7) {
      if (x < left + 6) continue;
      const n = (x + world) % 37;
      if (n % 4) continue;
      rect(ctx, "#158474", x, ground - 4, 2, 4);
      rect(ctx, "#23977d", x - 2, ground - 3, 2, 2);
      if (n === 16) rect(ctx, "#ff9276", x, ground - 6, 2, 2);
    }
  }

  function crystal(x, height) {
    for (let j = 0; j < height; j++) {
      const width = Math.min(6, Math.floor(.35 * j));
      const cx = x + Math.floor((height - j) * .14);
      const y = ground - height + j;
      rect(ctx, "#4a187b", cx - width - 1, y, 3 + width * 2);
      rect(ctx, "#9d42dd", cx - width, y, width + 1);
      rect(ctx, "#ff86ec", cx - width - 1, y, 2);
      rect(ctx, "#cc57ed", cx + width, y);
    }
    twinkle(ctx, x + Math.round(height * .14), ground - height, "#ffd2ff", 1);
  }

  function ember(x, y) {
    for (let j = -9; j <= 9; j++) {
      const width = Math.min(9, 12 - Math.abs(j));
      rect(ctx, "#ff6d311f", x - width, y + j, width * 2 + 1);
      if (Math.abs(j) <= 7) rect(ctx, "#ff6d3146", x - width + 3, y + j, width * 2 - 5);
    }
    for (let j = -5; j <= 5; j++) {
      const width = Math.min(4, 5 - Math.abs(j));
      rect(ctx, "#ff6b34", x - width, y + j, width * 2 + 1);
      if (width > 1) rect(ctx, "#ffc65e", x - width + 1, y + j, width * 2 - 1);
    }
    rect(ctx, "#fffcc9", x - 1, y - 2, 3, 5);
  }

  const suit = [
    "      #######     ",
    "    ##wwwwwww##   ",
    "   #bwwwwwwwwww#  ",
    "  #bwwwwwwwwwwww# ",
    "  #bwwww######### ",
    " #bwww##v$$$$$$$##",
    " #bwww#v$qqqvvvvv#",
    " #bbww#v$qv______#",
    " #aabw#v_________#",
    " #aabb#v_________#",
    "  #aab#vv______vv#",
    "  #aabb##vvvvvv## ",
    "   ##abbw######w# ",
    "    #rrrrroooor#  ",
    "  ###rrrrrrrrr#   ",
    " #bb#bwwwwwbww#   ",
    " #aa#abwwwwwrr#   ",
    " #aa#abbwwwwbb#   ",
    " #aa#abbwwwwww#   ",
    "  ###aaabbbbb#    ",
    "     ########     "
  ];
  const palette = { "#": "#080e25", a: "#60829c", b: "#abcfd8", w: "#fffae8", v: "#11506e",
    _: "#0b2039", "$": "#2edcee", q: "#baffff", r: "#ff4526", o: "#ff9252" };
  const astronaut = layer(18, suit.length, c => {
    suit.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (palette[pixel]) rect(c, palette[pixel], x, y);
    }));
  });

  function drawRunner() {
    const x = runner - 9;
    const stride = grounded ? Math.sin(distance * .21) : 1;
    const top = Math.round(feet) - 25 - Math.round(Math.abs(stride) * 1.6);
    for (let j = 0; j < 29; j++) {
      const y = top + 13 + Math.round(Math.sin(time * 10 - j * .24) * (1 + j / 9) - j * .14);
      rect(ctx, j > 9 ? "#ed2f22" : "#ff4228", x + 5 - j, y, 1, j > 23 ? 2 : 4);
      rect(ctx, "#ff8b38", x + 5 - j, y, 1);
    }
    for (let i = -1; i <= 1; i += 2) {
      const lx = x + 7 + Math.round(i * (2 + 4 * stride));
      const ly = top + 19 - Math.round(i * stride * 1.8);
      rect(ctx, "#070f26", lx - 1, ly, 7, 7);
      rect(ctx, i < 0 ? "#85a7b6" : "#fff3de", lx, ly + 1, 4, 3);
      rect(ctx, "#75a0ab", lx, ly + 4, 6, 2);
    }
    ctx.drawImage(astronaut, x, top);
    const arm = x + Math.round(3 - 3 * stride);
    rect(ctx, "#0b2039", arm, top + 15, 6, 6);
    rect(ctx, "#d5eced", arm + 1, top + 15, 4, 4);
    rect(ctx, "#72a0b7", arm + 1, top + 19, 4);
  }

  const digits = ["75557","26227","71747","71717","55711","74717","74757","71111","75757","75717"];
  function hud() {
    rect(ctx, "#070d27c9", 8, 8, 76, 20);
    ember(18, 18);
    [...String(score()).padStart(6, "0")].forEach((n, i) => {
      [...digits[n]].forEach((row, y) => {
        for (let x = 0; x < 3; x++) {
          if (Number(row) & (4 >> x)) rect(ctx, "#fff7e2", 31 + 8 * i + 2 * x, 13 + y * 2, 2, 2);
        }
      });
    });
  }

  const hazards = [], embers = [], particles = [];
  let distance, feet, vy, time, collected, next, count, grounded, jumps, grace, buffer;
  let state = "ready", ticket, last;
  const score = () => Math.floor(distance / 50) + collected * 10;

  function generate() {
    while (next < distance + W + 280) {
      const gap = count === 1 || (count > 2 && roll(3) === 0);
      const width = gap ? 44 + Math.min(36, Math.floor(next / 280)) + roll(9) : 22 + roll(10);
      hazards.push({ x: next, gap, width });
      for (let i = -1; i <= 1; i++) {
        embers.push({ x: next + i * 22, y: ground - 67 + i * i * 9 });
      }
      if (count > 1 && roll(3) === 0) embers.push({ x: next + 62, y: ground - 112 });
      next += 220 + roll(80);
      count++;
    }
  }

  function reset() {
    hazards.length = embers.length = particles.length = 0;
    feet = ground;
    grounded = true;
    distance = vy = time = collected = count = jumps = grace = buffer = 0;
    next = 364;
    for (let i = 0; i < 3; i++) embers.push({ x: 175 + i * 26, y: ground - 15 });
    generate();
  }

  function sparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      particles.push({ x, y, vx: -110 + roll(155), vy: -90 + roll(90), color, life: .15 + random() * .24 });
    }
  }

  function jump() {
    vy = -277;
    jumps++;
    grounded = false;
    grace = buffer = 0;
    sparks(runner, feet, jumps > 1 ? "#4be8ef" : "#e4f6e8", 9);
    sound("jump");
  }

  function step(dt) {
    const speed = 130 + Math.min(92, distance / 105);
    distance += speed * dt;
    time += dt;
    generate();
    if (hazards[0].x < distance - 55) hazards.shift();
    if (buffer > 0) {
      if (jumps < 2) jump();
      else buffer -= dt;
    }
    vy += 690 * dt;
    feet += vy * dt;
    const pos = runner + distance;
    const hole = hazards.some(h => h.gap && Math.abs(h.x - pos) < h.width / 2 - 4);
    if (grounded && hole) {
      grounded = false;
      grace = .085;
    }
    if (!grounded && grace > 0 && (grace -= dt) <= 0) jumps = 1;
    if (!hole && vy > 0 && feet >= ground && feet - vy * dt <= ground) {
      if (!grounded) sparks(runner, ground, "#80d9ce", 5);
      grounded = true;
      vy = jumps = 0;
      feet = ground;
    }
    if (grounded && roll(12) === 0) sparks(runner - 5, ground, "#51c7a6", 1);
    for (let i = embers.length - 1; i >= 0; i--) {
      const item = embers[i];
      if (Math.abs(item.x - pos) < 13 && Math.abs(item.y - (feet - 13)) < 17) {
        collected++;
        sparks(item.x - distance, item.y, "#ffc56b", 9);
        sound("pick");
        embers.splice(i, 1);
      } else if (item.x < distance - 10) embers.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += (p.vx - speed * .42) * dt;
      p.vy += 210 * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    if (feet > H + 6 || hazards.some(h => !h.gap &&
      Math.abs(h.x - pos) < h.width / 2 + 2 && feet > ground - (Math.abs(h.x - pos) < 7 ? 23 : 12))) {
      state = "ended";
      sound("lose");
    }
  }

  function scroll(layer, factor) {
    const x = -Math.floor(distance * factor) % layer.width;
    ctx.drawImage(layer, x, 0);
    if (x + layer.width < W) ctx.drawImage(layer, x + layer.width, 0);
  }

  function draw() {
    ctx.drawImage(sky, 0, 0);
    scroll(peaks, .07);
    scroll(grove, .21);
    scroll(trees, .44);
    for (let i = 0; i < 42; i++) {
      const x = (i * 193 - Math.floor(distance * .64) % W + W) % W;
      const y = 119 + i * 29 % 88 + 3 * Math.sin(time + i);
      rect(ctx, Math.sin(time * 4 + i) > 0 ? "#ffce75" : "#40d9ce", x, y);
    }
    if (feet > ground) drawRunner();
    let left = -10;
    for (const h of hazards) {
      if (!h.gap) continue;
      const x = Math.round(h.x - distance - h.width / 2);
      cliff(left, x);
      left = x + h.width;
    }
    cliff(left, W + 10);
    for (const h of hazards) {
      if (h.gap || h.x - distance > W + 20) continue;
      const x = Math.round(h.x - distance);
      crystal(x + Math.floor(h.width / 2) - 5, 18);
      crystal(x, 26);
      crystal(x - Math.floor(h.width / 2) + 4, 14);
    }
    for (const e of embers) {
      if (e.x - distance < W + 8) ember(e.x - distance, e.y + 2 * Math.sin(4 * time + e.x * .04));
    }
    for (const p of particles) rect(ctx, p.color, p.x, p.y, 2, 2);
    if (feet <= ground) drawRunner();
    hud();
  }

  function frame(timestamp) {
    if (state !== "playing") return;
    let elapsed = Math.min(.075, (timestamp - last) / 1000);
    last = timestamp;
    while (elapsed > 0 && state === "playing") {
      const dt = Math.min(1 / 120, elapsed);
      step(dt);
      elapsed -= dt;
    }
    draw();
    if (state === "ended") onEnd(score());
    else ticket = requestAnimationFrame(frame);
  }

  function input(event) {
    if (state !== "playing") return;
    if (event.type === "keydown" && !["Space", "ArrowUp"].includes(event.code)) return;
    if (event.type === "pointerdown" && (event.button !== 0 || !event.isPrimary)) return;
    event.preventDefault();
    if (!event.repeat) buffer = .105;
  }

  function play() {
    state = "playing";
    last = performance.now();
    ticket = requestAnimationFrame(frame);
  }

  reset();
  draw();
  canvas.addEventListener("pointerdown", input);
  window.addEventListener("keydown", input);
  return {
    start() {
      if (state === "disposed" || state === "playing") return;
      if (state !== "ready") reset();
      play();
    },
    pause() {
      if (state !== "playing") return;
      state = "paused";
      buffer = 0;
      cancelAnimationFrame(ticket);
    },
    resume() {
      if (state === "paused") play();
    },
    destroy() {
      state = "disposed";
      cancelAnimationFrame(ticket);
      window.removeEventListener("keydown", input);
      canvas.removeEventListener("pointerdown", input);
      canvas.style.touchAction = previousTouch;
    }
  };
};
