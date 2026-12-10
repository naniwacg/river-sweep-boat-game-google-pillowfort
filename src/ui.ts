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
  private quotaCardEl: HTMLElement;
  private quotaTextEl: HTMLElement;
  private quotaFillEl: HTMLElement;
  private comboEl: HTMLElement;
  private distanceEl: HTMLElement;
  private progressFillEl: HTMLElement;
  private durabilityCardEl: HTMLElement;
  private durabilityTextEl: HTMLElement;
  private durabilityFillEl: HTMLElement;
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
  private statQuotaEl: HTMLElement;
  private statDurabilityEl: HTMLElement;
  private statBottlesEl: HTMLElement;
  private statCansEl: HTMLElement;
  private statTiresEl: HTMLElement;
  private statTotalEl: HTMLElement;
  private statBestEl: HTMLElement;
  private nextStageBtn: HTMLButtonElement;
  private retryBtn: HTMLButtonElement;
  private titleBtn: HTMLButtonElement;

  private muteBtn: HTMLButtonElement;
  private titleMuteBtn: HTMLButtonElement;
  private fpsEl: HTMLElement | null;
  private fpsVisible = true;
  private lastRenderedFps = -1;
  private lastRenderedWeather: WeatherId | null = null;
  private damageFlashTimer: number | null = null;

  constructor(actions: UIActions) {
    this.hudEl = document.getElementById('hud')!;
    this.hudStageLabelEl = document.getElementById('hud-stage-label')!;
    this.hudWeatherBadgeEl = document.getElementById('hud-weather-badge')!;
    this.scoreEl = document.getElementById('hud-score')!;
    this.quotaCardEl = document.getElementById('quota-card')!;
    this.quotaTextEl = document.getElementById('hud-quota')!;
    this.quotaFillEl = document.getElementById('quota-fill')!;
    this.comboEl = document.getElementById('combo-badge')!;
    this.distanceEl = document.getElementById('hud-distance')!;
    this.progressFillEl = document.getElementById('progress-fill')!;
    this.durabilityCardEl = document.getElementById('durability-card')!;
    this.durabilityTextEl = document.getElementById('hud-durability')!;
    this.durabilityFillEl = document.getElementById('durability-fill')!;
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
    this.statQuotaEl = document.getElementById('stat-quota')!;
    this.statDurabilityEl = document.getElementById('stat-durability')!;
    this.statBottlesEl = document.getElementById('stat-bottles')!;
    this.statCansEl = document.getElementById('stat-cans')!;
    this.statTiresEl = document.getElementById('stat-tires')!;
    this.statTotalEl = document.getElementById('stat-total')!;
    this.statBestEl = document.getElementById('stat-best')!;

    this.nextStageBtn = document.getElementById('next-stage-btn') as HTMLButtonElement;
    this.retryBtn = document.getElementById('retry-btn') as HTMLButtonElement;
    this.titleBtn = document.getElementById('title-btn') as HTMLButtonElement;

    this.muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
    this.titleMuteBtn = document.getElementById('title-mute-btn') as HTMLButtonElement;
    this.fpsEl = document.getElementById('fps-counter');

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

  public updateFps(fps: number): void {
    if (!this.fpsEl) return;
    const rounded = Math.max(0, Math.round(fps));
    if (rounded === this.lastRenderedFps) return;
    this.lastRenderedFps = rounded;
    this.fpsEl.textContent = `FPS: ${rounded}`;
    this.fpsEl.classList.toggle('fps-warn', rounded >= 30 && rounded < 50);
    this.fpsEl.classList.toggle('fps-low', rounded < 30);
  }

  public toggleFpsVisible(): boolean {
    this.fpsVisible = !this.fpsVisible;
    if (this.fpsEl) {
      this.fpsEl.classList.toggle('hidden', !this.fpsVisible);
    }
    return this.fpsVisible;
  }

  public setMuted(muted: boolean): void {
    const icon = muted ? '🔇' : '🔊';
    this.muteBtn.textContent = icon;
    this.titleMuteBtn.textContent = icon;
  }

  public flashDurabilityDamage(): void {
    this.durabilityCardEl.classList.remove('damage-flash');
    void this.durabilityCardEl.offsetWidth;
    this.durabilityCardEl.classList.add('damage-flash');
    if (this.damageFlashTimer !== null) {
      window.clearTimeout(this.damageFlashTimer);
    }
    this.damageFlashTimer = window.setTimeout(() => {
      this.durabilityCardEl.classList.remove('damage-flash');
      this.damageFlashTimer = null;
    }, 420);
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

      this.quotaTextEl.innerHTML = `${state.trashCollectedTotal}<span class="hud-unit"> / ${state.trashQuota}個</span>`;
      const quotaPct = state.trashQuota > 0
        ? Math.min(100, Math.max(0, (state.trashCollectedTotal / state.trashQuota) * 100))
        : 100;
      this.quotaFillEl.style.width = `${quotaPct.toFixed(1)}%`;
      this.quotaCardEl.classList.toggle('quota-met', state.quotaMet);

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

      const hp = Math.max(0, Math.round(state.durability));
      const maxHp = Math.max(1, Math.round(state.maxDurability));
      const hpPct = Math.min(100, Math.max(0, (hp / maxHp) * 100));
      this.durabilityTextEl.innerHTML = `${hp}<span class="hud-unit"> / ${maxHp}</span>`;
      this.durabilityFillEl.style.width = `${hpPct.toFixed(1)}%`;
      this.durabilityCardEl.classList.toggle('mid-durability', hpPct > 25 && hpPct <= 50);
      this.durabilityCardEl.classList.toggle('low-durability', hpPct <= 25);
      return;
    }

    if (isOver) {
      const canAdvance = state.cleared && state.stageId !== 'urban';
      this.nextStageBtn.classList.toggle('hidden', !canAdvance);
      this.retryBtn.classList.toggle('primary-btn', !canAdvance);
      this.retryBtn.classList.toggle('secondary-btn', canAdvance);

      if (state.cleared) {
        this.resultBadgeEl.textContent = `${cfg.label}（${weatherCfg.label}） ノルマ達成！`;
        this.resultTitleEl.textContent = 'ステージクリア！';
        this.resultSubtitleEl.textContent =
          state.stageId === 'nature'
            ? 'ノルマを達成して着岸！次は住宅街の川をきれいにしよう！'
            : state.stageId === 'residential'
              ? 'ノルマを達成して着岸！次は都会の川をきれいにしよう！'
              : 'ノルマを達成して着岸！都会の川もピカピカになりました！';
      } else if (state.failReason === 'quota_missed') {
        const shortage = Math.max(1, state.trashQuota - state.trashCollectedTotal);
        this.resultBadgeEl.textContent = `${cfg.label}（${weatherCfg.label}） ノルマ未達成`;
        this.resultTitleEl.textContent = 'ノルマ未達成…';
        this.resultSubtitleEl.textContent = `船着き場に到着しましたが、ごみが あと ${shortage} 個 足りませんでした！`;
      } else {
        this.resultBadgeEl.textContent = `${cfg.label}（${weatherCfg.label}） ゲームオーバー`;
        this.resultTitleEl.textContent = '船が破損しました！';
        this.resultSubtitleEl.textContent = `耐久値が 0 になりました（ゴールまであと ${Math.ceil(state.distanceRemaining)}m）`;
      }
      this.statQuotaEl.textContent = `${state.trashCollectedTotal} / ${state.trashQuota} 個（${state.quotaMet ? '達成' : '未達成'}）`;
      this.statQuotaEl.classList.toggle('quota-ok', state.quotaMet);
      this.statQuotaEl.classList.toggle('quota-ng', !state.quotaMet);
      this.statDurabilityEl.textContent = `${Math.max(0, Math.round(state.durability))} / ${Math.round(state.maxDurability)}`;
      this.statDurabilityEl.classList.toggle('quota-ok', state.durability > 50);
      this.statDurabilityEl.classList.toggle('quota-ng', state.durability <= 0);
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
    const margin = Math.min(130, window.innerWidth * 0.22);
    const clampedX = Math.max(margin, Math.min(window.innerWidth - margin, Math.round(evt.screenX)));
    el.style.left = `${clampedX}px`;
    el.style.top = `${Math.round(evt.screenY)}px`;
    this.popupsLayer.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 900);
  }
}
