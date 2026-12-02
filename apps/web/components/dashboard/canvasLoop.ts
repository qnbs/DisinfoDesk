/** At most this many milliseconds between frames: 30 frames a second are enough for slow motion and spare weak devices. */
const FRAME_MS = 1000 / 30;

interface Hooks {
  /** Called when the canvas changes its size, before the next paint. */
  resize: () => void;
  /** Paints one frame; `time` is 0 for the still frame of reduced motion. */
  paint: (time: number) => void;
}

/**
 * Animates a canvas while it may move and is seen; otherwise it paints a single frame. It follows the size of the
 * canvas, whether the canvas is on screen and whether its tab is shown, and lets go of all of it on `stop`.
 */
export class CanvasLoop {
  private request = 0;
  private last = Number.NEGATIVE_INFINITY;
  private onScreen = true;
  private readonly observers: { disconnect: () => void }[] = [];

  constructor(
    private readonly element: HTMLCanvasElement,
    private readonly hooks: Hooks,
    private readonly still: boolean,
  ) {}

  start(): void {
    if (typeof ResizeObserver !== 'undefined') this.observe(new ResizeObserver(this.resized), this.element.parentElement ?? this.element);
    if (typeof IntersectionObserver !== 'undefined') this.observe(new IntersectionObserver(this.sight), this.element);
    document.addEventListener('visibilitychange', this.restart);
    this.resized();
  }

  stop(): void {
    cancelAnimationFrame(this.request);
    for (const observer of this.observers) observer.disconnect();
    document.removeEventListener('visibilitychange', this.restart);
  }

  private observe(observer: ResizeObserver | IntersectionObserver, target: Element): void {
    observer.observe(target);
    this.observers.push(observer);
  }

  private moving(): boolean {
    return !this.still && this.onScreen && !document.hidden;
  }

  private readonly resized = () => {
    this.hooks.resize();
    this.restart();
  };

  private readonly sight = (entries: IntersectionObserverEntry[]) => {
    this.onScreen = entries.some(({ isIntersecting }) => isIntersecting);
    this.restart();
  };

  private readonly restart = () => {
    cancelAnimationFrame(this.request);
    this.last = Number.NEGATIVE_INFINITY;
    this.tick(performance.now());
  };

  private readonly tick = (time: number) => {
    if (time - this.last >= FRAME_MS) {
      this.last = time;
      this.hooks.paint(this.still ? 0 : time);
    }
    this.request = this.moving() ? requestAnimationFrame(this.tick) : 0;
  };
}
