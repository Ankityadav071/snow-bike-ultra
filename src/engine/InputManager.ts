export class InputManager {
  public dragActive = false;
  public left = false;
  public right = false;
  public ducking = false;
  public hapticsEnabled = true;

  private lastX = 0;
  private startY = 0;
  private pendingDeltaX = 0;
  private jumpQueued = false;
  private duckTimer = 0;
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
    this.dragActive = true;
    this.lastX = e.clientX;
    this.startY = e.clientY;
    this.pendingDeltaX = 0;
  };

  private handleMove = (e: PointerEvent): void => {
    if (!this.dragActive) return;
    this.pendingDeltaX += e.clientX - this.lastX;
    this.lastX = e.clientX;

    // Subway Surfers vertical gestures: Swipe Up = Jump, Swipe Down = Duck/Tuck!
    const dy = e.clientY - this.startY;
    if (dy < -42) {
      this.jumpQueued = true;
      this.startY = e.clientY;
    } else if (dy > 44) {
      this.duckTimer = 0.65;
      this.startY = e.clientY;
    }
  };

  private handleUp = (): void => {
    this.dragActive = false;
    this.pendingDeltaX = 0;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') this.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') this.jumpQueued = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') this.duckTimer = 0.65;
    if (e.code === 'KeyR') this.onRestartKey();
    if (e.code === 'Space') {
      this.jumpQueued = true;
      this.onStartKey();
    }
    if (e.code === 'Enter') this.onStartKey();
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') this.right = false;
  };

  public consumeDragNormalized(): number {
    const dx = this.pendingDeltaX;
    this.pendingDeltaX = 0;
    const widthNorm = Math.max(260, this.shell.clientWidth || 360);
    return dx / widthNorm;
  }

  public consumeJump(): boolean {
    if (this.jumpQueued) {
      this.jumpQueued = false;
      return true;
    }
    return false;
  }

  public tickDuck(dt: number): boolean {
    if (this.duckTimer > 0) this.duckTimer = Math.max(0, this.duckTimer - dt);
    this.ducking = this.duckTimer > 0;
    return this.ducking;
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
