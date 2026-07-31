import crypto from 'crypto';

export interface RequestMetric {
  id: string;
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  timestamp: number;
  ip: string;
  userAgent?: string;
  errorMessage?: string;
}

export interface APMStats {
  uptimeSeconds: number;
  totalRequests: number;
  activeRequests: number;
  statusCodes: {
    '2xx': number;
    '3xx': number;
    '4xx': number;
    '5xx': number;
  };
  latencyMs: {
    p50: number;
    p95: number;
    p99: number;
    average: number;
    min: number;
    max: number;
  };
  requestsPerMinute: number;
  errorRatePercentage: number;
  memoryUsage: {
    rssMb: number;
    heapTotalMb: number;
    heapUsedMb: number;
    externalMb: number;
  };
  topRoutes: Array<{ route: string; count: number; avgLatencyMs: number }>;
}

const MAX_HISTORY = 2000;
const recentMetrics: RequestMetric[] = [];
let totalRequestCounter = 0;
let activeRequestCounter = 0;
const routeStatsMap = new Map<string, { count: number; totalDurationMs: number }>();
const statusGroupCounts = { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 };

export function recordRequestMetric(metric: RequestMetric) {
  totalRequestCounter++;
  
  if (metric.statusCode >= 200 && metric.statusCode < 300) statusGroupCounts['2xx']++;
  else if (metric.statusCode >= 300 && metric.statusCode < 400) statusGroupCounts['3xx']++;
  else if (metric.statusCode >= 400 && metric.statusCode < 500) statusGroupCounts['4xx']++;
  else if (metric.statusCode >= 500) statusGroupCounts['5xx']++;

  // Normalize route path for grouping (e.g. /api/lore/lore-123 -> /api/lore/:id)
  const normalizedRoute = metric.path.replace(/\/[a-zA-Z0-9_-]{10,}/g, '/:id');
  const existing = routeStatsMap.get(normalizedRoute) || { count: 0, totalDurationMs: 0 };
  existing.count++;
  existing.totalDurationMs += metric.durationMs;
  routeStatsMap.set(normalizedRoute, existing);

  recentMetrics.push(metric);
  if (recentMetrics.length > MAX_HISTORY) {
    recentMetrics.shift();
  }
}

export function incrementActiveRequests(): string {
  activeRequestCounter++;
  return crypto.randomUUID();
}

export function decrementActiveRequests() {
  activeRequestCounter = Math.max(0, activeRequestCounter - 1);
}

export function getAPMStats(): APMStats {
  const mem = process.memoryUsage();
  const durations = recentMetrics.map((m) => m.durationMs).sort((a, b) => a - b);

  let p50 = 0, p95 = 0, p99 = 0, min = 0, max = 0, average = 0;
  if (durations.length > 0) {
    min = Math.round(durations[0] * 100) / 100;
    max = Math.round(durations[durations.length - 1] * 100) / 100;
    p50 = Math.round((durations[Math.floor(durations.length * 0.5)] || 0) * 100) / 100;
    p95 = Math.round((durations[Math.floor(durations.length * 0.95)] || 0) * 100) / 100;
    p99 = Math.round((durations[Math.floor(durations.length * 0.99)] || 0) * 100) / 100;
    const sum = durations.reduce((acc, d) => acc + d, 0);
    average = Math.round((sum / durations.length) * 100) / 100;
  }

  const now = Date.now();
  const oneMinuteAgo = now - 60000;
  const reqsLastMinute = recentMetrics.filter((m) => m.timestamp >= oneMinuteAgo).length;

  const totalErrors = statusGroupCounts['4xx'] + statusGroupCounts['5xx'];
  const errorRatePercentage = totalRequestCounter > 0
    ? Math.round((totalErrors / totalRequestCounter) * 10000) / 100
    : 0;

  const topRoutes = Array.from(routeStatsMap.entries())
    .map(([route, stat]) => ({
      route,
      count: stat.count,
      avgLatencyMs: Math.round((stat.totalDurationMs / stat.count) * 100) / 100
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    uptimeSeconds: Math.round(process.uptime()),
    totalRequests: totalRequestCounter,
    activeRequests: activeRequestCounter,
    statusCodes: { ...statusGroupCounts },
    latencyMs: { p50, p95, p99, average, min, max },
    requestsPerMinute: reqsLastMinute,
    errorRatePercentage,
    memoryUsage: {
      rssMb: Math.round((mem.rss / 1024 / 1024) * 100) / 100,
      heapTotalMb: Math.round((mem.heapTotal / 1024 / 1024) * 100) / 100,
      heapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 100) / 100,
      externalMb: Math.round((mem.external / 1024 / 1024) * 100) / 100
    },
    topRoutes
  };
}

export function getRecentLogs(limit: number = 50, minStatus?: number): RequestMetric[] {
  let logs = [...recentMetrics];
  if (minStatus) {
    logs = logs.filter((l) => l.statusCode >= minStatus);
  }
  return logs.reverse().slice(0, limit);
}
