import { Request, Response, NextFunction } from 'express';
import {
  recordRequestMetric,
  incrementActiveRequests,
  decrementActiveRequests
} from '../services/metricsService.js';

export function requestLoggerMiddleware(req: Request, res: Response, next: NextFunction) {
  const startTime = performance.now();
  const requestId = (req.headers['x-request-id'] as string) || incrementActiveRequests();
  
  // Attach Request-ID header to response
  res.setHeader('X-Request-ID', requestId);
  (req as any).requestId = requestId;

  res.on('finish', () => {
    decrementActiveRequests();
    const durationMs = Math.round((performance.now() - startTime) * 100) / 100;
    
    recordRequestMetric({
      id: requestId,
      method: req.method,
      path: req.path || req.originalUrl,
      statusCode: res.statusCode,
      durationMs,
      timestamp: Date.now(),
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1',
      userAgent: req.headers['user-agent']
    });

    if (process.env.NODE_ENV !== 'production' && res.statusCode >= 400) {
      console.warn(`[HTTP ${res.statusCode}] ${req.method} ${req.originalUrl} - ${durationMs}ms [ID: ${requestId}]`);
    }
  });

  next();
}
