import { STAGES, WEATHERS, type GameState, type PopupEvent, type StageId, type WeatherId } from './types';

export interface UIActions {
  onStart: () => void;
  onRetry: () => void;
  onNextStage: () => void;
  onReturnToTitle: () => void;
  onSelectStage: (stageId: StageId) => void;
  onToggleMute: () => void;
}

const WEATHER_ICONS: Record<WeatherId, string> = {
  sunny:
    '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="3.6" fill="#ffd94a"/><path d="M8 1.2v2M8 12.8v2M1.2 8h2M12.8 8h2M3.2 3.2l1.4 1.4M11.4 11.4l1.4 1.4M12.8 3.2l-1.4 1.4M4.6 11.4l-1.4 1.4" stroke="#ffd94a" stroke-width="1.5" stroke-linecap="round"/></svg>',
  sunset:
    '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 11.5h12" stroke="#ffb870" stroke-width="1.5" stroke-linecap="round"/><path d="M4.2 11.5a3.8 3.8 0 0 1 7.6 0" fill="#ff8c42"/><path d="M8 3.2v1.8M3.7 5.5l1.3 1.3M12.3 5.5L11 6.8" stroke="#ffd08a" stroke-width="1.4" stroke-linecap="round"/></svg>',
  night:
    '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10.8 2.4a5.4 5.4 0 1 0 2.8 9.8 4.4 4.4 0 0 1-2.8-9.8Z" fill="#ffe694"/><circle cx="12.4" cy="4.2" r="0.9" fill="#d8ecff"/></svg>',
  rain:
    '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.4 9.2h7.4a2.4 2.4 0 0 0 .3-4.78A3.4 3.4 0 0 0 5.6 3.7a2.6 2.6 0 0 0-1.2 5.5Z" fill="#c8e8f8"/><path d="M5.4 11.2l-.9 2.4M8.4 11.2l-.9 2.4M11.4 11.2l-.9 2.4" stroke="#7fe4ff" stroke-width="1.5" stroke-linecap="round"/></svg>',
};

export class GameUI {
  private hudEl: HTMLElement;
  private hudStageLabelEl: HTMLElement;
  private hudWeatherBadgeEl: HTMLElement;
  private scoreEl: HTMLElement;
  private comboEl: HTMLElement;
  private distanceEl: HTMLElement;
  private progressFillEl: HTMLElement;
  private timeCardEl: HTMLElement;
  private timeEl: HTMLElement;
  private popupsLayer: HTMLElement;

  private titleScreen: HTMLElement;
  private titleSubtitleEl: HTMLElement;
  private legendObstacleNameEl: HTMLElement;
  private titleBestEl: HTMLElement;
  private stageNatureBtn: HTMLButtonElement;
  private stageResidentialBtn: HTMLButtonElement;
  private stageUrbanBtn: HTMLButtonElement;

  private resultScreen: HTMLElement;
  private resultBadgeEl: HTMLElement;
  private resultTitleEl: HTMLElement;
  private resultSubtitleEl: HTMLElement;
  private statBottlesEl: HTMLElement;
  private statCansEl: HTMLElement;
  private statTiresEl: HTMLElement;
  private rowTimeBonusEl: HTMLElement;
  private statBonusEl: HTMLElement;
  private statTotalEl: HTMLElement;
  private statBestEl: HTMLElement;
  private nextStageBtn: HTMLButtonElement;
  private retryBtn: HTMLButtonElement;
  private titleBtn: HTMLButtonElement;

  private muteBtn: HTMLButtonElement;
  private titleMuteBtn: HTMLButtonElement;
  private lastRenderedWeather: WeatherId | null = null;

