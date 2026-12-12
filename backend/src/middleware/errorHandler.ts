import type { NextFunction, Request, Response } from 'express';

export class HttpError extends Error {
    readonly statusCode: number;

    constructor(statusCode: number, message: string) {
        super(message);
        this.name = 'HttpError';
        this.statusCode = statusCode;
    }
}

export function notFoundHandler(_req: Request, res: Response): void {
    res.status(404).json({ error: 'Route not found' });
}

export function errorHandler(
    err: UnknownCredentialOptions,
    _req: Request,
    res: Response,
    _next: NextFunction
): void {
    if (err instanceof HttpError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
    }
    console.error('[api:error]', err);
    res.status(500).json({
        error: 'Internal server error',
    })
}
