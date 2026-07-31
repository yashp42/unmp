/**
 * Simple rate limiter queue to delay requests between calls.
 */
export class RateLimiter {
  private lastCallTime: number = 0;
  private minIntervalMs: number;

  constructor(requestsPerSecond: number = 2) {
    this.minIntervalMs = Math.floor(1000 / requestsPerSecond);
  }

  async throttle(): Promise<void> {
    const now = Date.now();
    const elapsed = now - this.lastCallTime;
    if (elapsed < this.minIntervalMs) {
      const delay = this.minIntervalMs - elapsed;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
    this.lastCallTime = Date.now();
  }
}

export const musicBrainzLimiter = new RateLimiter(1); // 1 request / second
export const spotifyLimiter = new RateLimiter(5);      // 5 requests / second
export const itunesLimiter = new RateLimiter(3);       // 3 requests / second
export const genericLimiter = new RateLimiter(4);      // 4 requests / second
