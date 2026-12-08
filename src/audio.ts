import { Howl, Howler } from 'howler';
import type { TrashKind } from './types';

export class AudioManager {
  private bgm: Howl;
  private rainLoop: Howl;
  private sfxPickup10: Howl;
  private sfxPickup20: Howl;
  private sfxPickup50: Howl;
  private sfxHit: Howl;
  private sfxGoal: Howl;
  private sfxGameOver: Howl;
  private sfxUi: Howl;
  private unlocked = false;
  private muted = false;
  private rainActive = false;

  constructor() {
    this.bgm = new Howl({
      src: ['assets/audio/bgm_river.mp3'],
      loop: true,
      volume: 0.34,
      preload: true,
    });
    this.rainLoop = new Howl({
      src: ['assets/audio/sfx_rain_loop.wav'],
      loop: true,
      volume: 0.26,
      preload: true,
    });
    this.sfxPickup10 = new Howl({ src: ['assets/audio/sfx_pickup_10.wav'], volume: 0.65 });
    this.sfxPickup20 = new Howl({ src: ['assets/audio/sfx_pickup_20.wav'], volume: 0.72 });
    this.sfxPickup50 = new Howl({ src: ['assets/audio/sfx_pickup_50.wav'], volume: 0.8 });
    this.sfxHit = new Howl({ src: ['assets/audio/sfx_hit.wav'], volume: 0.78 });
    this.sfxGoal = new Howl({ src: ['assets/audio/sfx_goal.wav'], volume: 0.8 });
    this.sfxGameOver = new Howl({ src: ['assets/audio/sfx_gameover.wav'], volume: 0.75 });
    this.sfxUi = new Howl({ src: ['assets/audio/sfx_ui.wav'], volume: 0.6 });
  }

  public unlockAndStartBgm(): void {
    this.unlocked = true;
    Howler.mute(this.muted);
    if (!this.muted && !this.bgm.playing()) {
      this.bgm.play();
    }
    this.syncRainLoop();
  }

  public setRainAmbience(active: boolean): void {
    this.rainActive = active;
    this.syncRainLoop();
  }

  private syncRainLoop(): void {
    if (this.rainActive && this.unlocked && !this.muted) {
      if (!this.rainLoop.playing()) {
        this.rainLoop.play();
      }
    } else if (this.rainLoop.playing()) {
      this.rainLoop.stop();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    Howler.mute(this.muted);
    if (!this.muted && this.unlocked && !this.bgm.playing()) {
      this.bgm.play();
    }
    this.syncRainLoop();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playPickup(kind: TrashKind, combo: number): void {
    if (!this.unlocked || this.muted) return;
    const howl =
      kind === 'tire'
        ? this.sfxPickup50
        : kind === 'can'
          ? this.sfxPickup20
          : this.sfxPickup10;
    const id = howl.play();
    const rate = Math.min(1.36, 1.0 + Math.max(0, combo - 1) * 0.045);
    howl.rate(rate, id);
  }

  public playHit(): void {
    if (!this.unlocked || this.muted) return;
    this.sfxHit.play();
  }

  public playGoal(): void {
    if (!this.unlocked || this.muted) return;
    this.sfxGoal.play();
  }

  public playGameOver(): void {
    if (!this.unlocked || this.muted) return;
    this.sfxGameOver.play();
  }

  public playUi(): void {
    if (!this.unlocked || this.muted) return;
    this.sfxUi.play();
  }
}
