type Color = 'red' | 'yellow' | 'blue' | 'green';

const COLORS: Color[] = ['red', 'yellow', 'blue', 'green'];

interface GameSettings {
  lightOnDuration: number;
  lightOffDuration: number;
  autoNextLevel: boolean;
  showInputProgress: boolean;
}

const DEFAULT_SETTINGS: GameSettings = {
  lightOnDuration: 600,
  lightOffDuration: 300,
  autoNextLevel: true,
  showInputProgress: true,
};

const SETTINGS_STORAGE_KEY = 'color-memory-settings';

interface HighScoreResponse {
  highScore: number;
  isNewRecord?: boolean;
}

class ColorMemoryGame {
  private sequence: Color[] = [];
  private playerIndex: number = 0;
  private isPlaying: boolean = false;
  private isShowingSequence: boolean = false;
  private level: number = 0;
  private highScore: number = 0;
  private settings: GameSettings;

  private readonly buttons: NodeListOf<HTMLButtonElement>;
  private readonly startBtn: HTMLButtonElement;
  private readonly currentLevelEl: HTMLElement;
  private readonly highScoreEl: HTMLElement;
  private readonly gameStatusEl: HTMLElement;

  private readonly settingsBtn: HTMLButtonElement;
  private readonly settingsDrawer: HTMLElement;
  private readonly settingsOverlay: HTMLElement;
  private readonly closeSettingsBtn: HTMLButtonElement;
  private readonly saveSettingsBtn: HTMLButtonElement;
  private readonly resetSettingsBtn: HTMLButtonElement;

  private readonly lightOnDurationInput: HTMLInputElement;
  private readonly lightOffDurationInput: HTMLInputElement;
  private readonly autoNextLevelInput: HTMLInputElement;
  private readonly showInputProgressInput: HTMLInputElement;
  private readonly lightOnValueEl: HTMLElement;
  private readonly lightOffValueEl: HTMLElement;

  private readonly inputProgressEl: HTMLElement;
  private readonly progressBarEl: HTMLElement;
  private readonly progressCurrentEl: HTMLElement;
  private readonly progressTotalEl: HTMLElement;

  private readonly nextLevelModal: HTMLElement;
  private readonly confirmNextLevelBtn: HTMLButtonElement;
  private readonly nextLevelTextEl: HTMLElement;

  constructor() {
    this.settings = this.loadSettings();

    this.buttons = document.querySelectorAll('.color-btn');
    this.startBtn = document.getElementById('start-btn') as HTMLButtonElement;
    this.currentLevelEl = document.getElementById('current-level') as HTMLElement;
    this.highScoreEl = document.getElementById('high-score') as HTMLElement;
    this.gameStatusEl = document.getElementById('game-status') as HTMLElement;

    this.settingsBtn = document.getElementById('settings-btn') as HTMLButtonElement;
    this.settingsDrawer = document.getElementById('settings-drawer') as HTMLElement;
    this.settingsOverlay = document.getElementById('settings-overlay') as HTMLElement;
    this.closeSettingsBtn = document.getElementById('close-settings') as HTMLButtonElement;
    this.saveSettingsBtn = document.getElementById('save-settings') as HTMLButtonElement;
    this.resetSettingsBtn = document.getElementById('reset-settings') as HTMLButtonElement;

    this.lightOnDurationInput = document.getElementById('light-on-duration') as HTMLInputElement;
    this.lightOffDurationInput = document.getElementById('light-off-duration') as HTMLInputElement;
    this.autoNextLevelInput = document.getElementById('auto-next-level') as HTMLInputElement;
    this.showInputProgressInput = document.getElementById('show-input-progress') as HTMLInputElement;
    this.lightOnValueEl = document.getElementById('light-on-value') as HTMLElement;
    this.lightOffValueEl = document.getElementById('light-off-value') as HTMLElement;

    this.inputProgressEl = document.getElementById('input-progress') as HTMLElement;
    this.progressBarEl = document.getElementById('progress-bar') as HTMLElement;
    this.progressCurrentEl = document.getElementById('progress-current') as HTMLElement;
    this.progressTotalEl = document.getElementById('progress-total') as HTMLElement;

    this.nextLevelModal = document.getElementById('next-level-modal') as HTMLElement;
    this.confirmNextLevelBtn = document.getElementById('confirm-next-level') as HTMLButtonElement;
    this.nextLevelTextEl = document.getElementById('next-level-text') as HTMLElement;

    this.init();
  }