  constructor(actions: UIActions) {
    this.hudEl = document.getElementById('hud')!;
    this.hudStageLabelEl = document.getElementById('hud-stage-label')!;
    this.hudWeatherBadgeEl = document.getElementById('hud-weather-badge')!;
    this.scoreEl = document.getElementById('hud-score')!;
    this.comboEl = document.getElementById('combo-badge')!;
    this.distanceEl = document.getElementById('hud-distance')!;
    this.progressFillEl = document.getElementById('progress-fill')!;
    this.timeCardEl = document.getElementById('time-card')!;
    this.timeEl = document.getElementById('hud-time')!;
    this.popupsLayer = document.getElementById('popups-layer')!;

    this.titleScreen = document.getElementById('title-screen')!;
    this.titleSubtitleEl = document.getElementById('title-subtitle')!;
    this.legendObstacleNameEl = document.getElementById('legend-obstacle-name')!;
    this.titleBestEl = document.getElementById('title-best-score')!;
    this.stageNatureBtn = document.getElementById('stage-btn-nature') as HTMLButtonElement;
    this.stageResidentialBtn = document.getElementById('stage-btn-residential') as HTMLButtonElement;
    this.stageUrbanBtn = document.getElementById('stage-btn-urban') as HTMLButtonElement;

    this.resultScreen = document.getElementById('result-screen')!;
    this.resultBadgeEl = document.getElementById('result-badge')!;
    this.resultTitleEl = document.getElementById('result-title')!;
    this.resultSubtitleEl = document.getElementById('result-subtitle')!;
    this.statBottlesEl = document.getElementById('stat-bottles')!;
    this.statCansEl = document.getElementById('stat-cans')!;
    this.statTiresEl = document.getElementById('stat-tires')!;
    this.rowTimeBonusEl = document.getElementById('row-time-bonus')!;
    this.statBonusEl = document.getElementById('stat-bonus')!;
    this.statTotalEl = document.getElementById('stat-total')!;
    this.statBestEl = document.getElementById('stat-best')!;

    this.nextStageBtn = document.getElementById('next-stage-btn') as HTMLButtonElement;
    this.retryBtn = document.getElementById('retry-btn') as HTMLButtonElement;
    this.titleBtn = document.getElementById('title-btn') as HTMLButtonElement;

    this.muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
    this.titleMuteBtn = document.getElementById('title-mute-btn') as HTMLButtonElement;

    const startBtn = document.getElementById('start-btn') as HTMLButtonElement;

    startBtn.addEventListener('click', () => actions.onStart());
    this.retryBtn.addEventListener('click', () => actions.onRetry());
    this.nextStageBtn.addEventListener('click', () => actions.onNextStage());
    this.titleBtn.addEventListener('click', () => actions.onReturnToTitle());
    this.stageNatureBtn.addEventListener('click', () => actions.onSelectStage('nature'));
    this.stageResidentialBtn.addEventListener('click', () => actions.onSelectStage('residential'));
    this.stageUrbanBtn.addEventListener('click', () => actions.onSelectStage('urban'));
    this.muteBtn.addEventListener('click', () => actions.onToggleMute());
    this.titleMuteBtn.addEventListener('click', () => actions.onToggleMute());
  }

  public setMuted(muted: boolean): void {
    const icon = muted ? '🔇' : '🔊';
    this.muteBtn.textContent = icon;
    this.titleMuteBtn.textContent = icon;
  }

