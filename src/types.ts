export type GameScreen = 'title' | 'playing' | 'gameover';

export type StageId = 'nature' | 'residential' | 'urban';

export type WeatherId = 'sunny' | 'sunset' | 'night' | 'rain';

export type DockPhase = 'moored_start' | 'departing' | 'cruising' | 'docking' | 'moored_goal';

export type TrashKind = 'bottle' | 'can' | 'tire';

export type ObstacleKind = 'rock_reef' | 'sandbar' | 'bridge_pier' | 'river_buoy' | 'moored_barge';

export interface WeatherConfig {
  id: WeatherId;
  label: string;
  fullLabel: string;
}

export const WEATHER_IDS: readonly WeatherId[] = ['sunny', 'sunset', 'night', 'rain'];

export const WEATHERS: Record<WeatherId, WeatherConfig> = {
  sunny: { id: 'sunny', label: '晴れ', fullLabel: '晴れ・昼' },
  sunset: { id: 'sunset', label: '夕暮れ', fullLabel: '夕暮れ' },
  night: { id: 'night', label: '夜', fullLabel: '夜' },
  rain: { id: 'rain', label: '雨', fullLabel: '雨' },
};

export interface StageConfig {
  id: StageId;
  index: number;
  name: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  obstacleLegend: string;
  courseDistance: number;
  timeLimit: number;
  baseSpeed: number;
}

export const STAGES: Record<StageId, StageConfig> = {
  nature: {
    id: 'nature',
    index: 1,
    name: '自然の川',
    label: 'ステージ1：自然の川',
    shortLabel: 'ステージ1',
    subtitle: '川に浮かぶごみを集めながら、岩場や中洲をよけてゴールを目指そう！',
    obstacleLegend: '岩場・中洲',
    courseDistance: 1200,
    timeLimit: 75.0,
    baseSpeed: 22.5,
  },
  residential: {
    id: 'residential',
    index: 2,
    name: '住宅街の川',
    label: 'ステージ2：住宅街の川',
    shortLabel: 'ステージ2',
    subtitle: '住宅街を流れる川をクルーズ！橋脚やブイをよけてごみを回収しよう！',
    obstacleLegend: '橋脚・ブイ',
    courseDistance: 1350,
    timeLimit: 78.0,
    baseSpeed: 24.0,
  },
  urban: {
    id: 'urban',
    index: 3,
    name: '都会の川',
    label: 'ステージ3：都会の川',
    shortLabel: 'ステージ3',
    subtitle: '赤レンガの高架と高層ビルが並ぶ都会の川！橋脚や作業船をよけてごみを回収しよう！',
    obstacleLegend: '橋脚・作業船',
    courseDistance: 1500,
    timeLimit: 80.0,
    baseSpeed: 25.5,
  },
};

export interface TrashCounts {
  bottle: number;
  can: number;
  tire: number;
}

export interface PopupEvent {
  text: string;
  kind: TrashKind | 'hit' | 'dock';
  screenX: number;
  screenY: number;
}

export interface GameState {
  screen: GameScreen;
  stageId: StageId;
  stageLabel: string;
  weatherId: WeatherId;
  weatherLabel: string;
  dockPhase: DockPhase;
  cleared: boolean;
  score: number;
  highScore: number;
  highScores: Record<StageId, number>;
  timeBonus: number;
  timeLeft: number;
  distanceRemaining: number;
  totalDistance: number;
  combo: number;
  lives: number;
  trashCollected: TrashCounts;
  player: {
    x: number;
    z: number;
    vx: number;
    speed: number;
    invuln: number;
  };
}

export interface GameHandle {
  state: GameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectStage(stageId: StageId): void;
  setWeather(weatherId: WeatherId): void;
  moveToTrash(): boolean;
  moveToGoal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
