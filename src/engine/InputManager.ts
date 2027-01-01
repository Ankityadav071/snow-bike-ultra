export class InputManager {
  public dragActive = false;
  public left = false;
  public right = false;
  public hapticsEnabled = true;

  private lastX = 0;
  private startY = 0;
  private pendingDeltaX = 0;
  private jumpQueued = false;
  private slideQueued = false;
  private strikeQueued = false;
  private nitroQueued = false;
  private hornQueued = false;
  private swipeSent = false;
  private lastTapTime = 0;
  private readonly shell: HTMLElement;
  private readonly onFirstGesture: () => void;
  private readonly onRestartKey: () => void;
  private readonly onStartKey: () => void;

  constructor(
    shell: HTMLElement,
    onFirstGesture: () => void,
    onRestartKey: () => void,
    onStartKey: () => void
  ) {
    this.shell = shell;
    this.onFirstGesture = onFirstGesture;
    this.onRestartKey = onRestartKey;
    this.onStartKey = onStartKey;

    shell.addEventListener('pointerdown', this.handleDown);
    shell.addEventListener('pointermove', this.handleMove);
    shell.addEventListener('pointerup', this.handleUp);
    shell.addEventListener('pointercancel', this.handleUp);
    shell.addEventListener('pointerleave', this.handleUp);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private handleDown = (e: PointerEvent): void => {
    if ((e.target as HTMLElement | null)?.closest('button')) return;
    this.onFirstGesture();
    const now = performance.now();
    if (now - this.lastTapTime < 260) {
      this.nitroQueued = true;
      this.lastTapTime = 0;
    } else {
      this.lastTapTime = now;
    }
    this.dragActive = true;
    this.lastX = e.clientX;
    this.startY = e.clientY;
    this.swipeSent = false;
    this.pendingDeltaX = 0;
  };

  private handleMove = (e: PointerEvent): void => {
    if (!this.dragActive) return;
    this.pendingDeltaX += e.clientX - this.lastX;
    this.lastX = e.clientX;
    if (!this.swipeSent) {
      const dy = this.startY - e.clientY;
      if (dy > 38) {
        this.jumpQueued = true;
        this.swipeSent = true;
      } else if (dy < -38) {
        this.slideQueued = true;
        this.swipeSent = true;
      }
    }
  };

  private handleUp = (): void => {
    this.dragActive = false;
    this.pendingDeltaX = 0;
    this.swipeSent = false;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') this.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
      this.jumpQueued = true;
      this.onStartKey();
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      this.slideQueued = true;
    }
    if (e.code === 'KeyF' || e.code === 'KeyX' || e.code === 'KeyJ') {
      this.strikeQueued = true;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
      this.nitroQueued = true;
    }
    if (e.code === 'KeyH') {
      this.hornQueued = true;
    }
    if (e.code === 'KeyR') this.onRestartKey();
    if (e.code === 'Enter') this.onStartKey();
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') this.right = false;
  };

  public consumeJump(): boolean {
    if (this.jumpQueued) { this.jumpQueued = false; return true; }
    return false;
  }
  public consumeSlide(): boolean {
    if (this.slideQueued) { this.slideQueued = false; return true; }
    return false;
  }
  public consumeStrike(): boolean {
    if (this.strikeQueued) { this.strikeQueued = false; return true; }
    return false;
  }
  public consumeNitro(): boolean {
    if (this.nitroQueued) { this.nitroQueued = false; return true; }
    return false;
  }
  public consumeHorn(): boolean {
    if (this.hornQueued) { this.hornQueued = false; return true; }
    return false;
  }

  public queueJump(): void { this.jumpQueued = true; }
  public queueSlide(): void { this.slideQueued = true; }
  public queueStrike(): void { this.strikeQueued = true; }
  public queueNitro(): void { this.nitroQueued = true; }
  public queueHorn(): void { this.hornQueued = true; }

  public consumeDragNormalized(): number {
    const dx = this.pendingDeltaX;
    this.pendingDeltaX = 0;
    const widthNorm = Math.max(260, this.shell.clientWidth || 360);
    return dx / widthNorm;
  }

  public keyDirection(): number {
    return (this.right ? 1 : 0) - (this.left ? 1 : 0);
  }

  public vibrate(pattern: number | number[]): void {
    if (!this.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  }
}