  public update(state: GameState): void {
    const isTitle = state.screen === 'title';
    const isPlaying = state.screen === 'playing';
    const isOver = state.screen === 'gameover';
    const cfg = STAGES[state.stageId];
    const weatherCfg = WEATHERS[state.weatherId];

    this.titleScreen.classList.toggle('hidden', !isTitle);
    this.hudEl.classList.toggle('hidden', !isPlaying);
    this.resultScreen.classList.toggle('hidden', !isOver);

    if (isTitle) {
      this.stageNatureBtn.classList.toggle('active', state.stageId === 'nature');
      this.stageResidentialBtn.classList.toggle('active', state.stageId === 'residential');
      this.stageUrbanBtn.classList.toggle('active', state.stageId === 'urban');
      this.stageNatureBtn.setAttribute('aria-pressed', String(state.stageId === 'nature'));
      this.stageResidentialBtn.setAttribute('aria-pressed', String(state.stageId === 'residential'));
      this.stageUrbanBtn.setAttribute('aria-pressed', String(state.stageId === 'urban'));
      this.titleSubtitleEl.textContent = cfg.subtitle;
      this.legendObstacleNameEl.textContent = cfg.obstacleLegend;
      this.titleBestEl.textContent =
        state.highScore > 0 ? `${cfg.shortLabel} ハイスコア：${state.highScore.toLocaleString()} 点` : '';
      return;
    }

    if (isPlaying) {
      this.hudStageLabelEl.textContent = cfg.label;
      if (this.lastRenderedWeather !== state.weatherId) {
        this.lastRenderedWeather = state.weatherId;
        this.hudWeatherBadgeEl.className = `hud-weather-pill weather-${state.weatherId}`;
        this.hudWeatherBadgeEl.innerHTML = `${WEATHER_ICONS[state.weatherId]}<span>${weatherCfg.label}</span>`;
      }
      this.scoreEl.textContent = state.score.toLocaleString();
      if (state.combo >= 2) {
        this.comboEl.textContent = `${state.combo}連続！`;
        this.comboEl.classList.add('visible');
      } else {
        this.comboEl.classList.remove('visible');
      }

      const rem = Math.max(0, Math.ceil(state.distanceRemaining));
      this.distanceEl.innerHTML = `${rem}<span class="hud-unit">m</span>`;
      const pct = Math.min(
        100,
        Math.max(0, ((state.totalDistance - state.distanceRemaining) / state.totalDistance) * 100),
      );
      this.progressFillEl.style.width = `${pct.toFixed(1)}%`;

      const t = Math.max(0, state.timeLeft);
      this.timeEl.innerHTML = `${t.toFixed(1)}<span class="hud-unit">秒</span>`;
      this.timeCardEl.classList.toggle('low-time', t <= 15);
      return;
    }

    if (isOver) {
      const canAdvance = state.cleared && state.stageId !== 'urban';
      this.nextStageBtn.classList.toggle('hidden', !canAdvance);
      this.retryBtn.classList.toggle('primary-btn', !canAdvance);
      this.retryBtn.classList.toggle('secondary-btn', canAdvance);

      if (state.cleared) {
        this.resultBadgeEl.textContent = `${cfg.label}（${weatherCfg.label}） クリーン達成！`;
        this.resultTitleEl.textContent = 'ステージクリア！';
        this.resultSubtitleEl.textContent =
          state.stageId === 'nature'
            ? '船着き場に到着！次は住宅街の川をきれいにしよう！'
            : state.stageId === 'residential'
              ? '船着き場に到着！次は都会の川をきれいにしよう！'
              : '船着き場に到着！都会の川もピカピカになりました！';
        this.rowTimeBonusEl.style.display = 'flex';
        this.statBonusEl.textContent = `+${state.timeBonus.toLocaleString()}`;
      } else {
        this.resultBadgeEl.textContent = `${cfg.label}（${weatherCfg.label}） クルーズ終了`;
        this.resultTitleEl.textContent = 'タイムアップ';
        this.resultSubtitleEl.textContent = `ゴールまであと ${Math.ceil(state.distanceRemaining)}m でした！`;
        this.rowTimeBonusEl.style.display = 'none';
      }
      this.statBottlesEl.textContent = `${state.trashCollected.bottle} 個`;
      this.statCansEl.textContent = `${state.trashCollected.can} 個`;
      this.statTiresEl.textContent = `${state.trashCollected.tire} 個`;
      this.statTotalEl.textContent = `${state.score.toLocaleString()} 点`;
      this.statBestEl.textContent = `${state.highScore.toLocaleString()} 点`;
    }
  }

  public spawnPopup(evt: PopupEvent): void {
    const el = document.createElement('div');
    el.className = `score-popup ${evt.kind}`;
    el.textContent = evt.text;
    el.style.left = `${Math.round(evt.screenX)}px`;
    el.style.top = `${Math.round(evt.screenY)}px`;
    this.popupsLayer.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 900);
  }
}
