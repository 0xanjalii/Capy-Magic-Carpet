import React, { useEffect, useRef } from 'react';
import spriteAssets from '../utils/sprites';
import audioSynth from '../utils/audio';

// ═════════════════════════════════════════════════════════════════════
// GAME ENTITY CLASSES
// ═════════════════════════════════════════════════════════════════════

class Particle {
  constructor(x, y, color, size, vx, vy, life) {
    this.x = x; this.y = y; this.color = color;
    this.size = size; this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life;
  }
  update(dt) { this.x += this.vx * dt * 60; this.y += this.vy * dt * 60; this.life -= dt; }
  draw(ctx) {
    const a = Math.max(0, this.life / this.maxLife);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.size, this.size);
    ctx.restore();
  }
}

class Collectible {
  constructor(x, y, type) {
    this.x = x; this.y = y; this.type = type;
    this.width = type === 'gem_rainbow' ? 30 : type === 'star_gold' ? 26 : 20;
    this.height = this.width;
    this.animTime = Math.random() * 100;
  }
  update(dt, speed) { this.x -= speed * dt; this.animTime += dt * 5; }
  draw(ctx) {
    const f = Math.sin(this.animTime) * 3;
    const key = this.type === 'star' ? 'star_normal' : this.type === 'star_gold' ? 'star_gold' : 'gem_rainbow';
    const a = spriteAssets.items[key];
    if (a) ctx.drawImage(a, this.x - a.width / 2, this.y - a.height / 2 + f);
  }
  getHitbox() { return { x: this.x - this.width / 2, y: this.y - this.height / 2, w: this.width, h: this.height }; }
}

class Obstacle {
  constructor(x, y, type) {
    this.x = x; this.y = y; this.type = type;
    const sizes = { rock: [60,60], cloud: [100,70], spike: [44,110], tornado: [70,100], dragon: [90,70] };
    [this.w, this.h] = sizes[type] || [60, 60];
    this.animFrame = 0; this.animTime = 0;
  }
  update(dt, speed) {
    this.x -= speed * dt; this.animTime += dt;
    if (this.type === 'cloud') this.animFrame = Math.floor(this.animTime * 4) % 2;
    else if (this.type === 'tornado' || this.type === 'dragon') this.animFrame = Math.floor(this.animTime * 8) % 4;
    if (this.type === 'dragon') this.y += Math.sin(this.animTime * 3) * 1.5;
    else if (this.type === 'tornado') this.y += Math.cos(this.animTime * 2) * 1.0;
  }
  draw(ctx) {
    const l = spriteAssets.obstacles[this.type];
    if (l) { const a = l[this.animFrame] || l[0]; ctx.drawImage(a, this.x - this.w / 2, this.y - this.h / 2); }
  }
  getHitbox() { return { x: this.x - this.w / 2.8, y: this.y - this.h / 2.8, w: this.w / 1.4, h: this.h / 1.4 }; }
}

