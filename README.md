# Capy's Magic Carpet ✨  ENDLESS RUNNER 2D GAME 

**Capy's Magic Carpet** is a premium, retro-stylized 2D pixel-art endless runner game built in React and Vite. Fly through magical sky kingdoms as an adorable capybara on an enchanted flying carpet! Collect stars, dodge moving obstacles, unlock custom cosmetics, and chase high scores in this smooth, fully browser-based arcade experience.

---

## 🎮 Features & Mechanics

- 🌈 **Parallax Sky Kingdoms**: Beautiful multi-layered scrolling sky and mountains with custom retro color pallets and twinkling background stars.
- 🎨 **Procedural HD Pixel Art Engine**: Dynamically pre-renders and caches 8 unique Capybara skins and 5 Magic Carpet skins onto offscreen canvases at runtime.
- 🎵 **Web Audio API Synth**: Procedural sound generator that synthesizes retro 8-bit sound effects (star collections, crash explosions, speed boosts, purchase clicks, shield breaks, and phoenix rebirths) and plays a real-time looping background track (chords + melody) entirely in the browser without loading heavy audio assets.
- 🎒 **Progression & Shop**: Earn stars and gems in-game to buy and equip premium skins (Pirate, Wizard, Ninja, King, Galaxy, Golden) and magic carpet types (Crystal, Rainbow, Dragon, Cosmic) stored in LocalStorage.
- 🛡️ **Magical Power-Ups**:
  - **Shield**: Centered dynamic circle that protects Capy from a single crash.
  - **Speed Boost**: Blast forward at high speeds, smashing through all oncoming rocks, tornadoes, and clouds.
  - **Phoenix**: Automatic rebirth and shockwave clearing of obstacles upon crashing.
  - **Magnet**: Automatically draws nearby stars.
- 🐉 **Realistic Pixel Dragon**: A red fire-breathing dragon obstacle flying from the right, flapping wings, and spitting flames.
- 📱 **Responsive Controls**: Full support for Keyboard inputs (`W/A/S/D` or Arrow keys) and Pointer events (mouse clicks, click-and-drag, and mobile touch swipe controls).

---

## 🛠️ Technology Stack

- **Core**: React 18, Vite, HTML5 Canvas 2D API.
- **Styling**: Modern CSS3 (Glassmorphism overlays, Neon box-shadow glow effects, CSS keyframe animations, responsive grid layouts).
- **Audio**: Web Audio API (real-time synthesizers, oscillators, gain envelope nodes, frequency sweeps).
- **Data Persistence**: HTML5 LocalStorage for player skin unlock states, volume settings, and top 5 leaderboard high scores.

---

## 🚀 Quick Start (Local Run)

Follow these steps to run the game locally on your machine:

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed.

### 1. Installation
Clone the repository, navigate into the project folder, and install dependencies:
```bash
npm install
```

### 2. Run in Development Mode
Start the local Vite server with Hot Module Replacement (HMR):
```bash
npm run dev
```
Open `http://localhost:5173/` in your browser.

### 3. Build for Production
To bundle and optimize the application for deployment:
```bash
npm run build
```
The output bundle will be generated in the `dist/` directory.

---

## 🕹️ Game Controls

| Key / Action | Function |
| --- | --- |
| `W` / `▲` / Click-Drag Up | Fly upwards |
| `S` / `▼` / Click-Drag Down | Fly downwards |
| `A` / `◀` / Click-Drag Left | Float backwards (left) |
| `D` / `▶` / Click-Drag Right | Dash forward (right) |
| Mouse Drag / Mobile Touch | Fluid direct coordinate tracking (drag to move anywhere) |

---

Developed with love and advanced procedural pixel-art algorithms. May your flight be high and your score higher! 🐹✨
