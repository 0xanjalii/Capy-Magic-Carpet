// Web Audio API Sound Synthesizer for Capy's Magic Carpet

class AudioSynthesizer {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    
    this.musicEnabled = true;
    this.sfxEnabled = true;
    
    this.musicVolume = 0.4;
    this.sfxVolume = 0.5;
    
    this.stepIndex = 0;
    this.bgmTimerId = null;
    this.isBgmPlaying = false;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    
    this.ctx = new AudioCtx();
    
    // Master Node
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);
    
    // Music Node
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
    this.musicGain.connect(this.masterGain);
    
    // SFX Node
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    this.sfxGain.connect(this.masterGain);
    
    this.startMusic();
  }

  setMusicVolume(vol) {
    this.musicVolume = vol;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(vol, this.ctx.currentTime);
    }
  }

  setSFXVolume(vol) {
    this.sfxVolume = vol;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(vol, this.ctx.currentTime);
    }
  }

  playSFX(type) {
    if (!this.ctx || !this.sfxEnabled || this.sfxVolume === 0) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(this.sfxGain);

    if (type === 'collect') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.06); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.12); // G5
      osc.frequency.setValueAtTime(1046.50, now + 0.18); // C6
      gainNode.gain.setValueAtTime(this.sfxVolume * 0.4, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.linearRampToValueAtTime(40, now + 0.4);
      gainNode.gain.setValueAtTime(this.sfxVolume * 0.7, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (type === 'boost') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(1100, now + 0.6);
      gainNode.gain.setValueAtTime(this.sfxVolume * 0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      gainNode.gain.setValueAtTime(this.sfxVolume * 0.4, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'unlock') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(329.63, now);
      osc.frequency.setValueAtTime(392.00, now + 0.08);
      osc.frequency.setValueAtTime(523.25, now + 0.16);
      osc.frequency.setValueAtTime(659.25, now + 0.24);
      osc.frequency.setValueAtTime(783.99, now + 0.32);
      osc.frequency.setValueAtTime(1046.50, now + 0.4);
      gainNode.gain.setValueAtTime(this.sfxVolume * 0.5, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (type === 'crash') {
      // Retro crash/explosion sound for Game Over
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(20, now + 0.75);
      gainNode.gain.setValueAtTime(this.sfxVolume * 0.9, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.start(now);
      osc.stop(now + 0.8);
    } else if (type === 'shield_break') {
      // Zap / Shatter sound when shield breaks
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(900, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.3);
      gainNode.gain.setValueAtTime(this.sfxVolume * 0.7, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (type === 'phoenix_reborn') {
      // Bright rising magical arpeggio
      osc.type = 'sine';
      osc.frequency.setValueAtTime(261.63, now); // C4
      osc.frequency.setValueAtTime(392.00, now + 0.08); // G4
      osc.frequency.setValueAtTime(523.25, now + 0.16); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.24); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.32); // G5
      osc.frequency.setValueAtTime(1046.50, now + 0.40); // C6
      gainNode.gain.setValueAtTime(this.sfxVolume * 0.8, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.start(now);
      osc.stop(now + 0.65);
    } else if (type === 'powerup') {
      // Energetic power-up collection sound
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440.00, now); // A4
      osc.frequency.setValueAtTime(554.37, now + 0.06); // C#5
      osc.frequency.setValueAtTime(659.25, now + 0.12); // E5
      osc.frequency.setValueAtTime(880.00, now + 0.18); // A5
      gainNode.gain.setValueAtTime(this.sfxVolume * 0.6, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  startMusic() {
    if (this.isBgmPlaying) return;
    this.isBgmPlaying = true;
    
    const tick = () => {
      if (!this.isBgmPlaying) return;
      this.playBgmStep();
      this.bgmTimerId = setTimeout(tick, 240);
    };
    tick();
  }

  stopMusic() {
    this.isBgmPlaying = false;
    if (this.bgmTimerId) {
      clearTimeout(this.bgmTimerId);
      this.bgmTimerId = null;
    }
  }

  playBgmStep() {
    if (!this.ctx || !this.musicEnabled || this.musicVolume === 0) return;
    if (this.ctx.state === 'suspended') return;
    
    const now = this.ctx.currentTime;
    const scheduleTime = now + 0.05;
    
    const chords = [
      { bass: 110.0, melody: [220.0, 261.63, 329.63, 440.0] },
      { bass: 87.31, melody: [174.61, 261.63, 349.23, 440.0] },
      { bass: 130.81, melody: [261.63, 329.63, 392.00, 523.25] },
      { bass: 98.00, melody: [196.00, 246.94, 293.66, 392.00] }
    ];
    
    const chordIdx = Math.floor(this.stepIndex / 4) % 4;
    const stepInChord = this.stepIndex % 4;
    const currentChord = chords[chordIdx];
    
    if (stepInChord === 0 || stepInChord === 2) {
      const oscBass = this.ctx.createOscillator();
      const gainBass = this.ctx.createGain();
      oscBass.type = 'triangle';
      oscBass.frequency.setValueAtTime(currentChord.bass / 2, scheduleTime);
      
      gainBass.connect(this.musicGain);
      oscBass.connect(gainBass);
      
      gainBass.gain.setValueAtTime(this.musicVolume * 0.45, scheduleTime);
      gainBass.gain.exponentialRampToValueAtTime(0.001, scheduleTime + 0.45);
      
      oscBass.start(scheduleTime);
      oscBass.stop(scheduleTime + 0.5);
    }
    
    const oscMelody = this.ctx.createOscillator();
    const gainMelody = this.ctx.createGain();
    oscMelody.type = 'sine';
    
    const noteFreq = currentChord.melody[stepInChord];
    oscMelody.frequency.setValueAtTime(noteFreq, scheduleTime);
    
    gainMelody.connect(this.musicGain);
    oscMelody.connect(gainMelody);
    
    let noteVolume = this.musicVolume * 0.28;
    if (stepInChord === 1 && Math.random() > 0.5) noteVolume = 0;
    
    gainMelody.gain.setValueAtTime(noteVolume, scheduleTime);
    gainMelody.gain.exponentialRampToValueAtTime(0.001, scheduleTime + 0.35);
    
    oscMelody.start(scheduleTime);
    oscMelody.stop(scheduleTime + 0.4);
    
    this.stepIndex = (this.stepIndex + 1) % 16;
  }
}

export const audioSynth = new AudioSynthesizer();
export default audioSynth;
