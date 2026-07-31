import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly details?: any;

  constructor(message: string, statusCode: number = 500, details?: any) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function globalErrorHandler(
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  const requestId = (req as any).requestId || 'unknown-req';
  
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      statusCode: err.statusCode,
      details: err.details,
      requestId
    });
  }

  if (err instanceof ZodError) {
    const issues = err.issues || (err as any).errors || [];
    return res.status(400).json({
      error: 'Validation Error',
      statusCode: 400,
      details: issues.map((e: any) => ({
        field: e.path ? e.path.join('.') : '',
        message: e.message
      })),
      requestId
    });
  }

  // Handle Express body parser JSON syntax errors
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({
      error: 'Invalid JSON payload structure in request body',
      statusCode: 400,
      requestId
    });
  }

  console.error(`[UNHANDLED ERROR] [${req.method} ${req.originalUrl}] [ReqID: ${requestId}]:`, err);

  const statusCode = err.status || err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' && statusCode === 500
    ? 'An internal server error occurred'
    : err.message || 'Internal Server Error';

  return res.status(statusCode).json({
    error: message,
    statusCode,
    requestId,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
}

// Higher-order function to wrap async route handlers
export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
