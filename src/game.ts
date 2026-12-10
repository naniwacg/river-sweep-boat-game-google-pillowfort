import * as THREE from 'three';
import { AudioManager } from './audio';
import { loadSetting, registerAutoSave, saveSetting } from './platform';
import {
  STAGES,
  WEATHERS,
  WEATHER_IDS,
  type FailReason,
  type GameHandle,
  type GameState,
  type ObstacleKind,
  type StageConfig,
  type StageId,
  type TrashKind,
  type WeatherId,
} from './types';
import { GameUI } from './ui';
import { RiverWorld } from './world';

interface TrashEntity {
  kind: TrashKind;
  points: number;
  mesh: THREE.Group;
  x: number;
  z: number;
  bobPhase: number;
  collected: boolean;
}

interface ObstacleEntity {
  kind: ObstacleKind;
  mesh: THREE.Group;
  x: number;
  z: number;
  yawOffset: number;
  hitHalfX: number;
  hitHalfZ: number;
  foamPhase: number;
  hit: boolean;
}

const RIVER_HALF_WIDTH = 9.0;
const DOCK_MOOR_X = 5.75; // Boat center X when moored right alongside the right-bank pier (edge at x=7.8)
const SLOWED_SPEED = 11.5;
const DEPART_DURATION = 1.65; // seconds to pull smoothly away from start dock
const DOCK_APPROACH_DIST = 28.0; // meters before goal dock to begin smooth auto-docking
const DOCK_DURATION = 2.3; // seconds to glide in and moor at the goal dock
const MAX_DURABILITY = 100;
const OBSTACLE_DAMAGE = 25;

const TRASH_POINTS: Record<TrashKind, number> = {
  bottle: 10,
  can: 20,
  tire: 50,
};

export class RiverGame {
  public readonly state: GameState;
  private readonly world: RiverWorld;
  private readonly audio: AudioManager;
  private readonly ui: GameUI;

  private trashList: TrashEntity[] = [];
  private obstacleList: ObstacleEntity[] = [];

  private keys = { left: false, right: false };
  private pointerActive = false;
  private pointerTargetX: number | null = null;
  private paused = false;
  private running = false;
  private timer = new THREE.Timer();
  private rafId = 0;
  private fpsSampleStart = 0;
  private fpsFrameCount = 0;
  private fpsInitialized = false;

  private elapsed = 0;
  private slowTimer = 0;
  private shakeTimer = 0;
  private nextWaveDist = 26;
  private waveIndex = 0;
  private camAngle = 0;
  private hasStartedOnce = false;

  // Start / Goal dock transition tracking
  private startDockZ = 0;
  private departTimer = 0;
  private dockTimer = 0;
  private dockDuration = DOCK_DURATION;
  private dockStartDist = DOCK_APPROACH_DIST;
  private dockStartX = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.world = new RiverWorld(canvas);
    this.audio = new AudioManager();

    const initialStage = STAGES.nature;
    this.state = {
      screen: 'title',
      stageId: initialStage.id,
      stageLabel: initialStage.label,
      weatherId: 'sunny',
      weatherLabel: WEATHERS.sunny.label,
      dockPhase: 'moored_start',
      cleared: false,
      failReason: 'none',
      score: 0,
      highScore: 0,
      highScores: { nature: 0, residential: 0, urban: 0 },
      durability: MAX_DURABILITY,
      maxDurability: MAX_DURABILITY,
      distanceRemaining: initialStage.courseDistance,
      totalDistance: initialStage.courseDistance,
      combo: 0,
      lives: Math.ceil(MAX_DURABILITY / OBSTACLE_DAMAGE),
      trashCollected: { bottle: 0, can: 0, tire: 0 },
      trashCollectedTotal: 0,
      trashQuota: initialStage.minQuota,
      quotaMet: false,
      player: { x: DOCK_MOOR_X, z: 0, vx: 0, speed: 0, invuln: 0 },
    };

