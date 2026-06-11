// ═══════════════════════════════════════════════════════════════════
// Procedural Pixel Art Sprite Engine – Realistic Capybara Edition
// Uses Canvas 2D API for detailed, recognizable capybara shapes
// ═══════════════════════════════════════════════════════════════════

// ── Skin colour palettes ────────────────────────────────────────────
const CAPY_PALETTES = {
  base:     { outline: '#3d2410', body: '#8b5e3c', light: '#a67c52', belly: '#c8ad82', nose: '#2e1a0d', eye: '#100800', eyeShine: '#fff' },
  explorer: { outline: '#2e3d14', body: '#6b7c3f', light: '#8ca253', belly: '#c4d4a0', nose: '#1a2608', eye: '#100800', eyeShine: '#fff' },
  pirate:   { outline: '#1e100a', body: '#5a4035', light: '#7a5a48', belly: '#b09880', nose: '#140a04', eye: '#100800', eyeShine: '#fff' },
  wizard:   { outline: '#1e0e3a', body: '#5b3a8c', light: '#7a52b0', belly: '#c8aae8', nose: '#140830', eye: '#100800', eyeShine: '#e0d0ff' },
  ninja:    { outline: '#08080e', body: '#2b2d42', light: '#3a3d55', belly: '#6a6d80', nose: '#050508', eye: '#100800', eyeShine: '#aaa' },
  king:     { outline: '#3d2410', body: '#8b5e3c', light: '#a67c52', belly: '#c8ad82', nose: '#2e1a0d', eye: '#100800', eyeShine: '#fff' },
  galaxy:   { outline: '#08002e', body: '#1a0a3e', light: '#3a1a7e', belly: '#8855cc', nose: '#04001a', eye: '#000010', eyeShine: '#ff88ff' },
  golden:   { outline: '#6b4510', body: '#daa520', light: '#ffd700', belly: '#fff4b0', nose: '#5a3808', eye: '#2a1800', eyeShine: '#fff' },
};

// ── Carpet palettes ─────────────────────────────────────────────────
const CARPET_PALETTES = {
  royal:   { edge: '#daa520', main: '#b22222', pattern: '#ffd700' },
  crystal: { edge: '#e0e0e0', main: '#88d8e8', pattern: '#40c0d0' },
  rainbow: { edge: '#ffd700', main: '#ff6b35', pattern: '#ff1493' },
  dragon:  { edge: '#ff4500', main: '#2d0a0a', pattern: '#ff8c00' },
  cosmic:  { edge: '#9b59b6', main: '#0c0020', pattern: '#e91e90' },
};

// ═══════════════════════════════════════════════════════════════════
// SPRITE CACHE
// ═══════════════════════════════════════════════════════════════════
export class SpriteCache {
  constructor() {
    this.capys = {};
    this.carpets = {};
    this.items = {};
    this.obstacles = {};
  }

  generateAll() {
    for (const skin of Object.keys(CAPY_PALETTES)) {
      this.capys[skin] = [0, 1, 2, 3].map(f => this._drawCapy(skin, f));
    }
    for (const skin of Object.keys(CARPET_PALETTES)) {
      this.carpets[skin] = [0, 1, 2, 3].map(f => this._drawCarpet(skin, f));
    }

    this.items.star_normal = this._drawStar('#ffd166', 22, false);
    this.items.star_gold = this._drawStar('#ffc800', 28, true);
    this.items.gem_rainbow = this._drawGem();

    this.obstacles.rock = [this._drawRock()];
    this.obstacles.cloud = [0, 1].map(f => this._drawCloud(f));
    this.obstacles.spike = [this._drawSpike()];
    this.obstacles.tornado = [0, 1, 2, 3].map(f => this._drawTornado(f));
    this.obstacles.dragon = [0, 1, 2, 3].map(f => this._drawDragon(f));

    this.items.powerup_magnet = this._drawPowerIcon('#e63946', '#00bbf9', 'M');
    this.items.powerup_shield = this._drawPowerIcon('#00e5c8', '#ffffff', 'S');
    this.items.powerup_boost = this._drawPowerIcon('#ff007f', '#ff99cc', 'B');
    this.items.powerup_phoenix = this._drawPowerIcon('#ff8c00', '#ffd700', 'P');
  }

