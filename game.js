(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const overlay = document.getElementById("overlay");
  const titleScreen = document.getElementById("title-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const gameoverScreen = document.getElementById("gameover-screen");
  const hud = document.getElementById("hud");
  const controlsHint = document.getElementById("controls-hint");
  const mobileControls = document.getElementById("mobile-controls");
  const scoreEl = document.getElementById("score");
  const highEl = document.getElementById("high");
  const levelEl = document.getElementById("level-label");
  const comboEl = document.getElementById("combo");
  const meterFill = document.getElementById("meter-fill");
  const meterPct = document.getElementById("meter-pct");
  const soundBtn = document.getElementById("sound-btn");
  const finalScoreEl = document.getElementById("final-score");
  const finalHighEl = document.getElementById("final-high");
  const newHighEl = document.getElementById("new-high");

  const STATE = { TITLE: "TITLE", PLAYING: "PLAYING", PAUSED: "PAUSED", GAME_OVER: "GAME_OVER" };
  const HS_KEY = "sumcfunsmcpsg_highscore";

  const keys = Object.create(null);
  const mouse = { x: 0, y: 0, down: false };
  const touchDir = { up: false, down: false, left: false, right: false, boost: false };

  let W = 800;
  let H = 600;
  let dpr = 1;
  let state = STATE.TITLE;
  let lastT = 0;
  let audioCtx = null;
  let soundOn = true;
  let audioReady = false;

  const game = {
    score: 0,
    high: Number(localStorage.getItem(HS_KEY) || 0),
    combo: 0,
    poop: 0,
    time: 0,
    shake: 0,
    pooping: 0,
    poopLock: false,
    banner: "",
    bannerT: 0,
    candyMult: 1,
    magnetT: 0,
    rushT: 0,
    swoopT: 0,
    swoopCd: 0,
    eatFlash: 0,
    squash: 1,
    stretch: 1,
    newHighThisRun: false,
    level: 0,
    chatterT: 8,
  };

  const unicorn = {
    x: 400,
    y: 300,
    vx: 0,
    vy: 0,
    r: 28,
    facing: 1,
    bob: 0,
    trail: [],
  };

  let stars = [];
  let candies = [];
  let particles = [];
  let floaters = [];
  let powerups = [];
  let spawnTimer = 0;
  let hudDirty = true;
  let powerTimer = 0;
  let warningFlash = 0;

  const LEVELS = [
    {
      min: 0,
      name: "LVL 1: SNACK CLOUDS",
      intro: "Gentle snacks. Warm up that horn.",
      sky: "#3d1680",
      sky2: "#5a2aa8",
      starRate: 0.7,
      starSpeed: 16,
      maxStars: 6,
      mega: 0.03,
      shiny: 0.12,
      candyG: 240,
      dumps: 1,
      maxCandy: 2,
      poopMul: 1,
      scoreMul: 1,
      powerEvery: 16,
      wobble: 12,
      uniSpeed: 280,
    },
    {
      min: 1200,
      name: "LVL 2: SPARKLE STORM",
      intro: "MORE STARS. The sky filed a complaint.",
      sky: "#1a3a8a",
      sky2: "#4aa0d0",
      starRate: 0.42,
      starSpeed: 34,
      maxStars: 10,
      mega: 0.08,
      shiny: 0.28,
      candyG: 270,
      dumps: 1,
      maxCandy: 2,
      poopMul: 1,
      scoreMul: 1,
      powerEvery: 14,
      wobble: 28,
      uniSpeed: 300,
    },
    {
      min: 3500,
      name: "LVL 3: CANDY GRAVITY",
      intro: "Candy now falls like it owes rent.",
      sky: "#4a1050",
      sky2: "#c45c9a",
      starRate: 0.5,
      starSpeed: 28,
      maxStars: 8,
      mega: 0.05,
      shiny: 0.18,
      candyG: 420,
      dumps: 1,
      maxCandy: 3,
      poopMul: 1.25,
      scoreMul: 1.1,
      powerEvery: 12,
      wobble: 16,
      uniSpeed: 310,
    },
    {
      min: 7000,
      name: "LVL 4: POOPAGEDDON",
      intro: "Double candy. The meter has gone feral.",
      sky: "#5a2208",
      sky2: "#d47820",
      starRate: 0.45,
      starSpeed: 32,
      maxStars: 9,
      mega: 0.06,
      shiny: 0.2,
      candyG: 360,
      dumps: 2,
      maxCandy: 4,
      poopMul: 1.45,
      scoreMul: 1.2,
      powerEvery: 10,
      wobble: 18,
      uniSpeed: 320,
    },
    {
      min: 12000,
      name: "LVL 5: UNICORN COURT",
      intro: "Royal snacks. Stars drift toward your majesty.",
      sky: "#2a0860",
      sky2: "#e0b030",
      starRate: 0.4,
      starSpeed: 30,
      maxStars: 9,
      mega: 0.12,
      shiny: 0.3,
      candyG: 340,
      dumps: 2,
      maxCandy: 4,
      poopMul: 1.2,
      scoreMul: 1.35,
      powerEvery: 8,
      wobble: 10,
      uniSpeed: 340,
      courtMagnet: true,
    },
    {
      min: 18000,
      name: "LVL 6: SUGAR SINGULARITY",
      intro: "Triple dumps. Do not lick the void.",
      sky: "#120018",
      sky2: "#ff4fa0",
      starRate: 0.32,
      starSpeed: 48,
      maxStars: 12,
      mega: 0.14,
      shiny: 0.35,
      candyG: 480,
      dumps: 3,
      maxCandy: 6,
      poopMul: 1.6,
      scoreMul: 1.5,
      powerEvery: 7,
      wobble: 40,
      uniSpeed: 360,
    },
  ];

  function rules() {
    return LEVELS[game.level] || LEVELS[0];
  }

  const MSG = {
    poop: [
      "⚠️ POOP LEVEL CRITICAL ⚠️",
      "THE CANDY HAS BEEN RELEASED.",
      "CANDY DEPLOYED!",
      "DEPLOYING CONFECTION PAYLOAD",
      "HORN TO BUTT PIPELINE: OPEN",
      "IT'S RAINING DESSERT IN HERE",
      "THE PROPHECY FORETOLD THIS CANDY",
      "UNICORN GOING SUPER SAIYAN POOP",
      "PLEASE STAND CLEAR OF THE CANDY",
      "THAT'S NOT GLITTER. THAT'S DINNER.",
    ],
    miss: [
      "YOU DROPPED THE POOP.",
      "THE CANDY HAS BEEN LOST.",
      "COMBO WIPED.",
      "THE FLOOR ATE YOUR DESSERT.",
      "GRAVITY: 1   YOU: 0",
      "A SAD GNOME CLAIMED THAT CANDY.",
      "YOU HAD ONE JOB. ONE CANDY JOB.",
      "THE CANDY CHOSE THE GROUND.",
      "EMBARRASSING. FOR THE UNICORN.",
      "THAT ONE WAS ORGANIC, TOO.",
    ],
    munch: [
      "MUNCH!",
      "NOM NOM!",
      "TASTY SPACE DUST!",
      "VITAMIN SPARKLE!",
      "ILLEGAL SNACKING!",
      "CRONCH.",
      "DOWN THE HATCH!",
      "STAR PROTEIN!",
    ],
    catch: [
      "CANDY CATCH!!!",
      "SAVED THE DESSERT!",
      "SWOOP SUCCESS!",
      "TASTE REDEMPTION!",
      "YOU CAUGHT YOUR OWN MISTAKE!",
      "CANDY CUSTODY SECURED!",
    ],
    chatter: [
      "The stars won't eat themselves.",
      "Do not make eye contact with the candy.",
      "This is a certified silly workplace.",
      "Unicorn HR is watching the combo.",
      "If you can read this, munch harder.",
      "Side effects include sparkles and shame.",
      "The POOP-O-METER™ is judging you.",
      "Fly like nobody is lactose intolerant.",
      "Science cannot explain this unicorn.",
      "Remember: swoop is a privilege.",
    ],
  };

  function currentLevelIndex(score) {
    let idx = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      if (score >= LEVELS[i].min) idx = i;
    }
    return idx;
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }
  function pick(arr) {
    return arr[(Math.random() * arr.length) | 0];
  }
  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }
  function dist(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return Math.hypot(dx, dy);
  }
  function fmt(n) {
    return String(Math.floor(n)).padStart(6, "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function ensureAudio() {
    if (audioReady) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
    audioReady = true;
  }

  function beep(freq, dur, type, vol, slide) {
    if (!soundOn || !audioCtx) return;
    const t0 = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t0 + dur);
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function sfx(kind) {
    if (kind === "munch") beep(880, 0.08, "triangle", 0.07);
    if (kind === "poop") {
      beep(120, 0.28, "sawtooth", 0.09, 60);
      setTimeout(() => beep(90, 0.18, "square", 0.06), 80);
    }
    if (kind === "catch") {
      beep(440, 0.08, "square", 0.07);
      setTimeout(() => beep(660, 0.08, "square", 0.07), 70);
      setTimeout(() => beep(880, 0.12, "triangle", 0.08), 140);
    }
    if (kind === "boost") beep(220, 0.12, "sawtooth", 0.05, 520);
    if (kind === "combo") {
      beep(523, 0.07, "square", 0.06);
      setTimeout(() => beep(659, 0.07, "square", 0.06), 60);
      setTimeout(() => beep(784, 0.12, "square", 0.07), 120);
    }
    if (kind === "miss") beep(180, 0.25, "triangle", 0.08, 80);
    if (kind === "over") {
      beep(330, 0.2, "sawtooth", 0.08, 140);
      setTimeout(() => beep(180, 0.4, "triangle", 0.08, 70), 180);
    }
    if (kind === "power") beep(700, 0.15, "sine", 0.07, 1200);
  }

  function showBanner(text, t) {
    game.banner = text;
    game.bannerT = t;
  }

  function addFloater(x, y, text, color) {
    floaters.push({ x, y, text, color: color || "#fff", life: 1, vy: -50 });
  }

  function burst(x, y, n, colors, speed) {
    const count = Math.min(n, 10);
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(speed * 0.3, speed);
      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.7,
        size: rand(2, 5),
        color: pick(colors),
        g: 40,
      });
    }
  }

  function difficulty() {
    const r = rules();
    const overtime = game.level >= 5 ? (game.score - 18000) / 12000 : 0;
    return {
      starRate: r.starRate,
      starSpeed: r.starSpeed + overtime * 20,
      candyG: r.candyG + overtime * 80,
      uniSpeed: r.uniSpeed,
      maxStars: r.maxStars,
      wobble: r.wobble,
      courtMagnet: !!r.courtMagnet,
      dumps: r.dumps,
      maxCandy: r.maxCandy,
      poopMul: r.poopMul,
      scoreMul: r.scoreMul,
      mega: r.mega,
      shiny: r.shiny,
      powerEvery: r.powerEvery,
    };
  }

  function resetGame() {
    game.score = 0;
    game.combo = 0;
    game.poop = 0;
    game.time = 0;
    game.shake = 0;
    game.pooping = 0;
    game.poopLock = false;
    game.banner = "";
    game.bannerT = 0;
    game.candyMult = 1;
    game.magnetT = 0;
    game.rushT = 0;
    game.swoopT = 0;
    game.swoopCd = 0;
    game.eatFlash = 0;
    game.squash = 1;
    game.stretch = 1;
    game.newHighThisRun = false;
    game.level = 0;
    game.chatterT = 7;
    unicorn.x = W * 0.5;
    unicorn.y = H * 0.45;
    unicorn.vx = 0;
    unicorn.vy = 0;
    unicorn.facing = 1;
    unicorn.bob = 0;
    unicorn.trail = [];
    stars = [];
    candies = [];
    particles = [];
    floaters = [];
    powerups = [];
    spawnTimer = 0;
    powerTimer = 4;
    warningFlash = 0;
    hudDirty = true;
    for (let i = 0; i < 6; i++) spawnStar(true);
  }

  function spawnStar(anywhere) {
    const r = rules();
    const roll = Math.random();
    let kind = "normal";
    let pts = 10;
    let size = rand(10, 16);
    let emoji = "⭐";
    if (roll < r.mega) {
      kind = "mega";
      pts = 100;
      size = 26;
      emoji = "🌟";
    } else if (roll < r.mega + r.shiny) {
      kind = "shiny";
      pts = 25;
      size = 18;
      emoji = "✨";
    }
    stars.push({
      x: rand(40, W - 40),
      y: anywhere ? rand(80, H * 0.4) : rand(-90, -20),
      vx: rand(-30, 30),
      vy: rand(55, 110),
      r: size,
      rot: rand(0, Math.PI * 2),
      spin: rand(-2, 2),
      kind,
      pts,
      emoji,
      tw: rand(0, Math.PI * 2),
    });
  }

  function spawnPowerup() {
    const kinds = ["rush", "magnet", "mult", "emergency"];
    const kind = pick(kinds);
    const map = {
      rush: { emoji: "🌈", label: "RAINBOW RUSH" },
      magnet: { emoji: "⭐", label: "STAR MAGNET" },
      mult: { emoji: "🍬", label: "CANDY MULTIPLIER" },
      emergency: { emoji: "💩", label: "EMERGENCY POOP" },
    };
    powerups.push({
      x: rand(60, W - 60),
      y: -20,
      vy: 90,
      r: 18,
      kind,
      emoji: map[kind].emoji,
      label: map[kind].label,
      rot: 0,
    });
  }

  function spawnCandyShot(spread) {
    candies.push({
      x: unicorn.x + unicorn.facing * 28,
      y: unicorn.y + 50,
      vx: unicorn.facing * 340 + spread + rand(-30, 30),
      vy: -520,
      r: 20,
      rot: 0,
      grace: 0.7,
      hue: pick(["#ff4fa0", "#66d9ff", "#ffe066", "#7cff6b"]),
    });
  }

  function deployCandy() {
    const r = rules();
    game.poopLock = true;
    game.pooping = 0.55;
    game.shake = 0.35;
    game.squash = 1.35;
    game.stretch = 0.7;
    warningFlash = 0.6;
    showBanner(pick(MSG.poop), 1.4);
    sfx("poop");
    burst(unicorn.x, unicorn.y + 24, 10, ["#ff66cc", "#ffe066", "#7cff6b", "#66d9ff"], 200);
    const n = r.dumps;
    for (let k = 0; k < n; k++) {
      const spread = (k - (n - 1) / 2) * 160;
      spawnCandyShot(spread);
    }
    game.poop = 0;
  }

  function eatStar(s, i) {
    stars.splice(i, 1);
    const r = rules();
    const gained = Math.floor(s.pts * r.scoreMul);
    game.score += gained;
    game.poop = clamp(game.poop + (s.kind === "mega" ? 45 : s.kind === "shiny" ? 18 : 10) * r.poopMul, 0, 100);
    game.eatFlash = 0.18;
    addFloater(s.x, s.y, pick(MSG.munch), "#ffe066");
    burst(s.x, s.y, s.kind === "mega" ? 10 : 5, ["#ffe066", "#fff", "#ff8ad4"], 160);
    sfx("munch");
    hudDirty = true;
    if (s.kind === "mega") {
      game.shake = 0.22;
      addFloater(s.x, s.y - 24, "+100 MEGA!", "#ffd166");
    }
    maybeHigh();
    checkLevelUp();
  }

  function catchCandy(c, i) {
    candies.splice(i, 1);
    game.combo += 1;
    const r = rules();
    const pts = Math.floor(250 * game.combo * game.candyMult * r.scoreMul);
    game.score += pts;
    game.candyMult = 1;
    addFloater(c.x, c.y, pick(MSG.catch), "#ff8ad4");
    addFloater(c.x, c.y - 22, "+" + pts + " SWEET POINTS", "#7cff6b");
    if (game.combo >= 2) {
      const comboLines = [
        "CANDY COMBO x" + game.combo + "!!!",
        "THE UNICORN IS ON A SUGAR RAMPAGE x" + game.combo,
        "COMBO x" + game.combo + " — HR IS CONCERNED",
        "SWEET STREAK x" + game.combo + "!!!",
      ];
      addFloater(c.x, c.y - 44, pick(comboLines), "#ffe066");
      sfx("combo");
      if (game.combo >= 4) game.shake = 0.25;
    } else {
      sfx("catch");
    }
    burst(c.x, c.y, 12, ["#ff66cc", "#ffe066", "#7cff6b"], 240);
    hudDirty = true;
    maybeHigh();
    checkLevelUp();
  }

  function missCandy(i) {
    candies.splice(i, 1);
    game.combo = 0;
    showBanner(pick(MSG.miss), 1.3);
    sfx("miss");
    burst(W * 0.5, H - 20, 6, ["#ff8ad4", "#ff6b6b"], 120);
    hudDirty = true;
  }

  function maybeHigh() {
    if (game.score > game.high) {
      game.high = game.score;
      game.newHighThisRun = true;
      localStorage.setItem(HS_KEY, String(game.high));
    }
  }

  function checkLevelUp() {
    const idx = currentLevelIndex(game.score);
    if (idx === game.level) return;
    game.level = idx;
    const lv = LEVELS[idx];
    showBanner(lv.name + " — " + lv.intro, 2.4);
    burst(unicorn.x, unicorn.y, 12, ["#ffe066", "#ff8ad4", "#66d9ff"], 220);
    if (lv.courtMagnet) game.magnetT = Math.max(game.magnetT, 3);
    hudDirty = true;
  }

  function applyPower(p) {
    sfx("power");
    addFloater(p.x, p.y, p.label + "!", "#66d9ff");
    burst(p.x, p.y, 8, ["#66d9ff", "#ffe066", "#ff8ad4"], 180);
    if (p.kind === "rush") game.rushT = 5;
    if (p.kind === "magnet") game.magnetT = 6;
    if (p.kind === "mult") game.candyMult = 2;
    if (p.kind === "emergency") {
      game.poop = 100;
    }
    hudDirty = true;
  }

  function startPlay() {
    ensureAudio();
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    resetGame();
    state = STATE.PLAYING;
    overlay.classList.add("hidden");
    titleScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");
    hud.classList.remove("hidden");
    controlsHint.classList.remove("hidden");
    if (window.innerWidth <= 900) mobileControls.classList.remove("hidden");
    showBanner(LEVELS[0].name + " — " + LEVELS[0].intro, 2);
  }

  function pauseGame() {
    if (state !== STATE.PLAYING) return;
    state = STATE.PAUSED;
    overlay.classList.remove("hidden");
    pauseScreen.classList.remove("hidden");
    titleScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");
  }

  function resumeGame() {
    if (state !== STATE.PAUSED) return;
    state = STATE.PLAYING;
    overlay.classList.add("hidden");
    pauseScreen.classList.add("hidden");
  }

  function gameOver() {
    state = STATE.GAME_OVER;
    game.shake = 0.5;
    sfx("over");
    burst(unicorn.x, unicorn.y, 40, ["#ff66cc", "#ffe066", "#fff"], 280, ["💩", "🦄", "⭐"]);
    overlay.classList.remove("hidden");
    gameoverScreen.classList.remove("hidden");
    titleScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    finalScoreEl.textContent = "FINAL SCORE: " + fmt(game.score);
    finalHighEl.textContent = "HIGH SCORE: " + fmt(game.high);
    newHighEl.classList.toggle("hidden", !game.newHighThisRun);
  }

  function updateUnicorn(dt, diff) {
    let ax = 0;
    let ay = 0;
    if (keys.ArrowLeft || keys.a || keys.A || touchDir.left) ax -= 1;
    if (keys.ArrowRight || keys.d || keys.D || touchDir.right) ax += 1;
    if (keys.ArrowUp || keys.w || keys.W || touchDir.up) ay -= 1;
    if (keys.ArrowDown || keys.s || keys.S || touchDir.down) ay += 1;

    if (mouse.down) {
      const dx = mouse.x - unicorn.x;
      const dy = mouse.y - unicorn.y;
      const m = Math.hypot(dx, dy) || 1;
      ax += dx / m;
      ay += dy / m;
    }

    const boosting = game.swoopT > 0 || game.rushT > 0;
    const speed = (diff.uniSpeed + (boosting ? 220 : 0)) * (game.pooping > 0.35 ? 0.15 : 1);
    if (ax || ay) {
      const m = Math.hypot(ax, ay) || 1;
      unicorn.vx += (ax / m) * speed * 8 * dt;
      unicorn.vy += (ay / m) * speed * 8 * dt;
    } else {
      unicorn.vx *= Math.pow(0.08, dt);
      unicorn.vy *= Math.pow(0.08, dt);
    }
    const maxV = speed;
    const v = Math.hypot(unicorn.vx, unicorn.vy);
    if (v > maxV) {
      unicorn.vx *= maxV / v;
      unicorn.vy *= maxV / v;
    }
    unicorn.x = clamp(unicorn.x + unicorn.vx * dt, 36, W - 36);
    unicorn.y = clamp(unicorn.y + unicorn.vy * dt, 70, H - 50);
    if (Math.abs(unicorn.vx) > 12) unicorn.facing = unicorn.vx > 0 ? 1 : -1;
    unicorn.bob += dt * 8;
    if (boosting) {
      unicorn.trail.push({ x: unicorn.x, y: unicorn.y, t: 1 });
      if (unicorn.trail.length > 8) unicorn.trail.shift();
    } else if (unicorn.trail.length) {
      unicorn.trail.length = 0;
    }
    for (const t of unicorn.trail) t.t -= dt * 3;

    game.eatFlash = Math.max(0, game.eatFlash - dt);
    game.rushT = Math.max(0, game.rushT - dt);
    game.swoopT = Math.max(0, game.swoopT - dt);
    game.swoopCd = Math.max(0, game.swoopCd - dt);
    game.magnetT = Math.max(0, game.magnetT - dt);
    if (game.pooping > 0) {
      game.pooping -= dt;
      game.squash += (1.2 - game.squash) * 8 * dt;
      game.stretch += (0.75 - game.stretch) * 8 * dt;
      if (game.pooping <= 0) {
        game.poopLock = false;
        game.squash = 1;
        game.stretch = 1;
      }
    } else {
      game.squash += (1 - game.squash) * 10 * dt;
      game.stretch += (1 - game.stretch) * 10 * dt;
    }
  }

  function updateStars(dt, diff) {
    spawnTimer -= dt;
    if (spawnTimer <= 0 && stars.length < diff.maxStars) {
      spawnStar(false);
      spawnTimer = diff.starRate;
    }
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i];
      s.tw += dt * 8;
      s.rot += s.spin * dt;
      const fall = s.vy + diff.starSpeed * 1.4;
      s.x += s.vx * dt + Math.sin(s.tw) * diff.wobble * dt;
      s.y += fall * dt;
      if (s.x < 16 || s.x > W - 16) s.vx *= -1;
      if (game.magnetT > 0 || diff.courtMagnet) {
        const pull = game.magnetT > 0 ? 220 : 90;
        const d = dist(s.x, s.y, unicorn.x, unicorn.y);
        if (d < (game.magnetT > 0 ? 220 : 160) && d > 1) {
          s.x += ((unicorn.x - s.x) / d) * pull * dt;
          s.y += ((unicorn.y - s.y) / d) * pull * dt;
        }
      }
      if (s.y > H + 40) stars.splice(i, 1);
      else if (dist(s.x, s.y, unicorn.x, unicorn.y) < unicorn.r + s.r * 0.7) eatStar(s, i);
    }
  }

  function updateCandies(dt, diff) {
    if (game.poop >= 100 && !game.poopLock && candies.length < diff.maxCandy) deployCandy();
    for (let i = candies.length - 1; i >= 0; i--) {
      const c = candies[i];
      c.vy += diff.candyG * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += dt * 6;
      if (c.grace > 0) c.grace -= dt;
      c.vx *= Math.pow(0.92, dt);
      if (c.x < 20 || c.x > W - 20) {
        c.vx *= -0.6;
        c.x = clamp(c.x, 20, W - 20);
      }
      const falling = c.vy > 40 && c.grace <= 0;
      if (falling && dist(c.x, c.y, unicorn.x, unicorn.y) < unicorn.r + c.r) {
        catchCandy(c, i);
        continue;
      }
      if (c.y > H - 18) missCandy(i);
    }
  }

  function updatePowerups(dt, diff) {
    powerTimer -= dt;
    if (powerTimer <= 0) {
      if (Math.random() < 0.6) spawnPowerup();
      powerTimer = rand(diff.powerEvery * 0.7, diff.powerEvery * 1.3);
    }
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.y += p.vy * dt;
      p.rot += dt * 3;
      if (dist(p.x, p.y, unicorn.x, unicorn.y) < unicorn.r + p.r) {
        applyPower(p);
        powerups.splice(i, 1);
      } else if (p.y > H + 30) powerups.splice(i, 1);
    }
  }

  function updateFx(dt) {
    game.time += dt;
    game.shake = Math.max(0, game.shake - dt);
    game.bannerT = Math.max(0, game.bannerT - dt);
    warningFlash = Math.max(0, warningFlash - dt);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 1.6;
      if (p.life <= 0) particles.splice(i, 1);
    }
    if (particles.length > 40) particles.splice(0, particles.length - 40);
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.y += f.vy * dt;
      f.life -= dt * 0.9;
      if (f.life <= 0) floaters.splice(i, 1);
    }
  }

  function update(dt) {
    if (state === STATE.TITLE) {
      unicorn.bob += dt * 6;
      unicorn.x = W * 0.5 + Math.sin(unicorn.bob * 0.35) * 40;
      unicorn.y = H * 0.72;
      unicorn.facing = Math.sin(unicorn.bob * 0.35) > 0 ? 1 : -1;
      return;
    }
    if (state !== STATE.PLAYING) return;
    const diff = difficulty();
    updateUnicorn(dt, diff);
    updateStars(dt, diff);
    updateCandies(dt, diff);
    updatePowerups(dt, diff);
    updateFx(dt);
    game.chatterT -= dt;
    if (game.chatterT <= 0 && game.bannerT <= 0) {
      showBanner(pick(MSG.chatter), 1.6);
      game.chatterT = rand(9, 16);
    }
    if (hudDirty) updateHud();
  }

  function updateHud() {
    hudDirty = false;
    scoreEl.textContent = "SCORE: " + fmt(game.score);
    highEl.textContent = "HIGH SCORE: " + fmt(game.high);
    levelEl.textContent = LEVELS[game.level].name;
    meterFill.style.width = game.poop + "%";
    meterPct.textContent = Math.floor(game.poop) + "%";
    if (game.combo >= 2) {
      comboEl.classList.remove("hidden");
      comboEl.textContent = "🔥 CANDY COMBO x" + game.combo + " 🔥";
    } else comboEl.classList.add("hidden");
  }

  function drawSky() {
    const r = rules();
    ctx.fillStyle = r.sky;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = r.sky2;
    ctx.fillRect(0, H * 0.62, W, H * 0.38);
  }

  function drawTrail() {
    const cols = ["#ff5c8a", "#ffd166", "#7cff6b", "#66d9ff", "#c77dff"];
    for (let i = 0; i < unicorn.trail.length; i++) {
      const t = unicorn.trail[i];
      if (t.t <= 0) continue;
      ctx.globalAlpha = t.t * 0.45;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.arc(t.x, t.y, 8 * t.t, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawUnicorn() {
    const bob = Math.sin(unicorn.bob) * 5;
    const x = unicorn.x;
    const y = unicorn.y + bob;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(unicorn.facing * game.stretch, game.squash);
    if (game.swoopT > 0 || game.rushT > 0) {
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(-40 - i * 8, -10 + i * 6);
        ctx.lineTo(-18 - i * 8, -10 + i * 6);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#fff6fb";
    ctx.beginPath();
    ctx.ellipse(0, 4, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe0f0";
    ctx.beginPath();
    ctx.ellipse(18, -6, 14, 11, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(26, -14);
    ctx.lineTo(42, -34);
    ctx.lineTo(22, -16);
    ctx.closePath();
    ctx.fill();
    const mane = ["#ff5c8a", "#ffd166", "#7cff6b", "#66d9ff", "#c77dff"];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = mane[i];
      ctx.beginPath();
      ctx.ellipse(-6 - i * 3, -10 + i, 7, 10, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(200,230,255,0.7)";
    ctx.beginPath();
    ctx.ellipse(-4, -2, 10, 6, -0.4, 0, Math.PI * 2);
    ctx.ellipse(-10, 2, 10, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(22, -8, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(22.8, -8.8, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ff8ad4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (game.eatFlash > 0) {
      ctx.arc(28, -2, 5, 0.1, Math.PI - 0.1);
    } else {
      ctx.moveTo(26, -1);
      ctx.quadraticCurveTo(30, 2, 26, 3);
    }
    ctx.stroke();
    ctx.strokeStyle = "#ffb3d9";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 14);
    ctx.lineTo(-14, 22);
    ctx.moveTo(2, 14);
    ctx.lineTo(0, 22);
    ctx.moveTo(10, 12);
    ctx.lineTo(16, 20);
    ctx.moveTo(-16, 10);
    ctx.lineTo(-22, 18);
    ctx.stroke();
    ctx.restore();
  }

  function drawStar(s) {
    ctx.fillStyle = s.kind === "mega" ? "#ffe066" : s.kind === "shiny" ? "#fff4aa" : "#ffd54a";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCandy(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    const col = c.hue || "#ff4fa0";
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(-32, -10);
    ctx.lineTo(-32, 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(32, -10);
    ctx.lineTo(32, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(-3, -11, 6, 22);
    ctx.restore();
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters() {
    ctx.textAlign = "center";
    for (const f of floaters) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.color;
      ctx.font = "bold 18px Trebuchet MS, sans-serif";
      ctx.strokeStyle = "#3b0040";
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanners() {
    if (game.bannerT <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.bannerT * 2);
    ctx.fillStyle = "rgba(20,0,40,0.55)";
    ctx.fillRect(W * 0.15, H * 0.18, W * 0.7, 48);
    ctx.fillStyle = "#ffe066";
    ctx.font = "bold 22px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(game.banner, W / 2, H * 0.18 + 32);
    ctx.restore();
  }

  function drawCursor() {
    if (!mouse.down) return;
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  function render() {
    if (game.shake > 0) {
      ctx.save();
      ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    }
    drawSky();
    if (unicorn.trail.length) drawTrail();
    for (const s of stars) drawStar(s);
    ctx.font = "26px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const p of powerups) ctx.fillText(p.emoji, p.x, p.y);
    for (const c of candies) drawCandy(c);
    drawUnicorn();
    drawParticles();
    drawFloaters();
    drawBanners();
    if (warningFlash > 0) {
      ctx.fillStyle = "rgba(255,80,160," + (warningFlash * 0.25) + ")";
      ctx.fillRect(0, 0, W, H);
    }
    drawCursor();
    if (game.shake > 0) ctx.restore();
  }

  function loop(t) {
    const dt = Math.min(0.033, (t - lastT) / 1000 || 0.016);
    lastT = t;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function trySwoop() {
    if (state !== STATE.PLAYING) return;
    if (game.swoopT > 0 || game.swoopCd > 0) return;
    game.swoopT = 0.4;
    game.swoopCd = 1.35;
    sfx("boost");
  }

  function onKey(e, down) {
    keys[e.key] = down;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Spacebar"].includes(e.key)) {
      e.preventDefault();
    }
    if (!down) return;
    if (e.key === "p" || e.key === "P") {
      if (state === STATE.PLAYING) pauseGame();
      else if (state === STATE.PAUSED) resumeGame();
    }
    if ((e.key === "r" || e.key === "R") && (state === STATE.GAME_OVER || state === STATE.PAUSED)) startPlay();
    if (e.key === " " && state === STATE.PLAYING && !e.repeat) trySwoop();
  }

  function pointerPos(e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left);
    mouse.y = (e.clientY - r.top);
  }

  document.getElementById("start-btn").addEventListener("click", startPlay);
  document.getElementById("resume-btn").addEventListener("click", resumeGame);
  document.getElementById("pause-restart-btn").addEventListener("click", startPlay);
  document.getElementById("again-btn").addEventListener("click", startPlay);
  soundBtn.addEventListener("click", () => {
    ensureAudio();
    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? "🔊 SOUND ON" : "🔇 SOUND OFF";
  });

  window.addEventListener("keydown", (e) => onKey(e, true));
  window.addEventListener("keyup", (e) => onKey(e, false));
  canvas.addEventListener("mousedown", (e) => {
    pointerPos(e);
    mouse.down = true;
  });
  window.addEventListener("mouseup", () => { mouse.down = false; });
  canvas.addEventListener("mousemove", pointerPos);
  canvas.addEventListener("touchstart", (e) => {
    if (e.target.closest("#mobile-controls")) return;
    const t = e.changedTouches[0];
    pointerPos(t);
    mouse.down = true;
  }, { passive: true });
  canvas.addEventListener("touchmove", (e) => {
    const t = e.changedTouches[0];
    pointerPos(t);
  }, { passive: true });
  canvas.addEventListener("touchend", () => { mouse.down = false; });

  document.querySelectorAll(".dpad button").forEach((btn) => {
    const dir = btn.getAttribute("data-dir");
    const set = (v) => { touchDir[dir] = v; };
    btn.addEventListener("touchstart", (e) => { e.preventDefault(); set(true); });
    btn.addEventListener("touchend", (e) => { e.preventDefault(); set(false); });
    btn.addEventListener("mousedown", () => set(true));
    btn.addEventListener("mouseup", () => set(false));
    btn.addEventListener("mouseleave", () => set(false));
  });
  const swoop = document.getElementById("swoop-btn");
  swoop.addEventListener("touchstart", (e) => { e.preventDefault(); trySwoop(); });
  swoop.addEventListener("mousedown", (e) => { e.preventDefault(); trySwoop(); });

  window.addEventListener("resize", resize);
  window.addEventListener("blur", () => {
    if (state === STATE.PLAYING) pauseGame();
  });

  highEl.textContent = "HIGH SCORE: " + fmt(game.high);
  resize();
  unicorn.x = W * 0.5;
  unicorn.y = H * 0.72;
  requestAnimationFrame(loop);
})();
