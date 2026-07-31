import { RateLimiter } from '../utils/rateLimiter.js';
import { withRetry, RetryOptions } from '../utils/retry.js';

export interface ApiRequestOptions {
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean | undefined>;
  timeoutMs?: number;
  retryOptions?: RetryOptions;
  ttlMs?: number; // Cache Time-To-Live in milliseconds
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  statusCode: number;
  error?: string;
  source: string;
  cached?: boolean;
}

export interface ExternalMusicProvider {
  name: string;
  isConfigured(): boolean;
  healthCheck(): Promise<boolean>;
}

interface CacheEntry<T> {
  timestamp: number;
  data: ApiResponse<T>;
}

export abstract class BaseApiClient implements ExternalMusicProvider {
  public abstract readonly name: string;
  protected baseUrl: string;
  protected rateLimiter: RateLimiter;
  protected defaultHeaders: Record<string, string>;
  private cache = new Map<string, CacheEntry<any>>();

  constructor(baseUrl: string, requestsPerSecond: number = 2, defaultHeaders: Record<string, string> = {}) {
    this.baseUrl = baseUrl;
    this.rateLimiter = new RateLimiter(requestsPerSecond);
    this.defaultHeaders = {
      'Accept': 'application/json',
      ...defaultHeaders,
    };
  }

  public abstract isConfigured(): boolean;

  /**
   * Health check to verify API availability
   */
  public async healthCheck(): Promise<boolean> {
    try {
      const res = await this.get<any>('', {}, { timeoutMs: 3000, retryOptions: { maxAttempts: 1 } });
      return res.success;
    } catch {
      return false;
    }
  }

  /**
   * Performs an HTTP GET request with memory caching, rate limiting, timeouts, and retry exponential backoff
   */
  protected async get<T>(
    endpoint: string,
    params: Record<string, string | number | boolean | undefined> = {},
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        queryParams.append(key, String(val));
      }
    });

    const queryString = queryParams.toString();
    const url = `${this.baseUrl}${endpoint}${queryString ? `?${queryString}` : ''}`;
    const ttlMs = options.ttlMs ?? 10 * 60 * 1000; // 10 minutes default cache

    // Check memory cache
    const cacheKey = `${this.name}:${url}`;
    const cachedEntry = this.cache.get(cacheKey);
    if (cachedEntry && Date.now() - cachedEntry.timestamp < ttlMs) {
      return {
        ...cachedEntry.data,
        cached: true,
      };
    }

    await this.rateLimiter.throttle();

    const timeoutMs = options.timeoutMs ?? 10000;

    const executeFetch = async (): Promise<ApiResponse<T>> => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            ...this.defaultHeaders,
            ...(options.headers || {}),
          },
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          // If rate limited or standard HTTP error, offer cached fallback if available
          if (cachedEntry) {
            return { ...cachedEntry.data, cached: true, error: `Upstream HTTP ${response.status} (Serving cached fallback)` };
          }
          return {
            success: false,
            data: null,
            statusCode: response.status,
            error: `HTTP ${response.status}: ${response.statusText}`,
            source: this.name,
          };
        }

        const data: T = await response.json();
        const apiRes: ApiResponse<T> = {
          success: true,
          data,
          statusCode: response.status,
          source: this.name,
        };

        // Cache successful response
        this.cache.set(cacheKey, { timestamp: Date.now(), data: apiRes });
        return apiRes;
      } catch (err: any) {
        clearTimeout(timeoutId);

        if (cachedEntry) {
          return { ...cachedEntry.data, cached: true, error: 'Upstream timeout or error (Serving cached fallback)' };
        }

        const errorMessage = err.name === 'AbortError'
          ? `Request timed out after ${timeoutMs}ms`
          : err.message || 'Unknown network error';

        return {
          success: false,
          data: null,
          statusCode: 0,
          error: errorMessage,
          source: this.name,
        };
      }
    };

    const retryOptions = options.retryOptions || {
      maxAttempts: 3,
      initialDelayMs: 500,
      backoffFactor: 2,
    };

    try {
      return await withRetry(executeFetch, retryOptions);
    } catch (err: any) {
      if (cachedEntry) {
        return { ...cachedEntry.data, cached: true, error: 'Retry attempts exhausted (Serving cached fallback)' };
      }
      return {
        success: false,
        data: null,
        statusCode: 0,
        error: err.message || 'Retry attempts exhausted',
        source: this.name,
      };
    }
  }
}