  // ── Helper: draw a filled pixel-rect ──────────────────────────────
  _px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  // ═════════════════════════════════════════════════════════════════
  // CAPYBARA – Drawn with shapes for a recognizable side-view
  // Real capybara proportions: large rounded body, big blocky head,
  // very small ears, tiny eyes set high, wide flat rectangular nose,
  // short stubby legs
  // ═════════════════════════════════════════════════════════════════
  _drawCapy(skin, frame) {
    const s = 3; // pixel scale
    const c = document.createElement('canvas');
    c.width = 28 * s;
    c.height = 22 * s;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const p = CAPY_PALETTES[skin];
    const bob = [0, 1, 0, -1][frame] * s;
    const px = (x, y, w, h, col) => this._px(ctx, x * s, y * s + bob, w * s, h * s, col);

    // ── CHARACTER MATRIX FOR HEAD & BODY ──────────────────────────
    // Width 28, Height 18 (y = 0 to 17)
    const grid = [
      "............................", // 0
      "............................", // 1
      "..................##........", // 2: Ear top
      ".................#B#........", // 3: Ear body
      "............######BBB####...", // 4: Back top + head top
      "..........##LLLLLLBBBBBB##..", // 5: Light highlight, head top
      "........##LLLLLLLLBBBBBBBE#.", // 6: Eye at column 25
      ".......#LLLLLLLLLLBBBBBBBES#", // 7: Eye shine at column 26
      "......#LLBBBBBBBBBBBBBBBB###", // 8: Snout flat front starts
      ".....#LBBBBBBBBBBBBBBBBB#VV#", // 9: Lighter muzzle color (V) at the front
      ".....#BBBBBBBBBBBBBBBBB#VVN#", // 10: Nostril (N) at col 26
      "....#BBBBBBBBBBBBBBBBBB#VVN#", // 11: Nostril (N) at col 26
      "....#BBBBBBBBBBBBBBBBBBB###.", // 12: Snout bottom outline
      "....#BBBBBBBBBBBBBBBBBB##...", // 13: Jaw outline
      "....#BBBBBBBBBBBBBBBBB#.....", // 14: Chin/neck outline
      ".....#BBBBBBBBBBBBBBB#......", // 15: Body lower fill
      "......#BBBBBBBBBBBBB#.......", // 16: Body bottom outline
      ".......##BBBBBBBBB##........", // 17: Body bottom rounding
    ];

    // Color map helper
    const colorMap = {
      '.': null,
      '#': p.outline,
      'B': p.body,
      'L': p.light,
      'V': p.belly,
      'E': p.eye,
      'S': p.eyeShine,
      'N': p.nose
    };

    // Draw the static body/head from grid
    for (let y = 0; y < grid.length; y++) {
      const row = grid[y];
      for (let x = 0; x < row.length; x++) {
        const char = row[x];
        const color = colorMap[char];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x * s, y * s + bob, s, s);
        }
      }
    }

    // ── LEGS (four short stubby legs drawn dynamically) ───────────
    // Front legs
    const legBob = frame % 2 === 0 ? 0 : s;
    this._px(ctx, 19 * s, 17 * s + bob + legBob, 2 * s, 3 * s, p.outline);
    this._px(ctx, 19 * s, 17 * s + bob + legBob, 1 * s, 2 * s, p.body);
    this._px(ctx, 16 * s, 17 * s + bob - legBob, 2 * s, 3 * s, p.outline);
    this._px(ctx, 16 * s, 17 * s + bob - legBob, 1 * s, 2 * s, p.body);
    // Back legs
    this._px(ctx, 8 * s, 17 * s + bob - legBob, 2 * s, 3 * s, p.outline);
    this._px(ctx, 8 * s, 17 * s + bob - legBob, 1 * s, 2 * s, p.body);
    this._px(ctx, 11 * s, 17 * s + bob + legBob, 2 * s, 3 * s, p.outline);
    this._px(ctx, 11 * s, 17 * s + bob + legBob, 1 * s, 2 * s, p.body);

    // ── Skin-specific overlays ────────────────────────────────────
    if (skin === 'king') {
      // Crown
      px(19, 0, 6, 2, '#ffd700');
      px(19, 0, 1, 1, '#b8860b');
      px(21, 0, 1, 1, '#b8860b');
      px(24, 0, 1, 1, '#b8860b');
      px(20, -1, 1, 1, '#ffd700');
      px(22, -1, 1, 1, '#ffd700');
      px(20, -1, 1, 1, '#fff');
    }
    if (skin === 'wizard') {
      // Wizard hat
      px(19, 0, 7, 2, '#5b3a8c');
      px(20, -1, 5, 1, '#5b3a8c');
      px(21, -2, 3, 1, '#5b3a8c');
      px(22, -3, 1, 1, '#ffd700');
    }
    if (skin === 'pirate') {
      // Eye patch covering the eye at (25, 6)
      px(24, 5, 3, 3, '#111');
      px(25, 6, 1, 1, '#333');
    }
    if (skin === 'ninja') {
      // Headband
      px(18, 4, 9, 1, '#7209b7');
      // Bandana tail
      px(17, 3, 2, 2, '#7209b7');
      px(15, 2, 2, 1, '#9d4edd');
    }
    if (skin === 'galaxy') {
      // Sparkle particles
      const sparkles = [[7, 10], [12, 12], [15, 9], [10, 15], [22, 8]];
      sparkles.forEach(([sx, sy], i) => {
        const hue = (frame * 90 + i * 72) % 360;
        this._px(ctx, sx * s, sy * s + bob, s, s, `hsl(${hue}, 100%, 75%)`);
      });
    }

    return c;
  }

  // ═════════════════════════════════════════════════════════════════
  // CARPET
  // ═════════════════════════════════════════════════════════════════
  _drawCarpet(skin, frame) {
    const s = 3;
    const c = document.createElement('canvas');
    c.width = 30 * s;
    c.height = 6 * s;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const cp = CARPET_PALETTES[skin];

    const wave = [0, 1, 0, -1];
    for (let x = 2; x < 28; x++) {
      const wy = wave[(x + frame) % 4] * s;
      // Edge
      if (x === 2 || x === 27) {
        this._px(ctx, x * s, 1 * s + wy, s, 4 * s, cp.edge);
      } else {
        // Main body
        this._px(ctx, x * s, 1 * s + wy, s, 4 * s, cp.main);
        // Pattern stripes
        if ((x + frame) % 4 === 0) {
          this._px(ctx, x * s, 2 * s + wy, s, 2 * s, cp.pattern);
        }
      }
    }
    // Tassels
    for (let t = 4; t < 27; t += 3) {
      const wy = wave[(t + frame + 1) % 4] * s;
      this._px(ctx, t * s, 5 * s + wy, s, s, cp.edge);
    }
    return c;
  }

  // ═════════════════════════════════════════════════════════════════
  // COLLECTIBLES
  // ═════════════════════════════════════════════════════════════════
  _drawStar(color, size, golden) {
    const c = document.createElement('canvas');
    c.width = size + 12; c.height = size + 12;
    const ctx = c.getContext('2d');
    const cx = c.width / 2, cy = c.height / 2;
    ctx.shadowBlur = golden ? 14 : 8;
    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? size / 2 : size / 4.5;
      const a = (i * Math.PI / 5) - Math.PI / 2;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.fillRect(cx - 1, cy - 1, 3, 3);
    if (golden) {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      [[-size / 2 - 2, 0], [size / 2 + 1, 0], [0, -size / 2 - 2], [0, size / 2 + 1]].forEach(([dx, dy]) => {
        ctx.fillRect(cx + dx, cy + dy, 2, 2);
      });
    }
    return c;
  }

  _drawGem() {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const ctx = c.getContext('2d');
    ctx.shadowBlur = 12; ctx.shadowColor = '#00f5d4';
    ctx.fillStyle = '#00f5d4';
    ctx.beginPath();
    ctx.moveTo(16, 1); ctx.lineTo(28, 10); ctx.lineTo(16, 30); ctx.lineTo(4, 10);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(16, 4); ctx.lineTo(24, 10); ctx.lineTo(16, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#01a89e';
    ctx.beginPath(); ctx.moveTo(16, 13); ctx.lineTo(28, 10); ctx.lineTo(16, 27); ctx.closePath(); ctx.fill();
    return c;
  }

  // ═════════════════════════════════════════════════════════════════
  // OBSTACLES
  // ═════════════════════════════════════════════════════════════════
  _drawRock() {
    const c = document.createElement('canvas');
    c.width = 70; c.height = 70;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#495057';
    ctx.beginPath();
    ctx.moveTo(25, 3); ctx.lineTo(48, 6); ctx.lineTo(64, 20); ctx.lineTo(67, 46);
    ctx.lineTo(52, 64); ctx.lineTo(18, 67); ctx.lineTo(3, 44); ctx.lineTo(6, 18);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#212529'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(25, 3); ctx.lineTo(22, 26); ctx.lineTo(42, 36); ctx.lineTo(52, 64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, 18); ctx.lineTo(32, 22); ctx.stroke();
    ctx.fillStyle = '#6c757d';
    ctx.beginPath(); ctx.moveTo(28, 7); ctx.lineTo(45, 9); ctx.lineTo(60, 22); ctx.lineTo(40, 22); ctx.closePath(); ctx.fill();
    return c;
  }

  _drawCloud(frame) {
    const c = document.createElement('canvas');
    c.width = 100; c.height = 70;
    const ctx = c.getContext('2d');
    ctx.shadowBlur = 10; ctx.shadowColor = '#6c5ce7';
    ctx.fillStyle = '#2b2d42';
    [[32, 38, 20], [55, 32, 24], [75, 40, 16], [53, 48, 18]].forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#6c5ce7';
    [[32, 33, 15], [55, 27, 19], [75, 37, 11]].forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.arc(x, y, r, Math.PI, Math.PI * 1.85); ctx.fill();
    });
    if (frame === 1) {
      ctx.fillStyle = '#ffd166'; ctx.shadowBlur = 15; ctx.shadowColor = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(50, 42); ctx.lineTo(42, 56); ctx.lineTo(49, 56); ctx.lineTo(44, 70);
      ctx.lineTo(58, 52); ctx.lineTo(51, 52);
      ctx.closePath(); ctx.fill();
    }
    return c;
  }

  _drawSpike() {
    const c = document.createElement('canvas');
    c.width = 44; c.height = 110;
    const ctx = c.getContext('2d');
    ctx.shadowBlur = 10; ctx.shadowColor = '#ff007f';
    const g = ctx.createLinearGradient(0, 0, 44, 0);
    g.addColorStop(0, '#c2185b'); g.addColorStop(0.5, '#ff007f'); g.addColorStop(1, '#ff85a1');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(44, 100); ctx.lineTo(0, 100); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.moveTo(22, 6); ctx.lineTo(27, 88); ctx.lineTo(22, 88); ctx.closePath(); ctx.fill();
    return c;
  }

  _drawTornado(frame) {
    const c = document.createElement('canvas');
    c.width = 70; c.height = 100;
    const ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const y = 5 + i * 12, w = 60 - i * 7;
      const x = 35 - w / 2 + Math.sin(frame * 0.8 + i) * 6;
      ctx.fillStyle = `rgba(180,190,200,${0.15 + i * 0.08})`;
      ctx.beginPath(); ctx.ellipse(x + w / 2, y, w / 2, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    return c;
  }

  _drawDragon(frame) {
    const s = 3; // scale
    const c = document.createElement('canvas');
    c.width = 30 * s;
    c.height = 23 * s;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const grid = [
      "..............................", // 0
      "..........##..................", // 1: Horn top
      ".........#L#..................", // 2: Horn fill
      ".........#DL####..............", // 3: Horn base, head top
      ".......###DDDDDD##............", // 4: Head back
      ".....##E#DDDDDDDDD#...........", // 5: Eye (E)
      "....#LL#DDDDDDDDDD#...........", // 6: Snout top
      "....#DDDDDDDDDDDDD#...........", // 7: Snout middle
      ".....###DDDDDDDDD#............", // 8: Mouth top
      "......#UDDDDDDDDD#............", // 9: Mouth bottom, neck starts
      "......#UUDDDDDDDDD##..........", // 10: Neck underbelly (U)
      ".......#UUDDDDDDDDDD##........", // 11: Neck underbelly
      "........#UUDDDDDDDDDDD##......", // 12: Chest underbelly
      ".........#UUDDDDDDDDDDDD#.....", // 13: Belly
      "..........#UUDDDDDDDDDDDD#....", // 14: Belly
      "...........#UUDDDDDDDDDDDD#...", // 15: Belly
      "............##DDDDDDDDDDDDD#..", // 16: Tail starts
      "..............#DDDDDDDDDDDDD#.", // 17: Tail
      "...............#DDDDDDDDDDDD#.", // 18: Tail
      "................###DDDDDDDDD#.", // 19: Tail end
      "...................###DDDDD#..", // 20: Tail tip
      "......................#####...", // 21: Tail tip
      ".............................."  // 22
    ];

    const colorMap = {
      '.': null,
      '#': '#4a0a14',
      'D': '#9b2226',
      'L': '#ae2012',
      'U': '#ffb703',
      'E': '#ffd700',
      'S': '#ffffff'
    };

    // Draw the static grid
    for (let y = 0; y < grid.length; y++) {
      const row = grid[y];
      for (let x = 0; x < row.length; x++) {
        const char = row[x];
        const color = colorMap[char];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x * s, y * s, s, s);
        }
      }
    }

    // ── WINGS (drawn dynamically based on frame) ──────────────────
    const wingFrame = frame % 2;
    if (wingFrame === 0) {
      // Wings UP
      // Back wing
      ctx.fillStyle = '#6f0c22';
      ctx.fillRect(18 * s, 4 * s, 4 * s, s);
      ctx.fillRect(17 * s, 5 * s, 6 * s, s);
      // Front wing
      ctx.fillStyle = '#4a0a14';
      ctx.fillRect(15 * s, 5 * s, 5 * s, s);
      ctx.fillRect(14 * s, 6 * s, 7 * s, s);
      ctx.fillStyle = '#ff6b35'; // membrane
      ctx.fillRect(15 * s, 7 * s, 5 * s, 2 * s);
      ctx.fillStyle = '#4a0a14';
      ctx.fillRect(14 * s, 9 * s, 7 * s, s);
    } else {
      // Wings DOWN
      // Back wing
      ctx.fillStyle = '#6f0c22';
      ctx.fillRect(17 * s, 10 * s, 5 * s, s);
      ctx.fillRect(18 * s, 11 * s, 4 * s, s);
      // Front wing
      ctx.fillStyle = '#4a0a14';
      ctx.fillRect(14 * s, 11 * s, 6 * s, s);
      ctx.fillRect(13 * s, 12 * s, 8 * s, s);
      ctx.fillStyle = '#ff6b35'; // membrane
      ctx.fillRect(14 * s, 13 * s, 6 * s, 2 * s);
      ctx.fillStyle = '#4a0a14';
      ctx.fillRect(13 * s, 15 * s, 8 * s, s);
    }

    // ── FIRE (breathed from snout on frame >= 2) ──────────────────
    if (frame >= 2) {
      ctx.fillStyle = '#ff5400';
      ctx.fillRect(0 * s, 7 * s, 4 * s, 2 * s);
      ctx.fillRect(1 * s, 6 * s, 3 * s, s);
      ctx.fillRect(1 * s, 9 * s, 3 * s, s);
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(2 * s, 7 * s, 2 * s, s);
    }

    return c;
  }

  // ═════════════════════════════════════════════════════════════════
  // POWER-UP ICONS
  // ═════════════════════════════════════════════════════════════════
  _drawPowerIcon(col1, col2, letter) {
    const c = document.createElement('canvas');
    c.width = 36; c.height = 36;
    const ctx = c.getContext('2d');
    ctx.shadowBlur = 8; ctx.shadowColor = col1;
    ctx.strokeStyle = col1; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(18, 18, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = col2;
    ctx.beginPath(); ctx.arc(18, 18, 10, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = col1;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(letter, 18, 19);
    return c;
  }
}

export const spriteAssets = new SpriteCache();
spriteAssets.generateAll();
export default spriteAssets;