  private async init(): Promise<void> {
    this.setupEventListeners();
    this.applySettingsToUI();
    this.updateInputProgressVisibility();
    await this.fetchHighScore();
  }

  private loadSettings(): GameSettings {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_SETTINGS, ...parsed };
      }
    } catch (error) {
      console.error('加载设置失败:', error);
    }
    return { ...DEFAULT_SETTINGS };
  }

  private saveSettingsToStorage(): void {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch (error) {
      console.error('保存设置失败:', error);
    }
  }

  private applySettingsToUI(): void {
    this.lightOnDurationInput.value = this.settings.lightOnDuration.toString();
    this.lightOffDurationInput.value = this.settings.lightOffDuration.toString();
    this.autoNextLevelInput.checked = this.settings.autoNextLevel;
    this.showInputProgressInput.checked = this.settings.showInputProgress;
    this.updateDurationValueDisplays();
  }

  private updateDurationValueDisplays(): void {
    this.lightOnValueEl.textContent = `${this.lightOnDurationInput.value} ms`;
    this.lightOffValueEl.textContent = `${this.lightOffDurationInput.value} ms`;
  }

  private collectSettingsFromUI(): GameSettings {
    return {
      lightOnDuration: parseInt(this.lightOnDurationInput.value, 10),
      lightOffDuration: parseInt(this.lightOffDurationInput.value, 10),
      autoNextLevel: this.autoNextLevelInput.checked,
      showInputProgress: this.showInputProgressInput.checked,
    };
  }

  private openSettingsDrawer(): void {
    if (this.settingsDrawer.classList.contains('active')) {
      this.closeSettingsDrawer();
      return;
    }
    this.applySettingsToUI();
    this.settingsDrawer.classList.add('active');
    this.settingsOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  private closeSettingsDrawer(): void {
    this.settingsDrawer.classList.remove('active');
    this.settingsOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  private handleSaveSettings(): void {
    const newSettings = this.collectSettingsFromUI();
    const oldShowProgress = this.settings.showInputProgress;
    this.settings = newSettings;
    this.saveSettingsToStorage();
    if (oldShowProgress !== this.settings.showInputProgress) {
      this.updateInputProgressVisibility();
      this.updateInputProgress();
    }
    this.closeSettingsDrawer();
    this.showStatus('⚙️ 设置已保存', 'success');
    this.delay(1500).then(() => {
      if (!this.isPlaying && !this.isShowingSequence) {
        this.showStatus('点击开始按钮开始游戏');
      }
    });
  }

  private handleResetSettings(): void {
    this.settings = { ...DEFAULT_SETTINGS };
    this.applySettingsToUI();
    this.updateDurationValueDisplays();
  }

  private updateInputProgressVisibility(): void {
    if (this.settings.showInputProgress) {
      this.inputProgressEl.classList.remove('hidden');
    } else {
      this.inputProgressEl.classList.add('hidden');
    }
  }

  private updateInputProgress(): void {
    if (!this.settings.showInputProgress) return;
    const total = this.sequence.length;
    const current = this.playerIndex;
    this.progressCurrentEl.textContent = current.toString();
    this.progressTotalEl.textContent = total.toString();
    const percentage = total > 0 ? (current / total) * 100 : 0;
    this.progressBarEl.style.width = `${percentage}%`;
  }

  private setupEventListeners(): void {
    this.startBtn.addEventListener('click', () => this.startGame());

    this.buttons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const color = (e.target as HTMLButtonElement).dataset.color as Color;
        this.handlePlayerInput(color);
      });
    });

    this.settingsBtn.addEventListener('click', () => this.openSettingsDrawer());
    this.closeSettingsBtn.addEventListener('click', () => this.closeSettingsDrawer());
    this.settingsOverlay.addEventListener('click', () => this.closeSettingsDrawer());
    this.saveSettingsBtn.addEventListener('click', () => this.handleSaveSettings());
    this.resetSettingsBtn.addEventListener('click', () => this.handleResetSettings());

    this.lightOnDurationInput.addEventListener('input', () => this.updateDurationValueDisplays());
    this.lightOffDurationInput.addEventListener('input', () => this.updateDurationValueDisplays());

    this.confirmNextLevelBtn.addEventListener('click', () => {
      this.hideNextLevelModal();
      this.nextRound();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.settingsDrawer.classList.contains('active')) {
          this.closeSettingsDrawer();
        }
        if (this.nextLevelModal.classList.contains('active')) {
          this.hideNextLevelModal();
        }
      }
    });
  }

  private showNextLevelModal(): void {
    this.nextLevelTextEl.textContent = `第 ${this.level} 关已完成！准备挑战第 ${this.level + 1} 关`;
    this.nextLevelModal.classList.remove('hidden');
    this.delay(10).then(() => {
      this.nextLevelModal.classList.add('active');
    });
  }

  private hideNextLevelModal(): void {
    this.nextLevelModal.classList.remove('active');
    this.delay(300).then(() => {
      this.nextLevelModal.classList.add('hidden');
    });
  }

  private async fetchHighScore(): Promise<void> {
    try {
      const response = await fetch('/api/highscore');
      const data = await response.json() as HighScoreResponse;
      this.highScore = data.highScore;
      this.highScoreEl.textContent = this.highScore.toString();
    } catch (error) {
      console.error('获取最高分失败:', error);
    }
  }

  private async saveHighScore(score: number): Promise<void> {
    try {
      const response = await fetch('/api/highscore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ score }),
      });
      const data = await response.json() as HighScoreResponse;
      this.highScore = data.highScore;
      this.highScoreEl.textContent = this.highScore.toString();

      if (data.isNewRecord) {
        this.showStatus('🎉 新纪录！', 'success');
      }
    } catch (error) {
      console.error('保存最高分失败:', error);
    }
  }

  private startGame(): void {
    this.sequence = [];
    this.playerIndex = 0;
    this.level = 0;
    this.isPlaying = true;
    this.currentLevelEl.textContent = '0';

    this.setButtonsDisabled(true);
    this.startBtn.disabled = true;

    this.showStatus('游戏开始！', 'playing');
    this.updateInputProgress();
    this.nextRound();
  }

  private nextRound(): void {
    this.level++;
    this.currentLevelEl.textContent = this.level.toString();
    this.playerIndex = 0;

    const randomColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    this.sequence.push(randomColor);

    this.showStatus(`第 ${this.level} 关 - 记住序列`, 'playing');
    this.updateInputProgress();
    this.showSequence();
  }

  private async showSequence(): Promise<void> {
    this.isShowingSequence = true;
    this.setButtonsDisabled(true);

    await this.delay(500);

    for (let i = 0; i < this.sequence.length; i++) {
      const color = this.sequence[i];
      await this.lightUpButton(color);

      if (i < this.sequence.length - 1) {
        await this.delay(this.settings.lightOffDuration);
      }
    }

    this.isShowingSequence = false;
    this.setButtonsDisabled(false);
    this.showStatus('请按顺序点击按钮', 'playing');
  }

  private async lightUpButton(color: Color): Promise<void> {
    const button = this.getButtonByColor(color);
    if (!button) return;

    button.classList.add('active');
    await this.delay(this.settings.lightOnDuration);
    button.classList.remove('active');
  }

  private getButtonByColor(color: Color): HTMLButtonElement | null {
    return document.querySelector(`.color-btn[data-color="${color}"]`);
  }

  private async handlePlayerInput(color: Color): Promise<void> {
    if (!this.isPlaying || this.isShowingSequence) return;

    const expectedColor = this.sequence[this.playerIndex];
    const button = this.getButtonByColor(color);

    if (color === expectedColor) {
      button?.classList.add('correct');
      await this.delay(200);
      button?.classList.remove('correct');

      this.playerIndex++;
      this.updateInputProgress();

      if (this.playerIndex === this.sequence.length) {
        this.showStatus('正确！', 'success');
        this.setButtonsDisabled(true);

        if (this.settings.autoNextLevel) {
          await this.delay(1000);
          this.nextRound();
        } else {
          this.delay(500).then(() => {
            this.showNextLevelModal();
          });
        }
      }
    } else {
      button?.classList.add('wrong');
      await this.delay(500);
      button?.classList.remove('wrong');

      this.gameOver();
    }
  }

  private async gameOver(): Promise<void> {
    this.isPlaying = false;
    this.setButtonsDisabled(true);
    this.startBtn.disabled = false;

    const finalScore = this.level - 1;
    this.showStatus(`游戏结束！你完成了 ${finalScore} 关`, 'gameover');

    if (finalScore > this.highScore) {
      await this.saveHighScore(finalScore);
    }
  }

  private setButtonsDisabled(disabled: boolean): void {
    this.buttons.forEach(btn => {
      btn.disabled = disabled;
    });
  }

  private showStatus(message: string, type: 'playing' | 'gameover' | 'success' | '' = ''): void {
    this.gameStatusEl.textContent = message;
    this.gameStatusEl.className = 'game-status';
    if (type) {
      this.gameStatusEl.classList.add(type);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

new ColorMemoryGame();
