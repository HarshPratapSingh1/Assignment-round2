import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';

export interface ValidateSchemas {
    body?: ZodTypeAny;
    query?: ZodTypeAny;
    params?: ZodTypeAny;
}

export function validate(schemas: ValidateSchemas) {
    return (req: Request, next: NextFunction): void => {
        try {
            if (schemas.params) {
                req.params = schemas.params.parse(req.params);
            }
            if (schemas.query) {
                req.query = schemas.query.parse(req.query);
            }
            if (schemas.body) {
                req.body = schemas.body.parse(req.body);
            }
            next();
        } catch (err) {
            if (err instanceof ZodError) {
                res.status(400).json({
                    error: 'validation error',

                });
                return;
            }
            next(err);
        }
    };
}