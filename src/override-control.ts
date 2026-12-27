const MIN_PERCENT = 10;
const MAX_PERCENT = 200;
const STALL_TIMEOUT_MS = 2000;

/**
 * Tracks one override (feed or spindle) and changes it one request at a time.
 * gSender turns each request into steps relative to the last reported value, so
 * a request sent before the previous one has landed would overshoot.
 */
export class OverrideControl {
  private actual: number | undefined;
  private target: number | undefined;
  private inFlight: number | undefined;
  private stallTimer: NodeJS.Timeout | undefined;

  constructor(
    private readonly send: (percent: number) => void,
    private readonly onChange: () => void
  ) {}

  /** The requested value while a change is under way, otherwise the machine's; undefined if unknown. */
  get value(): number | undefined {
    return this.target ?? this.actual;
  }

  /** @returns false if the machine's current value isn't known */
  adjust(delta: number): boolean {
    return this.value !== undefined && this.set(this.value + delta);
  }

  /** @returns false if the machine's current value isn't known */
  set(percent: number): boolean {
    if (this.actual === undefined) return false;
    this.target = Math.max(MIN_PERCENT, Math.min(MAX_PERCENT, Math.round(percent)));
    this.sendNext();
    this.onChange();
    return true;
  }

  report(actual: number): void {
    const moved = actual !== this.actual;
    this.actual = actual;
    if (this.inFlight === undefined) return;
    if (actual === this.inFlight) {
      this.inFlight = undefined;
      this.sendNext();
    } else if (moved) {
      this.restartStallTimer();
    }
  }

  reset(): void {
    this.actual = undefined;
    this.abandon();
  }

  private sendNext(): void {
    if (this.inFlight !== undefined) return;
    if (this.target === undefined || this.target === this.actual) {
      this.abandon();
      return;
    }
    this.inFlight = this.target;
    this.restartStallTimer();
    this.send(this.inFlight);
  }

  private restartStallTimer(): void {
    clearTimeout(this.stallTimer);
    this.stallTimer = setTimeout(() => {
      this.abandon();
      this.onChange();
    }, STALL_TIMEOUT_MS);
  }

  private abandon(): void {
    clearTimeout(this.stallTimer);
    this.target = undefined;
    this.inFlight = undefined;
  }
}
