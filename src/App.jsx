import React, { useState, useEffect, useRef, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import audioSynth from './utils/audio';
import spriteAssets from './utils/sprites';
import './App.css';

// ── Catalogs ────────────────────────────────────────────────────────
const CAPYS_CATALOG = [
  { id: 'base', name: 'Standard Capy', cost: 0 },
  { id: 'explorer', name: 'Explorer Capy', cost: 120 },
  { id: 'pirate', name: 'Pirate Capy', cost: 250 },
  { id: 'wizard', name: 'Wizard Capy', cost: 500 },
  { id: 'ninja', name: 'Ninja Capy', cost: 750 },
  { id: 'king', name: 'King Capy', cost: 1000 },
  { id: 'galaxy', name: 'Galaxy Capy', cost: 1500 },
  { id: 'golden', name: 'Golden Capy', cost: 2500 }
];

const CARPETS_CATALOG = [
  { id: 'royal', name: 'Royal Carpet', cost: 0 },
  { id: 'crystal', name: 'Crystal Carpet', cost: 200 },
  { id: 'rainbow', name: 'Rainbow Carpet', cost: 500 },
  { id: 'dragon', name: 'Dragon Carpet', cost: 1000 },
  { id: 'cosmic', name: 'Cosmic Carpet', cost: 1500 }
];

// ── Shop Card ───────────────────────────────────────────────────────
const ShopCard = ({ item, type, isEquipped, isUnlocked, stars, onEquip, onBuy }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (type === 'capy') {
      const sprite = spriteAssets.capys[item.id]?.[0];
      if (sprite) ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, -6, 0, 68, 56);
    } else {
      const sprite = spriteAssets.carpets[item.id]?.[0];
      if (sprite) ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, -8, 14, 76, 30);
    }
  }, [item, type]);

  return (
    <div className={`shop-card ${isEquipped ? 'equipped' : ''}`}>
      <canvas ref={canvasRef} className="card-canvas" width="56" height="56" />
      <div className="card-name">{item.name}</div>
      {isUnlocked ? (
        <button className="card-btn equip" disabled={isEquipped} onClick={onEquip}>
          {isEquipped ? 'Active' : 'Equip'}
        </button>
      ) : (
        <button
          className="card-btn buy"
          disabled={stars < item.cost}
          style={{ opacity: stars < item.cost ? 0.5 : 1 }}
          onClick={onBuy}
        >
          ⭐ {item.cost}
        </button>
      )}
    </div>
  );
};

// ── Capybara Preview for Home Screen ────────────────────────────────
const CapyPreview = ({ capyId, carpetId }) => {
  const canvasRef = useRef(null);
  const frameRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    let animId;
    let t = 0;
    const draw = () => {
      t += 0.016;
      const frame = Math.floor(t * 4) % 4;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const bob = [0, 1, 0, -1][frame] * 3 * 1.6;

      // Draw carpet
      const carpet = spriteAssets.carpets[carpetId]?.[frame];
      if (carpet) ctx.drawImage(carpet, 23, 99 + bob, carpet.width * 1.6, carpet.height * 1.6);

      // Draw capybara
      const capy = spriteAssets.capys[capyId]?.[frame];
      if (capy) ctx.drawImage(capy, 28, 8, capy.width * 1.6, capy.height * 1.6);

      animId = requestAnimationFrame(draw);
    };
    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [capyId, carpetId]);

  return (
    <canvas
      ref={canvasRef}
      className="capy-preview-canvas"
      width="200"
      height="140"
    />
  );
};

