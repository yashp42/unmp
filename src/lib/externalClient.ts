interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

interface RequestItem<T> {
  id: string;
  fn: () => Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: any) => void;
}

export class ExternalApiClient {
  private cache = new Map<string, CacheEntry<any>>();
  private queue: RequestItem<any>[] = [];
  private isProcessing = false;
  private minIntervalMs: number;
  private defaultTtlMs: number;

  constructor(minIntervalMs = 350, defaultTtlMs = 5 * 60 * 1000) {
    this.minIntervalMs = minIntervalMs;
    this.defaultTtlMs = defaultTtlMs;
  }

  /**
   * Enqueues and executes a request with rate-limiting, 429 retry backoff, and memory caching
   */
  public async fetch<T>(
    endpointUrl: string,
    options?: RequestInit & { ttlMs?: number; maxRetries?: number }
  ): Promise<T> {
    const ttlMs = options?.ttlMs ?? this.defaultTtlMs;
    const cacheKey = `${options?.method || 'GET'}:${endpointUrl}:${options?.body || ''}`;

    // 1. Check memory cache first
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }

    // 2. Queue the request for rate limiting
    return new Promise<T>((resolve, reject) => {
      const executeRequest = async (): Promise<T> => {
        let attempts = 0;
        const maxRetries = options?.maxRetries ?? 3;
        let delay = 500;

        while (attempts <= maxRetries) {
          try {
            attempts++;
            const token = localStorage.getItem('unmapped_token');
            const headers: Record<string, string> = {
              'Content-Type': 'application/json',
              ...(options?.headers as Record<string, string>)
            };
            if (token) {
              headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch(endpointUrl, { ...options, headers });

            if (response.status === 429) {
              // Rate limited - wait with exponential backoff and retry
              const retryAfter = response.headers.get('Retry-After');
              const backoff = retryAfter ? parseInt(retryAfter, 10) * 1000 : delay;
              await new Promise((r) => setTimeout(r, backoff));
              delay *= 2;
              continue;
            }

            if (!response.ok) {
              if (cached?.data) {
                return cached.data as T;
              }
              throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            // Store in memory cache
            this.cache.set(cacheKey, {
              data,
              expiresAt: Date.now() + ttlMs,
            });
            return data as T;
          } catch (err: any) {
            if (attempts > maxRetries) {
              if (cached?.data) {
                return cached.data as T;
              }
              throw err;
            }
            await new Promise((r) => setTimeout(r, delay));
            delay *= 2;
          }
        }
        throw new Error('Max retries exceeded');
      };

      this.queue.push({
        id: cacheKey,
        fn: executeRequest,
        resolve,
        reject,
      });

      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.isProcessing || this.queue.length === 0) return;
    this.isProcessing = true;

    while (this.queue.length > 0) {
      const item = this.queue.shift();
      if (!item) break;

      try {
        const result = await item.fn();
        item.resolve(result);
      } catch (err) {
        item.reject(err);
      }

      await new Promise((resolve) => setTimeout(resolve, this.minIntervalMs));
    }

    this.isProcessing = false;
  }

  /**
   * Helper specifically for Genius provider requests
   */
  public async fetchGenius(query: string) {
    return this.fetch<any>(`/api/cip/ingest/provider`, {
      method: 'POST',
      body: JSON.stringify({ query, provider: 'genius' }),
      ttlMs: 10 * 60 * 1000,
    });
  }

  /**
   * Helper specifically for Last.fm provider requests
   */
  public async fetchLastFm(query: string) {
    return this.fetch<any>(`/api/cip/ingest/provider`, {
      method: 'POST',
      body: JSON.stringify({ query, provider: 'lastfm' }),
      ttlMs: 10 * 60 * 1000,
    });
  }

  public clearCache() {
    this.cache.clear();
  }
}

export const externalApiClient = new ExternalApiClient();