    this.ui = new GameUI({
      onStart: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        this.startRun();
      },
      onRetry: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        this.startRun();
      },
      onNextStage: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        const nextStage: StageId = this.state.stageId === 'nature' ? 'residential' : 'urban';
        this.selectStage(nextStage);
        this.startRun();
      },
      onReturnToTitle: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        this.returnToTitle();
      },
      onSelectStage: (stageId: StageId) => {
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        this.selectStage(stageId);
      },
      onToggleMute: () => {
        this.audio.unlockAndStartBgm();
        const muted = this.audio.toggleMute();
        this.ui.setMuted(muted);
        void saveSetting('muted', muted);
      },
    });

    this.bindInputs(canvas);
    this.bindLifecycle(canvas);
  }

  private getStageConfig(): StageConfig {
    return STAGES[this.state.stageId];
  }

  public async init(): Promise<void> {
    await this.world.loadAssets();

    // Hydrate saved per-stage high scores & mute state asynchronously without blocking boot
    void Promise.all([
      loadSetting<number>('high_score', 0),
      loadSetting<number>('high_score_residential', 0),
      loadSetting<number>('high_score_urban', 0),
      loadSetting<boolean>('muted', false),
    ]).then(([bestNature, bestResidential, bestUrban, muted]) => {
      if (Number.isFinite(bestNature) && bestNature > this.state.highScores.nature) {
        this.state.highScores.nature = bestNature;
      }
      if (Number.isFinite(bestResidential) && bestResidential > this.state.highScores.residential) {
        this.state.highScores.residential = bestResidential;
      }
      if (Number.isFinite(bestUrban) && bestUrban > this.state.highScores.urban) {
        this.state.highScores.urban = bestUrban;
      }
      this.state.highScore = this.state.highScores[this.state.stageId];
      this.audio.setMuted(Boolean(muted));
      this.ui.setMuted(Boolean(muted));
      this.ui.update(this.state);
    });

    registerAutoSave(() => ({
      high_score: this.state.highScores.nature,
      high_score_residential: this.state.highScores.residential,
      high_score_urban: this.state.highScores.urban,
      muted: this.audio.isMuted(),
    }));

    this.setupTitleScene();
    this.world.resize();
    this.ui.update(this.state);
    this.running = true;
    this.loop(performance.now());
  }

  public selectStage(stageId: StageId): void {
    const cfg = STAGES[stageId];
    this.state.stageId = stageId;
    this.state.stageLabel = cfg.label;
    this.state.totalDistance = cfg.courseDistance;
    this.state.highScore = this.state.highScores[stageId];

    if (this.world.models) {
      this.world.setStage(stageId);
      if (this.state.screen === 'title') {
        this.setupTitleScene();
      }
    }
    this.ui.update(this.state);
  }

  public setWeather(weatherId: WeatherId): void {
    this.state.weatherId = weatherId;
    this.state.weatherLabel = WEATHERS[weatherId].label;
    this.world.setWeather(weatherId);
    this.audio.setRainAmbience(weatherId === 'rain');
    this.ui.update(this.state);
  }

  private pickRandomWeather(): WeatherId {
    if (!this.hasStartedOnce) {
      this.hasStartedOnce = true;
      return WEATHER_IDS[Math.floor(Math.random() * WEATHER_IDS.length)];
    }
    const candidates = WEATHER_IDS.filter((id) => id !== this.state.weatherId);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  public returnToTitle(): void {
    this.state.screen = 'title';
    this.setWeather('sunny');
    this.setupTitleScene();
    this.ui.update(this.state);
  }

  public getHandle(): GameHandle {
    return {
      state: this.state,
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
        this.world.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => {
        this.startRun();
      },
      selectStage: (stageId: StageId) => {
        this.selectStage(stageId);
      },
      setWeather: (weatherId: WeatherId) => {
        this.setWeather(weatherId);
      },
      moveToTrash: () => {
        const nearest = this.trashList
          .filter((t) => !t.collected && t.z < 1)
          .sort((a, b) => b.z - a.z)[0];
        if (!nearest) return false;
        this.state.player.x = nearest.x;
        return true;
      },
      moveToObstacle: () => {
        const nearest = this.obstacleList
          .filter((o) => !o.hit && o.z < 0)
          .sort((a, b) => b.z - a.z)[0];
        if (!nearest) return false;
        this.state.player.x = nearest.x;
        return true;
      },
      moveToGoal: () => {
        if (this.state.screen === 'playing') {
          for (const obs of this.obstacleList) {
            this.world.scene.remove(obs.mesh);
          }
          this.obstacleList = [];
          this.world.hideStartDock();
          const goalOffset = 26;
          this.world.setScrollDistance(this.getStageConfig().courseDistance - goalOffset);
          this.camAngle = 0;
          this.state.dockPhase = 'cruising';
          this.state.distanceRemaining = goalOffset;
          this.state.player.speed = this.getStageConfig().baseSpeed;
          const dock = this.world.ensureGoalDock();
          this.world.placeDockAtZ(dock, -goalOffset);
        }
      },
    };
  }

  private clearEntities(): void {
    for (const t of this.trashList) {
      this.world.scene.remove(t.mesh);
    }
    this.trashList = [];
    for (const obs of this.obstacleList) {
      this.world.scene.remove(obs.mesh);
    }
    this.obstacleList = [];
    this.world.hideStartDock();
    this.world.hideGoalDock();
  }

  private setupTitleScene(): void {
    this.clearEntities();
    this.world.setStage(this.state.stageId);
    this.world.setScrollDistance(0);
    this.startDockZ = 0;
    const startDock = this.world.ensureStartDock();
    this.world.placeDockAtZ(startDock, 0);
    this.state.dockPhase = 'moored_start';
    this.state.player.x = DOCK_MOOR_X;
    this.state.player.speed = 0;

    // Place a cheerful preview cluster on the left/center channel (clear of the right-bank start dock)
    const preview: Array<[TrashKind, number, number]> = [
      ['bottle', -3.4, -18],
      ['can', -0.6, -27],
      ['tire', 1.8, -36],
      ['bottle', -4.5, -47],
      ['can', 0.8, -58],
    ];
    for (const [kind, x, z] of preview) {
      this.addTrash(kind, x, z);
    }
    if (this.state.stageId === 'urban') {
      this.addObstacle('bridge_pier', -5.2, -35);
      this.addObstacle('moored_barge', -1.0, -54);
    } else if (this.state.stageId === 'residential') {
      this.addObstacle('bridge_pier', -5.4, -36);
      this.addObstacle('river_buoy', -1.2, -52);
    } else {
      this.addObstacle('rock_reef', -5.8, -34);
      this.addObstacle('sandbar', -1.8, -56);
    }
  }

  private rollStageQuota(cfg: StageConfig): number {
    const span = Math.max(1, cfg.maxQuota - cfg.minQuota + 1);
    return cfg.minQuota + Math.floor(Math.random() * span);
  }

  public startRun(): void {
    const cfg = this.getStageConfig();
    this.clearEntities();
    const weatherId = this.pickRandomWeather();
    this.state.weatherId = weatherId;
    this.state.weatherLabel = WEATHERS[weatherId].label;
    this.world.setStage(this.state.stageId);
    this.world.setWeather(weatherId);
    this.audio.setRainAmbience(weatherId === 'rain');
    this.world.setScrollDistance(0);
    this.startDockZ = 0;
    const startDock = this.world.ensureStartDock();
    this.world.placeDockAtZ(startDock, 0);

    this.camAngle = 0;
    this.world.camera.position.set(2.4, 5.7, 10.8);
    this.world.camera.lookAt(2.4, 1.2, -12);

    const stageQuota = this.rollStageQuota(cfg);

    this.state.screen = 'playing';
    this.state.dockPhase = 'departing';
    this.state.cleared = false;
    this.state.failReason = 'none';
    this.state.score = 0;
    this.state.highScore = this.state.highScores[this.state.stageId];
    this.state.durability = MAX_DURABILITY;
    this.state.maxDurability = MAX_DURABILITY;
    this.state.distanceRemaining = cfg.courseDistance;
    this.state.totalDistance = cfg.courseDistance;
    this.state.combo = 0;
    this.state.lives = Math.ceil(MAX_DURABILITY / OBSTACLE_DAMAGE);
    this.state.trashCollected = { bottle: 0, can: 0, tire: 0 };
    this.state.trashCollectedTotal = 0;
    this.state.trashQuota = stageQuota;
    this.state.quotaMet = false;
    this.state.player = { x: DOCK_MOOR_X, z: 0, vx: 0, speed: 0, invuln: 0 };

    this.departTimer = 0;
    this.dockTimer = 0;
    this.slowTimer = 0;
    this.shakeTimer = 0;
    this.waveIndex = 0;
    this.nextWaveDist = 34;
    this.pointerActive = false;
    this.pointerTargetX = null;

    // Seed welcoming line of trash starting far enough ahead for a clean dock departure
    this.addTrash('bottle', 1.2, -40);
    this.addTrash('bottle', -0.8, -49);
    this.addTrash('can', -2.6, -58);
    this.addTrash('bottle', 2.4, -72);
    this.addTrash('tire', 3.8, -86);
    if (this.state.stageId === 'urban') {
      this.addObstacle('river_buoy', -3.6, -88);
      this.addTrash('can', 1.4, -104);
      this.addObstacle('moored_barge', 3.2, -118);
      this.addObstacle('bridge_pier', -3.4, -140);
    } else if (this.state.stageId === 'residential') {
      this.addObstacle('river_buoy', -3.6, -90);
      this.addTrash('can', 1.6, -106);
      this.addObstacle('bridge_pier', 3.4, -122);
    } else {
      this.addObstacle('rock_reef', -3.8, -90);
      this.addTrash('can', 1.6, -106);
      this.addObstacle('sandbar', 3.5, -122);
    }
    this.addTrash('bottle', -2.8, -124);

    this.ui.update(this.state);
    this.ui.spawnPopup({
      text: `ノルマ：ごみ ${stageQuota}個！`,
      kind: 'quota',
      screenX: window.innerWidth * 0.5,
      screenY: Math.max(150, window.innerHeight * 0.36),
    });
  }

  private addTrash(kind: TrashKind, x: number, z: number): void {
    const mesh = this.world.createTrashMesh(kind);
    mesh.position.set(this.world.getRiverCenterX(z) + x, 0.06, z);
    this.trashList.push({
      kind,
      points: TRASH_POINTS[kind],
      mesh,
      x,
      z,
      bobPhase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }

  private addObstacle(kind: ObstacleKind, x: number, z: number): void {
    const mesh = this.world.createObstacleMesh(kind);
    let yawOffset = 0;
    if (kind === 'rock_reef') {
      yawOffset = (Math.random() - 0.5) * 0.65;
    } else if (kind === 'sandbar') {
      yawOffset = Math.random() < 0.5 ? 0 : Math.PI;
    } else if (kind === 'river_buoy') {
      yawOffset = Math.random() * Math.PI * 2;
    } else if (kind === 'moored_barge') {
      yawOffset = (Math.random() - 0.5) * 0.14;
    }
    mesh.position.set(this.world.getRiverCenterX(z) + x, 0, z);
    mesh.rotation.y = this.world.getRiverYaw(z) + yawOffset;

    let hitHalfX = 2.1;
    let hitHalfZ = 2.45;
    if (kind === 'sandbar') {
      hitHalfX = 2.3;
      hitHalfZ = 3.0;
    } else if (kind === 'bridge_pier') {
      hitHalfX = 1.95;
      hitHalfZ = 2.55;
    } else if (kind === 'river_buoy') {
      hitHalfX = 1.65;
      hitHalfZ = 1.65;
    } else if (kind === 'moored_barge') {
      hitHalfX = 2.05;
      hitHalfZ = 2.85;
    }

    this.obstacleList.push({
      kind,
      mesh,
      x,
      z,
      yawOffset,
      hitHalfX,
      hitHalfZ,
      foamPhase: Math.random() * Math.PI * 2,
      hit: false,
    });
  }

  private spawnNextWave(): void {
    if (this.state.distanceRemaining < 165) return;

    this.waveIndex++;
    const spawnZ = -126;

    const lanes = [-6.6, -3.3, 0, 3.3, 6.6];
    const isUrban = this.state.stageId === 'urban';
    const obstacleCount = isUrban
      ? this.waveIndex % 2 === 0
        ? 2
        : 1
      : this.waveIndex % 3 === 0
        ? 2
        : 1;
    const usedLanes = new Set<number>();

    const primaryObs: ObstacleKind = this.state.stageId === 'nature' ? 'rock_reef' : 'bridge_pier';
    const secondaryObs: ObstacleKind = this.state.stageId === 'nature' ? 'sandbar' : 'river_buoy';

    for (let i = 0; i < obstacleCount; i++) {
      let laneIdx = Math.floor(Math.random() * lanes.length);
      let tries = 0;
      while (
        (usedLanes.has(laneIdx) ||
          (i > 0 && (usedLanes.has(laneIdx - 1) || usedLanes.has(laneIdx + 1)))) &&
        tries < 10
      ) {
        laneIdx = (laneIdx + 1) % lanes.length;
        tries++;
      }
      usedLanes.add(laneIdx);
      let kind: ObstacleKind;
      if (isUrban) {
        const urbanPool: ObstacleKind[] = ['bridge_pier', 'moored_barge', 'river_buoy'];
        kind = urbanPool[(this.waveIndex + i + Math.floor(Math.random() * 2)) % urbanPool.length];
      } else {
        kind =
          (this.waveIndex + i) % 2 === 0
            ? Math.random() < 0.65
              ? secondaryObs
              : primaryObs
            : Math.random() < 0.65
              ? primaryObs
              : secondaryObs;
      }
      const jitter = kind === 'sandbar' || kind === 'bridge_pier' || kind === 'moored_barge' ? 0.45 : 0.75;
      const ox = THREE.MathUtils.clamp(lanes[laneIdx] + (Math.random() - 0.5) * jitter, -7.2, 7.2);
      this.addObstacle(kind, ox, spawnZ - i * 6.5);
    }

    const openLanes = lanes.map((_, idx) => idx).filter((idx) => !usedLanes.has(idx));
    const trashLaneIdx = openLanes[Math.floor(Math.random() * openLanes.length)];
    const baseX = lanes[trashLaneIdx];
    const drift = (Math.random() - 0.5) * 2.2;

    const roll = Math.random();
    if (roll < 0.24) {
      this.addTrash('bottle', THREE.MathUtils.clamp(baseX, -8.2, 8.2), spawnZ + 12);
      this.addTrash('tire', THREE.MathUtils.clamp(baseX + drift * 0.6, -8.2, 8.2), spawnZ + 2);
    } else if (roll < 0.62) {
      this.addTrash('bottle', THREE.MathUtils.clamp(baseX - 1.2, -8.2, 8.2), spawnZ + 14);
      this.addTrash('can', THREE.MathUtils.clamp(baseX, -8.2, 8.2), spawnZ + 5);
      this.addTrash('can', THREE.MathUtils.clamp(baseX + 1.2, -8.2, 8.2), spawnZ - 4);
    } else {
      this.addTrash('bottle', THREE.MathUtils.clamp(baseX, -8.2, 8.2), spawnZ + 11);
      this.addTrash('bottle', THREE.MathUtils.clamp(baseX + drift * 0.5, -8.2, 8.2), spawnZ + 2);
      this.addTrash('can', THREE.MathUtils.clamp(baseX + drift, -8.2, 8.2), spawnZ - 7);
    }
  }

  private pollGamepadAxis(): number {
    if (!navigator.getGamepads) return 0;
    const pads = navigator.getGamepads();
    for (const pad of pads) {
      if (!pad) continue;
      let axis = 0;
      if (Math.abs(pad.axes[0] || 0) > 0.18) {
        axis = pad.axes[0];
      } else if (pad.buttons[14]?.pressed) {
        axis = -1;
      } else if (pad.buttons[15]?.pressed) {
        axis = 1;
      }
      if (this.state.screen !== 'playing' && (pad.buttons[0]?.pressed || pad.buttons[9]?.pressed)) {
        this.audio.unlockAndStartBgm();
        this.startRun();
      }
      if (axis !== 0) return axis;
    }
    return 0;
  }

  private beginGoalDocking(): void {
    this.state.dockPhase = 'docking';
    this.dockTimer = 0;
    this.dockStartDist = Math.max(0.5, this.state.distanceRemaining);
    this.dockStartX = this.state.player.x;
    this.dockDuration = Math.max(1.25, (this.dockStartDist / DOCK_APPROACH_DIST) * DOCK_DURATION);
    this.pointerActive = false;
    this.pointerTargetX = null;

    this.world.hideStartDock();
    const dock = this.world.ensureGoalDock();
    this.world.placeDockAtZ(dock, -this.state.distanceRemaining);

    const boatWorldX = this.world.getRiverCenterX(0) + this.state.player.x;
    const screen = this.world.projectToScreen(new THREE.Vector3(boatWorldX, 2.5, 0));
    this.ui.spawnPopup({
      text: this.state.quotaMet ? '船着き場へ着岸！' : 'ノルマ未達成…',
      kind: this.state.quotaMet ? 'dock' : 'hit',
      screenX: screen.x,
      screenY: screen.y,
    });
  }

  private step(dt: number): void {
    this.elapsed += dt;
    const baseSpeed = this.getStageConfig().baseSpeed;

    if (this.state.screen === 'title') {
      this.world.updateEnvironment(dt, 0, DOCK_MOOR_X, 5.5);
      const startDock = this.world.ensureStartDock();
      this.world.placeDockAtZ(startDock, 0);

      const centerX = this.world.getRiverCenterX(0);
      const riverYaw = this.world.getRiverYaw(0);
      this.world.boatGroup.position.set(
        centerX + DOCK_MOOR_X,
        Math.sin(this.elapsed * 2.2) * 0.06,
        0,
      );
      this.world.boatGroup.rotation.set(
        Math.sin(this.elapsed * 1.9) * 0.022,
        riverYaw,
        Math.cos(this.elapsed * 1.7) * 0.025,
      );

      for (const t of this.trashList) {
        t.z += 5.5 * dt;
        if (t.z > 14) t.z -= 74;
        t.mesh.position.set(
          this.world.getRiverCenterX(t.z) + t.x,
          0.06 + Math.sin(this.elapsed * 3 + t.bobPhase) * 0.08,
          t.z,
        );
        t.mesh.rotation.y += dt * 0.8;
      }
      for (const obs of this.obstacleList) {
        this.updateObstacleTransform(obs);
      }

      const camX = centerX + 2.4 + Math.sin(this.elapsed * 0.35) * 0.45;
      this.world.camera.position.set(camX, 5.7, 10.8);
      this.world.camera.lookAt(centerX + 2.8, 1.3, -10);
      return;
    }

    if (this.state.screen === 'gameover') {
      if (this.state.dockPhase === 'moored_goal') {
        this.world.updateEnvironment(dt, 0, DOCK_MOOR_X, 5.2);
        const goalDock = this.world.ensureGoalDock();
        this.world.placeDockAtZ(goalDock, 0);

        const centerX = this.world.getRiverCenterX(0);
        const riverYaw = this.world.getRiverYaw(0);
        this.world.boatGroup.position.set(
          centerX + DOCK_MOOR_X,
          Math.sin(this.elapsed * 2.1) * 0.06,
          0,
        );
        this.world.boatGroup.rotation.set(
          Math.sin(this.elapsed * 1.8) * 0.02,
          riverYaw,
          Math.cos(this.elapsed * 1.6) * 0.022,
        );

        const targetAngle = Math.atan(this.world.getRiverSlope(0)) * 0.55;
        this.camAngle += (targetAngle - this.camAngle) * Math.min(1, dt * 3.5);
        const camTargetX = centerX + 1.8 - Math.sin(this.camAngle) * 12.2;
        const camTargetZ = Math.cos(this.camAngle) * 12.2;
        this.world.camera.position.x += (camTargetX - this.world.camera.position.x) * Math.min(1, dt * 4);
        this.world.camera.position.y += (6.1 - this.world.camera.position.y) * Math.min(1, dt * 4);
        this.world.camera.position.z += (camTargetZ - this.world.camera.position.z) * Math.min(1, dt * 4);
        this.world.camera.lookAt(centerX + 2.4, 1.5, -5);
        return;
      }

      this.world.updateEnvironment(dt, 4.5, this.state.player.x);
      const centerX = this.world.getRiverCenterX(0);
      const riverYaw = this.world.getRiverYaw(0);
      const damaged = this.state.failReason === 'boat_destroyed';
      this.world.boatGroup.position.set(
        centerX + this.state.player.x,
        (damaged ? -0.12 : 0) + Math.sin(this.elapsed * 2.2) * (damaged ? 0.05 : 0.08),
        0,
      );
      const targetRoll = damaged ? 0.24 : 0;
      this.world.boatGroup.rotation.z += (targetRoll - this.world.boatGroup.rotation.z) * Math.min(1, dt * 4);
      this.world.boatGroup.rotation.y += (riverYaw - this.world.boatGroup.rotation.y) * Math.min(1, dt * 4);

      const targetAngle = Math.atan(this.world.getRiverSlope(0)) * 0.55;
      this.camAngle += (targetAngle - this.camAngle) * Math.min(1, dt * 3.5);
      this.world.camera.position.set(
        centerX + this.state.player.x * 0.42 - Math.sin(this.camAngle) * 11.4,
        6.3,
        Math.cos(this.camAngle) * 11.4,
      );
      this.world.camera.lookAt(this.world.getRiverCenterX(-18) * 0.5 + centerX * 0.5, 1.0, -15);
      return;
    }

    // --- Active Gameplay (departing -> cruising -> docking) ---
    const p = this.state.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    if (this.state.dockPhase === 'docking') {
      this.dockTimer += dt;
      const u = Math.min(1, this.dockTimer / this.dockDuration);
      const easeOut = 1 - Math.pow(1 - u, 2.35);
      const newDist = this.dockStartDist * (1 - easeOut);
      const distStep = Math.max(0, this.state.distanceRemaining - newDist);
      this.state.distanceRemaining = newDist;
      p.speed = dt > 0 ? distStep / dt : 0;

      const latEase = u * u * (3 - 2 * u);
      const newX = THREE.MathUtils.lerp(this.dockStartX, DOCK_MOOR_X, latEase);
      p.vx = dt > 0 ? (newX - p.x) / dt : 0;
      p.x = newX;

      this.world.updateEnvironment(dt, p.speed, p.x, Math.max(5.2, p.speed));

      const goalDock = this.world.ensureGoalDock();
      this.world.placeDockAtZ(goalDock, -this.state.distanceRemaining);

      const centerX = this.world.getRiverCenterX(0);
      const riverYaw = this.world.getRiverYaw(0);
      const boatWorldX = centerX + p.x;
      const steerFactor = THREE.MathUtils.clamp(p.vx / 14.5, -1, 1) * (1 - u * 0.85);
      this.world.boatGroup.position.set(boatWorldX, Math.sin(this.elapsed * 2.8) * 0.07, 0);
      this.world.boatGroup.rotation.set(
        0.02 * (1 - u) + Math.sin(this.elapsed * 2.4) * 0.02,
        riverYaw - steerFactor * 0.28,
        -steerFactor * 0.22,
      );
      this.world.setBoatFlash(0);

      for (let i = this.trashList.length - 1; i >= 0; i--) {
        const item = this.trashList[i];
        item.z += Math.max(4.5, p.speed) * dt;
        item.mesh.position.set(
          this.world.getRiverCenterX(item.z) + item.x,
          0.08 + Math.sin(this.elapsed * 3.6 + item.bobPhase) * 0.09,
          item.z,
        );
        if (item.z > 16) {
          this.world.scene.remove(item.mesh);
          this.trashList.splice(i, 1);
        }
      }

      const targetCamAngle = Math.atan(this.world.getRiverSlope(0)) * 0.55;
      this.camAngle += (targetCamAngle - this.camAngle) * Math.min(1, dt * 4.5);
      const camTargetX = centerX + THREE.MathUtils.lerp(p.x * 0.44, 3.0, u) - Math.sin(this.camAngle) * 11.2;
      const camTargetZ = Math.cos(this.camAngle) * 11.2;
      this.world.camera.position.x += (camTargetX - this.world.camera.position.x) * Math.min(1, dt * 5);
      this.world.camera.position.y += (THREE.MathUtils.lerp(6.3, 5.9, u) - this.world.camera.position.y) * Math.min(1, dt * 5);
      this.world.camera.position.z += (camTargetZ - this.world.camera.position.z) * Math.min(1, dt * 5);
      const lookX = THREE.MathUtils.lerp(
        this.world.getRiverCenterX(-20) * 0.5 + (centerX + p.x * 0.24) * 0.5,
        centerX + 3.8,
        u,
      );
      this.world.camera.lookAt(lookX, THREE.MathUtils.lerp(1.0, 1.6, u), THREE.MathUtils.lerp(-15, -6, u));

      if (u >= 1) {
        this.state.distanceRemaining = 0;
        this.world.setScrollDistance(this.state.totalDistance);
        p.x = DOCK_MOOR_X;
        p.vx = 0;
        p.speed = 0;
        this.state.dockPhase = 'moored_goal';
        const quotaMet = this.state.quotaMet;
        this.finishRun(quotaMet, quotaMet ? 'none' : 'quota_missed');
      } else {
        this.ui.update(this.state);
      }
      return;
    }

    const maxLatSpeed = 14.5;
    let steerInput = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    if (steerInput === 0) {
      steerInput = this.pollGamepadAxis();
    }

    if (this.state.dockPhase === 'departing') {
      this.departTimer += dt;
      const u = Math.min(1, this.departTimer / DEPART_DURATION);
      const s = u * u * (3 - 2 * u);
      p.speed = baseSpeed * s;

      const desiredAutoX = THREE.MathUtils.lerp(DOCK_MOOR_X, 1.5, s);
      const autoVx = THREE.MathUtils.clamp((desiredAutoX - p.x) * 4.5, -9.5, 4.0);

      if (u > 0.45 && (steerInput !== 0 || (this.pointerActive && this.pointerTargetX !== null))) {
        const playerBlend = Math.min(1, (u - 0.45) / 0.35);
        let playerVx = 0;
        if (steerInput !== 0) {
          playerVx = steerInput * maxLatSpeed;
        } else if (this.pointerActive && this.pointerTargetX !== null) {
          playerVx = THREE.MathUtils.clamp((this.pointerTargetX - p.x) * 4.2, -maxLatSpeed, maxLatSpeed);
        }
        const targetVx = THREE.MathUtils.lerp(autoVx, playerVx, playerBlend);
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 10);
      } else {
        p.vx += (autoVx - p.vx) * Math.min(1, dt * 8);
      }

      if (u >= 1) {
        this.state.dockPhase = 'cruising';
      }
    } else {
      const targetSpeed = this.slowTimer > 0 ? SLOWED_SPEED : baseSpeed;
      p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 6);

      if (steerInput !== 0) {
        const targetVx = steerInput * maxLatSpeed;
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 11);
      } else if (this.pointerActive && this.pointerTargetX !== null) {
        const diff = this.pointerTargetX - p.x;
        const desiredVx = THREE.MathUtils.clamp(diff * 4.2, -maxLatSpeed, maxLatSpeed);
        p.vx += (desiredVx - p.vx) * Math.min(1, dt * 12);
      } else {
        p.vx *= Math.pow(0.0012, dt);
        if (Math.abs(p.vx) < 0.05) p.vx = 0;
      }
    }

    const nearStartDock = this.world.startDockObj?.visible && this.startDockZ > -7.5 && this.startDockZ < 7.5;
    const nearGoalDock = this.state.distanceRemaining < 36;
    const maxRightX = nearStartDock || nearGoalDock ? DOCK_MOOR_X : RIVER_HALF_WIDTH;
    p.x = THREE.MathUtils.clamp(p.x + p.vx * dt, -RIVER_HALF_WIDTH, maxRightX);
    if (p.x <= -RIVER_HALF_WIDTH + 0.01 || p.x >= maxRightX - 0.01) {
      p.vx *= 0.4;
    }

    const distStep = p.speed * dt;
    this.state.distanceRemaining = Math.max(0, this.state.distanceRemaining - distStep);

    this.world.updateEnvironment(dt, p.speed, p.x, Math.max(5.5, p.speed));

    if (this.world.startDockObj?.visible) {
      this.startDockZ += distStep;
      if (this.startDockZ > 24) {
        this.world.hideStartDock();
      } else {
        this.world.placeDockAtZ(this.world.startDockObj, this.startDockZ);
      }
    }

    this.nextWaveDist -= distStep;
    if (this.nextWaveDist <= 0) {
      this.spawnNextWave();
      this.nextWaveDist = this.state.stageId === 'urban' ? 22 + Math.random() * 7 : 25 + Math.random() * 8;
    }

    const centerX = this.world.getRiverCenterX(0);
    const riverYaw = this.world.getRiverYaw(0);
    const boatWorldX = centerX + p.x;
    const bankRatio = p.vx / maxLatSpeed;
    this.world.boatGroup.position.set(boatWorldX, Math.sin(this.elapsed * 3.8) * 0.09, 0);
    this.world.boatGroup.rotation.set(
      0.04 * (p.speed / baseSpeed) + Math.sin(this.elapsed * 3.1) * 0.025,
      riverYaw - bankRatio * 0.22,
      -bankRatio * 0.34,
    );
    this.world.setBoatFlash(p.invuln);

    if (this.state.distanceRemaining <= 145) {
      const dock = this.world.ensureGoalDock();
      this.world.placeDockAtZ(dock, -this.state.distanceRemaining);
    }

    for (let i = this.trashList.length - 1; i >= 0; i--) {
      const item = this.trashList[i];
      item.z += distStep;
      const worldX = this.world.getRiverCenterX(item.z) + item.x;
      item.mesh.position.set(
        worldX,
        0.08 + Math.sin(this.elapsed * 3.6 + item.bobPhase) * 0.09,
        item.z,
      );
      item.mesh.rotation.y += dt * 1.1;

      if (!item.collected && Math.abs(item.z + 1.0) < 2.2 && Math.abs(item.x - p.x) < 2.25) {
        item.collected = true;
        this.onCollectTrash(item);
        this.world.scene.remove(item.mesh);
        this.trashList.splice(i, 1);
        continue;
      }

      if (item.z > 16) {
        this.world.scene.remove(item.mesh);
        this.trashList.splice(i, 1);
      }
    }

    for (let i = this.obstacleList.length - 1; i >= 0; i--) {
      const obs = this.obstacleList[i];
      obs.z += distStep;
      this.updateObstacleTransform(obs);

      if (!obs.hit && p.invuln <= 0 && Math.abs(obs.z) < obs.hitHalfZ && Math.abs(obs.x - p.x) < obs.hitHalfX) {
        obs.hit = true;
        this.onHitObstacle(obs);
        if (this.state.durability <= 0) {
          return;
        }
      }

      if (obs.z > 5.0) {
        const fade = Math.max(0, 1 - (obs.z - 5.0) / 3.5);
        obs.mesh.scale.setScalar(fade);
      }

      if (obs.z > 8.5) {
        this.world.scene.remove(obs.mesh);
        this.obstacleList.splice(i, 1);
      }
    }

    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 0.65 * (this.shakeTimer / 0.45) : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 * (this.shakeTimer / 0.45) : 0;
    const targetCamAngle = Math.atan(this.world.getRiverSlope(0)) * 0.58;
    this.camAngle += (targetCamAngle - this.camAngle) * Math.min(1, dt * 4.5);
    const camTargetX = centerX + p.x * 0.44 - Math.sin(this.camAngle) * 11.4;
    const camTargetZ = Math.cos(this.camAngle) * 11.4;
    this.world.camera.position.x += (camTargetX - this.world.camera.position.x) * Math.min(1, dt * 7);
    this.world.camera.position.y += (6.3 - this.world.camera.position.y) * Math.min(1, dt * 5) + shakeY;
    this.world.camera.position.z += (camTargetZ - this.world.camera.position.z) * Math.min(1, dt * 7);
    this.world.camera.position.x += shakeX;
    const lookAheadX = this.world.getRiverCenterX(-22) * 0.52 + (centerX + p.x * 0.24) * 0.48;
    this.world.camera.lookAt(lookAheadX, 1.0, -16);

    if (this.state.distanceRemaining <= DOCK_APPROACH_DIST) {
      this.beginGoalDocking();
    }

    this.ui.update(this.state);
  }

  private updateObstacleTransform(obs: ObstacleEntity): void {
    const bobY =
      obs.kind === 'river_buoy'
        ? Math.sin(this.elapsed * 2.8 + obs.foamPhase) * 0.08
        : obs.kind === 'moored_barge'
          ? Math.sin(this.elapsed * 2.1 + obs.foamPhase) * 0.05
          : 0;
    obs.mesh.position.set(this.world.getRiverCenterX(obs.z) + obs.x, bobY, obs.z);
    obs.mesh.rotation.y = this.world.getRiverYaw(obs.z) + obs.yawOffset;
    if (obs.kind === 'river_buoy') {
      obs.mesh.rotation.z = Math.sin(this.elapsed * 2.1 + obs.foamPhase) * 0.09;
      obs.mesh.rotation.x = Math.cos(this.elapsed * 1.7 + obs.foamPhase) * 0.06;
    } else if (obs.kind === 'moored_barge') {
      obs.mesh.rotation.z = Math.sin(this.elapsed * 1.6 + obs.foamPhase) * 0.035;
      obs.mesh.rotation.x = Math.cos(this.elapsed * 1.3 + obs.foamPhase) * 0.02;
    }
    this.animateObstacleFoam(obs);
  }

  private animateObstacleFoam(obs: ObstacleEntity): void {
    const foamRings = obs.mesh.userData.foamRings as
      | Array<{ mesh: THREE.Mesh; baseScaleX: number; baseScaleY: number }>
      | undefined;
    if (!foamRings) return;
    for (let i = 0; i < foamRings.length; i++) {
      const ring = foamRings[i];
      const pulse = 1 + Math.sin(this.elapsed * (3.2 - i * 0.7) + obs.foamPhase + i * 1.4) * (0.045 + i * 0.02);
      ring.mesh.scale.set(ring.baseScaleX * pulse, ring.baseScaleY * pulse, 1);
    }
  }

  private onCollectTrash(item: TrashEntity): void {
    this.state.combo += 1;
    this.state.trashCollected[item.kind] += 1;
    this.state.trashCollectedTotal += 1;
    this.state.score += item.points;

    const justMetQuota = !this.state.quotaMet && this.state.trashCollectedTotal >= this.state.trashQuota;
    if (justMetQuota) {
      this.state.quotaMet = true;
    }

    this.audio.playPickup(item.kind, this.state.combo);
    const itemWorldX = this.world.getRiverCenterX(item.z) + item.x;
    const worldPos = new THREE.Vector3(itemWorldX, 1.2, item.z);
    this.world.spawnPickupBurst(worldPos, item.kind);

    const boatWorldX = this.world.getRiverCenterX(0) + this.state.player.x;
    const screen = this.world.projectToScreen(new THREE.Vector3(boatWorldX, 2.2, -0.5));
    this.ui.spawnPopup({
      text: `+${item.points}`,
      kind: item.kind,
      screenX: screen.x,
      screenY: screen.y,
    });

    if (justMetQuota) {
      this.audio.playPickup('tire', 6);
      this.ui.spawnPopup({
        text: 'ノルマ達成！',
        kind: 'quota',
        screenX: screen.x,
        screenY: Math.max(96, screen.y - 46),
      });
    }
  }

  private onHitObstacle(obs: ObstacleEntity): void {
    const p = this.state.player;
    p.invuln = 1.65;
    this.slowTimer = 1.45;
    this.shakeTimer = 0.45;
    this.state.combo = 0;
    this.state.durability = Math.max(0, this.state.durability - OBSTACLE_DAMAGE);
    this.state.lives = Math.ceil(this.state.durability / OBSTACLE_DAMAGE);

    const pushDir = p.x >= obs.x ? 1 : -1;
    p.vx = pushDir * 11.5;

    this.audio.playHit();
    this.ui.flashDurabilityDamage();
    const boatWorldX = this.world.getRiverCenterX(0) + p.x;
    this.world.spawnSplashBurst(new THREE.Vector3(boatWorldX, 0.5, -0.6));

    let hitText = `ガツン！ 耐久-${OBSTACLE_DAMAGE}`;
    if (obs.kind === 'sandbar') hitText = `座礁！ 耐久-${OBSTACLE_DAMAGE}`;
    else if (obs.kind === 'bridge_pier') hitText = `橋脚に衝突！ 耐久-${OBSTACLE_DAMAGE}`;
    else if (obs.kind === 'river_buoy') hitText = `ブイに衝突！ 耐久-${OBSTACLE_DAMAGE}`;
    else if (obs.kind === 'moored_barge') hitText = `作業船に衝突！ 耐久-${OBSTACLE_DAMAGE}`;

    const screen = this.world.projectToScreen(new THREE.Vector3(boatWorldX, 2.5, 0));
    this.ui.spawnPopup({
      text: hitText,
      kind: 'hit',
      screenX: screen.x,
      screenY: screen.y,
    });

    if (this.state.durability <= 0) {
      this.finishRun(false, 'boat_destroyed');
    }
  }

  private finishRun(cleared: boolean, failReason: FailReason = 'none'): void {
    this.state.screen = 'gameover';
    this.state.cleared = cleared;
    this.state.failReason = cleared ? 'none' : failReason;
    this.world.setBoatFlash(0);

    if (cleared) {
      this.state.dockPhase = 'moored_goal';
      this.audio.playGoal();
      const goalDock = this.world.ensureGoalDock();
      this.world.placeDockAtZ(goalDock, 0);
      this.world.spawnGoalConfetti(this.world.getRiverCenterX(0) + DOCK_MOOR_X);
    } else {
      if (failReason === 'quota_missed') {
        this.state.dockPhase = 'moored_goal';
        const goalDock = this.world.ensureGoalDock();
        this.world.placeDockAtZ(goalDock, 0);
      }
      this.audio.playGameOver();
    }

    const stageId = this.state.stageId;
    if (this.state.score > this.state.highScores[stageId]) {
      this.state.highScores[stageId] = this.state.score;
      this.state.highScore = this.state.score;
      const key =
        stageId === 'nature'
          ? 'high_score'
          : stageId === 'residential'
            ? 'high_score_residential'
            : 'high_score_urban';
      void saveSetting(key, this.state.score);
    }

    this.ui.update(this.state);
  }

  private bindInputs(canvas: HTMLCanvasElement): void {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'F3') {
        e.preventDefault();
        this.ui.toggleFpsVisible();
        return;
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.keys.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.keys.right = true;
      } else if ((e.code === 'Enter' || e.code === 'Space') && this.state.screen !== 'playing') {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        this.startRun();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.keys.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.keys.right = false;
      }
    });

    const updatePointerTarget = (clientX: number) => {
      const norm = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.pointerTargetX = THREE.MathUtils.clamp(norm * (RIVER_HALF_WIDTH + 1.2), -RIVER_HALF_WIDTH, RIVER_HALF_WIDTH);
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (this.state.screen !== 'playing') return;
      this.audio.unlockAndStartBgm();
      this.pointerActive = true;
      updatePointerTarget(e.clientX);
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.pointerActive || this.state.screen !== 'playing') return;
      updatePointerTarget(e.clientX);
    });

    const endPointer = () => {
      this.pointerActive = false;
      this.pointerTargetX = null;
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
  }

  private bindLifecycle(canvas: HTMLCanvasElement): void {
    window.addEventListener('resize', () => this.world.resize());
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.paused = false;
    });
  }

  private updateFpsCounter(now: number): void {
    if (!this.fpsInitialized) {
      this.fpsInitialized = true;
      this.fpsSampleStart = now;
      this.fpsFrameCount = 0;
      return;
    }

    this.fpsFrameCount += 1;
    const elapsedMs = now - this.fpsSampleStart;
    if (elapsedMs >= 250) {
      const fps = (this.fpsFrameCount * 1000) / elapsedMs;
      this.ui.updateFps(fps);
      this.fpsSampleStart = now;
      this.fpsFrameCount = 0;
    }
  }

  private loop = (now: number): void => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.loop);
    this.updateFpsCounter(now);
    this.timer.update(now);
    const dt = Math.min(this.timer.getDelta(), 0.05);
    if (!this.paused && dt > 0) {
      this.step(dt);
    }
    this.world.render();
  };

  public destroy(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }
}