class Powerup {
  constructor(x, y, type) {
    this.x = x; this.y = y; this.type = type;
    this.w = 32; this.h = 32; this.animTime = Math.random() * 50;
  }
  update(dt, speed) { this.x -= speed * dt; this.animTime += dt * 4; }
  draw(ctx) {
    const f = Math.sin(this.animTime) * 3;
    const a = spriteAssets.items['powerup_' + this.type];
    if (a) ctx.drawImage(a, this.x - 16, this.y - 16 + f);
    ctx.strokeStyle = this.type === 'magnet' ? '#ff007f' : this.type === 'shield' ? '#00f5d4' : this.type === 'boost' ? '#ff7200' : '#ffd700';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(this.x, this.y + f, 20 + Math.sin(this.animTime * 2) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  getHitbox() { return { x: this.x - 16, y: this.y - 16, w: 32, h: 32 }; }
}

function checkAABB(r1, r2) {
  return r1.x < r2.x + r2.w && r1.x + r1.w > r2.x && r1.y < r2.y + r2.h && r1.y + r1.h > r2.y;
}

// ═════════════════════════════════════════════════════════════════════
// REACT CANVAS HOST
// ═════════════════════════════════════════════════════════════════════

export default function GameCanvas({
  isPlaying, currentCapy, currentCarpet,
  onScoreUpdate, onPowerupActive, onPowerupExpire, onGameOver, onEventTrigger
}) {
  const canvasRef = useRef(null);
  const bgImgRef = useRef(null);

  // Internal game width / height used for logic (virtual resolution)
  const GAME_W = 960;
  const GAME_H = 540;

  const stateRef = useRef({
    keys: {},
    pointer: { x: 150, y: 270, isDown: false },
    player: { x: 150, y: 270, w: 80, h: 55, vy: 0, vx: 0, frameTime: 0, frame: 0 },
    entities: { collectibles: [], obstacles: [], powerups: [] },
    particles: [],
    distance: 0, score: 0, sessionStars: 0, sessionGems: 0,
    baseSpeed: 300, speedMultiplier: 1.0, spawnTimer: 0,
    activePowerup: null, powerupDuration: 0, maxPowerupDuration: 0,
    shakeDuration: 0, shakeIntensity: 0,
    bgLayers: [{ speed: 0.05, x: 0 }, { speed: 0.15, x: 0 }, { speed: 0.3, x: 0 }, { speed: 0.6, x: 0 }],
    currentEvent: null, eventTimer: 10, eventDuration: 0,
    // Procedural background stars
    bgStars: Array.from({ length: 80 }, () => ({
      x: Math.random() * GAME_W,
      y: Math.random() * GAME_H,
      r: Math.random() * 1.5 + 0.5,
      speed: Math.random() * 0.3 + 0.1,
      alpha: Math.random() * 0.6 + 0.3,
    })),
  });

  // Load background image
  useEffect(() => {
    const img = new Image();
    img.src = '/background.png';
    img.onload = () => { bgImgRef.current = img; };
  }, []);

  // Keyboard
  useEffect(() => {
    const down = (e) => { stateRef.current.keys[e.code] = true; audioSynth.init(); };
    const up = (e) => { stateRef.current.keys[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  // ── Main Game Loop ─────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Always set canvas to virtual resolution
    canvas.width = GAME_W;
    canvas.height = GAME_H;

    if (!isPlaying) {
      // Draw animated idle background when not playing
      let idleAnim;
      let idleTime = 0;
      const drawIdle = (ts) => {
        const dt = 0.016;
        idleTime += dt;
        ctx.clearRect(0, 0, GAME_W, GAME_H);

        // Sky gradient
        const skyGrad = ctx.createLinearGradient(0, 0, 0, GAME_H);
        skyGrad.addColorStop(0, '#0a0618');
        skyGrad.addColorStop(0.35, '#1a0e3e');
        skyGrad.addColorStop(0.7, '#2b1355');
        skyGrad.addColorStop(1, '#0f0b29');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, GAME_W, GAME_H);

        if (bgImgRef.current) {
          const g = stateRef.current;
          g.bgLayers.forEach(layer => {
            layer.x -= 40 * layer.speed * dt;
            if (layer.x <= -GAME_W) layer.x = 0;
            ctx.save();
            ctx.globalAlpha = 0.15 + layer.speed * 1.2;
            ctx.drawImage(
              bgImgRef.current,
              0, 0, bgImgRef.current.width, bgImgRef.current.height / 2,
              layer.x, 0, GAME_W, GAME_H
            );
            ctx.drawImage(
              bgImgRef.current,
              0, 0, bgImgRef.current.width, bgImgRef.current.height / 2,
              layer.x + GAME_W, 0, GAME_W, GAME_H
            );
            ctx.restore();
          });
        }

        // Stars
        const g = stateRef.current;
        g.bgStars.forEach(s => {
          s.x -= s.speed * 60 * dt;
          if (s.x < -5) s.x = GAME_W + 5;
          const twinkle = 0.5 + 0.5 * Math.sin(idleTime * 3 + s.y);
          ctx.fillStyle = `rgba(255,255,255,${s.alpha * twinkle})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        });

        // Floating cloud silhouettes
        for (let i = 0; i < 4; i++) {
          const cx = ((idleTime * (15 + i * 8) + i * 250) % (GAME_W + 200)) - 100;
          const cy = 100 + i * 90;
          ctx.fillStyle = `rgba(80, 50, 130, ${0.08 + i * 0.02})`;
          ctx.beginPath();
          ctx.arc(cx, cy, 40 + i * 10, 0, Math.PI * 2);
          ctx.arc(cx + 30, cy - 8, 30 + i * 8, 0, Math.PI * 2);
          ctx.arc(cx + 55, cy, 35 + i * 6, 0, Math.PI * 2);
          ctx.fill();
        }

        idleAnim = requestAnimationFrame(drawIdle);
      };
      idleAnim = requestAnimationFrame(drawIdle);
      return () => cancelAnimationFrame(idleAnim);
    }

    // ── Reset for new run ──────────────────────────────────────────
    const game = stateRef.current;
    game.player = { x: 150, y: 270, w: 80, h: 55, vy: 0, vx: 0, frameTime: 0, frame: 0 };
    game.entities = { collectibles: [], obstacles: [], powerups: [] };
    game.particles = [];
    game.distance = 0; game.score = 0; game.sessionStars = 0; game.sessionGems = 0;
    game.speedMultiplier = 1.0; game.spawnTimer = 0;
    game.activePowerup = null; game.powerupDuration = 0;
    game.shakeDuration = 0; game.currentEvent = null; game.eventTimer = 10;
    onPowerupExpire(); onEventTrigger(null);

    let lastTime = 0;
    let animationId;

    // ── Movement ──────────────────────────────────────────────────
    const updateMovement = (dt) => {
      let my = 0, mx = 0;
      if (game.keys['ArrowUp'] || game.keys['KeyW']) my = -1;
      if (game.keys['ArrowDown'] || game.keys['KeyS']) my = 1;
      if (game.keys['ArrowLeft'] || game.keys['KeyA']) mx = -1;
      if (game.keys['ArrowRight'] || game.keys['KeyD']) mx = 1;

      if (game.pointer.isDown) {
        const dy = game.pointer.y - game.player.y;
        const dx = game.pointer.x - game.player.x;
        if (Math.abs(dy) > 8) my = dy > 0 ? 1 : -1;
        if (Math.abs(dx) > 8) mx = dx > 0 ? 1 : -1;
      }

      if (game.activePowerup === 'phoenix') {
        const target = 100;
        const spd = 300;
        if (game.player.y > target) game.player.y -= spd * dt;
        if (game.player.y < target) game.player.y += spd * dt;
        game.player.y += Math.sin(game.player.frameTime * 5) * 0.5;
      } else {
        game.player.y += my * 320 * dt;
        game.player.x += mx * 250 * dt;
        if (game.player.x < 50) game.player.x = 50;
        if (game.player.x > 400) game.player.x = 400;
      }
      if (game.player.y < 40) game.player.y = 40;
      if (game.player.y > GAME_H - 70) game.player.y = GAME_H - 70;

      game.player.frameTime += dt;
      game.player.frame = Math.floor(game.player.frameTime * 8) % 4;

      // Trail particles
      const trailCol = currentCarpet === 'crystal' ? '#00f5d4' : currentCarpet === 'rainbow' ? `hsl(${Math.floor(game.player.frameTime * 100) % 360},100%,70%)` : currentCarpet === 'dragon' ? '#e63946' : currentCarpet === 'cosmic' ? '#7209b7' : '#ffd700';
      const bob = [0, 1, 0, -1][game.player.frame] * 3;
      if (Math.random() < 0.35 + (game.activePowerup === 'boost' ? 0.45 : 0)) {
        game.particles.push(new Particle(game.player.x - 20, game.player.y + 47 + bob + 9, trailCol, Math.random() * 4 + 2, -Math.random() * 5 - 2, (Math.random() - 0.5) * 2, 0.6));
      }
    };

    // ── Spawning ──────────────────────────────────────────────────
    const handleSpawns = (dt) => {
      game.spawnTimer += dt;
      game.eventTimer -= dt;

      if (game.eventTimer <= 0) {
        if (game.currentEvent) {
          game.currentEvent = null; game.eventTimer = 25 + Math.random() * 15; onEventTrigger(null);
        } else {
          const evts = ['highway', 'storm', 'migration', 'temple'];
          game.currentEvent = evts[Math.floor(Math.random() * evts.length)];
          game.eventDuration = 10; game.eventTimer = 10; onEventTrigger(game.currentEvent);
        }
      }

      const rate = game.currentEvent === 'storm' ? 0.2 : game.currentEvent === 'highway' ? 0.3 : 1.2 / game.speedMultiplier;
      if (game.spawnTimer < rate) return;
      game.spawnTimer = 0;
      const X = GAME_W + 50;

      if (game.currentEvent === 'highway') {
        const cy = 270 + Math.sin(game.distance / 100) * 120;
        game.entities.collectibles.push(new Collectible(X, cy, 'star'));
        game.entities.collectibles.push(new Collectible(X + 30, cy + 20, 'star'));
        game.entities.collectibles.push(new Collectible(X + 30, cy - 20, 'star'));
        game.entities.collectibles.push(new Collectible(X + 60, cy, 'star'));
      } else if (game.currentEvent === 'storm') {
        const ry = Math.random() * (GAME_H - 100) + 50;
        game.entities.collectibles.push(new Collectible(X, ry, Math.random() < 0.15 ? 'star_gold' : 'star'));
      } else if (game.currentEvent === 'migration') {
        const ry = Math.random() * (GAME_H - 160) + 80;
        game.entities.obstacles.push(new Obstacle(X, ry, 'dragon'));
        if (Math.random() < 0.6) game.entities.collectibles.push(new Collectible(X, Math.random() * (GAME_H - 100) + 50, 'star'));
      } else if (game.currentEvent === 'temple') {
        const gc = Math.random() * 200 + 170;
        game.entities.obstacles.push(new Obstacle(X, gc - 130, 'spike'));
        game.entities.obstacles.push(new Obstacle(X, gc + 130, 'spike'));
        game.entities.collectibles.push(new Collectible(X, gc, 'gem_rainbow'));
      } else {
        const r = Math.random();
        if (r < 0.45) {
          const ry = Math.random() * (GAME_H - 100) + 50;
          game.entities.collectibles.push(new Collectible(X, ry, r < 0.08 ? 'gem_rainbow' : r < 0.18 ? 'star_gold' : 'star'));
        } else if (r < 0.85) {
          const ry = Math.random() * (GAME_H - 100) + 50;
          const types = ['rock', 'cloud', 'tornado'];
          game.entities.obstacles.push(new Obstacle(X, ry, types[Math.floor(Math.random() * types.length)]));
        } else {
          const ry = Math.random() * (GAME_H - 200) + 100;
          const types = ['magnet', 'shield', 'boost', 'phoenix'];
          game.entities.powerups.push(new Powerup(X, ry, types[Math.floor(Math.random() * types.length)]));
        }
      }
    };

    // ── Entity Updates ────────────────────────────────────────────
    const updateEntities = (dt, speed) => {
      const box = {
        x: game.player.x - game.player.w / 2.5,
        y: game.player.y - game.player.h / 2,
        w: game.player.w / 1.3, h: game.player.h
      };

      // Collectibles
      for (let i = game.entities.collectibles.length - 1; i >= 0; i--) {
        const c = game.entities.collectibles[i];
        c.update(dt, speed);
        if (game.activePowerup === 'magnet' && c.type.includes('star')) {
          const dx = game.player.x - c.x, dy = game.player.y - c.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 220) { const f = 350 / d; c.x += (dx / d) * f * dt * 60; c.y += (dy / d) * f * dt * 60; }
        }
        if (checkAABB(box, c.getHitbox())) {
          audioSynth.playSFX('collect');
          if (c.type === 'gem_rainbow') game.sessionGems++;
          else game.sessionStars += c.type === 'star_gold' ? 5 : 1;
          for (let s = 0; s < 6; s++) game.particles.push(new Particle(c.x, c.y, '#ffd166', Math.random() * 4 + 2, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, 0.4));
          game.entities.collectibles.splice(i, 1); continue;
        }
        if (c.x < -100) game.entities.collectibles.splice(i, 1);
      }

      // Powerups
      for (let i = game.entities.powerups.length - 1; i >= 0; i--) {
        const p = game.entities.powerups[i];
        p.update(dt, speed);
        if (checkAABB(box, p.getHitbox())) {
          audioSynth.playSFX('powerup');
          game.activePowerup = p.type;
          game.powerupDuration = p.type === 'boost' ? 4.0 : p.type === 'magnet' ? 12.0 : p.type === 'shield' ? 15.0 : 999.0;
          game.maxPowerupDuration = game.powerupDuration;
          onPowerupActive(p.type);
          game.entities.powerups.splice(i, 1); continue;
        }
        if (p.x < -100) game.entities.powerups.splice(i, 1);
      }

      // Obstacles
      for (let i = game.entities.obstacles.length - 1; i >= 0; i--) {
        const o = game.entities.obstacles[i];
        o.update(dt, speed);
        if (checkAABB(box, o.getHitbox())) {
          if (game.activePowerup === 'shield') {
            audioSynth.playSFX('shield_break');
            game.activePowerup = null; onPowerupExpire();
            for (let s = 0; s < 12; s++) game.particles.push(new Particle(o.x, o.y, '#00f5d4', Math.random() * 5 + 3, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, 0.5));
            game.entities.obstacles.splice(i, 1); continue;
          } else if (game.activePowerup === 'boost') {
            // Smash obstacles
            audioSynth.playSFX('hit');
            for (let s = 0; s < 8; s++) game.particles.push(new Particle(o.x, o.y, '#ff007f', Math.random() * 4 + 2, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, 0.4));
            game.entities.obstacles.splice(i, 1); continue;
          } else if (game.activePowerup === 'phoenix') {
            // Rebirth!
            audioSynth.playSFX('phoenix_reborn');
            game.activePowerup = null; onPowerupExpire();
            game.shakeDuration = 0.5; game.shakeIntensity = 15;
            for (let s = 0; s < 25; s++) game.particles.push(new Particle(game.player.x, game.player.y, '#ff8c00', Math.random() * 6 + 3, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, 0.7));
            game.entities.obstacles.splice(i, 1); continue;
          } else {
            // Crash!
            audioSynth.playSFX('crash');
            game.shakeDuration = 0.4; game.shakeIntensity = 10;
            onGameOver({ score: Math.floor(game.score), distance: Math.floor(game.distance), stars: game.sessionStars, gems: game.sessionGems });
            return;
          }
        }
        if (o.x < -150) game.entities.obstacles.splice(i, 1);
      }

      // Particles
      for (let i = game.particles.length - 1; i >= 0; i--) {
        game.particles[i].update(dt);
        if (game.particles[i].life <= 0) game.particles.splice(i, 1);
      }
    };

    // ── Rendering ─────────────────────────────────────────────────
    const render = () => {
      ctx.save();
      if (game.shakeDuration > 0) {
        const dx = (Math.random() - 0.5) * game.shakeIntensity;
        const dy = (Math.random() - 0.5) * game.shakeIntensity;
        ctx.translate(dx, dy);
      }

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, GAME_H);
      skyGrad.addColorStop(0, '#0a0618');
      skyGrad.addColorStop(0.35, '#1a0e3e');
      skyGrad.addColorStop(0.7, '#2b1355');
      skyGrad.addColorStop(1, '#0f0b29');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, GAME_W, GAME_H);

      // Parallax background
      if (bgImgRef.current) {
        game.bgLayers.forEach(layer => {
          ctx.save();
          ctx.globalAlpha = 0.18 + layer.speed * 1.3;
          ctx.drawImage(
            bgImgRef.current,
            0, 0, bgImgRef.current.width, bgImgRef.current.height / 2,
            layer.x, 0, GAME_W, GAME_H
          );
          ctx.drawImage(
            bgImgRef.current,
            0, 0, bgImgRef.current.width, bgImgRef.current.height / 2,
            layer.x + GAME_W, 0, GAME_W, GAME_H
          );
          ctx.restore();
        });
      }

      // Background stars
      game.bgStars.forEach(s => {
        const tw = 0.5 + 0.5 * Math.sin(game.player.frameTime * 2 + s.y * 0.1);
        ctx.fillStyle = `rgba(255,255,255,${s.alpha * tw})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      });

      // Player bobbing state
      const frame = game.player.frame;
      const bob = [0, 1, 0, -1][frame] * 3;

      // Power-up aura
      if (game.activePowerup === 'shield') {
        ctx.shadowBlur = 15; ctx.shadowColor = '#00f5d4';
        ctx.strokeStyle = 'rgba(0,245,212,0.7)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(game.player.x + 28, game.player.y + 23 + bob, 48, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
      } else if (game.activePowerup === 'boost') {
        ctx.shadowBlur = 20; ctx.shadowColor = '#ff007f';
        ctx.strokeStyle = 'rgba(255,0,127,0.8)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(game.player.x + 28, game.player.y + 23 + bob, 44, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Player
      const capySprite = spriteAssets.capys[currentCapy]?.[frame];
      const carpetSprite = spriteAssets.carpets[currentCarpet]?.[frame];
      if (carpetSprite) ctx.drawImage(carpetSprite, game.player.x - 20, game.player.y + 47 + bob);
      if (capySprite) ctx.drawImage(capySprite, game.player.x - 14, game.player.y - 10);

      // Entities
      game.entities.collectibles.forEach(c => c.draw(ctx));
      game.entities.obstacles.forEach(o => o.draw(ctx));
      game.entities.powerups.forEach(p => p.draw(ctx));
      game.particles.forEach(p => p.draw(ctx));

      ctx.restore();
    };

    // ── Main Loop ────────────────────────────────────────────────
    const mainLoop = (ts) => {
      if (!lastTime) lastTime = ts;
      const dt = Math.min(0.1, (ts - lastTime) / 1000);
      lastTime = ts;

      if (game.activePowerup === 'boost' || game.activePowerup === 'phoenix') {
        game.speedMultiplier = 2.5;
      } else {
        game.speedMultiplier = 1.0 + game.distance / 2500;
        if (game.speedMultiplier > 2.3) game.speedMultiplier = 2.3;
      }

      const spd = game.baseSpeed * game.speedMultiplier;
      game.distance += (spd / 50) * dt;
      game.score += Math.ceil((spd / 20) * dt);

      if (game.shakeDuration > 0) game.shakeDuration -= dt;

      // Parallax
      game.bgLayers.forEach(l => { l.x -= spd * l.speed * dt; if (l.x <= -GAME_W) l.x = 0; });

      // Stars scroll
      game.bgStars.forEach(s => { s.x -= s.speed * 60 * dt; if (s.x < -5) s.x = GAME_W + 5; });

      updateMovement(dt);

      if (game.activePowerup) {
        game.powerupDuration -= dt;
        if (game.powerupDuration <= 0) { game.activePowerup = null; onPowerupExpire(); }
        else onPowerupActive(game.activePowerup, game.powerupDuration, game.maxPowerupDuration);
      }

      for (let i = game.particles.length - 1; i >= 0; i--) { game.particles[i].update(dt); if (game.particles[i].life <= 0) game.particles.splice(i, 1); }

      handleSpawns(dt);
      updateEntities(dt, spd);

      onScoreUpdate(Math.floor(game.score), Math.floor(game.distance), game.sessionStars, game.sessionGems);

      render();
      animationId = requestAnimationFrame(mainLoop);
    };

    animationId = requestAnimationFrame(mainLoop);
    return () => cancelAnimationFrame(animationId);
  }, [isPlaying, currentCapy, currentCarpet]);

  // ── Pointer Events ──────────────────────────────────────────────
  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((cx - rect.left) / rect.width) * GAME_W,
      y: ((cy - rect.top) / rect.height) * GAME_H,
    };
  };

  const handlePointerDown = (e) => {
    const pos = getPos(e);
    stateRef.current.pointer = { ...pos, isDown: true };
    audioSynth.init();
  };
  const handlePointerMove = (e) => {
    if (!stateRef.current.pointer.isDown && !e.touches) return;
    const pos = getPos(e);
    stateRef.current.pointer.x = pos.x;
    stateRef.current.pointer.y = pos.y;
  };
  const handlePointerUp = () => { stateRef.current.pointer.isDown = false; };

  return (
    <canvas
      ref={canvasRef}
      id="game-canvas"
      width={GAME_W}
      height={GAME_H}
      onMouseDown={handlePointerDown}
      onMouseMove={handlePointerMove}
      onMouseUp={handlePointerUp}
      onMouseLeave={handlePointerUp}
      onTouchStart={(e) => { handlePointerDown(e); e.preventDefault(); }}
      onTouchMove={(e) => { handlePointerMove(e); e.preventDefault(); }}
      onTouchEnd={handlePointerUp}
      style={{ display: 'block', width: '100%', height: '100%', cursor: 'pointer' }}
    />
  );
}