// ═════════════════════════════════════════════════════════════════════
// APP
// ═════════════════════════════════════════════════════════════════════
export default function App() {
  const [gameState, setGameState] = useState('MENU');
  const [shopTab, setShopTab] = useState('capys');

  // Progression
  const [stars, setStars] = useState(0);
  const [currentCapy, setCurrentCapy] = useState('base');
  const [currentCarpet, setCurrentCarpet] = useState('royal');
  const [unlockedCapys, setUnlockedCapys] = useState(['base']);
  const [unlockedCarpets, setUnlockedCarpets] = useState(['royal']);
  const [highscores, setHighscores] = useState([
    { score: 5000, distance: 1200 },
    { score: 2500, distance: 750 },
    { score: 1000, distance: 400 }
  ]);

  // Sound
  const [musicVol, setMusicVol] = useState(40);
  const [sfxVol, setSfxVol] = useState(50);

  // Run stats
  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(0);
  const [sessionStars, setSessionStars] = useState(0);
  const [sessionGems, setSessionGems] = useState(0);
  const [newHighscore, setNewHighscore] = useState(false);

  // HUD
  const [activePowerup, setActivePowerup] = useState(null);
  const [powerupRatio, setPowerupRatio] = useState(100);
  const [activeEvent, setActiveEvent] = useState(null);

  // ── LocalStorage Load ──────────────────────────────────────────
  useEffect(() => {
    try {
      const saved = localStorage.getItem('capy_carpet_save');
      if (saved) {
        const p = JSON.parse(saved);
        if (p.stars !== undefined) setStars(p.stars);
        if (p.currentCapy) setCurrentCapy(p.currentCapy);
        if (p.currentCarpet) setCurrentCarpet(p.currentCarpet);
        if (p.unlockedCapys) setUnlockedCapys(p.unlockedCapys);
        if (p.unlockedCarpets) setUnlockedCarpets(p.unlockedCarpets);
      }
      const sc = localStorage.getItem('capy_carpet_scores');
      if (sc) setHighscores(JSON.parse(sc));
    } catch (e) { console.warn('Load failed', e); }
  }, []);

  useEffect(() => {
    audioSynth.setMusicVolume(musicVol / 100);
    audioSynth.setSFXVolume(sfxVol / 100);
  }, [musicVol, sfxVol]);

  const save = useCallback((s, uc, ucar, c, car) => {
    try {
      localStorage.setItem('capy_carpet_save', JSON.stringify({
        stars: s ?? stars, currentCapy: c || currentCapy, currentCarpet: car || currentCarpet,
        unlockedCapys: uc || unlockedCapys, unlockedCarpets: ucar || unlockedCarpets
      }));
    } catch (e) { /* ignore */ }
  }, [stars, currentCapy, currentCarpet, unlockedCapys, unlockedCarpets]);

  // ── Callbacks ──────────────────────────────────────────────────
  const handleScoreUpdate = useCallback((sc, dist, st, gm) => {
    setScore(sc); setDistance(dist); setSessionStars(st); setSessionGems(gm);
  }, []);

  const handlePowerupActive = useCallback((type, dur, max) => {
    setActivePowerup(type); setPowerupRatio((dur / max) * 100);
  }, []);

  const handlePowerupExpire = useCallback(() => setActivePowerup(null), []);

  const handleGameOver = useCallback((stats) => {
    const earn = stats.stars + stats.gems * 5;
    const final = stars + earn;
    setStars(final);
    save(final);

    const sorted = [...highscores, { score: stats.score, distance: stats.distance }]
      .sort((a, b) => b.score - a.score).slice(0, 5);
    const isNew = stats.score > (highscores[highscores.length - 1]?.score ?? 0) || highscores.length < 5;
    setNewHighscore(isNew);
    setHighscores(sorted);
    localStorage.setItem('capy_carpet_scores', JSON.stringify(sorted));
    setGameState('GAMEOVER');
  }, [stars, highscores, save]);

  const handlePlay = () => {
    audioSynth.playSFX('click');
    audioSynth.init();
    setScore(0); setDistance(0); setSessionStars(0); setSessionGems(0);
    setGameState('PLAYING');
  };

  const equipCapy = (id) => { audioSynth.playSFX('click'); setCurrentCapy(id); save(stars, null, null, id, null); };
  const buyCapy = (id, cost) => {
    if (stars < cost) return;
    audioSynth.playSFX('unlock');
    const ul = [...unlockedCapys, id]; const ns = stars - cost;
    setUnlockedCapys(ul); setStars(ns); setCurrentCapy(id);
    save(ns, ul, null, id, null);
  };
  const equipCarpet = (id) => { audioSynth.playSFX('click'); setCurrentCarpet(id); save(stars, null, null, null, id); };
  const buyCarpet = (id, cost) => {
    if (stars < cost) return;
    audioSynth.playSFX('unlock');
    const ul = [...unlockedCarpets, id]; const ns = stars - cost;
    setUnlockedCarpets(ul); setStars(ns); setCurrentCarpet(id);
    save(ns, null, ul, null, id);
  };

  // ── Event banner ──────────────────────────────────────────────
  const renderEvent = () => {
    if (!activeEvent) return null;
    const map = {
      highway:   { label: 'RAINBOW HIGHWAY',       sub: 'STAR DENSITY DETECTED!',             color: '#00f5d4' },
      storm:     { label: 'STAR STORM',             sub: 'COLLECTIBLES FALLING FROM SKY!',     color: '#e9c46a' },
      migration: { label: 'DRAGON MIGRATION',       sub: 'DANGER! FLYING DRAGONS DETECTED!',   color: '#ff4757' },
      temple:    { label: 'SKY TEMPLE CHALLENGE',    sub: 'NARROW CRYSTAL CORRIDORS AHEAD!',    color: '#7209b7' },
    };
    const ev = map[activeEvent];
    if (!ev) return null;
    return (
      <div className="event-banner" style={{ borderColor: ev.color }}>
        <h3 className="font-pixel event-label" style={{ color: ev.color }}>{ev.label}</h3>
        <p className="event-desc">{ev.sub}</p>
      </div>
    );
  };

  // ═════════════════════════════════════════════════════════════════
  return (
    <div id="game-container">
      <GameCanvas
        isPlaying={gameState === 'PLAYING'}
        currentCapy={currentCapy}
        currentCarpet={currentCarpet}
        onScoreUpdate={handleScoreUpdate}
        onPowerupActive={handlePowerupActive}
        onPowerupExpire={handlePowerupExpire}
        onGameOver={handleGameOver}
        onEventTrigger={setActiveEvent}
      />

      {/* ─── HUD ───────────────────────────────────────────────────── */}
      {gameState === 'PLAYING' && (
        <div className="hud-container">
          <div className="hud-stat-box">
            <span className="hud-label">SCORE</span>
            <span className="hud-value font-pixel" id="hud-score">{String(score).padStart(6, '0')}</span>
          </div>
          <div className="hud-stat-box">
            <span className="hud-label">DISTANCE</span>
            <span className="hud-value font-pixel">{distance}m</span>
          </div>
          <div className="hud-stat-box">
            <span className="hud-label">STARS</span>
            <span className="hud-value font-pixel">⭐ {sessionStars + sessionGems * 5}</span>
          </div>
          {activePowerup && (
            <div className="hud-powerup">
              <span className="hud-powerup-label font-pixel">{activePowerup.toUpperCase()}</span>
              <div className="powerup-bar-outer">
                <div className="powerup-bar-fill" style={{ width: `${powerupRatio}%` }} />
              </div>
            </div>
          )}
          {renderEvent()}
        </div>
      )}

      {/* ─── MAIN MENU – NO glass card, elements float on canvas ── */}
      {gameState === 'MENU' && (
        <div className="menu-overlay">
          <div className="menu-home">
            <CapyPreview capyId={currentCapy} carpetId={currentCarpet} />
            <div className="logo-title">
              <h1 className="gradient-text font-title">CAPY'S</h1>
              <h2 className="font-pixel sub-title">MAGIC CARPET</h2>
            </div>
            <p className="menu-tagline">Fly through magical sky kingdoms on an enchanted carpet! ✨</p>
            <div className="menu-buttons">
              <button onClick={handlePlay} className="btn btn-primary font-title" id="btn-play">
                ▶ FLY NOW!
              </button>
              <div className="btn-row">
                <button onClick={() => { audioSynth.playSFX('click'); setGameState('SHOP'); }} className="btn btn-secondary font-title">
                  🎒 SHOP
                </button>
                <button onClick={() => { audioSynth.playSFX('click'); setGameState('LEADERBOARD'); }} className="btn btn-secondary font-title">
                  🏆 SCORES
                </button>
              </div>
              <button onClick={() => { audioSynth.playSFX('click'); setGameState('SETTINGS'); }} className="btn btn-tertiary font-title">
                ⚙️ SETTINGS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── SHOP ──────────────────────────────────────────────────── */}
      {gameState === 'SHOP' && (
        <div className="menu-overlay">
          <div className="glass-panel shop-content">
            <div className="shop-header">
              <h2 className="menu-title gradient-text font-title">MAGICAL SHOP</h2>
              <div className="shop-star-balance font-pixel">⭐ {stars}</div>
            </div>
            <div className="shop-tabs">
              <button className={`tab-btn font-title ${shopTab === 'capys' ? 'active' : ''}`}
                onClick={() => { audioSynth.playSFX('click'); setShopTab('capys'); }}>
                CAPYBARAS
              </button>
              <button className={`tab-btn font-title ${shopTab === 'carpets' ? 'active' : ''}`}
                onClick={() => { audioSynth.playSFX('click'); setShopTab('carpets'); }}>
                CARPETS
              </button>
            </div>
            <div className="shop-grid">
              {(shopTab === 'capys' ? CAPYS_CATALOG : CARPETS_CATALOG).map(item => (
                <ShopCard
                  key={item.id}
                  item={item}
                  type={shopTab === 'capys' ? 'capy' : 'carpet'}
                  isEquipped={(shopTab === 'capys' ? currentCapy : currentCarpet) === item.id}
                  isUnlocked={(shopTab === 'capys' ? unlockedCapys : unlockedCarpets).includes(item.id)}
                  stars={stars}
                  onEquip={() => shopTab === 'capys' ? equipCapy(item.id) : equipCarpet(item.id)}
                  onBuy={() => shopTab === 'capys' ? buyCapy(item.id, item.cost) : buyCarpet(item.id, item.cost)}
                />
              ))}
            </div>
            <button onClick={() => { audioSynth.playSFX('click'); setGameState('MENU'); }} className="btn btn-secondary font-title btn-back">
              ⬅️ BACK
            </button>
          </div>
        </div>
      )}

      {/* ─── SETTINGS ──────────────────────────────────────────────── */}
      {gameState === 'SETTINGS' && (
        <div className="menu-overlay">
          <div className="glass-panel">
            <h2 className="menu-title gradient-text font-title">SETTINGS</h2>
            <div className="settings-form">
              <div className="setting-item">
                <label className="setting-label font-title">🎶 MUSIC</label>
                <input type="range" min="0" max="100" value={musicVol}
                  onChange={(e) => setMusicVol(Number(e.target.value))} className="styled-slider" />
              </div>
              <div className="setting-item">
                <label className="setting-label font-title">🔊 SFX</label>
                <input type="range" min="0" max="100" value={sfxVol}
                  onChange={(e) => setSfxVol(Number(e.target.value))} className="styled-slider" />
              </div>
              <div className="setting-item">
                <label className="setting-label font-title">🎮 CONTROLS</label>
                <div className="control-help">
                  <span className="key-badge">W</span> <span className="key-badge">A</span> <span className="key-badge">S</span> <span className="key-badge">D</span> or
                  <span className="key-badge">▲</span> <span className="key-badge">▼</span> <span className="key-badge">◀</span> <span className="key-badge">▶</span> to fly.
                  Touch / drag also works on mobile.
                </div>
              </div>
            </div>
            <button onClick={() => { audioSynth.playSFX('click'); setGameState('MENU'); }}
              className="btn btn-secondary font-title btn-back">⬅️ BACK</button>
          </div>
        </div>
      )}

      {/* ─── LEADERBOARD ───────────────────────────────────────────── */}
      {gameState === 'LEADERBOARD' && (
        <div className="menu-overlay">
          <div className="glass-panel">
            <h2 className="menu-title gradient-text font-title">HIGH SCORES</h2>
            <div className="leaderboard-list">
              <div className="leaderboard-header font-title">
                <span>RANK</span><span>SCORE</span><span>DISTANCE</span>
              </div>
              {highscores.map((row, i) => (
                <div key={i} className={`leaderboard-row ${i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : ''}`}>
                  <span className="font-pixel">{i + 1}</span>
                  <span className="font-pixel">{row.score}</span>
                  <span>{row.distance}m</span>
                </div>
              ))}
            </div>
            <button onClick={() => { audioSynth.playSFX('click'); setGameState('MENU'); }}
              className="btn btn-secondary font-title btn-back">⬅️ BACK</button>
          </div>
        </div>
      )}

      {/* ─── GAME OVER ─────────────────────────────────────────────── */}
      {gameState === 'GAMEOVER' && (
        <div className="menu-overlay">
          <div className="glass-panel">
            <h2 className="game-over-title font-pixel text-danger animate-shake">CRASHED!</h2>
            {newHighscore && <div className="badge-new-score font-pixel">🏆 NEW HIGH SCORE! 🏆</div>}
            <div className="game-over-stats">
              <div className="stat-row"><span className="stat-lbl">FINAL SCORE</span><span className="stat-val font-pixel">{score}</span></div>
              <div className="stat-row"><span className="stat-lbl">DISTANCE</span><span className="stat-val font-pixel">{distance}m</span></div>
              <div className="stat-row"><span className="stat-lbl">STARS</span><span className="stat-val font-pixel">{sessionStars}</span></div>
              <div className="stat-row"><span className="stat-lbl">GEMS</span><span className="stat-val font-pixel">{sessionGems}</span></div>
            </div>
            <div className="menu-buttons">
              <button onClick={handlePlay} className="btn btn-primary font-title">FLY AGAIN! 🚀</button>
              <button onClick={() => { audioSynth.playSFX('click'); setGameState('MENU'); }} className="btn btn-secondary font-title">MAIN MENU</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
